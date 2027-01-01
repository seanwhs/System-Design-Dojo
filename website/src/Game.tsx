import { useState } from 'react'
import { parts, waves, cost, loads, problems, type Build } from './logic'
import { Button, Card } from './ui'
const empty: Build = { server: 0, cache: 0, replica: 0, queue: 0, cdn: 0 }
const names = ['Opening day', 'First press mention', 'Marketing email', 'Influencer post', 'Holiday sale', 'TV advert', 'Global launch', 'Ticket drop: heavy writes', 'Cache outage!', 'New Year midnight', 'Super Bowl ad', 'Quiet Monday', 'Black Friday: cache outage!', 'New Year finale']
const help = { server: 'Handles 2,000 requests/s', cache: 'Cuts database reads by 80%, then 95%', replica: 'Adds 1,500 reads/s', queue: 'Buffers 2,500 writes/s each', cdn: 'Serves 40% of reads at the edge' }
const best = () => { try { return Number(localStorage.getItem('traffic-best')) || 0 } catch { return 0 } }
const fresh = { wave: 0, lives: 3, score: 0, msg: 'Buy components, watch the meters, then release the traffic.' }
export default function Game() {
  const [build, setBuild] = useState(empty)
  const [s, set] = useState(fresh)
  const restart = () => { setBuild(empty); set(fresh) }
  const won = s.wave === waves.length
  if (won || !s.lives) return <Card><h2 className="text-3xl font-bold">{won ? 'Black belt! Every wave survived.' : `The site went down at wave ${s.wave + 1}.`}</h2>
    <p className="my-3">Score {s.score}. Best {best()}.</p><Button onClick={restart}>Play again</Button></Card>
  const wave = waves[s.wave], [reads, writes, budget] = wave, left = budget - cost(build)
  const release = () => {
    const p = problems(build, wave)
    if (p.length) return set({ ...s, lives: s.lives - 1, msg: p.join(' ') })
    const stars = left >= budget * 0.2 ? 3 : left >= budget * 0.08 ? 2 : 1, score = s.score + stars * 100 + left
    try { localStorage.setItem('traffic-best', String(Math.max(best(), score))) } catch {}
    set({ ...s, wave: s.wave + 1, score, msg: `Wave survived: ${'★'.repeat(stars)} (+${stars * 100 + left})` })
  }
  return <Card><h2 className="text-2xl font-bold">Wave {s.wave + 1} of {waves.length}: {names[s.wave]}</h2>
    <p className="my-2">{reads.toLocaleString()} reads/s, {writes.toLocaleString()} writes/s</p>
    <p className="mb-4">Budget left <b>{left}</b> of {budget}. Lives {'♥'.repeat(s.lives)}. Score {s.score}.</p>
    {Object.entries(loads(build, wave)).map(([k, [u, c]]) => <div key={k} className="mb-2"><div className="flex justify-between text-sm"><span>{k}</span><span>{Math.round(u).toLocaleString()} / {c.toLocaleString()}</span></div>
      <div className="h-3 rounded bg-slate-200 dark:bg-slate-800"><div className={`h-3 rounded transition-all ${u > c ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${c ? Math.min(100, 100 * u / c) : 100}%` }} /></div></div>)}
    <div className="my-4 grid gap-2 sm:grid-cols-2">{(Object.keys(parts) as (keyof Build)[]).map(k => <div key={k} className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3">
      <span className="flex-1"><b>{parts[k].name}</b> ({parts[k].cost})<small className="block">{help[k]}</small></span>
      <Button aria-label={`Remove ${parts[k].name}`} disabled={!build[k]} onClick={() => setBuild({ ...build, [k]: build[k] - 1 })}>−</Button><b>{build[k]}</b>
      <Button aria-label={`Add ${parts[k].name}`} disabled={build[k] >= parts[k].max || left < parts[k].cost} onClick={() => setBuild({ ...build, [k]: build[k] + 1 })}>+</Button></div>)}</div>
    <Button onClick={release}>Release traffic</Button> <Button onClick={restart}>Restart</Button>
    <p role="status" className="mt-3 font-medium">{s.msg}</p></Card>
}
