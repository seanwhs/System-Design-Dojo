export const parts = { server: { name: 'App server', cost: 100, max: 15 }, cache: { name: 'Cache tier', cost: 150, max: 2 }, replica: { name: 'Read replica', cost: 120, max: 5 }, queue: { name: 'Write queue', cost: 150, max: 2 }, cdn: { name: 'CDN', cost: 200, max: 1 } }
export type Build = Record<keyof typeof parts, number>
export const waves = [[800, 100, 300], [2500, 200, 600], [6000, 500, 1000], [12000, 900, 1500], [20000, 2000, 2000], [30000,2200,2300], [45000,2400,2600], [40000,4800,2600], [12000,1500,1700,1], [45000,3000,2800]]
export const cost = (b: Build) => (Object.keys(parts) as (keyof Build)[]).reduce((sum, k) => sum + (b[k] ?? 0) * parts[k].cost, 0)
// [used, capacity] per tier. A fourth wave value of 1 means the cache is down.
export function loads(b: Build, [reads, writes, , cold]: number[]) {
  const r = reads * (b.cdn ? 0.6 : 1)
  return {
    'App servers': [r + writes, b.server * 2000],
    'Database reads': [r * (cold ? 1 : [1, 0.2, 0.05][b.cache]), 500 + b.replica * 1500],
    'Database writes': [writes, b.queue ? b.queue * 2500 : 600] }
}
export function problems(b: Build, wave: number[]) {
  const why = ['App servers are overloaded: add servers, or a CDN to shed static reads.', wave[3] ? 'The cache is down: only replicas and the CDN can carry reads.' : 'The database cannot serve the reads: add cache or replicas.', 'The database cannot absorb the writes: add a write queue.']
  return Object.values(loads(b, wave)).flatMap(([used, cap], i) => used > cap ? [why[i]] : [])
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

export function sprintQuestion(rand = Math.random) {
  const pick = (a: number[]) => a[Math.floor(rand() * a.length)]
  const n = pick([2, 5, 10, 20, 50]), kind = pick([0, 1, 2])
  const [text, answer, unit] = kind === 0 ? [`${n}M requests a day is about how many per second?`, Math.round(n * 1e6 / 86400), '/s']
    : kind === 1 ? [`${n}M writes a day at 2 KB each is how much per day?`, n * 2, ' GB']
    : [`${n},000 reads/s with a 90% cache hit ratio. Database reads per second?`, n * 100, '/s']
  const options = [answer / 10, answer, answer * 10].map(v => `${Number(v.toFixed(1)).toLocaleString('en-US')}${unit}`)
  return { text: String(text), right: options[1], options: options.sort(() => rand() - 0.5) }
}
