import { useState } from 'react'
import Game from './Game'
import Incident from './Incident'
import Timeline from './Timeline'
import Tradeoff from './Tradeoff'
import { Button } from './ui'
const games = { 'Trade-offs': Tradeoff, Investigation: Timeline, 'On-call': Incident, Traffic: Game }
export default function Arena() {
  const [tab, setTab] = useState<keyof typeof games>('Trade-offs')
  return <>{(Object.keys(games) as (keyof typeof games)[]).map(k => <Button key={k} className={`mr-2 mb-3 ${k === tab ? 'bg-indigo-600 text-white' : ''}`} aria-pressed={k === tab} onClick={() => setTab(k)}>{k}</Button>)}
    {Object.entries(games).map(([k, G]) => <div key={k} hidden={k !== tab}><G active={k === tab} /></div>)}</>
}
