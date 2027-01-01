import { useState } from 'react'
import { cases } from './investigations'
import { Button, Card } from './ui'
export default function Timeline() {
  const [n, setN] = useState(0)
  const [i, setI] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const c = cases[n]
  const pick = (k: number) => { setN(k); setI(0); setLog([]); setMisses(0) }
  return <Card><h2 className="text-2xl font-bold">🔎 Incident investigation</h2>
    <div className="my-3 flex flex-wrap gap-2">{cases.map((x, k) => <Button key={x.name} aria-pressed={k === n} onClick={() => pick(k)}>{x.name}</Button>)}</div>
    <p className="my-2 text-sm">{c.blurb}</p>
    {log.map((l, k) => <p key={k} className="my-2">{l}</p>)}
    {i < c.steps.length ? <><p className="my-3 font-mono text-sm">{c.steps[i].telemetry}</p>
      {c.steps[i].choices.map(([action, ok, result]) => <Button key={action} className="block w-full text-left mb-2"
        onClick={() => { setLog([...log, `${ok ? '✅' : '⚠️'} ${action}: ${result}`]); ok ? setI(i + 1) : setMisses(misses + 1) }}>{action}</Button>)}</>
      : <><p className="my-3"><b>Postmortem ({misses} wrong turns):</b> {c.debrief}</p>
        <Button onClick={() => pick(n)}>Replay</Button></>}</Card>
}
