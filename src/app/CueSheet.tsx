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
      ['SPACE', '“Let’s climb aboard. Hands up! Three, two, one, blast off!” — rocket lifts off past the school into the sky.'],
      ['SPACE', '“Where is the Moon? Point!” — circle glides to the Moon, chime. (Or move the circle with the trackpad.)'],
      ['SPACE', '“Make a telescope with your hands!” — zoom to the Moon. “Can you see all those circles?”'],
      ['SPACE', 'Into the crater activity (no travel).'],
    ],
  },
  {
    heading: '5–10 min · Crater Makers',
    rows: [
      ['1', '“Let’s try a tiny space rock.” Tiny rock appears and waits.'],
      ['SPACE', '“Pick up your pretend rock. Three, two, one, THROW!” Press on THROW. Gentle seated throw.'],
      ['5', '“What about a GIANT rock?” Giant rock appears; first crater stays.'],
      ['SPACE', '“This one’s heavy! Three, two, one, THROW!” Compare: tiny crater, giant crater.'],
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
      ['SPACE', '“Next stop: an icy space rock that the Sun warms up!”'],
    ],
  },
  {
    heading: 'Comet · Grow a Tail',
    rows: [
      ['—', '“A comet is a lump of ice and dust. Hug yourself like a cold little snowball!”'],
      ['SPACE ×2', '“Let’s go closer to the warm Sun.” · “Look, it’s growing a tail! Stretch your hands out like a tail.”'],
      ['SPACE', '“The Sun warms the comet and some gas and dust escape. Can you find its tail?” Photo.'],
      ['SPACE', '“Next stop: a great big cloud in space.”'],
    ],
  },
];

const PAGE2: { heading: string; rows: Row[] }[] = [
  {
    heading: 'Space cloud · Make a Baby Star',
    rows: [
      ['—', '“Space has enormous clouds of gas and tiny bits of dust. Show me a big cloud with your arms.”'],
      ['SPACE ×2', '“Bring your hands a little closer…” · “Closer… squeeze into a little ball.”'],
      ['SPACE', '“Open your hands. A new STAR!” (soft bloom + chime)'],
      ['SPACE', '“It takes a very, very long time — we pretended to speed it up. What colors can you see?” Photo.'],
      ['SPACE', '“Some clouds are named after what they look like. Let’s guess!” → cloud-names game.'],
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
      ['—', '“Here’s one star. Our Sun is a star. Do you want more?”'],
      ['SPACE ×3', '“MORE!” · “Even more?” · “MORE STARS!”'],
      ['SPACE', '“So many we can’t count them. Let’s zoom out!” → spiral galaxy.'],
      ['SPACE', '“A galaxy is a huge family of stars. We live in the Milky Way. This is another galaxy I photographed.”'],
      ['SPACE', '“Let’s see how my camera makes a picture.”'],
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
      ['SPACE ×5', '“We found the Moon… the Sun… a comet… a space cloud… and a galaxy!” Icons pop in.'],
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
        <p className="cs-foot">
          Moon tip: Space repeats the throw; use P or → to leave. No real throwing. Telescope secured; never aimed at the Sun. Assisting teacher: wait for the presenter’s cue, press the named key once, never advance on your own.
          <br />
          20-minute route: assisted find; Moon tiny + giant only; Space through each activity; skip extras with →; keep all five photo reveals; M jumps if behind.
          If the app fails, use the static photo backup folder (01 Moon, 02 Sun, 03 comet, 04 nebula, 05 galaxy).
        </p>
      </section>
    </div>
  );
}
