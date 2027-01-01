import { useMemo, useState } from 'react'
import { duels } from './duels'
import { Button, Card } from './ui'
type Side = { a: string; b: string; better: 'a' | 'b'; why: string; scenario: string }
// Swap sides at random so the better design is not always in the same place.
const flip = (d: Side): Side => Math.random() < 0.5 ? d : { ...d, a: d.b, b: d.a, better: d.better === 'a' ? 'b' : 'a' }
export default function Duel({ active = true }: { active?: boolean }) {
  const [seed, setSeed] = useState(0)
  const deck = useMemo<Side[]>(() => duels.map(flip).sort(() => Math.random() - 0.5), [seed])
  const [n, setN] = useState(0)
  const [pick, setPick] = useState<'a' | 'b' | null>(null)
  const [score, setScore] = useState({ right: 0, streak: 0, best: 0 })
  const d = deck[n]
  const choose = (side: 'a' | 'b') => {
    if (pick || !active) return
    const ok = side === d.better
    setPick(side)
    setScore({ right: score.right + Number(ok), streak: ok ? score.streak + 1 : 0, best: Math.max(score.best, ok ? score.streak + 1 : score.best) })
  }
  const next = () => { setPick(null); setN(n + 1) }
  const restart = () => { setSeed(seed + 1); setN(0); setPick(null); setScore({ right: 0, streak: 0, best: 0 }) }
  if (!d) return <Card><h2 className="text-2xl font-bold">🥊 Deck finished</h2>
    <p className="my-3">{score.right}/{deck.length} chosen well. Best streak {score.best}.</p>
    <Button onClick={restart}>Shuffle and replay</Button></Card>
  return <Card><h2 className="text-2xl font-bold">🥊 Design duel</h2>
    <p className="text-sm my-2">Round {n + 1} of {deck.length} · {score.right} chosen well · 🔥 {score.streak}</p>
    <p className="my-3">{d.scenario}</p>
    <Button key="a" className={`block w-full text-left mb-2 ${pick && d.better === 'a' ? '!bg-emerald-600 text-white' : pick === 'a' ? '!bg-rose-600 text-white' : ''}`} onClick={() => choose('a')} disabled={!!pick}>A. {d.a}</Button>
    <Button key="b" className={`block w-full text-left mb-2 ${pick && d.better === 'b' ? '!bg-emerald-600 text-white' : pick === 'b' ? '!bg-rose-600 text-white' : ''}`} onClick={() => choose('b')} disabled={!!pick}>B. {d.b}</Button>
    {pick !== null && <><p className="my-3" role="status">{pick === d.better ? '✅ Good call. ' : '❌ The other design wins here. '}{d.why}</p>
      <Button onClick={next}>Next round</Button></>}
    <p role="status" className="mt-3">{n === 0 && pick === null ? 'There is a defensible winner in each round, but the loser is often right somewhere else.' : ''}</p></Card>
}
