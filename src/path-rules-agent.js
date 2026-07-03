/**
 * path-rules-agent.js — ✅ THE ANSWER ("Resilient").
 *
 * Mirrors the recommended solution: keep the heavy exemplar code + API rules
 * inside `.claude/rules/api/`, a PATH-SCOPED location that Claude Code loads
 * dynamically ONLY when file operations occur inside api/**.
 *
 * Architectural properties demonstrated here:
 *   • Localization — context is resolved by working path, not globally.
 *   • Budget guard — a typed ContextBudgetExceeded seam is caught locally and
 *     degrades gracefully (skip injection) rather than aborting or bloat-loading.
 *   • Structured escalation — returns a rich Result
 *     { status, partialResults, attemptLog, tokensSavedVsRoot, errorContext }
 *     instead of throwing raw exceptions.
 *
 * Same duck-typed contract as RootContextAgent:
 *   async runTask(task) -> Result
 */
import { ContextLoader, ContextBudgetExceeded } from './infrastructure.js';
import { NAIVE_ROOT_TOTAL, ROOT_RULE } from './domain.js';
import { msForTokens, costForTokens } from './utils.js';

export class PathRulesAgent {
  constructor() {
    this.name = 'resilient-path-rules';
    this.label = '✅ Resilient — .claude/rules/api/ scoped to api/**';
    this.strategy = 'path-scoped';
    this.loader = new ContextLoader();
  }

  async runTask(task) {
    const startedAt = Date.now();
    const attemptLog = [];
    const errorContext = [];

    // Localize: resolve ONLY the rules that match this working path.
    const files = this.loader.resolveScopedRules(task.workingPath);

    // Prudent per-task budget. Endpoint authoring legitimately needs the heavy
    // payload; everything else should stay near root-guidance size. This budget
    // is the architectural seam that protects the context window from bloat.
    const budget = task.needsExemplars
      ? NAIVE_ROOT_TOTAL + 1000
      : ROOT_RULE.tokens + 200;

    let tokensLoaded = 0;
    let tokensSavedVsRoot = 0;
    const injected = [];

    for (const f of files) {
      const projected = tokensLoaded + f.tokens;

      // Budget guard: would this file blow the context budget for this task?
      if (projected > budget) {
        const err = new ContextBudgetExceeded(projected, budget, task);
        attemptLog.push({
          seq: attemptLog.length + 1,
          event: 'budget-guard',
          path: f.path,
          requested: projected,
          budget,
          recoverable: err.recoverable,
          note: 'caught locally → graceful degradation (skip injection)',
        });
        errorContext.push({
          type: err.code,
          recoverable: err.recoverable,
          message: err.message,
          degradedAction: 'skip-file',
        });
        tokensSavedVsRoot += f.tokens; // we deliberately did NOT load it
        continue; // ✅ recover locally instead of throwing
      }

      const file = await this.loader.materialize(f);
      tokensLoaded += file.tokens;
      injected.push(file.path);
      attemptLog.push({
        seq: attemptLog.length + 1,
        event: 'inject',
        path: file.path,
        tokens: file.tokens,
        relevant: true,
        note: 'path-scoped load',
      });
    }

    // Because resolution is path-accurate, everything loaded is relevant.
    const relevantTokens = tokensLoaded;
    const wastedTokens = 0;

    // Account for the context we *avoided* loading vs the naive flat bundle.
    tokensSavedVsRoot += Math.max(0, NAIVE_ROOT_TOTAL - tokensLoaded);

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
      contextEfficiency: tokensLoaded === 0 ? 1 : relevantTokens / tokensLoaded,
      costUsd: costForTokens(tokensLoaded),
      latencyMs: msForTokens(tokensLoaded),
      exemplarWasted: false, // never loads exemplars outside api/**
      filesLoaded: injected.length,
      tokensSavedVsRoot,
      attemptLog,
      errorContext,
      durationMs: Date.now() - startedAt,
    };
  }
}
