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
      ['SPACE ×3 + SPACE', '“Count with me!” THREE! · TWO! · ONE! (one press each, big number + rumble) · SPACE: “BLAST OFF!” — rocket lifts off.'],
      ['SPACE', '“Where is the Moon? Point!” — circle glides to the Moon, chime. (Or move the circle with the trackpad.)'],
      ['SPACE', '“Make a telescope with your hands!” — zoom to the Moon. “Can you see all those circles?”'],
      ['SPACE ×4', 'Labels on my Moon photo: “Tycho — see the splash lines?” · “Copernicus” · “Dark seas — no water, just old flat rock” · “What do you think made all these holes?” (take guesses)'],
      ['SPACE', '“Let’s find out!” Into the crater activity.'],
    ],
  },
  {
    heading: '5–10 min · Crater Makers',
    rows: [
      ['1 · SPACE', '“Space rocks made them! Let’s try a tiny one.” “Pick up your pretend rock. Three, two, one, THROW!” Press on THROW.'],
      ['5 · SPACE', '“What about a GIANT rock? Three, two, one, THROW!” Compare: tiny crater, giant crater.'],
      ['1–5 + SPACE', 'Turns (stretch as long as you like): “Who wants to pick the next rock? Tiny, small, medium, big or GIANT?” Press their number, everyone throws.'],
      ['—', '“How many craters now? Let’s count!” (counter top-right). “Can we fill the whole Moon?” Space never leaves the Moon.'],
      ['R', 'Optional: “Let’s give the Moon a fresh face” — clears craters for another round.'],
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
      ['SPACE', '“Where is our Earth? That tiny dot! Earth is smaller than sunspot number one.”'],
      ['SPACE', 'Real Sun photo: “My telescope + a special filter. Can we count the sunspots?”'],
      ['SPACE ×4', 'One trip around the Sun: “Winter (now!)… spring… summer… fall!” One whole year — happy birthday, Earth!'],
      ['1–9', '“How many times have YOU gone around the Sun?” Press their age; count the laps as candles light. Space: “Next stop: an icy space rock!”'],
    ],
  },
];

const PAGE2: { heading: string; rows: Row[] }[] = [
  {
    heading: 'Comet · Grow a Tail',
    rows: [
      ['—', '“A comet is a lump of ice and dust. Hug yourself like a cold little snowball!”'],
      ['SPACE ×2', '“Let’s go closer to the warm Sun.” · “Look, it’s growing a tail! Stretch your hands out like a tail.”'],
      ['SPACE', '“The Sun warms it; gas and dust escape. Find its tail?” Photo. SPACE: “Next: a big cloud in space.”'],
    ],
  },
  {
    heading: 'Space cloud · Make a Baby Star',
    rows: [
      ['—', '“Space has enormous clouds of gas and tiny bits of dust. Show me a big cloud with your arms.”'],
      ['SPACE ×3', '“Bring your hands closer…” · “Squeeze into a little ball.” · “Open your hands. A new STAR!” (soft bloom + chime)'],
      ['SPACE + ×4', 'My Rosette: “A REAL cloud where stars are born!” · “Find the baby stars — twinkle!” · “Their light pushes the gas away — BLOW!” · “Dark lumps: new stars may grow” · “Rosette = little rose.” SPACE: names game.'],
    ],
  },
  {
    heading: 'Cloud names · What is it named after? (4 clouds)',
    rows: [
      ['SPACE', '“What do you see?” → three picture cards. 1 2 3 = a child’s guess (wrong: tried on the cloud, “Try again!”).'],
      ['SPACE', 'Answer flies onto the cloud + name (a right guess does this too). Horsehead: dark dust · Jellyfish: “wiggle!”, a star went BOOM · Eagle: “spread your wings!” · Christmas Tree: young stars are the lights.'],
      ['SPACE', 'Next cloud. After the last: “Let’s find a whole family of stars!”'],
    ],
  },
  {
    heading: 'Galaxy · MORE STARS!',
    rows: [
      ['SPACE ×3', '“Here’s one star — our Sun is a star. Want more?” “MORE!” · “Even more?” · “MORE STARS!”'],
      ['SPACE', '“So many we can’t count them. Let’s zoom out!” → a round cloud of stars.'],
      ['SPACE ×3', '“Gravity makes it spin. Stir with your hands — STIR!” Each stir winds the spiral arms in. “We made a galaxy!”'],
      ['SPACE ×5', 'My Andromeda photo: black hole hides in the middle (can’t see it) · blue arms: baby stars + nebulae · dark dust · two little neighbor galaxies · bright dots = stars in OUR galaxy. SPACE: camera.'],
    ],
  },
  {
    heading: 'Space Camera · Collect the Light',
    rows: [
      ['SPACE ×3', 'On “One”: “Let’s count to five!” Bar fills 5 s, click. If labelled pretend: “We’re pretending to collect light.” → / P = finished photo.'],
      ['SPACE', '“My real camera takes much longer…” then “Let’s fly back home to school.”'],
    ],
  },
  {
    heading: 'Back to school',
    rows: [
      ['SPACE ×5', 'Fuel the rocket: Moon STOMP! · Sun RUB HANDS! · Comet WHOOSH! · Cloud TWINKLE! · Galaxy SPIN!'],
      ['SPACE ×5', 'Countdown together: 5… 4… 3… 2… 1… then SPACE: BLAST OFF! Rocket lands at school (8 s): “Welcome home!”'],
      ['SPACE', 'Photo collage. “Which was your favorite?” Two questions. “You are official Space Explorers!” Holds.'],
    ],
  },
  {
    heading: 'Recovery keys',
    rows: [
      ['B S A · R', 'Blackout (same moment) · all sound · music only · replay activity.'],
      ['← → P M F', 'Back / skip · photo (again returns) · mission menu · fullscreen. H, N show on screen.'],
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
