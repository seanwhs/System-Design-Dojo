import { useState } from 'react'
import { parts, waves, cost, problems, type Build } from './logic'
import { Button, Card } from './ui'
const empty: Build = { server: 0, cache: 0, replica: 0, queue: 0 }
export default function Game() {
  const [build, setBuild] = useState(empty)
  const [wave, setWave] = useState(0)
  const [msg, setMsg] = useState('Buy components, then release the traffic.')
  if (wave === waves.length) return <Card><h1 className="text-3xl font-bold">🏆 Black belt! You survived every wave.</h1><Button onClick={() => { setWave(0); setBuild(empty); setMsg('Buy components, then release the traffic.') }}>Play again</Button></Card>
  const [reads, writes, budget] = waves[wave], left = budget - cost(build)
  return <Card><h1 className="text-3xl font-bold">Traffic Dojo: wave {wave + 1}/{waves.length}</h1>
    <p className="my-3">{reads.toLocaleString()} reads/s · {writes.toLocaleString()} writes/s · Budget left: <b>{left}</b></p>
    <p className="text-sm mb-4">Server: 2,000 req/s. Database: 500 reads/s and 600 writes/s. Replica: +1,500 reads/s. Cache absorbs 80%, then 95%. Queue: 2,500 writes/s.</p>
    {(Object.keys(parts) as (keyof Build)[]).map(k => <div key={k} className="flex items-center gap-3 mb-2">
      <span className="w-40">{parts[k].name} ({parts[k].cost})</span>
      <Button aria-label={`Remove ${parts[k].name}`} disabled={!build[k]} onClick={() => setBuild({ ...build, [k]: build[k] - 1 })}>−</Button><b>{build[k]}</b>
      <Button aria-label={`Add ${parts[k].name}`} disabled={build[k] >= parts[k].max || left < parts[k].cost} onClick={() => setBuild({ ...build, [k]: build[k] + 1 })}>+</Button></div>)}
    <Button onClick={() => { const p = problems(build, waves[wave]); if (p.length) setMsg('💥 ' + p.join(' ')); else { setMsg('✅ Wave survived.'); setWave(wave + 1) } }}>Release traffic</Button>
    <Button className="ml-2" onClick={() => { setWave(0); setBuild(empty); setMsg('Buy components, then release the traffic.') }}>Restart</Button>
    <p role="status" className="mt-3">{msg}</p></Card>
}
