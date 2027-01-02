export const parts = { server: { name: 'App server', cost: 100, max: 15 }, cache: { name: 'Cache tier', cost: 150, max: 2 }, replica: { name: 'Read replica', cost: 120, max: 5 }, queue: { name: 'Write queue', cost: 150, max: 2 }, cdn: { name: 'CDN', cost: 200, max: 1 } }
export type Build = Record<keyof typeof parts, number>
export const waves = [[800, 100, 300], [2500, 200, 600], [6000, 500, 1000], [12000, 900, 1500], [20000, 2000, 2000], [30000,2200,2300], [45000,2400,2600], [40000,4800,2600], [12000,1500,1700,1], [45000,3000,2800], [40000,4000,2400], [8000,600,800], [12500,2500,1600,1], [41000,5000,2500], [13000,900,2200], [25000,1200,2800], [6000,400,1200], [41000,5000,3200]]
export const waveNames = ['Opening day', 'First press mention', 'Marketing email', 'Influencer post', 'Holiday sale', 'TV advert', 'Global launch', 'Ticket drop: heavy writes', 'Cache outage!', 'New Year midnight', 'Super Bowl ad', 'Quiet Monday', 'Black Friday: cache outage!', 'New Year finale', 'Server move day', 'Ticket drop encore', 'Quiet Sunday', 'Championship final']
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
  { name: 'Payments', p99: 250, cost: 5000, rpo: 5, rto: 5, ops: 8 },
  { name: 'News site', p99: 350, cost: 2000, rpo: 3600, rto: 240, ops: 3 },
  { name: 'Analytics warehouse', p99: 400, cost: 2800, rpo: 3600, rto: 30, ops: 4 },
  { name: 'Chat service', p99: 150, cost: 4600, rpo: 5, rto: 5, ops: 8 },
  { name: 'IoT ingest', p99: 300, cost: 3000, rpo: 60, rto: 30, ops: 6 },
  { name: 'Search API', p99: 100, cost: 4600, rpo: 3600, rto: 240, ops: 7 },
  { name: 'Nightly reports', p99: 380, cost: 1300, rpo: 3600, rto: 240, ops: 2 },
  { name: 'Design partner demo', p99: 120, cost: 5500, rpo: 5, rto: 5, ops: 8 },
  { name: 'Global news feed', p99: 200, cost: 4000, rpo: 60, rto: 30, ops: 6 },
  { name: 'Weekly batch exports', p99: 500, cost: 1400, rpo: 3600, rto: 240, ops: 3 },
  { name: 'Flash sale day', p99: 60, cost: 6000, rpo: 60, rto: 5, ops: 8 },
  { name: 'Low-cost startup', p99: 450, cost: 1100, rpo: 3600, rto: 240, ops: 1 },
  { name: 'Fintech audit trail', p99: 300, cost: 5500, rpo: 5, rto: 5, ops: 7 }]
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

// ---- v2 calculators ----

// Error budget: what a target really allows over a 30-day window.
export function slo(targetPercent: number, requestsPer30d: number) {
  const bad = Math.max(0, 1 - targetPercent / 100)
  return {
    budgetRequests: Math.round(requestsPer30d * bad),
    budgetMinutes: bad * 30 * 24 * 60,
    goodMinutesPerDay: (1 - bad) * 24 * 60 }
}

// Queueing delay for a shared pool (Erlang C, an approximation for teaching).
export function queueWait(lambda: number, s: number, c: number) {
  const a = lambda * s // offered load in servers
  if (a >= c) return { rho: a / c, waitSeconds: Infinity, p99WaitSeconds: Infinity, inQueue: Infinity }
  let sum = 1, term = 1
  for (let k = 1; k < c; k++) { term *= a / k; sum += term } // sum a^k/k! for k < c
  let top = a
  for (let k = 2; k <= c; k++) top *= a / k // a^c / c!
  const erlangC = (top / (1 - a / c)) / (sum + top / (1 - a / c))
  const waitSeconds = erlangC * s / (c - a)
  return {
    rho: a / c,
    waitSeconds,
    p99WaitSeconds: waitSeconds + Math.log(100) * s / (c - a),
    inQueue: lambda * waitSeconds }
}

// How many shards a table needs after growth, and what each carries.
export function sharding(rows: number, rowBytes: number, growthRowsPerDay: number, days: number, targetShardGb: number, replicas: number) {
  const futureRows = rows + growthRowsPerDay * days
  const totalBytes = futureRows * rowBytes
  const shards = Math.max(1, Math.ceil(totalBytes / (targetShardGb * 1e9)))
  return {
    totalGb: totalBytes / 1e9,
    shards,
    perShardGb: totalBytes / shards / 1e9,
    shardCountWithReplicas: shards * Math.max(1, replicas) }
}

// What a model bill looks like, including a prompt-cache discount.
export function llmCost(reqsPerDay: number, inTok: number, outTok: number, inPrice: number, outPrice: number, cacheHitPct = 0, cachedInPrice = inPrice / 2) {
  const hit = Math.min(100, Math.max(0, cacheHitPct)) / 100
  const daily = reqsPerDay * (inTok * ((1 - hit) * inPrice + hit * cachedInPrice) + outTok * outPrice) / 1e6
  return { daily, monthly: daily * 30, perRequest: reqsPerDay ? daily / reqsPerDay : 0 }
}

// ---- v3 calculators ----

// Cache economics: steady misses, expiry load and the stampede when a cold cache meets full traffic.
export function cacheMath(readsPerSec: number, hitPct: number, ttlSeconds: number, distinctKeys: number, coalesce = 1) {
  const missesPerSec = readsPerSec * (1 - Math.min(100, Math.max(0, hitPct)) / 100)
  const ttl = Math.max(1, ttlSeconds)
  const refreshPerSec = distinctKeys / ttl
  const burst = distinctKeys
  const coalescedBurst = distinctKeys / Math.max(1, coalesce)
  return {
    missesPerSec,
    refreshPerSec,
    burst,
    coalescedBurst }
}

// The celebrity problem: writes to push to every timeline, and what a hybrid pull design shifts to reads.
export function fanout(postsPerDay: number, avgFollowers: number, celebrityPostsPerDay: number, celebrityFollowers: number, pullersPerCelebrityPost: number) {
  const pushWrites = postsPerDay * avgFollowers
  const celebrityWrites = celebrityPostsPerDay * celebrityFollowers
  const hybridWrites = Math.max(0, postsPerDay - celebrityPostsPerDay) * avgFollowers + celebrityPostsPerDay
  const hybridReads = celebrityPostsPerDay * pullersPerCelebrityPost
  return { pushWrites, celebrityWrites, hybridWrites, hybridReads }
}

// ---- error budget game ----

// 99.9% over 30 days is 43 minutes of budget.
export const BUDGET_TOTAL = 43
export type BudgetAction = 'ship' | 'risky' | 'harden' | 'pause'
export type BudgetState = { day: number; features: number; spent: number; risk: number; log: string[]; over: boolean }
export const budgetFresh = (): BudgetState => ({ day: 0, features: 0, spent: 0, risk: 0, log: [], over: false })

// One day of the month. Reliability debt raises the chance of an incident.
export function budgetStep(s: BudgetState, action: BudgetAction, rand: () => number = Math.random): BudgetState {
  if (s.over) return s
  const d: BudgetState = { day: s.day + 1, features: s.features, spent: s.spent, risk: s.risk, log: [...s.log], over: false }
  let p = 0.05 + d.risk * 0.03
  if (action === 'ship') { d.features += 1; d.risk += 1; d.log.push('Shipped a feature carefully.') }
  else if (action === 'risky') { d.features += 2; d.risk += 3; p += d.risk * 0.05; d.log.push('Shipped fast, skipped the checks.') }
  else if (action === 'harden') { d.risk = Math.max(0, d.risk - 2); d.log.push('Paid down reliability debt.') }
  else d.log.push('Held deploys for the day.')
  if (rand() < p) {
    const min = 3 + Math.floor(rand() * 12)
    d.spent += min
    d.log.push(`Incident: ${min} min of error budget gone.`)
  }
  d.over = d.spent >= BUDGET_TOTAL || d.day >= 30
  return d
}

export function budgetGrade(s: BudgetState): string {
  if (s.spent >= BUDGET_TOTAL) return 'C: the budget ran out before the month did.'
  if (s.features >= 8 && s.spent <= 25) return 'S: shipped a lot and kept the budget. Rare.'
  if (s.features >= 6 && s.spent <= 34) return 'A: shipped well with headroom left.'
  if (s.features >= 4) return 'B: shipped something and kept some headroom.'
  return 'C: little shipped, or little budget left.'
}
