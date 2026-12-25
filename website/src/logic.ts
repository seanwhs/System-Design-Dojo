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
