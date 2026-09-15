import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './Lightbox.css'

/* Full-screen photo viewer. Rendered only while open, so all the effects
   below double as its open/close lifecycle.

   Props:
     photos   - the whole collection array
     index    - which photo is showing
     label    - collection name, for the dialog's accessible name
     onClose  - dismiss
     onPrev / onNext - step. OPTIONAL, and both together: leave them out
                and the viewer becomes a dead end — no arrows, no arrow
                keys, no neighbour prefetch. Closing is the only way out.
     atStart / atEnd - mark one end of the sequence as reached, which
                dims the arrow that way and makes it inert. Both default
                to false, which is the wrapping behaviour: the last photo
                steps round to the first.

   Stepping is by arrow, arrow key, or swipe — the swipe honours the
   same two flags, so it meets the same resistance at a stopped end that
   the arrows show by dimming.

   Both callers pass the steppers, so the viewer walks the set in order
   either way. What differs is the end of the run. The gallery wraps —
   its `index` is the viewer's own, and wrapping means no arrow is ever
   dead. The carousel hands over ITS index instead, so the viewer and the
   page underneath stay the same photo and closing puts you exactly where
   you were looking; the carousel stops at both ends rather than
   wrapping, so it passes these two flags to say so.
*/
function Lightbox({ photos, index, label, onClose, onPrev, onNext, atStart = false, atEnd = false }){
    const dialogRef = useRef(null)
    const closeRef = useRef(null)

    /* ── Swipe ───────────────────────────────────────────────────
       The only part of the gesture that renders: `x` is how far the
       photo has been pulled from centre in pixels, and `settling` is on
       while it springs back from a swipe that did not carry. A swipe
       that DID carry snaps to 0 with no transition, so the incoming
       photo is never seen sliding in from wherever the finger let go of
       the outgoing one.

       `at` is which photo the offset belongs to, and it is what makes a
       stale drag impossible: any other route to a new photo — an arrow,
       an arrow key, the carousel moving underneath — leaves `at`
       pointing at the one that has gone, and the read below treats that
       as centred. An effect resetting this on index change would do the
       same job at the cost of a second render pass on every step.

       Everything else about the gesture lives in refs: it changes on
       every pointermove and none of it belongs in a render. */
    const [pan, setPan] = useState({ at: index, x: 0, settling: false })
    const gesture = useRef(null)
    const swiped = useRef(false)

    const drag = pan.at === index ? pan.x : 0
    const settling = pan.at === index && pan.settling

    const photo = photos[index]

    /* Both handlers or neither — a viewer with one arrow would be a bug
       rather than a design. More than one photo is the other half of it:
       a single-photo collection has nowhere to step to. */
    const canStep = Boolean(onPrev && onNext) && photos.length > 1

    /* An arrow at a stopped end stays on screen, dimmed, rather than
       vanishing — same treatment as the carousel's own arrows, and for
       the same reason: a control that disappears at the last photo moves
       the other one, and the reader's cursor is left pointing at nothing. */
    const canPrev = canStep && !atStart
    const canNext = canStep && !atEnd

    /* Pointer events rather than touch events, so one set of handlers
       covers finger and stylus. Mouse is deliberately excluded: dragging
       with a mouse is not how anyone pages through a photo viewer, and
       claiming the gesture there would break click-to-dismiss on the
       backdrop and text selection for the sake of nothing.

       A swipe RIGHT pulls the previous photo in from the left, which is
       the direction the paper would move. */
    const onPointerDown = useCallback((event) => {
        /* A click always follows its own pointerup, so the suppression
           flag set below can be cleared here — by the time a new press
           begins, the click it was guarding against has been and gone.
           Clearing it on a timer instead would either fire too early or
           leave it set over an interaction it knows nothing about. */
        swiped.current = false
        if (!canStep || event.pointerType === 'mouse') return
        gesture.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            /* null until the gesture has committed to an axis. */
            axis: null,
        }
        setPan({ at: index, x: 0, settling: false })
    }, [canStep, index])

    const onPointerMove = useCallback((event) => {
        const g = gesture.current
        if (!g || event.pointerId !== g.id) return

        const dx = event.clientX - g.x
        const dy = event.clientY - g.y

        /* ── Deciding what the gesture is ─────────────────────────
           The first 10px settle it, and the decision is final. Without
           the lock, a vertical drag that wandered slightly sideways
           would start dragging the photo halfway through, and a
           horizontal one that drifted would stall. 10px is about the
           slop in a thumb pressing a screen. */
        if (g.axis === null) {
            if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
            g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
            /* Capture only once this is ours, so a vertical drag or a
               pinch is left entirely to the browser. Capture throws if
               the pointer is already gone — a lifted finger, a cancelled
               gesture — and losing it only costs us the moves that
               wander outside the dialog, which is not worth taking the
               whole handler down for. */
            if (g.axis === 'x') {
                try {
                    dialogRef.current?.setPointerCapture(g.id)
                } catch { /* carry on uncaptured */ }
            }
        }

        /* Committed to an axis either way, so this is a drag and not a
           tap — and the click that follows it must not be taken for one
           on the backdrop. Set for a vertical drag too: that one isn't
           ours to act on, but it is still not a tap. */
        swiped.current = true

        if (g.axis !== 'x') return

        /* Pulling toward a photo that isn't there still moves, but at a
           quarter speed — the resistance is what says "this is the last
           one" without a message or a dead, unmoving screen. Only the
           carousel's lightbox can reach this; the gallery's wraps. */
        const reachable = dx > 0 ? canPrev : canNext
        setPan({ at: index, x: reachable ? dx : dx / 4, settling: false })
    }, [canPrev, canNext, index])

    const onPointerUp = useCallback((event) => {
        const g = gesture.current
        if (!g || event.pointerId !== g.id) return
        gesture.current = null

        if (g.axis !== 'x') return

        const dx = event.clientX - g.x

        /* Far enough to mean it. A fraction of the screen rather than a
           flat number, so the same flick of the thumb works on a phone
           and on a desktop window — capped, so a very wide window does
           not ask for an unreasonable drag. */
        const threshold = Math.min(96, window.innerWidth * 0.18)

        if (dx >= threshold && canPrev) {
            setPan({ at: index, x: 0, settling: false })
            onPrev()
        } else if (dx <= -threshold && canNext) {
            setPan({ at: index, x: 0, settling: false })
            onNext()
        } else {
            /* Short of the threshold, or into a stopped end: back to
               centre, and this is the one case that animates. */
            setPan({ at: index, x: 0, settling: true })
        }
    }, [canPrev, canNext, onPrev, onNext, index])

    const onPointerCancel = useCallback(() => {
        if (!gesture.current) return
        gesture.current = null
        setPan({ at: index, x: 0, settling: true })
    }, [index])

    /* ── Keyboard ─────────────────────────────────────────────────
       Bound to the document rather than the dialog so the arrows work
       no matter which control happens to hold focus.

       Tab is handled here too: a dialog that doesn't trap focus lets
       Tab walk into the gallery behind it, where a keyboard user is
       then stuck operating a page they can't see. Cycling within the
       three buttons keeps that from happening. */
    useEffect(() => {
        function onKeyDown(event) {
            if (event.key === 'Escape') {
                event.preventDefault()
                onClose()
                return
            }
            /* Left alone when stepping is off, rather than swallowed:
               preventDefault on a key this viewer has no use for would
               take it away from the browser too. */
            if (canPrev && event.key === 'ArrowLeft') {
                event.preventDefault()
                onPrev()
                return
            }
            if (canNext && event.key === 'ArrowRight') {
                event.preventDefault()
                onNext()
                return
            }
            if (event.key !== 'Tab') return

            const focusable = dialogRef.current?.querySelectorAll('button')
            if (!focusable || focusable.length === 0) return

            const first = focusable[0]
            const last = focusable[focusable.length - 1]

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault()
                last.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault()
                first.focus()
            }
        }

        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [onClose, onPrev, onNext, canPrev, canNext])

    /* ── Focus ────────────────────────────────────────────────────
       Remember whichever thumbnail was clicked, move focus into the
       dialog, and hand it back on close — otherwise focus falls to the
       top of the document and a keyboard user loses their place in a
       gallery that might be fifty photos long. */
    useEffect(() => {
        const opener = document.activeElement
        closeRef.current?.focus()
        return () => {
            if (opener instanceof HTMLElement) opener.focus()
        }
    }, [])

    /* ── Scroll lock ──────────────────────────────────────────────
       Without this the page scrolls behind the overlay. Hiding the
       scrollbar reclaims its width, which would shift the whole layout
       left as the lightbox opens, so the same width is paid back as
       padding. */
    useEffect(() => {
        const { body, documentElement } = document
        const scrollbar = window.innerWidth - documentElement.clientWidth
        const prevOverflow = body.style.overflow
        const prevPadding = body.style.paddingRight

        body.style.overflow = 'hidden'
        if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`

        return () => {
            body.style.overflow = prevOverflow
            body.style.paddingRight = prevPadding
        }
    }, [])

    /* Fetch the neighbours so stepping through feels instant instead of
       flashing empty while a multi-megabyte photo downloads. Skipped
       entirely when there's no stepping — downloading two photos nobody
       can reach from here is pure waste on a phone connection. */
    useEffect(() => {
        if (!canStep) return
        /* Only what's actually reachable: at a stopped end the photo the
           other side of the wrap can't be got to from here, so fetching
           it would be the same waste as fetching for a dead-end viewer. */
        const around = [
            canNext ? photos[(index + 1) % photos.length] : null,
            canPrev ? photos[(index - 1 + photos.length) % photos.length] : null,
        ]
        for (const neighbour of around) {
            if (!neighbour) continue
            const img = new Image()
            img.src = neighbour.src
        }
    }, [photos, index, canStep, canPrev, canNext])

    if (!photo) return null

    /* ── Why this is a portal ─────────────────────────────────────
       A full-screen overlay belongs to the VIEWPORT, not to whichever
       corner of the page happened to render it — and position: fixed
       alone doesn't guarantee that. Any ancestor with a transform (or a
       filter, or a container-type) becomes the containing block for
       fixed descendants AND opens a new stacking context, and both
       halves of that break this dialog:

         - inset: 0 then covers that ancestor's box instead of the
           screen, so the backdrop stops short of the edges.
         - z-index: 100 is measured inside that ancestor's context, so
           it can't rise above anything painted over the ancestor
           itself — the navbar's z-index: 5 wins, whatever number is
           written here. No z-index can escape a stacking context.

       Which is exactly what happened on My Last Name Is Yours: that
       page centres itself with a translateX (see --mlniy-x), so the
       navbar stayed fully visible and clickable on top of the viewer,
       while the gallery — no transform anywhere above it — looked fine.

       Rendering into <body> puts the dialog outside every one of those
       ancestors, so it behaves the same wherever it's used and can't be
       broken by a page adding a transform later.

       React events still bubble along the React tree rather than the
       DOM, so a portal is NOT a way out of a parent's onKeyDown — see
       the note in Carousel.jsx about keeping this a sibling of the
       carousel region. */
    return createPortal(
        <div
            className="lightbox"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${label} — photo ${index + 1} of ${photos.length}`}
            /* Clicking the backdrop closes; clicking the photo itself
               must not, so the image stops the event going up. A swipe
               that began on the backdrop ends there too and would fire
               a click of its own — hence the guard. */
            onClick={() => { if (!swiped.current) onClose() }}
            /* On the dialog rather than on the photo, so the gesture can
               start anywhere on the screen. A wide photo leaves most of
               the viewport empty, and a swipe that only works if it
               begins on the picture would feel broken in exactly the
               place there is most room to swipe. */
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
        >
            <button
                type="button"
                className="lightbox-close"
                onClick={onClose}
                ref={closeRef}
                aria-label="Close"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M5 5L19 19M19 5L5 19" />
                </svg>
            </button>

            {canStep && (
                <button
                    type="button"
                    className="lightbox-nav lightbox-prev"
                    onClick={(event) => { event.stopPropagation(); if (canPrev) onPrev() }}
                    aria-label="Previous photo"
                    aria-disabled={!canPrev}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M15 4L7 12l8 8" />
                    </svg>
                </button>
            )}

            <img
                className={`lightbox-photo${settling ? ' lightbox-photo-settling' : ''}`}
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt={`${label} ${index + 1}`}
                onClick={(event) => event.stopPropagation()}
                /* Inline because it is a live value, not a state the
                   stylesheet could name — it changes with every
                   pointermove. Whether it animates is the class above;
                   undefined at rest so the element carries no transform
                   at all rather than an identity one. */
                style={drag ? { transform: `translateX(${drag}px)` } : undefined}
                /* The browser's own drag would pick the photo up as a
                   file halfway through a swipe on a stylus. */
                draggable="false"
            />

            {canStep && (
                <button
                    type="button"
                    className="lightbox-nav lightbox-next"
                    onClick={(event) => { event.stopPropagation(); if (canNext) onNext() }}
                    aria-label="Next photo"
                    aria-disabled={!canNext}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M9 4l8 8-8 8" />
                    </svg>
                </button>
            )}
        </div>,
        document.body,
    )
}

export default Lightbox
