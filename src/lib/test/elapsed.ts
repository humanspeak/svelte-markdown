import { performance as realPerformance } from 'node:perf_hooks'

/**
 * Runs `fn` once and reports how long it took on a real monotonic clock.
 *
 * The shared Vitest setup installs fake timers, which freeze the global
 * `performance.now()`, so timing budgets must read `node:perf_hooks` directly.
 *
 * @param fn - The work to time.
 * @returns The value `fn` returned and the elapsed wall-clock milliseconds.
 */
export const elapsed = <T>(fn: () => T): { result: T; ms: number } => {
    const started = realPerformance.now()
    const result = fn()
    return { result, ms: realPerformance.now() - started }
}

/**
 * Budget for inputs sized so that quadratic scanning takes several seconds and
 * linear scanning takes a few milliseconds. The gap keeps the assertion stable
 * on slow CI runners.
 */
export const LINEAR_BUDGET_MS = 1000
