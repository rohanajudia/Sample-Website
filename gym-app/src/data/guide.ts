export type GuideTopic = [title: string, points: string[]];

export const guide = (bodyWeight: number | null): GuideTopic[] => {
  const protein = bodyWeight
    ? `Aim for about ${Math.round(bodyWeight * 1.6)}–${Math.round(bodyWeight * 2.2)} g of protein a day at your body weight, across 3–5 meals.`
    : 'Aim for about 1.6–2.2 g of protein per kg of body weight a day. Add your weight under You for a number.';
  return [
    ['Add reps, then weight',['Every lift has a rep range, such as 6–8. Keep the weight and add reps until every set reaches the top number with good form.','Then add about 2.5 kg to upper-body compounds, 5 kg to leg compounds and the smallest step on isolation lifts. Your reps will drop back to the bottom of the range. Repeat.','If the jump is too big for a small lift, add 1–2 reps above the range first.']],
    ['When to increase resistance',['All sets hit the top of the range.','You had at least 1 clean rep left on the last set.','Your form and range matched the first set, with no joint pain.','Miss any of these and you stay at the same weight. The app checks reps, effort and reported pain for you.']],
    ['Track every session',['Log weight, reps and reps left in you straight after each set.','Judge a lift over 3–4 weeks, not one day.','Film one set of a big lift every couple of weeks and compare your form.']],
    ['Run it in 8-week blocks',['Weeks 1–2: learn the weights, stopping well short of failure.','Weeks 3–5: push a little closer.','Weeks 6–7: hardest weeks. Never grind reps on squats, hinges or barbell presses.','Week 8: deload with half the sets and about 10% less weight. Then start again from slightly higher weights.']],
    ['Get past a plateau',['A plateau is three sessions without progress, not one bad day.','Fix sleep, food and rest times first.','Then drop 10% and rebuild, change the rep range, or swap the lift for 6–8 weeks.','Add 1–2 weekly sets only if you are recovering well.']],
    ['Rest and recover',['Rest 2–3 minutes on heavy compounds and 60–90 seconds on isolation lifts. Take longer if your breathing is still hard.','Leave at least 48 hours before training a muscle hard again.','If you miss a day, do the next session as planned. Don’t double up.',protein,'Eat slightly above maintenance. Gaining 0.25–0.5% of body weight a week is plenty.']],
    ['Mistakes that cause injuries',['Adding weight before the reps are clean.','Taking every set to failure.','Skipping ramp-up sets on the first lift.','Cutting the range short to lift more.','Adding extra exercises because a session felt easy.','Benching or squatting heavy without pins or a spotter.']],
    ['Mobility, 10 minutes, 3 times a week',['Hips: couch stretch, 45 s per side.','Ankles: knee-to-wall rocks, 10 per side.','Upper back: open-book rotations, 8 per side.','Shoulders: wall slides, 10 slow reps.','Hamstrings: strap stretch, 45 s per side.','Save long holds for after training. Moving drills belong in the warm-up.']],
    ['Handle soreness',['Dull, even soreness that peaks after 24–72 hours is normal, mostly in the first weeks.','Mild: train as planned. It usually eases as you warm up.','Strong: drop a set, go lighter, or walk instead.','Soreness isn’t a sign of a good workout, so don’t chase it.','Sharp, one-sided, swollen or joint pain isn’t soreness. Stop and get it assessed.','Severe pain and swelling with dark urine is an emergency. Go to hospital.']],
  ];
};
