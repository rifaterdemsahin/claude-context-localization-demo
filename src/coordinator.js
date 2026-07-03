/**
 * coordinator.js — Orchestrates a simulated Claude Code "session".
 *
 * Runs the mixed workload through a duck-typed agent (naive OR resilient —
 * both implement `async runTask(task) -> Result`) and aggregates architectural
 * metrics that make the efficiency story quantitative.
 */
import { buildWorkload, TASK_TYPE_META } from './domain.js';
import { sumBy, pct, fmt } from './utils.js';

export class SessionCoordinator {
  constructor(agent) {
    this.agent = agent;
    this.results = [];
    this.events = [];
  }

  async run({ verbose = false } = {}) {
    const tasks = buildWorkload();
    this.results = [];
    this.events = [];

    for (const task of tasks) {
      const meta = TASK_TYPE_META[task.type];
      const result = await this.agent.runTask(task);
      this.results.push(result);
      this.events.push({
        taskId: task.id,
        icon: meta.icon,
        type: meta.label,
        path: task.workingPath,
        summary: task.summary,
        tokensLoaded: result.tokensLoaded,
        wasted: result.wastedTokens,
        exemplarWasted: result.exemplarWasted,
        efficiency: result.contextEfficiency,
      });
      if (verbose) {
        const tag = result.exemplarWasted ? '⚠️ exemplars loaded but unused' : '✓ relevant-only';
        process.stdout.write(
          `  #${String(task.id).padStart(2, '0')} ${meta.icon} ${task.workingPath.padEnd(22)} → ${fmt(result.tokensLoaded).padStart(6)} tok  [${tag}]\n`
        );
      }
    }
    return this.summarize();
  }

  /** Aggregate per-session architectural metrics. */
  summarize() {
    const n = this.results.length;
    const totalTokens = sumBy(this.results, (r) => r.tokensLoaded);
    const relevantTokens = sumBy(this.results, (r) => r.relevantTokens);
    const wastedTokens = sumBy(this.results, (r) => r.wastedTokens);
    const costUsd = sumBy(this.results, (r) => r.costUsd);
    const latencyMs = sumBy(this.results, (r) => r.latencyMs);
    const exemplarWasteEvents = this.results.filter((r) => r.exemplarWasted).length;
    const endpointTasks = this.results.filter((r) => r.needsExemplars).length;

    return {
      agent: this.agent.name,
      label: this.agent.label,
      strategy: this.agent.strategy,
      taskCount: n,
      endpointTasks,
      totalInputTokens: totalTokens,
      relevantTokens,
      wastedTokens,
      contextEfficiency: pct(relevantTokens, totalTokens) / 100, // 0..1
      avgTokensPerTask: totalTokens / n,
      exemplarWasteEvents, // tasks where exemplars were force-loaded but unused
      costUsd,
      latencyMs,
      events: this.events,
      results: this.results,
    };
  }
}
