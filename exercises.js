/*
  Exercise library.
  Format per entry: "Name|Equipment|Type"
  Type (optional, inferred from equipment when omitted):
    w  = weight × reps
    b  = bodyweight reps (optional added weight)
    a  = assisted reps (assistance weight)
    t  = duration
    c  = distance + duration (cardio)
    wd = weight + distance (carries, sleds)
*/
const EXERCISE_DATA = {
  Chest: [
    "Bench Press|Barbell", "Incline Bench Press|Barbell", "Decline Bench Press|Barbell",
    "Low Incline Bench Press|Barbell", "Paused Bench Press|Barbell", "Spoto Press|Barbell",
    "Larsen Press|Barbell", "Floor Press|Barbell", "Pin Press|Barbell", "Board Press|Barbell",
    "Wide-Grip Bench Press|Barbell", "Reverse-Grip Bench Press|Barbell", "Guillotine Press|Barbell",
    "Bench Press|Dumbbell", "Incline Bench Press|Dumbbell", "Low Incline Bench Press|Dumbbell",
    "Decline Bench Press|Dumbbell", "Floor Press|Dumbbell", "Neutral-Grip Bench Press|Dumbbell",
    "Squeeze Press|Dumbbell", "Hex Press|Dumbbell", "Single-Arm Bench Press|Dumbbell",
    "Chest Fly|Dumbbell", "Incline Chest Fly|Dumbbell", "Decline Chest Fly|Dumbbell", "Pullover|Dumbbell",
    "Bench Press|Smith Machine", "Incline Bench Press|Smith Machine", "Decline Bench Press|Smith Machine",
    "Chest Press|Machine", "Incline Chest Press|Machine", "Decline Chest Press|Machine",
    "Iso-Lateral Chest Press|Machine", "Iso-Lateral Incline Press|Machine", "Pec Deck|Machine", "Chest Fly|Machine",
    "Cable Crossover|Cable", "High-to-Low Cable Fly|Cable", "Low-to-High Cable Fly|Cable", "Mid Cable Fly|Cable",
    "Single-Arm Cable Fly|Cable", "Incline Cable Fly|Cable", "Cable Chest Press|Cable", "Single-Arm Cable Press|Cable",
    "Push-Up|Bodyweight", "Wide Push-Up|Bodyweight", "Incline Push-Up|Bodyweight", "Decline Push-Up|Bodyweight",
    "Deficit Push-Up|Bodyweight", "Archer Push-Up|Bodyweight", "Clap Push-Up|Bodyweight", "Knee Push-Up|Bodyweight",
    "Pseudo Planche Push-Up|Bodyweight", "Weighted Push-Up|Plate|w", "Ring Push-Up|Rings|b", "Chest Dip|Bodyweight",
    "Assisted Chest Dip|Machine|a", "Push-Up|Band|b", "Chest Press|Band", "Chest Fly|Band",
    "Landmine Press|Landmine", "Svend Press|Plate", "Plate Press|Plate", "Floor Press|Kettlebell",
    "Push-Up|Suspension|b", "Chest Fly|Suspension|b", "Chest Pass|Medicine Ball",
  ],
  Back: [
    "Deadlift|Barbell", "Deficit Deadlift|Barbell", "Paused Deadlift|Barbell", "Rack Pull|Barbell",
    "Block Pull|Barbell", "Snatch-Grip Deadlift|Barbell", "Deadlift|Trap Bar", "Deadlift|Dumbbell",
    "Deadlift|Smith Machine", "Deadlift|Kettlebell",
    "Pull-Up|Bodyweight", "Chin-Up|Bodyweight", "Neutral-Grip Pull-Up|Bodyweight", "Wide-Grip Pull-Up|Bodyweight",
    "Negative Pull-Up|Bodyweight", "L-Sit Pull-Up|Bodyweight", "Commando Pull-Up|Bodyweight",
    "Archer Pull-Up|Bodyweight", "Typewriter Pull-Up|Bodyweight", "Muscle-Up|Bodyweight", "Ring Muscle-Up|Rings|b",
    "Assisted Pull-Up|Machine|a", "Assisted Chin-Up|Machine|a", "Band-Assisted Pull-Up|Band|a",
    "Inverted Row|Bodyweight", "Ring Row|Rings|b", "Inverted Row|Suspension|b",
    "Lat Pulldown|Cable", "Wide-Grip Lat Pulldown|Cable", "Close-Grip Lat Pulldown|Cable",
    "Reverse-Grip Lat Pulldown|Cable", "Neutral-Grip Lat Pulldown|Cable", "Single-Arm Lat Pulldown|Cable",
    "Kneeling Single-Arm Pulldown|Cable", "Behind-the-Neck Lat Pulldown|Cable", "Lat Pulldown|Machine",
    "Iso-Lateral Pulldown|Machine", "Straight-Arm Pulldown|Cable", "Rope Pullover|Cable", "Lat Pulldown|Band",
    "Seated Cable Row|Cable", "Wide-Grip Seated Row|Cable", "Single-Arm Cable Row|Cable", "Standing Cable Row|Cable",
    "Half-Kneeling Cable Row|Cable",
    "Bent-Over Row|Barbell", "Pendlay Row|Barbell", "Yates Row|Barbell", "Underhand Row|Barbell", "Seal Row|Barbell",
    "T-Bar Row|Landmine", "Meadows Row|Landmine", "T-Bar Row|Machine", "Chest-Supported T-Bar Row|Machine",
    "Bent-Over Row|Dumbbell", "Single-Arm Row|Dumbbell", "Chest-Supported Row|Dumbbell", "Seal Row|Dumbbell",
    "Kroc Row|Dumbbell", "Renegade Row|Dumbbell", "Bent-Over Row|Smith Machine",
    "Seated Row|Machine", "Iso-Lateral Row|Machine", "High Row|Machine", "Low Row|Machine", "Pullover|Machine",
    "Single-Arm Row|Kettlebell", "Gorilla Row|Kettlebell", "Row|Band",
    "Back Extension|Bodyweight", "Back Extension|Machine", "45° Hyperextension|Bodyweight",
    "Reverse Hyperextension|Machine", "Superman|Bodyweight", "Bird Dog|Bodyweight", "Jefferson Curl|Barbell",
  ],
  Shoulders: [
    "Overhead Press|Barbell", "Seated Overhead Press|Barbell", "Push Press|Barbell", "Behind-the-Neck Press|Barbell",
    "Z Press|Barbell", "Bradford Press|Barbell",
    "Overhead Press|Dumbbell", "Seated Overhead Press|Dumbbell", "Arnold Press|Dumbbell",
    "Single-Arm Overhead Press|Dumbbell", "Z Press|Dumbbell", "Push Press|Dumbbell",
    "Overhead Press|Smith Machine", "Shoulder Press|Machine", "Iso-Lateral Shoulder Press|Machine",
    "Viking Press|Machine", "Overhead Press|Kettlebell", "Bottoms-Up Press|Kettlebell",
    "Single-Arm Landmine Press|Landmine", "Overhead Press|Band", "Overhead Press|Cable",
    "Pike Push-Up|Bodyweight", "Handstand Push-Up|Bodyweight", "Handstand Hold|Bodyweight|t", "Wall Walk|Bodyweight",
    "Lateral Raise|Dumbbell", "Seated Lateral Raise|Dumbbell", "Lean-Away Lateral Raise|Dumbbell",
    "Incline Lateral Raise|Dumbbell", "Lateral Raise|Cable", "Single-Arm Lateral Raise|Cable",
    "Egyptian Lateral Raise|Cable", "Lateral Raise|Machine", "Lateral Raise|Band", "Lateral Raise|Kettlebell",
    "Y-Raise|Dumbbell", "Y-Raise|Cable", "Lu Raise|Dumbbell", "Scaption|Dumbbell", "W-Raise|Dumbbell",
    "Front Raise|Dumbbell", "Front Raise|Barbell", "Front Raise|Plate", "Front Raise|Cable", "Front Raise|Band",
    "Upright Row|Barbell", "Upright Row|Dumbbell", "Upright Row|Cable", "Upright Row|EZ Bar", "Upright Row|Smith Machine",
    "Rear Delt Fly|Dumbbell", "Incline Reverse Fly|Dumbbell", "Reverse Pec Deck|Machine", "Rear Delt Fly|Cable",
    "Rear Delt Row|Dumbbell", "Rear Delt Row|Cable", "Face Pull|Cable", "Face Pull|Band", "Band Pull-Apart|Band",
    "Rear Delt Fly|Band", "Prone Y-T-W|Bodyweight",
    "External Rotation|Cable", "External Rotation|Dumbbell", "External Rotation|Band", "Internal Rotation|Cable",
    "Internal Rotation|Band", "Cuban Press|Dumbbell", "Shoulder Press|Landmine", "Halo|Kettlebell", "Halo|Plate",
  ],
  Biceps: [
    "Curl|Barbell", "Wide-Grip Curl|Barbell", "Drag Curl|Barbell", "21s|Barbell", "Preacher Curl|Barbell",
    "Curl|EZ Bar", "Close-Grip Curl|EZ Bar", "Preacher Curl|EZ Bar", "Spider Curl|EZ Bar",
    "Curl|Dumbbell", "Alternating Curl|Dumbbell", "Seated Curl|Dumbbell", "Hammer Curl|Dumbbell",
    "Cross-Body Hammer Curl|Dumbbell", "Incline Curl|Dumbbell", "Concentration Curl|Dumbbell",
    "Preacher Curl|Dumbbell", "Spider Curl|Dumbbell", "Zottman Curl|Dumbbell", "Waiter Curl|Dumbbell",
    "Pinwheel Curl|Dumbbell", "Drag Curl|Dumbbell",
    "Curl|Cable", "Single-Arm Curl|Cable", "Bayesian Curl|Cable", "High Cable Curl|Cable", "Lying Cable Curl|Cable",
    "Rope Hammer Curl|Cable", "Preacher Curl|Cable", "Drag Curl|Cable",
    "Curl|Machine", "Preacher Curl|Machine", "Curl|Band", "Hammer Curl|Band", "Curl|Kettlebell",
    "Curl|Suspension|b",
  ],
  Triceps: [
    "Close-Grip Bench Press|Barbell", "Close-Grip Bench Press|Smith Machine", "Close-Grip Bench Press|Dumbbell",
    "JM Press|Barbell", "JM Press|Smith Machine", "California Press|Barbell",
    "Skull Crusher|EZ Bar", "Skull Crusher|Barbell", "Skull Crusher|Dumbbell", "Rolling Tricep Extension|Dumbbell",
    "Tate Press|Dumbbell", "Overhead Extension|Dumbbell", "Single-Arm Overhead Extension|Dumbbell",
    "Overhead Extension|EZ Bar", "Kickback|Dumbbell",
    "Tricep Pushdown|Cable", "Rope Pushdown|Cable", "V-Bar Pushdown|Cable", "Reverse-Grip Pushdown|Cable",
    "Single-Arm Pushdown|Cable", "Overhead Extension|Cable", "Rope Overhead Extension|Cable",
    "Single-Arm Overhead Extension|Cable", "Cross-Body Extension|Cable", "Katana Extension|Cable", "Kickback|Cable",
    "Tricep Extension|Machine", "Seated Dip|Machine", "Assisted Dip|Machine|a",
    "Tricep Dip|Bodyweight", "Bench Dip|Bodyweight", "Ring Dip|Rings|b", "Diamond Push-Up|Bodyweight",
    "Close-Grip Push-Up|Bodyweight", "Bodyweight Skull Crusher|Bodyweight",
    "Pushdown|Band", "Overhead Extension|Band", "Tricep Extension|Suspension|b",
  ],
  Forearms: [
    "Wrist Curl|Barbell", "Wrist Curl|Dumbbell", "Wrist Curl|Cable", "Behind-the-Back Wrist Curl|Barbell",
    "Reverse Wrist Curl|Barbell", "Reverse Wrist Curl|Dumbbell", "Reverse Curl|Barbell", "Reverse Curl|EZ Bar",
    "Reverse Curl|Dumbbell", "Reverse Curl|Cable", "Wrist Roller|Other", "Plate Pinch|Plate|wd",
    "Dead Hang|Bodyweight|t", "Towel Hang|Bodyweight|t", "Hand Gripper|Other|b", "Radial Deviation|Dumbbell",
    "Ulnar Deviation|Dumbbell", "Pronation & Supination|Dumbbell", "Fat Grip Hold|Dumbbell|t",
  ],
  Traps: [
    "Shrug|Barbell", "Behind-the-Back Shrug|Barbell", "Overhead Shrug|Barbell", "Snatch-Grip Shrug|Barbell",
    "Shrug|Dumbbell", "Kelso Shrug|Dumbbell", "Shrug|Trap Bar", "Shrug|Smith Machine", "Shrug|Machine",
    "Shrug|Cable", "Shrug|Kettlebell",
  ],
  Abs: [
    "Crunch|Bodyweight", "Crunch|Machine", "Cable Crunch|Cable", "Decline Crunch|Bodyweight",
    "Bicycle Crunch|Bodyweight", "Reverse Crunch|Bodyweight", "Oblique Crunch|Bodyweight", "Cable Oblique Crunch|Cable",
    "Sit-Up|Bodyweight", "Decline Sit-Up|Bodyweight", "Jackknife Sit-Up|Bodyweight", "V-Up|Bodyweight",
    "Toe Touch|Bodyweight", "Heel Touch|Bodyweight", "Hanging Leg Raise|Bodyweight", "Hanging Knee Raise|Bodyweight",
    "Hanging Oblique Knee Raise|Bodyweight", "Toes-to-Bar|Bodyweight", "Captain's Chair Leg Raise|Bodyweight",
    "Lying Leg Raise|Bodyweight", "Flutter Kicks|Bodyweight", "Scissor Kicks|Bodyweight",
    "Plank|Bodyweight|t", "Side Plank|Bodyweight|t", "Hollow Body Hold|Bodyweight|t", "L-Sit|Bodyweight|t",
    "Plank Shoulder Tap|Bodyweight", "Dead Bug|Bodyweight", "Mountain Climber|Bodyweight",
    "Russian Twist|Bodyweight", "Russian Twist|Medicine Ball", "Russian Twist|Plate",
    "Ab Wheel Rollout|Ab Wheel|b", "Rollout|Barbell|b", "Stability Ball Crunch|Stability Ball|b",
    "Stir the Pot|Stability Ball|b", "Pallof Press|Cable", "Pallof Press|Band", "Woodchop|Cable",
    "High-to-Low Woodchop|Cable", "Low-to-High Woodchop|Cable", "Side Bend|Dumbbell", "Side Bend|Cable",
    "Landmine Rotation|Landmine", "Dragon Flag|Bodyweight", "Windshield Wiper|Bodyweight", "Rotary Torso|Machine",
    "Body Saw|Suspension|b", "Pike|Suspension|b", "Knee Tuck|Suspension|b",
  ],
  Quads: [
    "Back Squat|Barbell", "High-Bar Squat|Barbell", "Low-Bar Squat|Barbell", "Front Squat|Barbell",
    "Paused Squat|Barbell", "Tempo Squat|Barbell", "Box Squat|Barbell", "Pin Squat|Barbell", "Zercher Squat|Barbell",
    "Overhead Squat|Barbell", "Safety Bar Squat|Barbell", "Squat|Smith Machine", "Front Squat|Smith Machine",
    "Hack Squat|Machine", "Reverse Hack Squat|Machine", "Pendulum Squat|Machine", "Belt Squat|Machine",
    "V-Squat|Machine", "Leg Press|Machine", "Single-Leg Leg Press|Machine", "Horizontal Leg Press|Machine",
    "Leg Extension|Machine", "Single-Leg Extension|Machine",
    "Goblet Squat|Dumbbell", "Heel-Elevated Goblet Squat|Dumbbell", "Squat|Dumbbell", "Goblet Squat|Kettlebell",
    "Front Squat|Kettlebell", "Landmine Squat|Landmine", "Squat|Band", "Spanish Squat|Band",
    "Bulgarian Split Squat|Dumbbell", "Bulgarian Split Squat|Barbell", "Bulgarian Split Squat|Smith Machine",
    "Bulgarian Split Squat|Bodyweight", "Split Squat|Dumbbell", "Split Squat|Barbell", "Split Squat|Bodyweight",
    "Lunge|Dumbbell", "Lunge|Barbell", "Lunge|Bodyweight", "Walking Lunge|Dumbbell", "Walking Lunge|Barbell",
    "Walking Lunge|Bodyweight", "Reverse Lunge|Dumbbell", "Reverse Lunge|Barbell", "Reverse Lunge|Bodyweight",
    "Step-Up|Dumbbell", "Step-Up|Barbell", "Step-Up|Bodyweight",
    "Air Squat|Bodyweight", "Jump Squat|Bodyweight", "Pistol Squat|Bodyweight", "Skater Squat|Bodyweight",
    "Sissy Squat|Bodyweight", "Reverse Nordic|Bodyweight", "Wall Sit|Bodyweight|t",
    "Sled Push|Sled|wd", "Backward Sled Drag|Sled|wd",
  ],
  Hamstrings: [
    "Romanian Deadlift|Barbell", "Romanian Deadlift|Dumbbell", "Romanian Deadlift|Smith Machine",
    "Romanian Deadlift|Trap Bar", "Single-Leg Romanian Deadlift|Dumbbell", "Single-Leg Romanian Deadlift|Kettlebell",
    "Stiff-Leg Deadlift|Barbell", "Stiff-Leg Deadlift|Dumbbell", "Good Morning|Barbell", "Seated Good Morning|Barbell",
    "Good Morning|Band", "Lying Leg Curl|Machine", "Seated Leg Curl|Machine", "Standing Leg Curl|Machine",
    "Leg Curl|Cable", "Leg Curl|Dumbbell", "Leg Curl|Band", "Nordic Curl|Bodyweight", "Glute-Ham Raise|Bodyweight",
    "Stability Ball Leg Curl|Stability Ball|b", "Leg Curl|Suspension|b", "Slider Leg Curl|Bodyweight",
  ],
  Glutes: [
    "Hip Thrust|Barbell", "B-Stance Hip Thrust|Barbell", "Hip Thrust|Machine", "Hip Thrust|Smith Machine",
    "Hip Thrust|Dumbbell", "Single-Leg Hip Thrust|Bodyweight", "Hip Thrust|Band", "Glute Bridge|Barbell",
    "Kas Glute Bridge|Barbell", "Glute Bridge|Bodyweight", "Single-Leg Glute Bridge|Bodyweight", "Frog Pump|Bodyweight",
    "Sumo Deadlift|Barbell", "Sumo Squat|Dumbbell", "Kettlebell Swing|Kettlebell", "Cable Pull-Through|Cable",
    "Glute Kickback|Cable", "Glute Kickback|Machine", "Glute Kickback|Band", "Donkey Kick|Bodyweight",
    "Fire Hydrant|Bodyweight", "Curtsy Lunge|Dumbbell", "Deficit Reverse Lunge|Dumbbell",
    "Glute-Focused Back Extension|Bodyweight", "Step-Down|Bodyweight",
  ],
  Calves: [
    "Standing Calf Raise|Machine", "Seated Calf Raise|Machine", "Calf Press|Machine", "Donkey Calf Raise|Machine",
    "Calf Raise|Smith Machine", "Calf Raise|Barbell", "Calf Raise|Dumbbell", "Single-Leg Calf Raise|Dumbbell",
    "Calf Raise|Bodyweight", "Single-Leg Calf Raise|Bodyweight", "Tibialis Raise|Bodyweight", "Tibialis Raise|Plate",
  ],
  Adductors: [
    "Hip Adduction|Machine", "Hip Adduction|Cable", "Hip Adduction|Band", "Copenhagen Plank|Bodyweight|t",
    "Cossack Squat|Bodyweight", "Cossack Squat|Dumbbell", "Lateral Lunge|Dumbbell", "Lateral Lunge|Bodyweight",
  ],
  Abductors: [
    "Hip Abduction|Machine", "Hip Abduction|Cable", "Hip Abduction|Band", "Lateral Band Walk|Band|b",
    "Monster Walk|Band|b", "Clamshell|Band|b", "Side-Lying Leg Raise|Bodyweight",
  ],
  Neck: [
    "Neck Flexion|Plate", "Neck Extension|Plate", "Lateral Neck Flexion|Plate", "Neck Flexion|Machine",
    "Neck Extension|Machine", "Neck Harness Extension|Other",
  ],
  "Full Body": [
    "Clean|Barbell", "Power Clean|Barbell", "Hang Clean|Barbell", "Hang Power Clean|Barbell", "Clean & Jerk|Barbell",
    "Snatch|Barbell", "Power Snatch|Barbell", "Hang Snatch|Barbell", "Muscle Snatch|Barbell", "Split Jerk|Barbell",
    "Push Jerk|Barbell", "Clean Pull|Barbell", "Snatch Pull|Barbell", "High Pull|Barbell", "Thruster|Barbell",
    "Thruster|Dumbbell", "Hang Clean|Dumbbell", "Snatch|Dumbbell", "Devil Press|Dumbbell", "Man Maker|Dumbbell",
    "Snatch|Kettlebell", "Clean|Kettlebell", "Clean & Press|Kettlebell", "Turkish Get-Up|Kettlebell",
    "Windmill|Kettlebell", "Landmine Thruster|Landmine", "Wall Ball|Medicine Ball", "Slam|Medicine Ball",
    "Rotational Throw|Medicine Ball", "Burpee|Bodyweight", "Box Jump|Bodyweight", "Broad Jump|Bodyweight",
    "Inchworm|Bodyweight", "Bear Crawl|Bodyweight|t", "Battle Ropes|Other|t",
    "Farmer's Walk|Dumbbell|wd", "Farmer's Walk|Trap Bar|wd", "Farmer's Walk|Kettlebell|wd",
    "Suitcase Carry|Dumbbell|wd", "Overhead Carry|Dumbbell|wd", "Front Rack Carry|Kettlebell|wd",
    "Yoke Carry|Strongman|wd", "Sandbag Carry|Strongman|wd", "Atlas Stone|Strongman", "Log Press|Strongman",
    "Axle Deadlift|Strongman", "Tire Flip|Strongman|b", "Sandbag Clean|Strongman",
  ],
  Cardio: [
    "Running|Cardio|c", "Treadmill|Cardio|c", "Sprints|Cardio|c", "Hill Sprints|Cardio|c", "Walking|Cardio|c",
    "Incline Walk|Cardio|c", "Hiking|Cardio|c", "Cycling|Cardio|c", "Stationary Bike|Cardio|c",
    "Assault Bike|Cardio|c", "Rowing Machine|Cardio|c", "Ski Erg|Cardio|c", "Elliptical|Cardio|c",
    "Stair Climber|Cardio|t", "Swimming|Cardio|c", "Jump Rope|Cardio|t", "Jumping Jacks|Bodyweight",
    "High Knees|Bodyweight|t",
  ],
};

const HIDE_EQUIP = new Set(["Bodyweight", "Cardio", "Other"]);
const EQUIP_TYPE = { Bodyweight: "b" };

function slug(s) {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function buildLibrary() {
  const out = [];
  const seen = new Set();
  for (const [muscle, list] of Object.entries(EXERCISE_DATA)) {
    for (const row of list) {
      const [base, equip, t] = row.split("|");
      const name = HIDE_EQUIP.has(equip) ? base : `${base} (${equip})`;
      const id = slug(name);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name, muscle, equip, type: t || EQUIP_TYPE[equip] || "w" });
    }
  }
  return out;
}

const LIBRARY = buildLibrary();
const MUSCLES = Object.keys(EXERCISE_DATA);
const EQUIPMENT = [...new Set(LIBRARY.map((e) => e.equip))].sort();
