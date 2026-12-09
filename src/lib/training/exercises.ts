import { EXERCISES } from "./data/exercises.ts";
import type { ExerciseDef, Kind } from "./types.ts";

export const allExercises = (own: ExerciseDef[]): ExerciseDef[] => [...EXERCISES, ...own];

/** The name of an exercise; an unknown id (from a file) shows as it is. */
export function nameOf(id: string, own: ExerciseDef[]): string {
  return allExercises(own).find((e) => e.id === id)?.name ?? id;
}

export const kindOf = (id: string, own: ExerciseDef[]): Kind | undefined =>
  allExercises(own).find((e) => e.id === id)?.kind;

export const isTimed = (id: string, own: ExerciseDef[]): boolean => kindOf(id, own) === "timed";

/** Collapses spaces, so "  Wyciskanie   na maszynie " is one name. */
export const cleanName = (name: string): string => name.trim().replace(/\s+/g, " ");

/** An exercise with this name, built-in or own, whatever the letter case. */
export function findByName(name: string, own: ExerciseDef[]): ExerciseDef | undefined {
  const key = (text: string) => cleanName(text).toLocaleLowerCase("pl");
  const wanted = key(name);
  return allExercises(own).find((e) => key(e.name) === wanted);
}
