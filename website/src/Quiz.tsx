import { useState } from 'react'
import { questions, type Q } from './questions'
import { Button, Card } from './ui'
type Stats = Record<string, [number, number]>
const read = (): Stats => { try { return JSON.parse(localStorage.getItem('quiz-stats') ?? '{}') } catch { return {} } }
const topics = ['All', ...new Set(questions.map(q => q[0]))]
export default function Quiz() {
  const [set, setSet] = useState<Q[] | null>(null)
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [wrong, setWrong] = useState<Q[]>([])
  const start = (list: Q[]) => { setSet([...list].sort(() => Math.random() - 0.5)); setI(0); setPick(null); setWrong([]) }
  const stats = read()
  const record = (t: string, ok: boolean) => { const all = read(), [c, n] = all[t] ?? [0, 0]; all[t] = [c + Number(ok), n + 1]; try { localStorage.setItem('quiz-stats', JSON.stringify(all)) } catch {} }
  if (!set) return <Card><h1 className="text-3xl font-bold mb-4">Quiz: {questions.length} questions</h1>
    {topics.map(t => <Button key={t} className="mr-2 mb-2" onClick={() => start(questions.filter(q => t === 'All' || q[0] === t))}>{t}</Button>)}
    {Object.values(stats).some(([c, n]) => c / n < 0.7) && <Button onClick={() => start(questions.filter(q => { const x = stats[q[0]]; return x && x[0] / x[1] < 0.7 }))}>Practise weak topics</Button>}
    {Object.entries(stats).map(([t, [c, n]]) => <p key={t}>{t}: {Math.round(100 * c / n)}% of {n}{c / n < 0.7 ? ' (revise)' : ''}</p>)}
    <a className="underline" download="dojo-progress.json" href={`data:application/json,${encodeURIComponent(JSON.stringify(stats))}`}>Export progress</a></Card>
  if (i >= set.length) return <Card><h1 className="text-3xl font-bold">Score {set.length - wrong.length}/{set.length}</h1>
    {wrong.map(q => <p key={q[1]} className="my-3"><b>{q[1]}</b><br />{q[2][q[3]]}. {q[4]}</p>)}
    {wrong.length > 0 && <Button onClick={() => start(wrong)}>Retry missed</Button>} <Button onClick={() => setSet(null)}>Topics</Button></Card>
  const [topic, text, options, answer, why] = set[i]
  return <Card><small>{topic} · {i + 1}/{set.length}</small><h2 className="text-xl font-bold my-3">{text}</h2>
    {options.map((o, n) => <Button key={o} disabled={pick !== null} className={`block w-full text-left mb-2 ${pick !== null && n === answer ? '!bg-emerald-600 text-white' : pick === n ? '!bg-rose-600 text-white' : ''}`}
      onClick={() => { setPick(n); record(topic, n === answer); if (n !== answer) setWrong([...wrong, set[i]]) }}>{o}</Button>)}
    {pick !== null && <><p className="my-3" role="status">{pick === answer ? 'Correct. ' : 'Not quite. '}{why}</p><Button onClick={() => { setI(i + 1); setPick(null) }}>Next</Button></>}</Card>
}
