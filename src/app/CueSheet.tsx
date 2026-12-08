/**
 * Print-ready presenter cue sheet (draft for the Moon vertical slice).
 * Cues and keys side by side, large type. Mirrors docs/presenter-guide.md.
 */
type Row = [key: string, cue: string];

const PAGE1: { heading: string; rows: Row[] }[] = [
  {
    heading: '0–5 min · Our school, our rocket, the telescope',
    rows: [
      ['—', '“Look — it’s our school! And there’s a rocket ship right outside. Want to come on a space adventure?”'],
      ['B … B', 'Show the lens: “It catches light from far away.” Show the camera: “It takes the picture.” B again returns to the school.'],
      ['SPACE · 1 2 3', 'Robot helper: “What should my name be?” Class votes — 1, 2 or 3 (BEEP · ZIGGY · COSMO, set on setup). SPACE: mission — find 5 hidden things!'],
      ['SPACE ×4 + SPACE', '“Count with me!” THREE! · TWO! · robot: “BANANA?!” (they shout “ONE!”) · ONE! · SPACE: “BLAST OFF!”'],
      ['SPACE', '“Where is the Moon? Point!” — circle glides to the Moon, chime. (Or move the circle with the trackpad.)'],
      ['SPACE', '“Make a telescope with your hands!” — zoom to the Moon. “Can you see all those circles?”'],
      ['SPACE ×5', 'My Moon photo: “What do you notice?” (rings on craters — “CRATERS!”) · “Tycho — splash lines” · “Copernicus” · “Dark seas — no water, just old flat rock” · “What do you think made them?” (take guesses)'],
      ['SPACE', '“Let’s find out!” Into the crater activity.'],
    ],
  },
  {
    heading: '5–10 min · Crater Makers',
    rows: [
      ['—', '“Space rocks made them! Our MISSION: one crater of EVERY size!” (ticks on the rock picker, “0 of 5 sizes”)'],
      ['SPACE ×5', '“Three, two, one, THROW!” each time. Space alone goes tiny → giant; or 1–5 lets a child pick (only new sizes earn a tick).'],
      ['—', '5th size lands: “MISSION COMPLETE! Bigger rock → BIGGER crater!” Then SPACE moves on. Bonus: 1–5 + SPACE throws once more. R restarts.'],
      ['P or →', '“Let’s find real craters! A big one? A little one?” Real Moon photo.'],
      ['SPACE', '“Next stop: our very own star — the Sun!” Travel.'],
    ],
  },
  {
    heading: 'The Sun · Safe Sun Watching',
    rows: [
      ['—', '“The Sun is our star. It is SO bright. NEVER look at the Sun! Cover your eyes!”'],
      ['SPACE', '“Astronomers use a special Sun filter. Filter on!” Glare goes; calm orange Sun.'],
      ['SPACE ×5', '“See the dark dots? Sunspots! Let’s count.” One… two… three… four… five! (ring + number each press)'],
      ['SPACE ×2', '“Sunspots are cooler spots — still SUPER hot! Like the shade under a tree on a sunny day.” · “Where is our Earth? That tiny dot — smaller than sunspot one!”'],
      ['SPACE', 'Real Sun photo: “My telescope + a special filter. Can we count the sunspots?”'],
      ['SPACE ×4', 'One trip around the Sun: “Winter (now!)… spring… summer… fall!” One whole year — happy birthday, Earth!'],
      ['1–9', '“How many times have YOU gone around the Sun?” Press their age; count the laps as candles light. Space: “Next stop: an icy space rock!”'],
    ],
  },
];

const PAGE2: { heading: string; rows: Row[] }[] = [
  {
    heading: 'Comet · parts, tail game, my photo',
    rows: [
      ['— · SPACE ×2', '“NUCLEUS: a giant dirty snowball — hug yourself!” · closer: “the COMA, a fuzzy head” · “Why GREEN? A carbon gas glows in sunlight, like a glow stick!” · “It grew TAILS — they point AWAY from the Sun!”'],
      ['SPACE ×3', 'Where does a comet go? AROUND the Sun in a long loop · slow + frozen far away, ZOOM + tails near the Sun · one trip: Earth 1 year · Halley 76 years · ZTF ~50,000 years.'],
      ['1 2 3 / SPACE', 'Tail game ×3: “Which way will the tail point?” Press a child’s arrow (wrong: “Try again!”) or SPACE shows. SPACE: next comet. Round 3: flying away — the tail is out in front!'],
      ['SPACE ×4', 'My comet photo (Comet ZTF): green head = coma · very faint tail · dots are far stars · “Next: a big cloud in space.”'],
    ],
  },
  {
    heading: 'Nebula · what is it, how a star is born, the Rosette',
    rows: [
      ['— · SPACE ×4', '“NEBULA — say it: NEB-yuh-luh!” · a CLOUD in space · GIANT (Sun + planets < a dot) · stars inside light it up, like a flashlight in fog · nurseries + leftovers of a star that went BOOM'],
      ['SPACE ×4', 'How is a star born? Big cloud (arms wide) · gravity pulls it into a ball (squish a snowball) · squeezed = HOT (rub hands) · it SHINES — a star is born! (sped up)'],
      ['SPACE ×5', 'My Rosette: baby stars — twinkle! · BLOW! · dark lumps: new stars may grow · little rose · “Many nebulae are named after animals and plants! Let’s guess!”'],
    ],
  },
  {
    heading: 'Cloud names (4 clouds)',
    rows: [
      ['SPACE · 1 2 3', '“What do you see?” → three cards; a child’s guess (wrong: tried on the cloud, “Try again!”). SPACE: answer flies on + name. Horsehead · Jellyfish “wiggle!” · Eagle “wings!” · Christmas Tree. SPACE: next.'],
    ],
  },
  {
    heading: 'Galaxy · MORE STARS!, our town, Andromeda',
    rows: [
      ['SPACE ×9', 'ONE star (“shout MORE STARS!”) · 10 · 100 · 1,000 “too many to count!” · zoom out: a jumbled cloud · STIR! · STIR FASTER! · STIR EVEN FASTER! — “A GALAXY!” · ARMS that spin (ribbon toy) — “where does our Sun live? Point!” · ring: our Sun, out in an arm of the Milky Way'],
      ['SPACE ×4', 'Pretend: Earth = our HOUSE · Sun + planets = our STREET · our galaxy = our whole TOWN (every light a star) · Andromeda = another town far away — just a fuzzy glow.'],
      ['SPACE ×6', 'My Andromeda photo: hidden black hole · blue arms: baby stars · dark dust · two neighbor galaxies · bright dots = stars in OUR galaxy. SPACE: camera.'],
    ],
  },
  {
    heading: 'Space Camera · why the telescope moves, find what’s hiding',
    rows: [
      ['— · SPACE ×3', '“How did I take these pictures? With a TELESCOPE! But the Earth is spinning” — like a merry-go-round — the stars slide (sped up!)” · no motor: streaky picture · motor ON follows the stars: sharp.'],
      ['TAP / SPACE ×4', '“Pick a DARK spot!” (child taps, or SPACE) · ONE picture: something’s hiding! (~30 s: “Twinkle, Twinkle”) · more pictures, ALL night · “Let’s pretend to sleep! Shhh…” (5 s, chime) “Good morning!” · ALL together — the Orion Nebula! (8–10 hours: “as long as you sleep at night!”) “When I pointed my camera at a dark-looking spot…”'],
      ['SPACE ×2', '“I take lots of long pictures and bring out the colours.” · “Let’s fly back home to school.”'],
    ],
  },
  {
    heading: 'Back to school',
    rows: [
      ['SPACE ×5', 'Fuel the rocket: Moon STOMP! · Sun RUB HANDS! · Comet WHOOSH! · Cloud TWINKLE! · Galaxy STIR!'],
      ['SPACE ×6', 'Countdown: 5… 4… 3… 2… 1… BLAST OFF! Lands at school: “Welcome home!” SPACE: photo collage — “Which was your favorite?”'],
      ['SPACE ×2', 'OFFICIAL Space Explorer certificate (class name, 5 pictures, robot’s signature, today’s date) · “3, 2, 1… STAMP!” — gold seal. “Congratulations!” Holds.'],
    ],
  },
];

export function CueSheet({ printOnly = false }: { printOnly?: boolean }) {
  return (
    <div className={`cue-sheet ${printOnly ? 'print-only' : 'on-screen'}`} aria-hidden={printOnly}>
      <section className="cs-page dense">
        <div className="cs-head">
          <strong>MKA JUNIOR K BLUE SPACE EXPLORERS · CUE SHEET</strong>
          <span>Complete route · teacher laptop + projector · press each key once, on the cue · nothing moves on by itself</span>
        </div>
        {PAGE1.map((g) => (
          <div key={g.heading} className="cs-group">
            <h3>{g.heading}</h3>
            {g.rows.map(([k, cue], i) => (
              <div key={i} className="cs-row">
                <div className="cs-key">{k}</div>
                <div className="cs-cue">{cue}</div>
              </div>
            ))}
          </div>
        ))}
        <p className="cs-foot">
          Moon: Space repeats the throw; P or → leaves. No real throwing; telescope never aimed at the Sun. Helper: press the named key once, on cue only.
          <br />
          20 min: Moon tiny + giant only; skip extras with →; M jumps. App fails? Backup photo folder (01 Moon … 05 galaxy).
          <br />
          Keys: B blackout · S sound · A music · R replay · ← → back / skip · P photo · M menu · F fullscreen · H, N help.
        </p>

      </section>
      <section className="cs-page dense">
        {PAGE2.map((g) => (
          <div key={g.heading} className="cs-group">
            <h3>{g.heading}</h3>
            {g.rows.map(([k, cue], i) => (
              <div key={i} className="cs-row">
                <div className="cs-key">{k}</div>
                <div className="cs-cue">{cue}</div>
              </div>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}
