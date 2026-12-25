import { useState } from 'react'
import { Button, Card } from './ui'
// each step: telemetry, choices as [action, is it right, what happens]
const steps: [string, [string, boolean, string][]][] = [
  ['14:02 · checkout p99 8 s (was 0.4 s) · web CPU 55% · DB CPU 30% · DB pool 100% used · a release shipped yesterday', [
    ['Scale the database', false, 'DB CPU is low. You spent time and nothing changed.'],
    ['Open a slow trace', true, 'The trace shows 7.6 s waiting on the payment provider, inside a DB transaction.'],
    ['Roll back yesterday\'s release', false, 'Latency is unchanged. The release was a red herring.']]],
  ['14:09 · provider p99 6 s · connections held during the call · errors 12%', [
    ['Add retries', false, 'Load on the provider triples and errors rise.'],
    ['Raise the pool to 1,000', false, 'The database now struggles with connections.'],
    ['Set a short timeout, open a breaker, mark orders pending', true, 'Connections are freed. Browsing recovers and payments queue.']]],
  ['14:25 · provider healthy · 1,800 orders pending', [
    ['Charge them all again at once', false, 'Some were already charged. Customers pay twice.'],
    ['Reconcile by idempotency key, then drain at a limited rate', true, 'Every order settles exactly once in your ledger.'],
    ['Delete pending orders', false, 'Paid customers lose their orders.']]]]
export default function Timeline() {
  const [i, setI] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  return <Card><h2 className="text-2xl font-bold">🔎 Incident investigation: slow checkout</h2>
    {log.map((l, n) => <p key={n} className="my-2">{l}</p>)}
    {i < steps.length ? <><p className="my-3 font-mono text-sm">{steps[i][0]}</p>
      {steps[i][1].map(([action, ok, result]) => <Button key={action} className="block w-full text-left mb-2"
        onClick={() => { setLog([...log, `${ok ? '✅' : '⚠️'} ${action}: ${result}`]); ok ? setI(i + 1) : setMisses(misses + 1) }}>{action}</Button>)}</>
      : <><p className="my-3"><b>Postmortem ({misses} wrong turns):</b> never hold a database transaction across a remote call. Add a timeout, breaker, pool alert and reconciliation job.</p>
        <Button onClick={() => { setI(0); setLog([]); setMisses(0) }}>Replay</Button></>}</Card>
}
