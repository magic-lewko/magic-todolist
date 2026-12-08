import type { Assignee, Household, Person, PersonId } from "./types.ts";

/** Who is who in the household. In the "Tylko ja" mode there is no other person on the screens. */

export function isSolo(household: Household): boolean {
  return household.mode === "solo";
}

export function person(household: Household, id: PersonId): Person | null {
  return household.people.find((item) => item.id === id) ?? null;
}

export function personName(household: Household, id: PersonId): string {
  return person(household, id)?.name ?? "?";
}

/** The other person, or null when alone ("Tylko ja") or when the sheet has only one. */
export function otherPerson(household: Household, me: PersonId): Person | null {
  if (isSolo(household)) return null;
  return household.people.find((item) => item.id !== me) ?? null;
}

export function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

/** "Ty", the other person's name or "Razem", as in "Dla kogo". */
export function assigneeLabel(household: Household, who: Assignee, me: PersonId): string {
  if (who === "both") return "Razem";
  return who === me ? "Ty" : personName(household, who);
}
