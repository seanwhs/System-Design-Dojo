import { useEffect, useState } from 'react'
import { Button, Card } from './ui'
// [alert, choices (first is correct), lesson]
const incidents: [string, string[], string][] = [
  ['Database CPU 100% after a product went viral', ['Cache the product page', 'Restart the database', 'Add more app servers'], 'Absorb repeated reads first.'],
  ['Customers report double charges', ['Enforce idempotency keys', 'Shorten timeouts', 'Add a replica'], 'Retries must be harmless.'],
  ['Checkout hangs while recommendations are slow', ['Time out and show popular items', 'Wait longer', 'Restart checkout'], 'Optional features must not block payment.'],
  ['Error rate jumps right after a release', ['Roll back', 'Debug in production', 'Scale out'], 'Mitigate before diagnosing.'],
  ['Queue age is climbing steadily', ['Add consumers or slow producers', 'Delete the queue', 'Raise retention only'], 'A queue only buys time.'],
  ['One shard is far hotter than the rest', ['Split or replicate the hot key', 'Add shards and keep the key', 'Lower the TTL'], 'Skew is a key problem.'],
  ['A secret was pushed to a public repository', ['Revoke and rotate it', 'Delete the commit only', 'Make a note'], 'Assume it was copied.'],
  ['Cache restarts and the database is swamped', ['Shed load and warm gradually', 'Retry everything', 'Turn off timeouts'], 'Protect the source of truth.'],
  ['The chatbot quotes a document the user cannot open', ['Filter permissions at retrieval', 'Ask the model to be discreet', 'Lower temperature'], 'Never give the model forbidden text.'],
  ['Finance and sales report different revenue', ['Agree one owned definition', 'Add another dashboard', 'Run reports more often'], 'Truth needs an owner.'],
  ['A stolen laptop still reaches internal tools', ['Revoke sessions and require device checks', 'Trust the VPN', 'Rename the server'], 'Verify every request.'],
  ['One plug-in crashes the whole billing core', ['Isolate plug-ins', 'Add more plug-ins', 'Remove the logs'], 'Contain extension failures.'],
  ['A config file doubles in size and proxies everywhere start crashing', ['Restore the last good file and halt distribution', 'Add more proxies', 'Assume an attack and block traffic'], 'Validate generated config like user input.'],
  ['A DNS record for a core endpoint is suddenly empty', ['Restore the record and pause the automation', 'Restart every client', 'Add more database nodes'], 'Automation needs a manual override.'],
  ['A popular cache key expires and thousands of requests miss at once', ['Coalesce requests and refresh early', 'Shorten the TTL', 'Delete the cache'], 'Prevent the stampede.'],
  ['A TLS certificate expires at midnight', ['Renew, deploy and automate expiry alerts', 'Disable verification', 'Use plain HTTP'], 'Expiry is a predictable outage.'],
  ['A tool description from a new plug-in tells the agent to read secret files', ['Disable the server and review its access', 'Trust it, it is documentation', 'Add a longer prompt'], 'Tool metadata is untrusted input.'],
  ['A zone goes dark', ['Shift traffic to healthy zones', 'Wait it out', 'Deploy a new feature'], 'Redundancy needs a tested switch.'],
  ['LLM replies queue up as prompts grow longer', ['Cap tokens and bound the queue', 'Remove all timeouts', 'Retry every request'], 'Tokens are the unit of load.'],
  ['An agent keeps calling the same tool in a loop', ['Stop it with step and spend limits', 'Give it more tools', 'Raise the token limit'], 'Autonomy needs bounds.'],
  ['A retrieved web page tells the agent to email customer data', ['Block the action by policy outside the model', 'Ask the model to ignore it', 'Use a larger model'], 'Content is not authority.'],
  ['A bad migration wiped a table in every replica', ['Restore from a point-in-time backup', 'Fail over to a replica', 'Restart the database'], 'Replicas copy mistakes.']]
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
