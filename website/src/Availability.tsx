import { useState } from 'react'
import { Card } from './ui'
import { availability } from './logic'

export default function Availability() {
  const [parts, setParts] = useState([99.9, 99.95, 99.9])
  const [copies, setCopies] = useState(1)
  const r = availability(parts, copies)
  const field = 'ml-2 w-28 rounded-lg border px-2 py-1 text-slate-900'
  return <Card><h1 className="text-2xl font-bold">Availability calculator</h1>
    <p className="my-2">A request needs every tier. Redundant copies of a tier help only if they fail independently.</p>
    {['Load balancer', 'Service', 'Database'].map((name, i) => <label key={name} className="my-2 block">{name} %
      <input type="number" min="0" max="100" step="0.01" className={field} value={parts[i]} onChange={e => setParts(parts.map((p, j) => j === i ? Math.min(100, Math.max(0, +e.target.value)) : p))} /></label>)}
    <label className="my-2 block">Copies of each tier
      <input type="number" min="1" max="5" className={field} value={copies} onChange={e => setCopies(Math.min(5, Math.max(1, Math.floor(+e.target.value))))} /></label>
    <p className="mt-4 text-xl" role="status"><b>{r.percent.toFixed(4)}%</b> available, about {r.minutesDownPer30Days.toFixed(1)} minutes down per 30 days</p>
  </Card>
}
