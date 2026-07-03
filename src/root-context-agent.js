/**
 * root-context-agent.js — ❌ THE ANTI-PATTERN ("Naive").
 *
 * Mirrors Option A from the exam: dump ALL exemplar code + API rules into the
 * ROOT CLAUDE.md. Consequences:
 *   • No path awareness — the heavy exemplar payload is injected for EVERY
 *     task (bug fixes, reviews, refactors, docs), not just new endpoints.
 *   • No budget guard — context grows unbounded; nothing catches bloat.
 *   • Result is a flat token figure per task with huge, uncontrolled waste.
 *
 * It still satisfies the shared duck-typed contract
 *   async runTask(task) -> Result
 * so the coordinator can drive it interchangeably with the resilient agent.
 */
import { ContextLoader } from './infrastructure.js';
import { NAIVE_ROOT_TOTAL, ROOT_RULE, API_RULE } from './domain.js';
import { msForTokens, costForTokens } from './utils.js';

export class RootContextAgent {
  constructor() {
    this.name = 'naive-root-claudemd';
    this.label = '❌ Naive — everything flattened into root CLAUDE.md';
    this.strategy = 'global';
    this.loader = new ContextLoader();
  }

  async runTask(task) {
    const startedAt = Date.now();
    const attemptLog = [];

    // Anti-pattern: ALWAYS resolve the full global rule set, regardless of the
    // task type or the working path. Exemplars fire even on a README edit.
    const files = this.loader.resolveGlobalRules();

    let tokensLoaded = 0;
    for (const f of files) {
      const file = await this.loader.materialize(f);
      tokensLoaded += file.tokens;
      attemptLog.push({
        seq: attemptLog.length + 1,
        event: 'inject',
        path: file.path,
        tokens: file.tokens,
        relevant: task.needsExemplars || file.scope === 'global',
        note: 'forced global load (no path check)',
      });
    }

    // What portion of what we loaded is actually useful for THIS task?
    // For a new-endpoint task in api/, the whole bundle is relevant.
    // For anything else, only root guidance (+ api rule on api code review) is.
    let relevantTokens;
    if (task.needsExemplars) {
      relevantTokens = NAIVE_ROOT_TOTAL; // all of it happens to be relevant
    } else if (task.type === 'code-review' && task.inApi) {
      relevantTokens = ROOT_RULE.tokens + API_RULE.tokens;
    } else {
      relevantTokens = ROOT_RULE.tokens; // exemplars + api rule are pure waste
    }

    const wastedTokens = tokensLoaded - relevantTokens;

    return {
      status: 'completed',
      taskId: task.id,
      taskType: task.type,
      workingPath: task.workingPath,
      summary: task.summary,
      needsExemplars: task.needsExemplars,
      tokensLoaded,
      relevantTokens,
      wastedTokens,
      contextEfficiency: relevantTokens / tokensLoaded,
      costUsd: costForTokens(tokensLoaded),
      latencyMs: msForTokens(tokensLoaded),
      exemplarWasted: !task.needsExemplars, // exemplars loaded but unused
      filesLoaded: files.length,
      attemptLog,
      durationMs: Date.now() - startedAt,
    };
  }
}
