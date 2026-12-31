import { useState } from 'react'
import { measure, scenarios, missed, type Design } from './logic'
import { Button, Card } from './ui'
const labels = { p99: 'p99 latency (ms)', cost: 'Monthly cost', rpo: 'RPO (s)', rto: 'RTO (min)', ops: 'Operations load' }
export default function Tradeoff() {
  const [n, setN] = useState(0)
  const [d, setD] = useState<Design>({ replicas: 0, cache: false, queue: false, region: 'single' })
  const s = scenarios[n], m = measure(d), bad = missed(d, s)
  return <Card><h2 className="text-2xl font-bold">⚖️ Trade-off round: {s.name}</h2>
    <p className="text-sm my-2">Meet every limit. Figures are invented for practice.</p>
    {scenarios.map((x, i) => <Button key={x.name} className="mr-2" aria-pressed={i === n} onClick={() => setN(i)}>{x.name}</Button>)}
    <label className="block my-3">Read replicas: {d.replicas}<input className="block w-full" type="range" min={0} max={2} value={d.replicas} onChange={e => setD({ ...d, replicas: Number(e.target.value) })} /></label>
    {(['cache', 'queue'] as const).map(k => <label key={k} className="mr-6 capitalize"><input type="checkbox" checked={d[k]} onChange={e => setD({ ...d, [k]: e.target.checked })} /> {k}</label>)}
    <label className="block my-3">Region setup <select className="text-slate-900" value={d.region} onChange={e => setD({ ...d, region: e.target.value as Design['region'] })}>
      <option value="single">Single</option><option value="passive">Active-passive</option><option value="active">Active-active</option></select></label>
    {(Object.keys(labels) as (keyof typeof labels)[]).map(k => <p key={k}>{bad.includes(k) ? '❌' : '✅'} {labels[k]}: {m[k]} (limit {s[k]})</p>)}
    <p role="status" className="mt-3 font-bold">{bad.length ? `${bad.length} limit(s) missed` : n === 0 && !d.replicas && !d.cache && !d.queue && d.region === 'single' ? '🏆 The simplest design already meets every limit. Do not over-build.' : '🏆 All limits met. Can you do it for less?'}</p></Card>
}
