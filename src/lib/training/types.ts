/** What an exercise is lifted with: sets the weight step of a proposal. "timed" counts seconds in the reps field, like a plank. */
export type Kind = "barbell" | "dumbbell" | "machine" | "body" | "timed";

export interface ExerciseDef {
  id: string;
  name: string;
  kind?: Kind;
}

export interface WeekSets {
  sets: number;
  rpe: number | null;
}

export interface PlanItem {
  exercise: string;
  sets: number;
  /** Target reps, low and high; seconds for a timed exercise. */
  reps?: [number, number];
  /** Rest after each set, in seconds. */
  rest?: number;
  /** How hard a set should be: RPE 8 leaves 2 reps in the tank. */
  rpe?: number | null;
  /** In a program: the sets and RPE of every week, from week 1. */
  weeks?: WeekSets[];
  note?: string;
}

export interface Plan {
  id: string;
  name: string;
  items: PlanItem[];
  /** The program it belongs to. */
  program?: string;
}

/** Plans done in turn for a number of weeks, the sets and RPE changing every week. */
export interface Program {
  id: string;
  name: string;
  /** Its plan ids, in the order they are done. */
  plans: string[];
  weeks: number;
  /** The light week, from 1: the weights go down. */
  deload?: number;
}

export interface LoggedSet {
  /** Extra weight in kg; 0 is body weight only. */
  kg: number | null;
  reps: number | null;
  done: boolean;
}

/** What a plan asks of an exercise on the day. */
export interface Target {
  /** Low and high; seconds for a timed exercise. */
  reps?: [number, number];
  /** Rest after each set, in seconds. */
  rest?: number;
  rpe?: number | null;
  /** A light week: the weights go down. */
  light?: boolean;
  note?: string;
}

export interface Entry {
  id: string;
  exercise: string;
  sets: LoggedSet[];
  target?: Target;
}

/**
 * One workout. Start and end are epoch milliseconds (numbers, never Date objects), as in the
 * portfolio backup file, so old backups load and new ones go back the same way.
 */
export interface Session {
  id: string;
  person: string;
  /** The plan it started from, or null for an empty workout. */
  plan: string | null;
  name: string;
  start: number;
  /** Null while the workout runs. */
  end: number | null;
  entries: Entry[];
  /** The week of its program, from 1. */
  week?: number;
}

/** A ticked set, with numbers. */
export interface Done {
  kg: number;
  reps: number;
}

/** What an empty field becomes on tick; kg is null when nothing tells. */
export interface Hint {
  kg: number | null;
  reps: number | null;
}

export interface Past {
  session: Session;
  date: number;
  sets: Done[];
}

export interface Change {
  text: string;
  tone: "up" | "down" | "same";
}

export type Metric = "strength" | "weight" | "volume" | "reps" | "totalReps";

export interface Person {
  id: string;
  name: string;
}

export interface Follow {
  program: string;
  /** Taken up at this time, in ms: its workouts count from here. */
  from: number;
  /** Weeks moved by hand. */
  shift: number;
}

/** Everything Trening keeps on this phone; also the "data" of a backup file. */
export interface Saved {
  people: Person[];
  /** The person on screen. */
  person: string;
  /** Exercises added by hand, next to the built-in ones. */
  own: ExerciseDef[];
  plans: Plan[];
  /** Finished workouts of everyone. */
  sessions: Session[];
  /** The running workout of each person, by person id. */
  active: Record<string, Session>;
  /** Rest after a ticked set, in seconds, when the plan gives none. */
  rest: number;
  /** Programs of weeks, loaded from a file; their plans are in plans. */
  programs: Program[];
  /** The program each person follows, by person id. */
  follow: Record<string, Follow>;
}

/** What a link carries: the plans, programs and own exercises, the rest and the program followed. */
export interface SentPlans {
  own: ExerciseDef[];
  plans: Plan[];
  programs: Program[];
  rest: number;
  follow?: Follow;
}

export type SubTab = "log" | "progress" | "plans";
