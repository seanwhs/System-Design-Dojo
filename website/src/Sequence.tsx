import { useState } from 'react'
import { sequences, gradeOrder } from './sequences'
import { Button, Card } from './ui'
// Shuffle a copy so the order the player clicks is not the stored order.
const shuffle = (steps: string[]) => [...steps].sort(() => Math.random() - 0.5)
export default function Sequence({ active = true }: { active?: boolean }) {
  const [n, setN] = useState(0)
  const [pool, setPool] = useState<string[]>(() => shuffle(sequences[0].steps))
  const [picked, setPicked] = useState<string[]>([])
  const [result, setResult] = useState<{ correctCount: number; firstWrong: number } | null>(null)
  const [score, setScore] = useState({ perfect: 0, played: 0, best: 0 })
  const seq = sequences[n]
  const restart = (i: number) => { setN(i); setPool(shuffle(sequences[i].steps)); setPicked([]); setResult(null) }
  const pick = (step: string) => {
    if (result !== null || !active) return
    const next = [...picked, step]
    setPicked(next)
    setPool(pool.filter(x => x !== step))
    const g = gradeOrder(next, seq.steps)
    const done = next.length === seq.steps.length
    if (g.firstWrong < next.length || done) {
      setResult(g)
      setScore({ perfect: score.perfect + Number(done && g.correctCount === seq.steps.length), played: score.played + 1, best: Math.max(score.best, g.correctCount) })
    }
  }
  return <Card><h2 className="text-2xl font-bold">🔀 Sequence</h2>
    <div className="my-3 flex flex-wrap gap-2">{sequences.map((x, i) => <Button key={x.name} className={i === n ? 'bg-indigo-600 text-white' : ''} aria-pressed={i === n} onClick={() => restart(i)}>{x.name}</Button>)}</div>
    <p className="text-sm my-2">{seq.blurb} Order the {seq.steps.length} steps.</p>
    <ol className="my-3 list-decimal pl-6">{picked.map(s => <li key={s}>{s}</li>)}</ol>
    {result === null ? <div className="my-4 flex flex-wrap gap-2">{pool.map(s => <Button key={s} onClick={() => pick(s)}>{s}</Button>)}</div>
      : <><p className="my-3 font-bold" role="status">{result.correctCount === seq.steps.length ? '🏆 Perfect order. That is the runbook.' : `Stopped at step ${result.firstWrong + 1}: the rest of the order was wrong.`}</p>
        <details className="my-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3"><summary className="cursor-pointer font-bold">Correct order</summary>
          <ol className="mt-2 list-decimal pl-6">{seq.steps.map(s => <li key={s}>{s}</li>)}</ol></details>
        <Button onClick={() => restart(n)}>Replay this sequence</Button></>}
    <p role="status" className="mt-3">{score.played ? `${score.perfect}/${score.played} perfect runs this session. Best: ${score.best} steps in order.` : 'Click the steps in the order you would actually run them.'}</p></Card>
}
