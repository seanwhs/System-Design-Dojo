import { useState } from 'react'
import { budgetStep, budgetGrade, budgetFresh, BUDGET_TOTAL, type BudgetState, type BudgetAction } from './logic'
import { Button, Card } from './ui'
const labels: [BudgetAction, string][] = [['ship', 'Ship carefully'], ['risky', 'Ship fast, skip checks'], ['harden', 'Fix reliability debt'], ['pause', 'Hold deploys today']]
export default function Budget({ active = true }: { active?: boolean }) {
  const [s, setS] = useState<BudgetState>(budgetFresh)
  const tail = s.log.slice(-4)
  return <Card><h2 className="text-2xl font-bold">📅 Error budget month</h2>
    <p className="my-2 text-sm">99.9% for 30 days gives you {BUDGET_TOTAL} minutes of error budget. Ship features, but every incident spends the same budget. Reliability debt raises incident risk.</p>
    {s.over ? <><h3 className="text-xl font-bold my-3">{s.spent >= BUDGET_TOTAL ? '💥 Budget exhausted' : '🏁 Month complete'} · Grade: {budgetGrade(s)}</h3>
        <p className="my-2">{s.features} features shipped, {s.spent} of {BUDGET_TOTAL} minutes spent.</p>
        <Button onClick={() => setS(budgetFresh())}>New month</Button></>
      : <><p className="my-2">Day {s.day + 1} of 30 · Features shipped <b>{s.features}</b> · Budget spent <b>{s.spent}</b> / {BUDGET_TOTAL} min · Reliability debt <b>{s.risk}</b></p>
        <div className="h-4 rounded bg-slate-200 dark:bg-slate-800" role="img" aria-label={`Budget spent ${s.spent} of ${BUDGET_TOTAL} minutes`}><div className={`h-4 rounded transition-all ${s.spent > BUDGET_TOTAL * 0.75 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, 100 * s.spent / BUDGET_TOTAL)}%` }} /></div>
        <div className="my-4 grid gap-2 sm:grid-cols-2">{active && labels.map(([a, label]) => <Button key={a} onClick={() => setS(budgetStep(s, a))}>{label}</Button>)}</div>
        <div role="log" className="text-sm">{tail.map((x, n) => <p key={`${s.day}-${n}`}>{x}</p>)}</div></>}
    <p role="status" className="mt-3 font-medium">{s.over ? budgetGrade(s) : s.log.length ? tail[tail.length - 1] : 'Pick one action per day. The month runs itself after that.'}</p></Card>
}
