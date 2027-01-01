import { useEffect, useState } from 'react'
import { incidents } from './incidents'
import { Button, Card } from './ui'
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)
const deal = () => shuffle(incidents).map(([q, c, why]) => ({ q, right: c[0], choices: shuffle(c), why }))
export default function Incident({ active = true }: { active?: boolean }) {
  const [deck, setDeck] = useState(deal)
  const [s, setS] = useState({ i: 0, health: 100, score: 0, streak: 0, time: 20, note: '', running: false })
  const over = s.health <= 0 || s.i >= deck.length
  const card = deck[s.i]
  const answer = (choice: string) => setS(p => {
    const ok = choice === card.right
    return { ...p, i: p.i + 1, time: 20, streak: ok ? p.streak + 1 : 0, health: ok ? p.health : p.health - 25,
      score: ok ? p.score + 100 + p.time * 5 + p.streak * 25 : p.score,
      note: `${ok ? '✅ Resolved.' : `💥 Outage! Best move: ${card.right}.`} ${card.why}` }
  })
  useEffect(() => {
    if (!active || !s.running || over) return
    const t = setTimeout(() => s.time > 1 ? setS({ ...s, time: s.time - 1 }) : answer(''), 1000)
    return () => clearTimeout(t)
  })
  const restart = () => { setDeck(deal()); setS({ i: 0, health: 100, score: 0, streak: 0, time: 20, note: '', running: true }) }
  if (!s.running) return <Card><h1 className="text-3xl font-bold">🚨 On-Call Hero</h1><p className="my-3">{incidents.length} incidents, 20 seconds each. Four mistakes and the site is down. Speed and streaks score more.</p><Button onClick={restart}>Start shift</Button></Card>
  return <Card><p>❤️ {s.health}% · ⭐ {s.score} · 🔥 {s.streak}</p><progress className="w-full" max={20} value={s.time} aria-label="Time left" />
    {over ? <><h2 className="text-2xl font-bold my-3">{s.health > 0 ? '🏆 Shift survived!' : '💀 Site down'}</h2><Button onClick={restart}>New shift</Button></>
      : <><h2 className="text-xl font-bold my-3">{card.q}</h2>{card.choices.map(c => <Button key={c} className="block w-full text-left mb-2" onClick={() => answer(c)}>{c}</Button>)}</>}
    <p role="status" className="mt-3">{s.note}</p></Card>
}
