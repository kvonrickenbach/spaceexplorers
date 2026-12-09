import type { CalloutSetId } from '../content/callouts';
import type { ChapterId } from '../content/content';

export type SceneKind =
  | 'welcome'
  | 'search'
  | 'zoom'
  | 'moon'
  | 'photo'
  | 'callouts'
  | 'sun'
  | 'year'
  | 'comet'
  | 'tails'
  | 'nebula'
  | 'nebulaWhat'
  | 'shapes'
  | 'galaxy'
  | 'town'
  | 'camera'
  | 'mount'
  | 'orbit'
  | 'certificate'
  | 'finale'
  | 'collage';

export interface BeatNotes {
  say: string;
  key: string;
  response: string;
}

export interface Beat {
  /** Stable script ID from 01-show-script.md (W01, T01, M02 …). */
  id: string;
  chapter: ChapterId;
  scene: SceneKind;
  /** Ambient music plays on this beat (fades out on photo/speech holds). */
  music: boolean;
  /** Arrive via the shared star-travel transition when advancing forward. */
  travelIn?: boolean;
  /** Arrive via the rocket lift-off from the school (first leg only). */
  launchIn?: boolean;
  /** Photo shown on this beat (photo scenes and the telescope zoom). */
  photoId?: string;
  /** Short title that briefly appears on arrival. */
  title?: string;
  /** What Space does here, for notes/help. */
  primaryLabel: string;
  notes: BeatNotes;
  placeholder?: boolean;
  /** Callout set shown on a 'callouts' beat (press-by-press labels on a real photo). */
  callouts?: CalloutSetId;
  /** Optional extra photo: skipped automatically when its file is not supplied. */
  optional?: boolean;
}

/**
 * The linear default route.
 * Notes text is the presenter cue from the show script (setup/recovery overlay only).
 */
export const BEATS: Beat[] = [
  {
    id: 'W01',
    chapter: 'welcome',
    scene: 'welcome',
    music: true,
    title: 'MKA Junior K Blue Space Explorers',
    primaryLabel: 'Countdown 3 → 2 → 1 (one press each), then Space = blast off (rocket lifts off from school, then the telescope search)',
    notes: {
      say: '“Hi! I take pictures of things in space. Look — it’s our school! And there’s a rocket ship right outside. Want to come on a space adventure with me?” Show the real lens and camera (press B for a calm dark screen while you do). Then (Space) the robot helper pops up: “Our robot needs a name! Who likes BEEP? ZIGGY? COSMO?” — class votes, press 1, 2 or 3 (or nothing: BEEP). (Space) “Our mission: find 5 hidden things in space, then fly home!” (Space) “Count down with me!” (Space) “THREE!” (Space) “TWO!” (Space) the robot says “BANANA?!” — let them shout “NO! ONE!” (Space) “ONE!” (Space) “BLAST OFF!”',
      key: 'B / B for the telescope demo · Space = robot · 1 2 3 = robot name vote · Space = mission · Space ×4 = 3, 2, BANANA, 1 · Space = blast off · R = start again',
      response: 'Robot appears beside the rocket with a speech bubble and three name cards (the picked card glows; names are set on the setup screen). Mission screen: five “?” tiles. Each countdown press: a big 3 / 2 / 1 pops up, the rocket engine glows and rumbles a bit more, puffs on the pad; “BANANA?!” is a silly squeak with the robot pulling a face. Then the rocket lifts off past the school into the night sky (~3.4 s), and the telescope search waits.',
    },
  },
  {
    id: 'T01',
    chapter: 'welcome',
    scene: 'search',
    music: true,
    launchIn: true,
    primaryLabel: 'Assisted find (reticle glides to the Moon)',
    notes: {
      say: '“The Moon is hiding in the sky. Can you point to it?” If no response: “Let’s look over here.”',
      key: 'Trackpad moves the circle · or Space = assisted find',
      response: 'Circle finds the Moon, glows and chimes once. Then Space zooms.',
    },
  },
  {
    id: 'T02',
    chapter: 'welcome',
    scene: 'zoom',
    music: false,
    photoId: 'moon-hero',
    primaryLabel: 'Look closer: crater names',
    notes: {
      say: '“Make a little telescope with your hands. Let’s see it up close!” Then: “Can you see all those circles? I took this picture!”',
      key: 'Space (zoom happens on arrival) · Space again = crater names',
      response: '1.5–2 s zoom to the Moon picture, then hold.',
    },
  },
  {
    id: 'M02',
    chapter: 'moon',
    scene: 'callouts',
    callouts: 'moon',
    music: false,
    primaryLabel: 'Notice the circles → Tycho → Copernicus → seas → “what made these?” (5 steps), then the crater game',
    notes: {
      say: '“Look closely at the Moon. What do you notice?” (Space) Gold circles appear on lots of craters, big and little. Take a few answers: “Circles! Holes! Lots of them! These are called CRATERS.” (Space) “This big one with splash lines all around it is called Tycho.” (Space) — “This one is Copernicus.” (Space) — “The dark patches are called seas, but there’s no water — just old, flat rock.” (Space) — “So… what do you think made all these holes?” (Space) Take a few guesses, then: “Let’s find out!” (Space)',
      key: 'Space ×5 for the callouts · Space = crater game · R = clear the labels',
      response: 'First press: rings on eight craters (no names). Then each press draws a gold ring (and splash lines for Tycho and Copernicus) with a label beside the photo. Last step: a big bouncing “?” with the question. Labels stay up until you move on.',
    },
  },
  {
    id: 'M01',
    chapter: 'moon',
    scene: 'moon',
    music: true,
    title: 'The Moon',
    primaryLabel: 'THROW the selected rock — mission: one crater of every size (then Space moves on)',
    notes: {
      say: '“Space rocks made them! Our MISSION: make one crater of EVERY size — tiny, small, medium, big and GIANT!” — “Pick up your pretend rock. Three, two, one, THROW!” (Space) — “Who wants to pick the next rock?” (1–5, then Space) — after the fifth size: “MISSION COMPLETE! Which crater is the biggest? Bigger rock, BIGGER crater!” The robot (by its class name) gives the mission in a speech bubble; a tiny rock makes a little squeak — enjoy the giggle.',
      key: '1–5 choose rock (tiny → giant) · Space on THROW · after the mission Space = real photo (1–5 first for a bonus throw) · R = restart the mission',
      response: 'Rock flies ~0.8 s, dusty thump, crater stays and the rock gets a green tick (“N of 5 sizes”). ~1.5 s later the next missing size is ready. Fifth size: chime, “MISSION COMPLETE!” and “Bigger rock → BIGGER crater!”.',
    },
  },
  {
    id: 'M06',
    chapter: 'moon',
    scene: 'photo',
    music: false,
    photoId: 'moon-hero',
    primaryLabel: 'Fly to the Sun',
    notes: {
      say: '“Space rocks really did hit the Moon and leave holes. Can you point to a big crater? A little one?” Then: “Next stop: our very own star — the Sun! Ready to fly?”',
      key: 'Space on “fly” · P returns to the craters',
      response: 'Full real photo holds until you press.',
    },
  },
  {
    id: 'S01',
    chapter: 'sun',
    scene: 'sun',
    music: true,
    travelIn: true,
    title: 'The Sun',
    primaryLabel: 'Filter on → count 5 sunspots → Earth (7 steps), then the Sun photo',
    notes: {
      say: '“The Sun is a star — our star! It is SO bright. Rule number one: NEVER look at the Sun. Cover your eyes!” — “Astronomers use a special Sun filter. Filter on!” (Space) — “Now it is safe on our screen. See the dark dots? Sunspots! Let’s count.” (Space ×5: “One… two… three… four… five!”) — “Where is our Earth? That tiny dot! The Sun is SO big that our whole Earth is smaller than sunspot number one!” (Space) — then Space for my real Sun photo.',
      key: 'Space ×8 for the activity (filter, 5 sunspots, cooler spots, Earth) · Space = photo · R = filter off, start again',
      response: 'Stage 0: very bright Sun with soft glare (no flashing). Filter slides over in ~1.6 s and holds. Each count: a ring and a big number pop on the next sunspot. Last step: a tiny true-scale Earth just below the biggest spot (number 1), with a magnified Earth labelled “Earth”.',
    },
  },
  {
    id: 'S05',
    chapter: 'sun',
    scene: 'photo',
    music: false,
    photoId: 'sun-hero',
    primaryLabel: 'Fly to the comet',
    notes: {
      say: '“Here is the real Sun. I took this picture with my telescope and a special Sun filter. Can we count the sunspots on my photo?” Then: “Now let’s go for a ride around the Sun!”',
      key: 'Space = one trip around the Sun · P returns to the Sun activity',
      response: 'Full real photo holds until you press.',
    },
  },
  {
    id: 'S07',
    chapter: 'sun',
    scene: 'year',
    music: true,
    title: 'One trip around the Sun',
    primaryLabel: 'Earth goes a quarter of the way round (4 times: winter, spring, summer, fall); then 1–9 = a child’s age; Space = fly to the comet',
    notes: {
      say: '“Our Earth is always moving around the Sun. Let’s go for a ride!” (Space) “Right now it’s winter — snow!” (Space) “Spring — flowers!” (Space) “Summer — hot and sunny!” (Space) “Fall — leaves! … and we’re back to winter. We went all the way around. One trip around the Sun takes one whole YEAR. Happy birthday, Earth!” Then: “How old are you? Every birthday, you have been around the Sun one more time! How many times have YOU gone around the Sun?” Press the number the children shout (4, 5…) and count the laps together. Optional: one child is the Sun in the middle, everyone walks one circle. Then: “The Sun warms things in space. Next stop: an icy space rock!”',
      key: 'Space ×4 for the seasons · 1–9 = trips (a child’s age) · Space = fly to the comet · R = start the year again',
      response: 'Earth travels a quarter of a plain circle per press (1.5 s), a season picture pops up beside that stretch. After fall (back to the start): a birthday cake with one candle, “One trip around the Sun = 1 year”. A number: Earth zooms round that many times (1 s each), a candle lights and the count goes up each lap; ends “5 trips — you are 5!”. Seasons are shown for where we live (northern half of Earth); the circle is deliberately plain — seasons come from Earth’s tilt, not from being nearer the Sun.',
    },
  },
  {
    id: 'C01',
    chapter: 'comet',
    scene: 'comet',
    music: true,
    travelIn: true,
    title: 'A Comet',
    primaryLabel: 'Parts of a comet: nucleus → coma → why green → tails (3 steps), then where comets go',
    notes: {
      say: '“This is a comet! The middle is called the NUCLEUS — a giant dirty snowball made of ice, dust and rock. Hug yourself like a cold little snowball!” — “Let’s fly it closer to the warm Sun.” (Space) — “The Sun melts some of the ice into gas, and it makes a fuzzy head called the COMA. Make a big fuzzy head with your hands!” — “Why is it GREEN? There’s a gas in it with carbon, and sunlight makes it glow green — like a glow stick!” (Space) — “Closer still…” (Space) “It grew TAILS! A curvy dust tail, and a gas tail that always points away from the Sun. Stretch your arms out like a tail!”',
      key: 'Space ×3 for the parts · Space = where comets go (the loop) · R = back to cold and far',
      response: 'Stage 0: bare icy nucleus far from the Sun, “NUCLEUS” label. Each press adds a part with a label (earlier labels stay, dimmed): the comet glides closer and a green coma blooms (1.5 s) · sparkles + “Why GREEN?” (1.2 s) · closest point, dust tail and gas tail grow (1.7 s) with two labels.',
    },
  },
  {
    id: 'C03',
    chapter: 'comet',
    scene: 'orbit',
    music: false,
    primaryLabel: 'Round and round → how long is one trip',
    notes: {
      say: '“Does a comet stay near the Sun? No! Comets go AROUND the Sun, in a long, stretched loop. Far away it’s frozen, with no tail.” (Space) “Watch it go… slow and frozen far away… then ZOOM, close to the Sun, it grows its tails… and off it goes again. Round and round! Trace the loop in the air with your finger!” (Space) “How long is one trip? Earth takes one year — one birthday! Halley’s Comet takes about 76 years — as old as a grandparent! And the comet in my photo, Comet ZTF, takes about 50,000 years!” (Space)',
      key: 'Space ×2 · Space = tail game · R = start again',
      response: 'Dashed oval loop with the Sun near one end and Earth on a small circle. The comet goes round, slow far out and fast near the Sun, tails growing near the Sun and always pointing away. Last: three trip lengths.',
    },
  },
  {
    id: 'C02',
    chapter: 'comet',
    scene: 'tails',
    music: true,
    title: 'Where does the tail go?',
    primaryLabel: '3 rounds: arrow 1 or 2 (toward or away from the Sun) → tail grows; then the comet photo',
    notes: {
      say: '“Let’s play a game! Does the comet’s tail point TOWARD the Sun, or AWAY from the Sun? Point!” (press a child’s number, or Space to show) — “AWAY from the Sun!” (Space: next comet). Same question three times, comet in a different place each time — the answer is always AWAY.',
      key: '1 2 = a guess (wrong: the arrow wiggles, “Try again!”, dims) · Space = show the answer / next comet · R = first comet again · → = skip to the photo',
      response: 'Each round: Sun in the middle, the comet, two numbered arrows — one toward the Sun, one away. Heading “TOWARD the Sun, or AWAY?”. Right guess or Space: the right arrow glows gold and the tail grows straight away from the Sun (1.7 s), “AWAY from the Sun!”. Wrong guess: the arrow shakes, “Try again!”, then dims (1.3 s; keys wait).',
    },
  },
  {
    id: 'C04',
    chapter: 'comet',
    scene: 'callouts',
    callouts: 'comet',
    music: false,
    photoId: 'comet-hero',
    primaryLabel: 'Green coma → faint tail → stars behind (3 steps), then fly to the space cloud',
    notes: {
      say: '“Here’s a real comet I photographed! Its name is Comet ZTF.” — “See its glowing GREEN head? That’s the coma!” (Space) — “Can you find its tail? It’s very faint — just a little fuzzy smudge.” (Space) — “All these dots are stars, far, far behind the comet.” (Space) Then: “Next stop: a great big cloud in space.” (Space)',
      key: 'Space ×3 for the labels · Space = fly on · R = clear the labels · P returns to the comet',
      response: 'Your comet photo with a gold ring on the green coma, a dotted line along the faint tail, rings on two stars; one label per press beside the photo.',
    },
  },
  {
    id: 'N06',
    chapter: 'nebula',
    scene: 'nebulaWhat',
    music: true,
    travelIn: true,
    title: 'What is a nebula?',
    primaryLabel: 'Nebula = cloud → GIANT → why it glows → two kinds (4 steps), then how a star is born',
    notes: {
      say: '“Space clouds have a special name: NEBULA! Say it with me: NEB-yuh-luh!” — “A nebula is a giant CLOUD in space, made of gas and dust — like the clouds in our sky, but in space.” (Space) — “And it is GIANT! Our Sun and all its planets would be smaller than this tiny dot.” (Space) — “Why does it glow? Hot stars inside light it up — like a flashlight in fog!” (Space) — “Some nebulas are star nurseries where new stars are born. Some are leftovers from a big star that went BOOM!” (Space) — “Let’s see how a star is born!” (Space)',
      key: 'Space ×4 for the explainer · Space = how a star is born · R = back to the word',
      response: 'Stage 0: the word NEBULA over a soft colourful cloud. Then: a sky cloud “=” the nebula (1.3 s) · the nebula grows huge with a tiny ringed dot (1.7 s) · the cloud goes dark, three stars switch on inside and it glows (2.2 s) · nursery with twinkling baby stars on the left and a BOOM shell on the right (1.5 s).',
    },
  },
  {
    id: 'N01',
    chapter: 'nebula',
    scene: 'nebula',
    music: true,
    title: 'How is a star born?',
    primaryLabel: 'Gravity pulls → squeeze, hot → a star is born (3 steps), then the Rosette photo',
    notes: {
      say: '“How is a star born? It starts in a nebula — a big cloud of gas and dust. Show me a big cloud with your arms!” (Space) “Gravity is the pull that makes things fall down. In space it pulls the gas and dust together into a ball — bring your hands closer, like squishing a big snowball!” (Space) “Squeeze tighter… the smaller the ball, the hotter its middle gets! Rub your hands — warm!” (Space) “So hot it starts to SHINE! Open your hands — a star is born! Born means a brand-new star turns on.” “Really this takes a very, very long time — millions of years. We sped it up!” Then: “Want to see a REAL star nursery?” (Space)',
      key: 'Space ×3 for the activity · Space = Rosette photo · R = spread the cloud again',
      response: 'A heading and a label at the bottom explain each step. The middle of the cloud gathers (~1 s), then a warm dense clump; the third press blooms a soft new star (~1.8 s, chime). The outer cloud stays.',
    },
  },
  {
    id: 'N05',
    chapter: 'nebula',
    scene: 'callouts',
    callouts: 'rosette',
    music: false,
    photoId: 'nebula-hero',
    primaryLabel: 'Baby stars → BLOW → dark lumps → little rose (4 steps), then the cloud-names game',
    notes: {
      say: '“Here’s a REAL space cloud where stars are being born. I took this picture! It’s called the Rosette.” — “Can you find the baby stars in the middle? Twinkle your fingers!” (Space) — “Baby stars shine SO hard that their light pushes the gas away. Everybody take a big breath and BLOW!” (Space on “blow”) — “That’s how the hole in the middle got there!” — “See these dark lumps? New stars might grow inside them.” (Space) — “Rosette means little rose. Does it look like a flower?” (Space) Then: “Rosette is named after a flower. Many nebulae are named after animals and plants! Let’s play a guessing game!” (Space)',
      key: 'Space ×4 for the callouts · Space = cloud-names game · R = clear the labels · P returns to the cloud',
      response: 'Step 1: the middle stars sparkle. Step 2 (~2.8 s): “BLOW!”, puffs ripple out to the edge of the dark hole and a dashed ring stays. Step 3: gold rings on three dark lumps. Step 4: pink petal outline around the cloud. Labels sit beside the photo.',
    },
  },
  {
    id: 'N07',
    chapter: 'nebula',
    scene: 'shapes',
    music: true,
    title: 'What is it named after?',
    primaryLabel: 'Photo → 3 choices → answer, for each cloud; then fly to the galaxy',
    notes: {
      say: '“Many nebulae are named after animals and plants! Look at this one — guess what it is called! What do you see?” (Space) — “Is it named after a … a … or a …? Point to your guess!” (press 1, 2 or 3 for a child’s guess, or Space to show the answer) — then read the answer line. Next Space: the next cloud.',
      key: 'Space = choices / answer / next cloud · 1 2 3 = a guess (wrong: tried on the cloud, “Try again!”) · R = back to the first cloud · → = skip to the galaxy',
      response: 'Each cloud: full photo; Space slides up three picture cards; the right picture flies onto the cloud, becomes a glowing outline, and the name appears. A wrong guess: that picture flies onto the cloud as a gold outline, “Try again!”, and flies back. On the first cloud the robot guesses “Is it a… CHICKEN?” — let the class shout “NO!”. Horsehead: “The dark horse is thick dust blocking the glowing gas behind it.” Jellyfish: “Wiggle like a jellyfish! A giant star went BOOM long ago.” Eagle: “Spread your wings! The tall towers are the Pillars of Creation.” Christmas Tree: “Young stars are the lights; the pointy tip is the Cone.”',
    },
  },
  {
    id: 'G01',
    chapter: 'galaxy',
    scene: 'galaxy',
    music: true,
    travelIn: true,
    title: 'More Stars!',
    primaryLabel: 'MORE stars ×3 → zoom out → STIR ×3 into a spiral → ARMS (ribbon toy) → where our Sun lives (9 steps), then the town picture',
    notes: {
      say: '“Here is ONE star. Our Sun is a star! Want more? Everybody shout: MORE STARS!” (Space) “Louder!” (Space) “Even LOUDER!” (Space) “Whoa — too many to count! Let’s fly way, way back…” (Space) “A giant cloud of stars, all jumbled up. Let’s stir it — make circles with your finger! STIR!” (Space) “STIR FASTER!” (Space) “STIR EVEN FASTER!” (Space) “A GALAXY! A giant family of stars, all spinning together.” (Space) “Galaxies have ARMS that spin around — like a ribbon toy! Still, the ribbons flop down; spin it and they swirl out behind. Where does our Sun live? Point!” (Space) “This is like OUR galaxy, the Milky Way. Our Sun lives HERE — out in an arm, not in the middle!” Then Space for the town picture.',
      key: 'Space ×9 for the activity · Space = our-town picture · R = back to one star',
      response: 'Big gold heading on every step: ONE star → 10 → 100 → 1,000 (counts up) → “Whoa! A giant cloud of stars!” → STIR!/STIR FASTER!/STIR EVEN FASTER! (~1.9 s each, swirl arrows) → “A GALAXY!” → “Galaxies have ARMS that spin around!” (ARM labels + ribbon-toy card) → “Our galaxy: the MILKY WAY!” (ring on our Sun). A chip at the bottom says what to shout or do. Counts and the Sun spot are pretend, not real.',
    },
  },
  {
    id: 'G05',
    chapter: 'galaxy',
    scene: 'town',
    music: true,
    title: 'A galaxy is like a town',
    primaryLabel: 'House → street → town → a far-away town’s glow (3 steps), then the Andromeda photo',
    notes: {
      say: '“How big is a galaxy? Let’s pretend! Earth is like our HOUSE.” — “The Sun and its planets are like our STREET.” (Space) — “And our whole galaxy, the Milky Way, is like our whole TOWN — so many houses! Every light is like a star.” (Space) — “Have you ever seen the lights of another town far away at night? It just looks like a fuzzy glow. Andromeda is ANOTHER town of stars, far, far away!” (Space) — “Let’s look at that fuzzy glow up close. I took a picture of it!” (Space)',
      key: 'Space ×3 for the zoom-outs · Space = Andromeda photo · R = back to our house',
      response: 'Night-time side view. Stage 0: our house, close up, gold ring and a little Earth. Each press zooms out (1.8–2.6 s) and adds a row to the list top-left: street (gold bracket) · whole town, windows twinkle (bracket) · pans across dark hills to another town’s soft oval glow on the horizon, with a line to it. Small note bottom-right: “A pretend picture — real space is MUCH bigger”.',
    },
  },
  {
    id: 'G06',
    chapter: 'galaxy',
    scene: 'callouts',
    callouts: 'andromeda',
    music: false,
    photoId: 'galaxy-hero',
    primaryLabel: 'Black hole → arms → dust → little galaxies → our stars (5 steps), then next',
    notes: {
      say: '“A galaxy is a huge family of stars. We live in one called the Milky Way. This is a different galaxy — Andromeda. I took this picture!” — “Right in the middle hides a GIANT black hole. We can’t see it — it’s too dark and too small from here.” (Space) — “The blue parts of the arms have baby stars and space clouds — nebulae, like the ones we just saw!” (Space) — “The dark lines are dust.” (Space) — “And look: two little galaxies are its neighbors!” (Space) — “These bright dots are stars in OUR galaxy, much closer to us — like looking through a window with raindrops on it.” (Space)',
      key: 'Space ×5 for the callouts · Space = next · R = clear the labels · P returns to the stars',
      response: 'Step 1: a dashed ring and a cartoon black hole in the bright middle (it is drawn, not in the photo — the label says so). Steps 2–5: gold rings / a dotted dust line with labels beside the photo.',
    },
  },
  {
    id: 'G07',
    chapter: 'galaxy',
    scene: 'photo',
    music: false,
    photoId: 'galaxy-extra',
    optional: true,
    primaryLabel: 'Go to the space camera',
    notes: {
      say: '“Do these two galaxies look the same?” Then: “Let’s see how my camera makes a picture.”',
      key: 'Space · skipped automatically if no extra photo',
      response: 'Optional photo holds.',
    },
  },
  {
    id: 'E00',
    chapter: 'camera',
    scene: 'mount',
    music: false,
    travelIn: true,
    title: 'Space Camera',
    primaryLabel: 'Next: no motor → motor ON → why a long picture',
    notes: {
      say: '“How did I take all these pictures? With a TELESCOPE! But… the Earth is spinning! Like a merry-go-round! So the stars slowly slide across the sky — this is super sped up, really it takes all night.” (Space) “If my telescope stands still… uh-oh, the stars slide away and my picture is all streaky!” (Space) “So my telescope has a motor. It turns slowly to follow the stars — now the picture is sharp!”',
      key: 'Space ×2 · Space = camera game · R = start again',
      response: 'Sky turns about a point above the screen. No motor: target leaves the dashed circle, camera picture shows streaks. Motor ON: telescope follows, gear spins, picture shows sharp dots.',
    },
  },
  {
    id: 'E01',
    chapter: 'camera',
    scene: 'camera',
    music: false,
    title: 'Space Camera',
    primaryLabel: 'Point the camera (tap the sky or Space), then add pictures',
    notes: {
      say: '“Let’s find a spot in the sky that looks DARK and empty. Who wants to pick?” (child taps a dark spot, or Space) “Here’s ONE picture — something is hiding there! One picture takes about 30 seconds — that’s as long as singing “Twinkle, Twinkle, Little Star”!” (Space) “Let’s add more and more pictures… the camera works ALL NIGHT. Let’s pretend to sleep!” (Space) “Shhh… close your eyes…” (about 5 s of night; a soft morning chime) “Good morning! Wake up!” (Space) “ALL the pictures together — WOW! The Orion Nebula! That took 8 to 10 hours — as long as you sleep at night!” Honest note: the real photo is the Orion Nebula wherever they tap; say “When I pointed my camera at a dark-looking spot, this is what came out.”',
      key: 'Tap a dark spot (or Space) · Space ×3 more (the 3rd step is the 5-second pretend sleep) · R = start again',
      response: 'Frame flies from the tapped spot to the middle with the real single picture; the middle step is labelled an illustration; the finished photo last, credited “Photo by our presenter”. A pile of picture cards grows on the left. Sleep step: night sky, the Moon crosses, the robot snores “Zzz…”, dawn glows, a soft chime, “Good morning!”.',
    },
  },
  {
    id: 'E04',
    chapter: 'camera',
    scene: 'photo',
    music: false,
    photoId: 'exposure-final',
    primaryLabel: 'Fly home to school',
    notes: {
      say: '“My real camera takes much longer. I put pictures together and work on them to make the details easier to see.” Then: “Let’s fly back home to school.”',
      key: 'Space on “fly back home”',
      response: 'Finished photo holds, unchanged.',
    },
  },
  {
    id: 'F01',
    chapter: 'finale',
    scene: 'finale',
    music: true,
    travelIn: true,
    primaryLabel: 'Fuel the rocket (5 places) → countdown 5…1 → blast off and land at school, then the photo collage',
    notes: {
      say: '(The robot says “We found all 5! Let’s power up the rocket and fly home!”) “Time to fly home! Our rocket needs power — from everything we saw! Moon power: STOMP your feet like rocks landing!” (Space) “Sun power: rub your hands, warm!” (Space) “Comet power: WHOOSH!” (Space) “Space cloud power: twinkle your fingers like new stars!” (Space) “Galaxy power: STIR your hands round and round!” (Space) “Full power! Count with me: five (Space), four (Space), three (Space), two (Space), one (Space)…” (Space) “BLAST OFF!” — watch the rocket land — “Welcome home, Space Explorers!” Then Space for all our pictures.',
      key: 'Space ×5 fuel · Space ×5 countdown · Space = blast off and landing (8 s) · Space = photo collage · R = start the power-up again',
      response: 'Space: the rocket idles beside five fuel cells (Moon, Sun, Comet, Space Cloud, Galaxy). Each press fills the next cell, lights its picture and pops its action word (STOMP! RUB HANDS! WHOOSH! TWINKLE! STIR!). Then big countdown numbers 5–1 while the rocket rumbles. Then BLAST OFF!: the rocket lifts away, the scene becomes the school at night, the rocket comes down onto its pad with smoke puffs, and “Welcome home, Space Explorers!” appears. Reduced motion: a calm dissolve to the rocket parked at school.',
    },
  },
  {
    id: 'F02',
    chapter: 'finale',
    scene: 'collage',
    music: true,
    title: 'Which one is your favorite?',
    primaryLabel: 'Space = the official certificate',
    notes: {
      say: 'All ten pictures, each with its name. “Which one is your favorite?” Take a few answers — point at each picture as it’s named. Then: “You did SO well — you’ve earned something special!” (Space)',
      key: 'Space = certificate',
      response: 'All five real photos together, uncropped.',
    },
  },
  {
    id: 'F03',
    chapter: 'finale',
    scene: 'certificate',
    music: true,
    title: 'Official Space Explorers!',
    primaryLabel: 'Stamp the seal, then hold (end of show)',
    notes: {
      say: '“This is our OFFICIAL Space Explorer certificate! It says: MKA Junior K Blue are OFFICIAL SPACE EXPLORERS! Look — the Moon, the Sun, a comet, a nebula and a galaxy. It needs the gold seal. Count with me: three, two, one… STAMP!” (Space) “Congratulations, Space Explorers!” — applause.',
      key: 'Space = stamp the seal · then nothing (end of show) · R = take the seal off again',
      response: 'A cream certificate with a gold border: “★ OFFICIAL ★ Space Explorer Certificate — This certifies that MKA Junior K Blue are OFFICIAL SPACE EXPLORERS!”, the five discovery pictures, the robot’s name signed as “Robot Helper”, and “December 9, 2026” as “Mission Date”. A dashed “STAMP!” circle pulses until Space: a gold rocket seal thumps down with a chime and a burst of stars. Then it stays on screen.',
    },
  },
];

export const CHAPTER_ORDER: ChapterId[] = ['welcome', 'moon', 'sun', 'comet', 'nebula', 'galaxy', 'camera', 'finale'];

export const CHAPTER_LABEL: Record<ChapterId, string> = {
  welcome: 'School',
  moon: 'Moon',
  sun: 'Sun',
  comet: 'Comet',
  nebula: 'Space Cloud',
  galaxy: 'Galaxy',
  camera: 'Camera',
  finale: 'Back to School',
};

export function firstBeatOf(chapter: ChapterId): number {
  return BEATS.findIndex((b) => b.chapter === chapter);
}

export function heroPhotoBeatOf(chapter: ChapterId): number {
  const plain = BEATS.findIndex((b) => b.chapter === chapter && b.scene === 'photo' && !b.optional);
  return plain >= 0 ? plain : BEATS.findIndex((b) => b.chapter === chapter && b.scene === 'callouts');
}
