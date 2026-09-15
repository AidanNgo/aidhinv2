/* Rendered inside PageLayout (see App.jsx), which supplies the navbar. */
import Carousel from '../../components/Carousel/Carousel.jsx'
import { myLastNameIsYours } from '../../photos/galleries.js'
import './MyLastNameIsYours.css'

function MyLastNameIsYours(){
    return(
        <div className="mlniy">
            {/* ── The stage ──────────────────────────────────
                Exactly one screen tall, and the reason the statement below
                is a sibling of this rather than a third child of .mlniy:
                the height in MyLastNameIsYours.css is what stops a photo
                being cut off by the bottom of the window, and any text
                sharing that box would be taking the picture's height away
                from it. So the screen belongs to the photo, and the words
                begin under it. */}
            <div className="mlniy-stage">
                {/* One heading, not two: the date range belongs to the title
                    rather than standing on its own, so a screen reader should
                    read it as a single line. The span is only there to put it
                    on its own row. */}
                <h1 className="mlniy-title">
                    MY LAST NAME IS YOURS (2024 - )
                    {/* <span className="mlniy-dates">(2024 -)</span> */}
                </h1>

                {/* Photos come from src/photos/mylastnameisyours/, ordered by
                    filename - so renaming to 01.jpg, 02.jpg is what sets the
                    sequence, and nothing here needs editing.

                    `label` isn't shown; it names the carousel for screen
                    readers and supplies each photo's alt text. */}
                <Carousel photos={myLastNameIsYours} label="My Last Name Is Yours" />
            </div>

            {/* ── The statement ───────────────────────────────
                Set the way the manuscript sets it: a dated line, five
                paragraphs each separated by one blank line, then the turn
                and — after a long silence — the closing line in bold. The
                only things carrying weight are that bold, the italic on
                "simple", and the size of the gap before the last line; the
                CSS names all three so they can be tuned without touching
                the words.

                A <section> rather than a bare div, with a heading it can
                be named by — this is a second landmark on the page, and
                the carousel above it has an accessible name of its own.
                The heading is visually the date line, which is what the
                manuscript uses to open. */}
            <section className="mlniy-text" aria-labelledby="mlniy-text-date">
                <h2 className="mlniy-text-date" id="mlniy-text-date">2026 ~</h2>

                <p>
                    Lately, I have become scared of being needed. With the end
                    of college fastly approaching, the reality of what is
                    expected of me grows heavier: graduate, then obtain a
                    high-paying, full-time job, then climb the corporate
                    ladder, and then shower my family with riches. What a{' '}
                    <i>simple</i> plan. But at times, even the faintest thought
                    of everyone counting on me feels burdensome.
                </p>

                <p>
                    With each return to Houston, I find myself rediscovering
                    the shrine of my great grandparents&mdash;tucked away into
                    a dusty corner of the house. It stands as a silent witness
                    and reminds Grandpa of the legacy and death he inherits.
                </p>

                <p>
                    To me, Grandpa has always been a man of oldness and
                    delicate strength. And as my gaze meets his younger eyes in
                    the black-and-white family portrait taken decades ago, I
                    simply see a boy; the eldest son; the oldest brother. He was
                    around my age at that time of the photography, and I wonder
                    if he felt the things I feel right now. Or perhaps he still
                    does.
                </p>

                <p>
                    This sense and weight to provide, or rather this
                    understanding that you are needed, is no unique emotion to
                    just Grandpa or me. Every family member carries this
                    sentiment. From my uncle, to my older brother, to my
                    10-year-old cousin, who plays with a fake kitchen, to make
                    fake food, and hands it to me to fake eat. Because,
                    somehow, he already understands what it means to give. Or
                    to Katelyn, my younger sister, who has essentially raised
                    the three boyish cousins on her own, as their parents are
                    too occupied with work. And to my mother, who sits in her
                    bedroom office for more than 8 hours a day, staring at her
                    computer screen just to keep the family alive.
                </p>

                <p>
                    Being needed never goes one way. As much as my siblings and
                    I rely on our parents, they absolutely need us
                    too&mdash;no matter how strong an act Mom or Dad might put
                    on. This weight of being needed is scary, and it can feel
                    so tempting to just run away from it all. But these
                    unspoken expectations, passed down through generations,
                    have become the underlying, emotional current connecting me
                    and my family. For what is not explicitly said is
                    acknowledged and felt.
                </p>

                {/* Flush at the margin, not tabbed in — the manuscript
                    sets this line and the one below it that way. */}
                <p className="mlniy-text-turn">One thing remains forever:</p>

                {/* The gap above this line is the point of it — see
                    --mlniy-text-pause. Centred, which is the one place
                    this departs from the manuscript's ranged-left
                    setting. */}
                <p className="mlniy-text-close">
                    I cannot escape the love I have for my family.
                </p>
            </section>
        </div>
    )
}

export default MyLastNameIsYours
