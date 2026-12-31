import { useState } from 'react'
import Game from './Game'
import Sprint from './Sprint'
import Incident from './Incident'
import Timeline from './Timeline'
import Tradeoff from './Tradeoff'
import { Button } from './ui'
const games = { 'Trade-offs': Tradeoff, Investigation: Timeline, 'On-call': Incident, Traffic: Game, Sprint }
const guide: Record<keyof typeof games, [string, string[]]> = {
  'Trade-offs': ['Design a system that meets every limit.', ['Pick a scenario.', 'Change replicas, cache, queue and region setup.', 'Turn every cross into a tick, then try to lower the cost.']],
  Investigation: ['Find the real cause of a slow checkout.', ['Read the telemetry line.', 'Choose one action. A wrong one shows what it cost you.', 'Finish with as few wrong turns as you can.']],
  'On-call': ['Keep the site alive through a shift.', ['Press Start shift. Each incident gives you 20 seconds.', 'Pick the best first move. A mistake costs 25% health.', 'Fast answers and streaks score more.']],
  Traffic: ['Survive ten traffic waves on a budget.', ['Buy parts until all three meters are green.', 'Press Release traffic. A red meter costs one of 3 lives.', 'Keep 20% of the budget unspent for three stars. Parts carry over, and you can sell them.']],
  Sprint: ['Estimate quickly and get the size right.', ['Press Start sprint.', 'Round boldly: a day is about 100,000 seconds.', 'Answer 10 in 90 seconds. 8 correct earns 3 belt points.']] }
export default function Arena() {
  const [tab, setTab] = useState<keyof typeof games>('Trade-offs')
  return <>{(Object.keys(games) as (keyof typeof games)[]).map(k => <Button key={k} className={`mr-2 mb-3 ${k === tab ? 'bg-indigo-600 text-white' : ''}`} aria-pressed={k === tab} onClick={() => setTab(k)}>{k}</Button>)}
    <details open className="mb-4 rounded-2xl border-l-4 border-amber-400 bg-amber-50 dark:bg-slate-900 p-4"><summary className="cursor-pointer font-bold">How to play: {guide[tab][0]}</summary>
      <ol className="mt-2 list-decimal pl-6">{guide[tab][1].map(x => <li key={x}>{x}</li>)}</ol></details>
    {Object.entries(games).map(([k, G]) => <div key={k} hidden={k !== tab}><G active={k === tab} /></div>)}</>
}
