/**
 * infrastructure.js — Simulated Claude Code "context engine".
 *
 * Models two concerns:
 *   1. How rule/exemplar files are *resolved* for a given working path.
 *   2. The cost of *materializing* those files into the context window.
 *
 * Typed error classes act as **architectural seams**: a strategy can branch
 * programmatically on failure type — recoverable conditions degrade locally,
 * unrecoverable ones escalate with a structured result instead of a raw throw.
 */
import { ROOT_RULE, API_RULE, EXEMPLARS } from './domain.js';
import { sleep, IO_LATENCY_PER_FILE_MS } from './utils.js';

// ---------------------------------------------------------------------------
// Typed errors = architectural seams
// ---------------------------------------------------------------------------

/**
 * Recoverable: an injection would exceed the prudent context budget for the
 * current task. A resilient strategy catches this and degrades gracefully
 * (e.g. skips exemplar injection) instead of aborting.
 */
export class ContextBudgetExceeded extends Error {
  constructor(requested, budget, task) {
    super(`context budget exceeded: requested ${requested} tok > budget ${budget} tok`);
    this.name = 'ContextBudgetExceeded';
    this.code = 'CONTEXT_BUDGET_EXCEEDED';
    this.recoverable = true;
    this.requested = requested;
    this.budget = budget;
    this.taskId = task?.id;
  }
}

/**
 * Unrecoverable: a rule file could not be resolved/parsed. Must escalate with
 * a structured result rather than bubbling a raw exception.
 */
export class RuleResolutionError extends Error {
  constructor(path, cause) {
    super(`could not resolve rule file: ${path}${cause ? ` (${cause})` : ''}`);
    this.name = 'RuleResolutionError';
    this.code = 'RULE_RESOLUTION_FAILED';
    this.recoverable = false;
    this.path = path;
  }
}

// ---------------------------------------------------------------------------
// Context loader (simulated I/O)
// ---------------------------------------------------------------------------

/**
 * Resolves which rule files apply to a working path and simulates the
 * materialization cost (read + tokenize).
 */
export class ContextLoader {
  /**
   * RESILIENT resolution rule — path-scoped.
   * Root guidance always loads; the heavy api rule + exemplars load ONLY when
   * the working path is inside api/**. This mirrors `.claude/rules/api/`.
   */
  resolveScopedRules(workingPath) {
    const files = [{ ...ROOT_RULE }];
    if (workingPath.startsWith('api/')) {
      files.push({ ...API_RULE });
      files.push(...EXEMPLARS.map((e) => ({ ...e, exemplar: true })));
    }
    return files;
  }

  /**
   * NAIVE resolution rule — global / unconditional.
   * Everything is flattened into root CLAUDE.md, so it is always injected
   * regardless of task or path. No localization, no budget awareness.
   */
  resolveGlobalRules() {
    return [
      { ...ROOT_RULE },
      { ...API_RULE },
      ...EXEMPLARS.map((e) => ({ ...e, exemplar: true })),
    ];
  }

  /** Simulate reading + tokenizing a single rule/exemplar file. */
  async materialize(file) {
    await sleep(IO_LATENCY_PER_FILE_MS);
    return { ...file };
  }
}
