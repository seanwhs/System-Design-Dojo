export const parts = { server: { name: 'App server', cost: 100, max: 15 }, cache: { name: 'Cache tier', cost: 150, max: 2 }, replica: { name: 'Read replica', cost: 120, max: 5 }, queue: { name: 'Write queue', cost: 150, max: 1 } }
export type Build = Record<keyof typeof parts, number>
export const waves = [[800, 100, 300], [2500, 200, 600], [6000, 500, 1000], [12000, 900, 1500], [20000, 2000, 2000]]
export const cost = (b: Build) => (Object.keys(parts) as (keyof Build)[]).reduce((sum, k) => sum + b[k] * parts[k].cost, 0)
export function problems(b: Build, [reads, writes]: number[]) {
  const out: string[] = []
  if (b.server * 2000 < reads + writes) out.push('App servers are overloaded.')
  if (reads * [1, 0.2, 0.05][b.cache] > 500 + b.replica * 1500) out.push('The database cannot serve the reads.')
  if (writes > (b.queue ? 2500 : 600)) out.push('The database cannot absorb the writes.')
  return out
}

// Illustrative modelling parameters, not benchmarks
export type Design = { replicas: number; cache: boolean; queue: boolean; region: 'single' | 'passive' | 'active' }
export const measure = (d: Design) => {
  const r = { single: [0, 0, 3600, 240, 0], passive: [0, 1200, 60, 30, 2], active: [60, 2500, 5, 1, 4] }[d.region]
  return {
    p99: 400 - d.replicas * 40 - (d.cache ? 200 : 0) - (d.queue ? 40 : 0) - r[0],
    cost: 1000 + d.replicas * 300 + (d.cache ? 400 : 0) + (d.queue ? 300 : 0) + r[1],
    rpo: r[2], rto: r[3],
    ops: 1 + (d.replicas ? 1 : 0) + Number(d.cache) + Number(d.queue) + r[4] }
}
export const scenarios = [
  { name: 'Internal tool', p99: 500, cost: 1500, rpo: 3600, rto: 240, ops: 2 },
  { name: 'Online shop', p99: 180, cost: 3500, rpo: 60, rto: 30, ops: 6 },
  { name: 'Payments', p99: 250, cost: 5000, rpo: 5, rto: 5, ops: 8 }]
export const missed = (d: Design, s: typeof scenarios[number]) => (['p99', 'cost', 'rpo', 'rto', 'ops'] as const).filter(k => measure(d)[k] > s[k])

export function estimate(daily: number, peak: number, bytes: number, writePct: number, days: number, hitPct: number) {
  const qps = daily / 86400, writes = daily * writePct / 100
  return { 'Average requests/s': qps, 'Peak requests/s': qps * peak, 'Stored GB (one copy)': writes * bytes * days / 1e9, 'Peak database reads/s': qps * peak * (1 - writePct / 100) * (1 - hitPct / 100) }
}

// Assumes failures are independent, which real systems often break.
export function availability(parts: number[], copies: number) {
  const total = parts.reduce((a, p) => a * (1 - (1 - p / 100) ** copies), 1)
  return { percent: total * 100, minutesDownPer30Days: (1 - total) * 30 * 24 * 60 }
}
