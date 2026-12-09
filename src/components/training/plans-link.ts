import { hashFor, hashQuery } from "../../lib/tabs.ts";
import { TEXTS as t } from "../../lib/training/data/texts.ts";
import { pack, plansPayload, plansUrl, readPlansLink, unpack } from "../../lib/training/link.ts";
import { takePlans } from "../../lib/training/plans-edit.ts";
import { untouchedPlans } from "../../lib/training/saved.ts";
import { training } from "../../lib/training/store.svelte.ts";

/**
 * Takes the plans of a "#/trening?plans=..." link. The code leaves the address bar at once, so it is
 * not shared by mistake; plans changed on this phone are replaced only after a yes.
 */
export async function readLink(): Promise<void> {
  const code = hashQuery(location.hash).get("plans");
  if (code === null) return;
  history.replaceState(null, "", hashFor("trening"));
  training.setTab("plans");
  const sent = readPlansLink((await unpack(code)) ?? "", Date.now());
  if (!sent) {
    training.linkMessage = t.send.bad;
    return;
  }
  if (!untouchedPlans(training.s.plans, training.s.programs) && !window.confirm(t.send.ask)) return;
  takePlans(training.s, sent);
  training.linkMessage = t.send.taken;
}

/** The link to this app that carries the plans of this phone. */
export async function plansLink(): Promise<string> {
  const code = await pack(plansPayload(training.s));
  return plansUrl(`${location.origin}${location.pathname}`, code);
}
