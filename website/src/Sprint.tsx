import { useEffect, useState } from 'react'
import { sprintQuestion } from './logic'
import { Button, Card } from './ui'
export default function Sprint({ active = true }: { active?: boolean }) {
  const [q, setQ] = useState(sprintQuestion)
  const [s, set] = useState({ n: 0, score: 0, time: 90, on: false, note: '' })
  const over = s.n >= 10 || s.time <= 0
  useEffect(() => {
    if (!active || !s.on || over) return
    const t = setTimeout(() => set(p => ({ ...p, time: p.time - 1 })), 1000)
    return () => clearTimeout(t)
  }, [active, s.on, s.time, over])
  useEffect(() => { if (over) try { if (s.score > Number(localStorage.getItem('sprint-best') ?? 0)) localStorage.setItem('sprint-best', String(s.score)) } catch {} }, [over, s.score])
  const start = () => { setQ(sprintQuestion()); set({ n: 0, score: 0, time: 90, on: true, note: '' }) }
  const answer = (o: string) => { const ok = o === q.right; set({ ...s, n: s.n + 1, score: s.score + Number(ok), note: ok ? 'Correct.' : `The answer was ${q.right}.` }); setQ(sprintQuestion()) }
  if (!s.on) return <Card><h2 className="text-2xl font-bold">Estimation sprint</h2><p className="my-3">10 questions in 90 seconds.</p><Button onClick={start}>Start sprint</Button></Card>
  return <Card><p>Time {s.time}s. Score {s.score}/10.</p>
    {over ? <><h2 className="text-2xl font-bold my-3">You scored {s.score}/10</h2><Button onClick={start}>Sprint again</Button></>
      : <><h2 className="text-xl font-bold my-3">{q.text}</h2>{q.options.map(o => <Button key={o} className="mr-2 mb-2" onClick={() => answer(o)}>{o}</Button>)}</>}
    <p role="status" className="mt-3">{s.note}</p></Card>
}
