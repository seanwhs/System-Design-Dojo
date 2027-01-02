import { useState } from 'react'
import { estimate, slo, queueWait, sharding, llmCost, cacheMath, fanout } from './logic'
import { Link } from 'react-router-dom'
import { Button, Card } from './ui'
const tabs = ['Estimate', 'SLO budget', 'Queueing', 'Sharding', 'LLM cost', 'Cache & stampede', 'Fan-out'] as const
type Tab = typeof tabs[number]
const Row = ({ label, value, set, step = 1 }: { label: string; value: number; set: (n: number) => void; step?: number }) =>
  <label className="block mb-2">{label}
    <input type="number" min={0} step={step} className="block w-full rounded border px-3 py-1 text-slate-900" value={value} onChange={e => set(Number(e.target.value))} /></label>
const Out = ({ rows }: { rows: [string, number][] }) => <>{rows.map(([k, n]) => <p key={k}>{k}: <b>{Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: n < 10 ? 2 : 1 }) : '∞'}</b></p>)}</>
export default function Calc() {
  const [tab, setTab] = useState<Tab>('Estimate')
  const [e, setE] = useState([10000000, 3, 1000, 10, 365, 90])
  const [slo_, setSlo] = useState([99.9, 2000000])
  const [q, setQ] = useState([500, 0.2, 8])
  const [sh, setSh] = useState([500000000, 800, 2000000, 730, 200, 3])
  const [ll, setLl] = useState([50000, 4000, 500, 3, 12, 60, 1.5])
  const [cm, setCm] = useState([20000, 95, 3600, 200000, 10])
  const [fo, setFo] = useState([1000000, 300, 500, 50000000, 200000])
  const tabBtn = (t: Tab) => <Button key={t} className={`mr-2 mb-2 ${t === tab ? 'bg-indigo-600 text-white' : ''}`} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</Button>
  const est = estimate(e[0], e[1], e[2], e[3], e[4], e[5])
  const sl = slo(slo_[0], slo_[1])
  const qq = queueWait(q[0], Math.max(0.001, q[1]), Math.max(1, Math.round(q[2])))
  const sd = sharding(sh[0], sh[1], sh[2], sh[3], Math.max(0.01, sh[4]), sh[5])
  const lc = llmCost(ll[0], ll[1], ll[2], ll[3], ll[4], ll[5], ll[6])
  const ca = cacheMath(cm[0], cm[1], cm[2], cm[3], Math.max(1, cm[4]))
  const fa = fanout(fo[0], fo[1], fo[2], fo[3], fo[4])
  return <Card><h1 className="text-3xl font-bold mb-2">Estimation scratchpad</h1>
    <div className="mb-4">{tabs.map(tabBtn)}</div>
    {tab === 'Estimate' && <><p className="text-sm my-2">From daily traffic to peak load, storage and cache misses. See <Link className="underline" to="/foundations">foundations</Link> for the formulas.</p>
      {['Requests per day', 'Peak factor', 'Bytes per write', 'Writes (%)', 'Retention (days)', 'Cache hit ratio (%)'].map((label, i) =>
        <Row key={label} label={label} value={e[i]} set={n => setE(e.map((x, j) => j === i ? n : x))} />)}
      <Out rows={Object.entries(est).map(([k, n]) => [k, n])} /></>}
    {tab === 'SLO budget' && <><p className="text-sm my-2">What a target allows you to get wrong in 30 days. See <Link className="underline" to="/reliability">reliability</Link> for burn-rate alerts.</p>
      <Row label="Target (%)" value={slo_[0]} step={0.001} set={n => setSlo([n, slo_[1]])} />
      <Row label="Requests per 30 days" value={slo_[1]} set={n => setSlo([slo_[0], n])} />
      <Out rows={[['Bad requests allowed', sl.budgetRequests], ['Downtime minutes allowed', sl.budgetMinutes], ['Good minutes per day', sl.goodMinutesPerDay]]} /></>}
    {tab === 'Queueing' && <><p className="text-sm my-2">Wait time for a shared pool of servers (Erlang C approximation). Utilisation near 1 explodes. See <Link className="underline" to="/capacity">capacity</Link>.</p>
      <Row label="Requests per second" value={q[0]} set={n => setQ([n, q[1], q[2]])} />
      <Row label="Seconds per request" value={q[1]} step={0.01} set={n => setQ([q[0], n, q[2]])} />
      <Row label="Servers" value={q[2]} set={n => setQ([q[0], q[1], n])} />
      <Out rows={[['Utilisation', qq.rho], ['Average wait (s)', qq.waitSeconds], ['p99 wait (s)', qq.p99WaitSeconds], ['Requests in queue', qq.inQueue]]} /></>}
    {tab === 'Sharding' && <><p className="text-sm my-2">Rows today, growth, and a comfortable size per shard. See <Link className="underline" to="/partitioning">partitioning</Link> for key choice.</p>
      {['Rows today', 'Bytes per row', 'Rows added per day', 'Plan horizon (days)', 'GB per shard target', 'Replicas per shard'].map((label, i) =>
        <Row key={label} label={label} value={sh[i]} set={n => setSh(sh.map((x, j) => j === i ? n : x))} />)}
      <Out rows={[['Total GB at horizon', sd.totalGb], ['Shards needed', sd.shards], ['GB per shard', sd.perShardGb], ['Shard copies incl. replicas', sd.shardCountWithReplicas]]} /></>}
    {tab === 'LLM cost' && <><p className="text-sm my-2">Daily and monthly model spend, with a prompt-cache discount. See <Link className="underline" to="/inference">inference</Link>.</p>
      {['Requests per day', 'Input tokens per request', 'Output tokens per request', 'Input $ per 1M', 'Output $ per 1M', 'Cache hit (%)', 'Cached input $ per 1M'].map((label, i) =>
        <Row key={label} label={label} value={ll[i]} step={i >= 3 && i !== 5 ? 0.1 : 1} set={n => setLl(ll.map((x, j) => j === i ? n : x))} />)}
      <Out rows={[['Daily $', lc.daily], ['Monthly $', lc.monthly], ['$ per request', lc.perRequest]]} /></>}
    {tab === 'Cache & stampede' && <><p className="text-sm my-2">Steady misses are affordable; the stampede when the whole key population misses at once is not. See <Link className="underline" to="/caching">caching</Link>.</p>
      {['Reads per second', 'Hit ratio (%)', 'TTL (seconds)', 'Distinct keys', 'Concurrent misses per key (coalescing)'].map((label, i) =>
        <Row key={label} label={label} value={cm[i]} set={n => setCm(cm.map((x, j) => j === i ? n : x))} />)}
      <Out rows={[['Misses to origin/s', ca.missesPerSec], ['Steady refresh/s (keys ÷ TTL)', ca.refreshPerSec], ['Cold-start burst (requests/s)', ca.burst], ['Coalesced burst (requests/s)', ca.coalescedBurst]]} /></>}
    {tab === 'Fan-out' && <><p className="text-sm my-2">Push every post to every timeline vs a hybrid that pulls celebrity posts at read time. See <Link className="underline" to="/data">data</Link>.</p>
      {['Posts per day', 'Average followers', 'Celebrity posts per day', 'Celebrity followers', 'Readers per celebrity post'].map((label, i) =>
        <Row key={label} label={label} value={fo[i]} set={n => setFo(fo.map((x, j) => j === i ? n : x))} />)}
      <Out rows={[['Full push writes/day', fa.pushWrites], ['Celebrity push writes/day', fa.celebrityWrites], ['Hybrid writes/day', fa.hybridWrites], ['Hybrid celebrity reads/day', fa.hybridReads]]} /></>}
  </Card>
}
