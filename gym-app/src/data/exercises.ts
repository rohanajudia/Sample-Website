import type { Exercise, Gear, Joint, Muscle } from '../types';

// id | name | muscle | C compound or I isolation | kind | gear | joints it can irritate | cues | common mistake
// joints: s shoulder, e elbow or wrist, b lower back, k knee, h hip
const RAW = `bench|Barbell bench press|Chest|C|Free weight|bar|s|Pin your shoulder blades back and down, feet flat. Lower to mid-chest with elbows about 45–70° from your ribs. Press up and slightly back.|Bouncing the bar off your chest. Use a spotter or safety pins.
dbbench|Neutral-grip dumbbell bench press|Chest|C|Free weight|db||Palms face each other. Lower until your upper arms are level with the bench. Press without clashing the bells.|Letting the elbows drop far below the bench.
mpress|Machine chest press|Chest|C|Machine|mac||Set the handles level with mid-chest. Keep your back on the pad. Press smoothly and return over 2 seconds.|Seat too low, so your shoulders shrug.
incdb|Incline dumbbell press|Chest|C|Free weight|db|s|Set the bench to 20–30°. Lower to the outside of your upper chest. Press up over your shoulders.|Bench too steep, which turns it into a shoulder press.
incsmith|Incline Smith machine press|Chest|C|Machine|mac|s|Bench at 20–30°, bar path to the upper chest. Pause lightly, then press.|Flaring the elbows straight out to the sides.
floor|Dumbbell floor press|Chest|C|Free weight|db||Lie on the floor with knees bent. Lower until your upper arms touch softly. Pause, then press.|Dropping the elbows onto the floor.
pushup|Push-up|Chest|C|Bodyweight|bw|e|Hands just wider than your shoulders. Squeeze your glutes so your body stays in one line. Chest goes to a fist above the floor.|Hips sagging or half reps.
incpush|Incline push-up|Chest|C|Bodyweight|bw||Hands on a bench or a fixed bar with straight wrists. Keep one line from head to heel. Lower the surface as you get stronger.|Leading with your chin instead of your chest.
cfly|Cable fly|Chest|I|Cable machine|cab|s|Soft bend in the elbows. Open until you feel a chest stretch. Hug the hands together in front of you.|Turning it into a press by bending the elbows.
pecdeck|Pec deck|Chest|I|Machine|mac|s|Seat set so your elbows are at chest height. Open only as far as is comfortable. Squeeze for 1 second.|Letting the stack yank your arms back.
squeeze|Dumbbell squeeze press|Chest|I|Free weight|db||Press two dumbbells together over your chest. Keep squeezing them inward through the whole rep.|Losing the inward squeeze.
latdb|Dumbbell lateral raise|Side delts|I|Free weight|db||Arms slightly in front of your body. Raise to shoulder height, leading with the elbows. Lower over 2 seconds.|Swinging or shrugging the weight up.
latcab|Cable lateral raise|Side delts|I|Cable machine|cab||Stand side-on with the cable at hand height. Sweep out to shoulder height. Control the return.|Leaning away and using momentum.
latmac|Lateral raise machine|Side delts|I|Machine|mac||Line your shoulder joints up with the pivots. Push out through the elbows.|Shrugging at the top.
pushdown|Rope triceps pushdown|Triceps|I|Cable machine|cab||Pin your elbows to your sides. Straighten fully and part the rope. Return until forearms pass level.|Elbows drifting forward.
skull|Dumbbell skull crusher|Triceps|I|Free weight|db|e|Upper arms tilted slightly back. Bend only at the elbows, lowering beside your ears.|Letting the elbows flare wide.
kick|Dumbbell kickback|Triceps|I|Free weight|db||Support one hand on a bench. Hold your upper arm level with your torso. Straighten the elbow and pause.|Swinging the upper arm.
ohcab|Overhead cable triceps extension|Triceps|I|Cable machine|cab|se|Face away from the cable, ribs down. Stretch behind your head, then straighten fully.|Arching the lower back.
ohdb|Overhead dumbbell extension|Triceps|I|Free weight|db|se|Hold one dumbbell in both hands. Lower behind your head, elbows pointing up. Extend smoothly.|Using a weight you can't lower slowly.
ccrunch|Cable crunch|Abs|I|Cable machine|cab|b|Kneel with your hips still. Curl your ribs toward your pelvis. Exhale at the bottom.|Bending at the hips instead of the spine.
macrunch|Ab crunch machine|Abs|I|Machine|mac|b|Curl your ribs toward your hips. Pause, then return slowly.|Pulling with the arms.
rcrunch|Reverse crunch|Abs|I|Bodyweight|bw||Lie down with knees bent. Curl your hips off the floor. Lower slowly without arching.|Swinging the legs for momentum.
pullup|Pull-up|Back|C|Bodyweight|pub|s|Start from a full hang, then pull your shoulder blades down. Drive your elbows to your ribs until your chin clears the bar.|Kipping or cutting the bottom short.
pulldown|Lat pulldown|Back|C|Cable machine|cab||Thighs locked under the pad, chest tall. Pull to your upper chest. Let your arms straighten fully.|Leaning far back or pulling behind the neck.
asspull|Assisted pull-up machine|Back|C|Machine|mac|s|Choose help that lets you hit the reps. Pull your elbows down to your ribs. Log the assistance as a note, not as load.|Stopping short of a full stretch.
onearm|One-arm dumbbell row|Back|C|Free weight|db||One hand and knee on a bench, back flat. Row the dumbbell toward your hip. Stretch at the bottom.|Twisting your torso to lift.
cabrow|Seated cable row|Back|C|Cable machine|cab||Sit tall with a soft knee bend. Pull to your navel and squeeze your shoulder blades. Reach forward under control.|Rocking back and forth.
macrow|Chest-supported machine row|Back|C|Machine|mac||Chest stays on the pad. Pull the elbows back past your ribs. Pause for 1 second.|Lifting your chest off the pad.
csrow|Chest-supported dumbbell row|Back|C|Free weight|db||Lie face down on a 30–45° bench. Row to your lower ribs. Lower to a full stretch.|Shrugging toward your ears.
npulldown|Neutral-grip lat pulldown|Back|C|Cable machine|cab||Palms face each other. Drive the elbows down in front of you. Stretch fully at the top.|Turning it into a row by leaning back.
sapd|Straight-arm pulldown|Back|I|Cable machine|cab||Hinge slightly with arms nearly straight. Sweep the bar to your thighs. Feel the lats stretch on the way up.|Bending the elbows.
pullover|Dumbbell pullover|Back|I|Free weight|db|s|Lie along a bench with ribs down. Lower behind your head to a comfortable stretch. Pull back over your chest.|Arching to get more range.
macpull|Pullover machine|Back|I|Machine|mac|s|Line your shoulders up with the pivot. Push down through the elbows.|Rushing the stretch.
revpec|Reverse pec deck|Rear delts|I|Machine|mac||Chest on the pad, handles at shoulder height. Sweep wide and out. Pause.|Squeezing with the upper traps.
facepull|Cable face pull|Rear delts|I|Cable machine|cab||Rope at upper-chest to face height. Pull toward your forehead with elbows high. Finish with thumbs behind you.|Too much weight, so you lean back.
rearraise|Chest-supported rear delt raise|Rear delts|I|Free weight|db||Face down on an incline bench. Raise out wide with soft elbows. Lower slowly.|Rowing the weight instead of sweeping it out.
ezcurl|EZ-bar curl|Biceps|I|Free weight|bar|e|Elbows by your sides. Curl without moving the upper arms. Lower over 2–3 seconds.|Swinging the hips.
dbcurl|Dumbbell curl|Biceps|I|Free weight|db||Start with palms in and turn them up as you curl. Lower all the way.|Half reps at the bottom.
cabcurl|Cable curl|Biceps|I|Cable machine|cab||Stand a step back from the stack. Curl with still elbows. Keep tension at the bottom.|Letting the elbows travel forward.
hammer|Hammer curl|Biceps|I|Free weight|db||Palms face each other throughout. Curl to shoulder height. Lower with control.|Swinging the dumbbells.
ropeham|Rope hammer curl|Biceps|I|Cable machine|cab||Grip the rope with thumbs up. Curl and hold for a moment.|Leaning back.
cross|Cross-body hammer curl|Biceps|I|Free weight|db||Curl toward the opposite shoulder, one arm at a time, thumb up.|Rolling the shoulder forward.
incurl|Incline dumbbell curl|Biceps|I|Free weight|db|s|Bench at 50–60°, arms hanging behind your body. Curl without the elbows moving forward.|Going too heavy and losing the stretch.
preacher|Preacher curl machine|Biceps|I|Machine|mac||Armpits snug to the pad. Lower until your arms are almost straight. Curl smoothly.|Dropping into the bottom position.
conc|Concentration curl|Biceps|I|Free weight|db||Elbow against your inner thigh. Curl to your shoulder and squeeze.|Pushing with the leg.
squat|Barbell back squat|Quads|C|Free weight|bar|kbhs|Brace as if about to be punched. Sit down between your hips with knees tracking over toes. Drive up through your whole foot.|Knees caving in, or losing your brace. Set the safety pins.
hack|Hack squat machine|Quads|C|Machine|leg|kb|Back flat on the pad. Lower as deep as you can with heels down. Push through mid-foot.|Hips peeling off the pad.
legpress|Leg press|Quads|C|Machine|leg||Feet shoulder width on the plate. Lower until just before your hips curl up. Press without locking hard.|Going so deep that your lower back rounds.
goblet|Goblet squat to a box|Quads|C|Free weight|db||Hold a dumbbell at your chest. Sit back to a box at a pain-free height. Stand tall.|Collapsing onto the box.
stepup|Low step-up|Quads|C|Free weight|db||Use a step below knee height. Drive through the front heel. Lower slowly.|Pushing off with the back foot.
legext|Leg extension|Quads|I|Machine|mac|k|Line your knee up with the pivot. Straighten fully and pause. Lower over 2–3 seconds.|Kicking the weight up.
cyclist|Heel-raised goblet squat|Quads|C|Free weight|db|k|Heels on small plates, dumbbell at your chest. Stay upright and let the knees travel forward.|Rushing the lowering phase.
wallsit|Wall sit|Quads|I|Bodyweight|bw||Back flat on the wall. Slide to a pain-free depth and hold. Breathe steadily.|Resting your hands on your thighs.
securl|Seated leg curl|Hamstrings|I|Machine|mac||Thigh pad snug, knee in line with the pivot. Curl fully. Return over 3 seconds.|Lifting your hips off the seat.
lycurl|Lying leg curl|Hamstrings|I|Machine|mac||Hips pressed into the pad. Curl toward your glutes. Lower slowly.|Arching the lower back.
slider|Sliding leg curl|Hamstrings|I|Bodyweight|bw||Lie on your back with heels on sliders or a towel. Lift your hips, slide out slowly, then pull back.|Letting the hips drop.
ballcurl|Swiss ball leg curl|Hamstrings|I|Bodyweight|bw||Heels on the ball, hips high. Pull the ball in, then roll out slowly.|Hips sinking as you curl.
rdl|Barbell Romanian deadlift|Hamstrings|C|Free weight|bar|b|Soft knees, bar against your thighs. Push your hips back until your hamstrings stretch. Stand by driving the hips forward.|Rounding the back to reach lower.
dbrdl|Dumbbell Romanian deadlift|Hamstrings|C|Free weight|db|b|Dumbbells slide down your thighs. Hips go back, spine stays long. Stop at the stretch.|Turning it into a squat.
cabpull|Cable pull-through|Hamstrings|C|Cable machine|cab||Face away with the rope between your legs. Push your hips back, then squeeze your glutes to stand.|Pulling with the arms.
longbridge|Long-lever glute bridge|Hamstrings|C|Bodyweight|bw||On your back with heels further from your hips than usual. Lift and hold for 2 seconds.|Arching instead of squeezing the glutes.
thrust|Barbell hip thrust|Glutes|C|Free weight|bar||Upper back on a bench, bar padded across your hips. Chin tucked, shins vertical at the top. Squeeze for 1 second.|Overarching the lower back at the top.
macthrust|Hip thrust machine|Glutes|C|Machine|mac||Belt or pad snug across your hips. Drive up until your torso is level. Control the way down.|Pushing through your toes.
slbridge|Single-leg glute bridge|Glutes|C|Bodyweight|bw||One foot planted, other knee held in. Lift until your hips are level.|Letting one hip drop.
lunge|Walking dumbbell lunge|Glutes|C|Free weight|db|kh|Take a long step and lower the back knee toward the floor. Push through the front heel. Reps are per leg.|Steps too short, so the knee takes the load.
bss|Bulgarian split squat|Glutes|C|Free weight|db|kh|Back foot on a bench. Lean slightly forward and lower straight down. Reps are per leg.|Balancing on the back foot.
stcalf|Standing calf raise|Calves|I|Machine|mac||Drop the heels for a full stretch and pause. Rise onto your big toe and squeeze.|Bouncing at the bottom.
lpcalf|Leg press calf raise|Calves|I|Machine|leg||Balls of your feet on the lower edge, knees soft. Stretch, then press.|Unlocking the safeties without need.
slcalf|Single-leg calf raise|Calves|I|Bodyweight|bw||Ball of one foot on a step, hold something for balance. Full stretch, full rise. Reps are per leg.|Rushing the reps.
secalf|Seated calf raise|Calves|I|Machine|mac||Pad just above the knees. Pause in the stretch, then rise high.|Short, bouncing reps.
dbseat|Seated dumbbell calf raise|Calves|I|Free weight|db||Dumbbells on your knees, toes on a plate. Slow stretch, high squeeze.|Lifting the weight with your arms.
dbohp|Seated dumbbell shoulder press|Front delts|C|Free weight|db|s|Bench one notch back from upright. Start at ear height, elbows slightly forward. Press overhead with ribs down.|Arching into an incline press.
macohp|Machine shoulder press|Front delts|C|Machine|mac|s|Handles start at about ear height. Press without shrugging. Lower over 2 seconds.|Seat too low, forcing the shoulders back.
landmine|Half-kneeling landmine press|Front delts|C|Free weight|bar||Kneel on the side you press with. Press up and forward, reaching at the top.|Leaning sideways.
kneelpress|Half-kneeling cable press|Front delts|C|Cable machine|cab||Cable low behind you, press up and forward. Squeeze the glute of the kneeling leg.|Twisting toward the stack.
hkr|Hanging knee raise|Abs|C|Bodyweight|pub|s|Hang still. Curl your pelvis up as the knees rise. Lower slowly.|Swinging.
capt|Captain's chair knee raise|Abs|C|Bodyweight|mac||Forearms on the pads, shoulders down. Curl your hips up toward your ribs.|Only lifting the thighs.
pallof|Pallof press|Core|I|Cable machine|cab||Stand side-on to a chest-height cable. Press straight out and don't let it turn you. Reps are per side.|Standing too close to feel any pull.
deadbug|Dead bug|Core|I|Bodyweight|bw||Lower back pressed to the floor. Extend the opposite arm and leg slowly. Reps are per side.|Letting the back arch.
sideplank|Side plank|Core|I|Bodyweight|bw|s|Elbow under your shoulder, hips high, body in one line. Hold each side.|Letting the hips sag.`;

const HOLDS = ['wallsit', 'sideplank'];

export const LIBRARY: Record<string, Exercise> = Object.fromEntries(
  RAW.split('\n').map((line) => {
    const [id, name, muscle, type, kind, gear, joints, cue, avoid] = line.split('|');
    const exercise: Exercise = {
      id,
      name,
      muscle: muscle as Muscle,
      compound: type === 'C',
      kind,
      gear: gear as Gear,
      joints: [...joints] as Joint[],
      cue,
      avoid,
      hold: HOLDS.includes(id),
      bodyweight: kind === 'Bodyweight',
    };
    return [id, exercise];
  }),
);
