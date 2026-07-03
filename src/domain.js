/**
 * domain.js — Domain model for the Claude Code context-localization demo.
 *
 * Defines the *workload* (a realistic mix of developer tasks performed inside
 * a single repository) and the *context artifacts* (rule files + exemplar
 * endpoint code) that a context strategy may inject into the model's context
 * window.
 *
 * Dependency direction (unidirectional, no cycles):
 *   domain  ◄── infrastructure  ◄── agents  ◄── coordinator  ◄── demo.js
 */

// ---------------------------------------------------------------------------
// Context artifacts
// ---------------------------------------------------------------------------

/** Project-wide guidance that genuinely belongs in root CLAUDE.md. */
export const ROOT_RULE = Object.freeze({
  path: 'CLAUDE.md',
  description: 'Project-wide conventions, build commands, commit style.',
  tokens: 620,
  scope: 'global',
});

/** API-specific authoring rule. Only useful when editing inside api/**. */
export const API_RULE = Object.freeze({
  path: '.claude/rules/api/endpoints.md',
  description: 'Endpoint conventions: routing, validation, error envelope.',
  tokens: 340,
  scope: 'api',
});

/** The 2–3 full exemplar endpoint implementations that boost consistency —
 *  but ONLY when generating a NEW endpoint inside api/**.  */
export const EXEMPLARS = Object.freeze([
  { path: '.claude/rules/api/exemplars/users-endpoint.ts', name: 'users', tokens: 1480 },
  { path: '.claude/rules/api/exemplars/products-endpoint.ts', name: 'products', tokens: 1520 },
  { path: '.claude/rules/api/exemplars/orders-endpoint.ts', name: 'orders', tokens: 1460 },
]);

/** Total tokens of the exemplar bundle. */
export const EXEMPLAR_TOKENS = EXEMPLARS.reduce((s, e) => s + e.tokens, 0); // ≈ 4,460

/** Combined "heavy context" payload (api rule + exemplars). */
export const API_HEAVY_TOKENS = API_RULE.tokens + EXEMPLAR_TOKENS; // ≈ 4,800

/**
 * The NAIVE anti-pattern jams ALL of the above into root CLAUDE.md, so it is
 * permanently present in the context window for every single task.
 */
export const NAIVE_ROOT_TOTAL = ROOT_RULE.tokens + API_RULE.tokens + EXEMPLAR_TOKENS; // ≈ 5,420

// ---------------------------------------------------------------------------
// Task model
// ---------------------------------------------------------------------------

export const TASK_TYPES = Object.freeze({
  CREATE_ENDPOINT: 'create-endpoint',
  BUG_FIX: 'bug-fix',
  CODE_REVIEW: 'code-review',
  REFACTOR: 'refactor',
  DOC_UPDATE: 'doc-update',
});

/** Human-readable emoji per task type (used by logs + UI). */
export const TASK_TYPE_META = Object.freeze({
  [TASK_TYPES.CREATE_ENDPOINT]: { icon: '🛠️', label: 'Create endpoint' },
  [TASK_TYPES.BUG_FIX]: { icon: '🐞', label: 'Bug fix' },
  [TASK_TYPES.CODE_REVIEW]: { icon: '🔎', label: 'Code review' },
  [TASK_TYPES.REFACTOR]: { icon: '♻️', label: 'Refactor' },
  [TASK_TYPES.DOC_UPDATE]: { icon: '📝', label: 'Docs' },
});

/** Build a single task descriptor. */
export function makeTask(id, type, workingPath, summary) {
  const inApi = workingPath.startsWith('api/');
  const needsExemplars = type === TASK_TYPES.CREATE_ENDPOINT && inApi;
  return { id, type, workingPath, summary, inApi, needsExemplars };
}

/**
 * A realistic mixed workload. Most developer interactions are NOT new-endpoint
 * authoring — bug fixes, reviews, refactors and docs dominate. Only 3 of 12
 * tasks here (25%) actually benefit from the exemplar payload.
 */
export function buildWorkload() {
  return [
    makeTask(1, TASK_TYPES.CREATE_ENDPOINT, 'api/invoices/', 'Add POST /api/invoices endpoint'),
    makeTask(2, TASK_TYPES.BUG_FIX, 'src/auth/login.ts', 'Fix token refresh race condition'),
    makeTask(3, TASK_TYPES.CODE_REVIEW, 'src/utils/date.ts', 'Review date-helper pull request'),
    makeTask(4, TASK_TYPES.DOC_UPDATE, 'docs/getting-started.md', 'Update installation steps'),
    makeTask(5, TASK_TYPES.REFACTOR, 'src/db/pool.ts', 'Extract connection-pool class'),
    makeTask(6, TASK_TYPES.BUG_FIX, 'src/api/middleware.ts', 'Fix CORS header ordering'),
    makeTask(7, TASK_TYPES.CREATE_ENDPOINT, 'api/webhooks/', 'Add GET /api/webhooks endpoint'),
    makeTask(8, TASK_TYPES.CODE_REVIEW, 'src/cli/args.ts', 'Review argument parser'),
    makeTask(9, TASK_TYPES.DOC_UPDATE, 'README.md', 'Add status badge to README'),
    makeTask(10, TASK_TYPES.REFACTOR, 'src/logger/index.ts', 'Replace console with structured logger'),
    makeTask(11, TASK_TYPES.BUG_FIX, 'api/health.ts', 'Fix 500 on /api/health probe'),
    makeTask(12, TASK_TYPES.CREATE_ENDPOINT, 'api/reports/', 'Add POST /api/reports endpoint'),
  ];
}
