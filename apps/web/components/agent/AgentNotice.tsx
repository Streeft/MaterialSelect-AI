import { agentText as t } from "@/lib/i18n-suggest";

/**
 * The fixed line of the agent's panel (D-268): what is kept, and without whom.
 *
 * A request the agent does not understand is stored with no user id and no
 * conversation id, for curation; the text of a request that uses the model
 * goes to the AI provider, as `/ai/plan` and `/ai/suggest` already do.
 */
export function AgentNotice() {
  return <p className="text-caption text-ink-muted">{t.logNotice}</p>;
}
