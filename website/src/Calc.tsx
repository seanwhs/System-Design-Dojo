import { useState } from 'react'
import { estimate } from './logic'
import { Card } from './ui'
const fields = [['Requests per day', 10000000], ['Peak factor', 3], ['Bytes per write', 1000], ['Writes (%)', 10], ['Retention (days)', 365], ['Cache hit ratio (%)', 90]] as const
export default function Calc() {
  const [v, setV] = useState<number[]>(fields.map(f => f[1]))
  const [d, p, b, w, r, h] = v
  return <Card><h1 className="text-3xl font-bold mb-4">Estimation scratchpad</h1>
    {fields.map(([label], i) => <label key={label} className="block mb-2">{label}
      <input type="number" min={0} className="block w-full rounded border px-3 py-1 text-slate-900" value={v[i]} onChange={e => setV(v.map((x, j) => j === i ? Number(e.target.value) : x))} /></label>)}
    {Object.entries(estimate(d, p, b, w, r, h)).map(([k, n]) => <p key={k}>{k}: <b>{n.toLocaleString(undefined, { maximumFractionDigits: 1 })}</b></p>)}</Card>
}
