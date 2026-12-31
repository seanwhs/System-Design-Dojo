import { useState } from 'react'
import { questions } from './questions'
import { Button, Card } from './ui'

export default function Flashcards() {
  const topics = ['All', ...new Set(questions.map(q => q[0]))]
  const [topic, setTopic] = useState('All')
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(false)
  const deck = questions.filter(q => topic === 'All' || q[0] === topic)
  const [, prompt, choices, right, why] = deck[i]
  const go = (step: number) => { setI((i + step + deck.length) % deck.length); setShown(false) }
  return <Card><h1 className="text-2xl font-bold">Flashcards</h1>
    <label className="my-3 block">Topic <select className="rounded border text-slate-900" value={topic} onChange={e => { setTopic(e.target.value); setI(0); setShown(false) }}>{topics.map(t => <option key={t}>{t}</option>)}</select></label>
    <p>Card {i + 1} of {deck.length}</p><p className="my-4 text-xl">{prompt}</p>
    <div role="status">{shown && <p className="mb-4"><b>{choices[right]}.</b> {why}</p>}</div>
    <Button className="mr-2" onClick={() => go(-1)}>Previous card</Button>
    <Button className="mr-2" onClick={() => setShown(!shown)}>{shown ? 'Hide answer' : 'Show answer'}</Button>
    <Button onClick={() => go(1)}>Next card</Button></Card>
}
