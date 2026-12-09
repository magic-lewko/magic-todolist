import type { ExerciseDef, Kind, Plan } from "../types.ts";

/** Kilograms added once every set reached the top of its rep range. */
export const WEIGHT_STEP: Record<Kind, number> = {
  barbell: 2.5,
  dumbbell: 2,
  machine: 2.5,
  body: 0,
  timed: 0,
};

/** Built-in exercises. Own ones are added in the app and saved with it. */
export const EXERCISES: ExerciseDef[] = [
  { id: "squat", name: "Przysiad ze sztangą", kind: "barbell" },
  { id: "zercher", name: "Przysiad Zerchera", kind: "barbell" },
  { id: "splitSquat", name: "Przysiad wykroczny ze sztangą", kind: "barbell" },
  { id: "bulgarian", name: "Przysiad bułgarski", kind: "dumbbell" },
  { id: "lunge", name: "Wykroki z hantlami", kind: "dumbbell" },
  { id: "reverseLunge", name: "Zakroki", kind: "dumbbell" },
  { id: "legPress", name: "Wypychanie nogami na suwnicy", kind: "machine" },
  { id: "deadlift", name: "Martwy ciąg", kind: "barbell" },
  { id: "rdl", name: "Rumuński martwy ciąg", kind: "barbell" },
  { id: "hipThrust", name: "Hip thrust", kind: "barbell" },
  { id: "legCurl", name: "Uginanie nóg na maszynie", kind: "machine" },
  { id: "legExt", name: "Prostowanie nóg na maszynie", kind: "machine" },
  { id: "abductor", name: "Odwodzenie nóg na maszynie", kind: "machine" },
  { id: "calf", name: "Wspięcia na palce", kind: "machine" },
  { id: "calfSeated", name: "Wspięcia na palce siedząc", kind: "machine" },
  { id: "bench", name: "Wyciskanie sztangi leżąc", kind: "barbell" },
  { id: "dbBench", name: "Wyciskanie hantli leżąc", kind: "dumbbell" },
  { id: "inclineDb", name: "Wyciskanie hantli na skosie", kind: "dumbbell" },
  { id: "pecDeck", name: "Rozpiętki na maszynie", kind: "machine" },
  { id: "cableFly", name: "Rozpiętki na bramie", kind: "machine" },
  { id: "dip", name: "Pompki na poręczach", kind: "body" },
  { id: "ohp", name: "Wyciskanie sztangi nad głowę", kind: "barbell" },
  {
    id: "ohpSeated",
    name: "Wyciskanie sztangi siedząc z martwego punktu",
    kind: "barbell",
  },
  { id: "dbShoulderPress", name: "Wyciskanie hantli nad głowę siedząc", kind: "dumbbell" },
  { id: "lateral", name: "Wznosy hantli bokiem", kind: "dumbbell" },
  { id: "inclineLateral", name: "Wznosy bokiem, tułów oparty o ławkę", kind: "dumbbell" },
  { id: "cableLateral", name: "Wznosy bokiem z wyciągu dolnego", kind: "machine" },
  { id: "yRaise", name: "Y raise z wyciągu dolnego", kind: "machine" },
  { id: "reverseFly", name: "Odwrotne rozpiętki w opadzie", kind: "dumbbell" },
  { id: "cableReverseFly", name: "Odwrotne rozpiętki na bramie", kind: "machine" },
  { id: "facePull", name: "Face pull na wyciągu", kind: "machine" },
  { id: "pullup", name: "Podciąganie na drążku", kind: "body" },
  { id: "latPull", name: "Ściąganie drążka wyciągu", kind: "machine" },
  { id: "latPullOne", name: "Ściąganie wyciągu jednorącz", kind: "machine" },
  { id: "straightArm", name: "Narciarz, ściąganie prostymi rękami", kind: "machine" },
  { id: "row", name: "Wiosłowanie sztangą", kind: "barbell" },
  { id: "rowUnder", name: "Wiosłowanie sztangą podchwytem", kind: "barbell" },
  { id: "dbRow", name: "Wiosłowanie hantlą", kind: "dumbbell" },
  { id: "wideRow", name: "Wiosłowanie wyciągiem, szeroki nachwyt", kind: "machine" },
  { id: "cableRowOne", name: "Wiosłowanie wyciągiem jednorącz", kind: "machine" },
  { id: "curl", name: "Uginanie ramion z hantlami", kind: "dumbbell" },
  { id: "bbCurl", name: "Uginanie ramion ze sztangą", kind: "barbell" },
  { id: "spiderCurl", name: "Spider curls", kind: "dumbbell" },
  { id: "hercules", name: "Herkulesy na bramie", kind: "machine" },
  { id: "pushdown", name: "Prostowanie ramion na wyciągu", kind: "machine" },
  { id: "skullBar", name: "Francuskie wyciskanie sztangi", kind: "barbell" },
  { id: "dbSkull", name: "Francuskie wyciskanie hantli leżąc", kind: "dumbbell" },
  { id: "cableCrunch", name: "Allahy, spięcia brzucha na wyciągu", kind: "machine" },
  { id: "plank", name: "Deska (plank)", kind: "timed" },
];

/** In a light week the weights go down to this share. */
export const DELOAD_SHARE = 0.85;

/** Two full-body plans to swap every other visit, with a rep range, a rest and an RPE for every exercise. */
export const DEFAULT_PLANS: Plan[] = [
  {
    id: "a",
    name: "Trening A",
    items: [
      { exercise: "squat", sets: 3, reps: [6, 8], rest: 180, rpe: 8 },
      { exercise: "bench", sets: 3, reps: [6, 8], rest: 180, rpe: 8 },
      { exercise: "row", sets: 3, reps: [8, 10], rest: 150, rpe: 8 },
      { exercise: "lateral", sets: 3, reps: [12, 15], rest: 90, rpe: 9 },
      { exercise: "curl", sets: 2, reps: [10, 12], rest: 90, rpe: 9 },
    ],
  },
  {
    id: "b",
    name: "Trening B",
    items: [
      { exercise: "deadlift", sets: 3, reps: [5, 6], rest: 180, rpe: 8 },
      { exercise: "ohp", sets: 3, reps: [6, 8], rest: 150, rpe: 8 },
      { exercise: "latPull", sets: 3, reps: [8, 10], rest: 150, rpe: 8 },
      { exercise: "hipThrust", sets: 3, reps: [8, 10], rest: 150, rpe: 8 },
      { exercise: "pushdown", sets: 2, reps: [10, 12], rest: 90, rpe: 9 },
    ],
  },
];

/** Sets in a plan item, from 1 to this. */
export const MAX_SETS = 10;

/** Rest after a ticked set, in seconds; 0 turns the timer off. */
export const REST_CHOICES = [
  { seconds: 0, label: "Bez" },
  { seconds: 60, label: "1 min" },
  { seconds: 90, label: "1,5 min" },
  { seconds: 120, label: "2 min" },
  { seconds: 180, label: "3 min" },
];

export const DEFAULT_REST = 90;
