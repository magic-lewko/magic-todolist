import { formatAmount, monthOf, monthSummary } from "./budget.ts";
import { choresDueBy, eventsOn, itemsToBuy, openTasks } from "./summary.ts";
import type { TabId } from "./tabs.ts";
import { plural } from "./text.ts";
import type { IsoDate, Snapshot } from "./types.ts";

/** "4 321 zł" left this month, "ponad o 240 zł", "wydano 300 zł" without limits, or nothing. */
function budgetCount(snapshot: Snapshot, day: IsoDate): string {
  const { spent, limit } = monthSummary(snapshot.expenses, snapshot.household.budget, monthOf(day));
  if (limit <= 0) return spent > 0 ? `wydano ${formatAmount(spent)}` : "";
  if (spent > limit) return `ponad o ${formatAmount(spent - limit)}`;
  return formatAmount(limit - spent);
}

function countOrNothing(count: number, text: (count: number) => string): string {
  return count > 0 ? text(count) : "";
}

/** The quiet number next to each section in the sections list; "" shows nothing. */
export function sectionCounts(snapshot: Snapshot, day: IsoDate): Record<TabId, string> {
  return {
    dzis: "",
    zadania: countOrNothing(openTasks(snapshot), (n) =>
      plural(n, "otwarte", "otwarte", "otwartych"),
    ),
    zakupy: countOrNothing(itemsToBuy(snapshot), (n) => plural(n, "rzecz", "rzeczy", "rzeczy")),
    kalendarz: countOrNothing(eventsOn(snapshot, day), (n) => `${n} dziś`),
    obowiazki: countOrNothing(choresDueBy(snapshot, day), (n) =>
      plural(n, "czeka", "czekają", "czeka"),
    ),
    budzet: budgetCount(snapshot, day),
    trening: "",
    jedzonko: "",
  };
}
