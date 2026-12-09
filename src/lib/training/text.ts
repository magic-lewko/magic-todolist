import { TEXTS as t } from "./data/texts.ts";
import { count, fill, formatKg, formatNumber, NB } from "./format.ts";
import { doneSets, strength, totalReps, volume } from "./stats.ts";
import type { Change, Done, Metric, PlanItem, Session, Target } from "./types.ts";

const repsUnit = (timed: boolean) => (timed ? t.units.seconds : t.units.reps);

/** "80 × 8" in the columns, "80 kg × 8" in sentences, "12 powt." without weight, "60 s" timed. */
export function setText({ kg, reps }: Done, unit = false, timed = false): string {
  const amount = `${reps}${NB}${repsUnit(timed)}`;
  if (!kg) return amount;
  if (timed) return `${formatKg(kg)}${NB}${t.units.kg} · ${amount}`;
  return `${formatKg(kg)}${unit ? `${NB}${t.units.kg}` : ""}${NB}×${NB}${reps}`;
}

/** One workout of an exercise in short: "50 × 7, 7, 6", "8, 8, 7 powt.", else "50 × 7, 45 × 8". */
export function stepText(sets: Done[], timed = false): string {
  const kg = sets[0]?.kg ?? 0;
  const reps = sets.map((s) => s.reps).join(", ");
  if (!sets.every((s) => s.kg === kg) || (timed && kg))
    return sets.map((s) => setText(s, false, timed)).join(", ");
  return kg ? `${formatKg(kg)}${NB}×${NB}${reps}` : `${reps}${NB}${repsUnit(timed)}`;
}

export function metricText(metric: Metric, value: number): string {
  if (metric === "reps" || metric === "totalReps")
    return `${formatNumber(value)}${NB}${t.units.reps}`;
  const amount = metric === "volume" ? formatNumber(Math.round(value)) : formatKg(value);
  return `${amount}${NB}${t.units.kg}`;
}

/** Kilograms moved, or reps when every set was body weight only. */
export const volumeText = (sets: Done[]): string =>
  sets.some((s) => s.kg > 0)
    ? metricText("volume", volume(sets))
    : metricText("totalReps", totalReps(sets));

const signed = (n: number, text: string) => `${n > 0 ? "+" : "-"}${text}`;

const toneOf = (gain: number): Change["tone"] => {
  if (gain > 0) return "up";
  return gain < 0 ? "down" : "same";
};

/** The change of one set against the same set last time: "+2,5 kg · +1 powt.". */
export function change(now: Done, before: Done): Change {
  const kg = Math.round((now.kg - before.kg) * 100) / 100;
  const reps = now.reps - before.reps;
  const parts = [];
  if (kg) parts.push(signed(kg, `${formatKg(Math.abs(kg))}${NB}${t.units.kg}`));
  if (reps) parts.push(signed(reps, `${Math.abs(reps)}${NB}${t.units.reps}`));
  if (!parts.length) return { text: t.log.same, tone: "same" };
  const gain = now.kg > 0 && before.kg > 0 ? strength(now) - strength(before) : kg || reps;
  return { text: parts.join(" · "), tone: toneOf(gain) };
}

/** The change of a whole number, like a session's volume. */
export function amountChange(diff: number, unit: string): Change {
  const n = Math.round(diff);
  if (!n) return { text: t.log.same, tone: "same" };
  return { text: signed(n, `${formatNumber(Math.abs(n))}${NB}${unit}`), tone: toneOf(n) };
}

/** "3 gru", with the year when it is not this year. */
export function dayText(ms: number, now = Date.now()): string {
  const date = new Date(ms);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
    year: sameYear ? undefined : "numeric",
  });
}

export const timeText = (ms: number): string =>
  new Date(ms).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });

export const minutesText = (ms: number): string =>
  `${Math.max(1, Math.round(ms / 60000))}${NB}${t.units.min}`;

export const sessionSets = (session: Session): Done[] =>
  session.entries.flatMap((e) => doneSets(e.sets));

/** Summary of a finished session: "52 min · 14 serii · 6420 kg". */
export function sessionLine(session: Session): string {
  const sets = sessionSets(session);
  return fill(t.history.line, {
    time: minutesText((session.end ?? session.start) - session.start),
    sets: count(sets.length, t.units.sets),
    volume: volumeText(sets),
  });
}

const rangeText = ([low, high]: [number, number], timed: boolean) =>
  `${low === high ? low : `${low}-${high}`}${NB}${repsUnit(timed)}`;

/** "3 serie · 6-8 powt. · RPE 8, 2 w zapasie · przerwa 2,5 min" */
export function targetText(target: Target, timed: boolean, sets?: number): string {
  const parts = sets ? [count(sets, t.units.sets)] : [];
  if (target.reps) parts.push(rangeText(target.reps, timed));
  if (target.rpe)
    parts.push(fill(t.log.rpe, { rpe: target.rpe, left: Math.max(0, 10 - target.rpe) }));
  if (target.rest)
    parts.push(fill(t.log.restFor, { time: `${formatKg(target.rest / 60)}${NB}${t.units.min}` }));
  return parts.join(" · ");
}

/** "3-4": the sets of a program item over its weeks. */
export function setsOverText(item: PlanItem): string {
  const sets = item.weeks?.map((w) => w.sets) ?? [item.sets];
  const low = Math.min(...sets);
  const high = Math.max(...sets);
  return low === high ? String(low) : `${low}-${high}`;
}

/** "1:05" on the rest timer. */
export const clockText = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
