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
      ['SPACE', '“Next stop: an icy space rock. Ready to fly?” Travel.'],
    ],
  },
];

const PAGE2: { heading: string; rows: Row[] }[] = [
  {
    heading: 'Comet · Space cloud · Galaxy · Camera — placeholders in this build',
    rows: [
      ['SPACE', 'Each placeholder scene → its photo (labelled placeholder) → travel on. Full activities arrive in Task C.'],
      ['M', 'Mission menu: pick any destination (arrows + Space, or click).'],
    ],
  },
  {
    heading: 'Back to school',
    rows: [['SPACE', '“Let’s fly back home to school.” Rocket lands beside the school. “We found the Moon, a comet, a space cloud and a galaxy. Which was your favorite?” “You are official Space Explorers!” Holds.']],
  },
  {
    heading: 'Recovery keys',
    rows: [
      ['B', 'Blackout on/off — returns to the exact same moment.'],
      ['S / A', 'All sound on/off · music on/off.'],
      ['R', 'Reset this activity (clears craters).'],
      ['← / →', 'Back / skip one beat. P = photo (P again returns).'],
      ['F', 'Fullscreen (Esc exits). H and N show keys/notes — visible to the class.'],
    ],
  },
];

export function CueSheet({ printOnly = false }: { printOnly?: boolean }) {
  return (
    <div className={`cue-sheet ${printOnly ? 'print-only' : 'on-screen'}`} aria-hidden={printOnly}>
      <section className="cs-page">
        <div className="cs-head">
          <strong>MKA JUNIOR K BLUE SPACE EXPLORERS · PRESENTER CUE SHEET</strong>
          <span>Draft for the Moon vertical slice · teacher laptop + projector · press each key once, on the cue</span>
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
          Moon tip: Space repeats the throw; use P or → to leave. No real throwing. Telescope secured; never aimed at the Sun. Assisting
          teacher: wait for the presenter’s cue, press the named key once, never advance on your own.
        </p>
      </section>
      <section className="cs-page">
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
          20-minute route: 3 min telescope (assisted find), ~3 min each destination, finale and questions. Skip extras with →; keep all four
          real-photo reveals. If the app fails, use the static photo backup folder (01 Moon, 02 comet, 03 nebula, 04 galaxy). DRAFT —
          reconcile with the final build. No automatic chapter progression.
        </p>
      </section>
    </div>
  );
}
