import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { HashRouter, useLocation, NavLink, Link, Routes, Route, useParams } from 'react-router-dom'
import { marked } from 'marked'
import { Button, Card, Logo } from './ui'
import Quiz from './Quiz'
import Arena from './Arena'
import Calc from './Calc'
import Flashcards from './Flashcards'
import Availability from './Availability'
import './index.css'

const pages: Record<string, string> = { foundations: 'Foundations', networking: 'Networking & APIs', scaling: 'Scaling & caching', caching: 'Caching in depth', data: 'Data', storage: 'Storage & indexes', partitioning: 'Partitioning in depth', replication: 'Replication & failover', consistency: 'Consistency models', distributed: 'Distributed systems', consensus: 'Consensus & coordination', idempotency: 'Safe retries', async: 'Messaging', queueing: 'Queues in depth', workflows: 'Workflows & sagas', pipelines: 'Search & pipelines', realtime: 'Real-time', streaming: 'Stream processing', geo: 'Geospatial systems', architecture: 'Architecture styles', dataarch: 'Data architectures', multitenancy: 'Multi-tenancy', secarch: 'Security architectures', auth: 'Identity & auth', privacy: 'Privacy by design', gateway: 'API gateways', edge: 'Edge & clients', reliability: 'Reliability', observability: 'Observability', security: 'Security', delivery: 'Cloud & delivery', cost: 'Cost & capacity', capacity: 'Capacity planning', platform: 'Platforms & Kubernetes', resilience: 'Multi-region & DR', migrations: 'Migrations & compatibility', genai: 'GenAI', inference: 'LLM serving', agents: 'AI agents', mcp: 'Tool protocols & MCP', search: 'Search in depth', interview: 'Interview playbook', katas: 'Use cases', refarch: 'Reference architectures', casebook: 'Casebook', tutorials: 'Tutorials', paths: 'Learning paths', glossary: 'Glossary', downloads: 'Downloads' }

type Progress = { done: string[]; toggle: (s: string) => void }
function Lesson({ dark, home, done, toggle }: { dark: boolean; home?: boolean } & Partial<Progress>) {
  const slug = useParams().slug ?? 'home'
  const ref = useRef<HTMLDivElement>(null)
  const [deep, setDeep] = useState(false)
  useEffect(() => {
    let live = true
    fetch(`${import.meta.env.BASE_URL}content/${home ? 'home' : slug}.md`).then(r => r.ok ? r.text() : 'Page not found').then(async text => {
      const el = ref.current
      if (!live || !el) return
      el.innerHTML = await marked.parse(text)
      el.querySelectorAll('code.language-mermaid').forEach(c => { const p = c.parentElement!; p.className = 'mermaid'; p.textContent = c.textContent })
      const { default: mermaid } = await import('mermaid')
      mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'neutral' })
      await mermaid.run({ nodes: el.querySelectorAll<HTMLElement>('.mermaid') })
    }).catch(() => { if (live && ref.current) ref.current.append('Some content could not load.') })
    return () => { live = false }
  }, [slug, dark, home])
  const order = Object.keys(pages).filter(k => k !== 'downloads'), i = order.indexOf(slug)
  useEffect(() => { window.scrollTo(0, 0) }, [slug])
  return <Card><Button onClick={() => setDeep(!deep)}>{deep ? 'Core view' : 'Deep dive'}</Button><div key={`${slug}${dark}`} ref={ref} className={`md ${deep ? 'all' : ''}`} />
    {!home && i >= 0 && <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
      <span>{i > 0 && <Link className="underline" to={'/' + order[i - 1]}>Previous: {pages[order[i - 1]]}</Link>}</span>
      <Button onClick={() => toggle?.(slug)} aria-pressed={done?.includes(slug)}>{done?.includes(slug) ? '✓ Completed' : 'Mark as complete'}</Button>
      <span>{i < order.length - 1 && <Link className="underline" to={'/' + order[i + 1]}>Next: {pages[order[i + 1]]}</Link>}</span>
    </footer>}</Card>
}

const Hero = () => <section className="hero mb-6 overflow-hidden rounded-3xl p-8 md:p-12 text-white">
  <h1 className="text-4xl md:text-6xl font-extrabold">Train like an architect.</h1>
  <p className="my-4 max-w-xl text-lg">Learn a form, apply it, then spar: 48 lessons, 60 use cases, real incidents, 250+ quiz cards and seven games.</p>
  <Link to="/game" className="mr-3 inline-block rounded-lg bg-amber-300 px-5 py-3 font-bold text-slate-900">Play the games</Link>
  <Link to="/foundations" className="mt-2 inline-block rounded-lg border border-white px-5 py-3 font-bold">Start with foundations</Link>
  <div className="mt-8 flex h-3" aria-hidden="true">{['#fff', '#facc15', '#fb923c', '#22c55e', '#3b82f6', '#92400e', '#000'].map(c => <span key={c} className="flex-1" style={{ background: c }} />)}</div>
</section>

const belts: [string, number, string][] = [['White', 0, '#fff'], ['Yellow', 6, '#facc15'], ['Orange', 12, '#fb923c'], ['Green', 20, '#22c55e'], ['Blue', 28, '#3b82f6'], ['Brown', 36, '#92400e'], ['Black', 44, '#000']]
function Belt({ done }: { done: number }) {
  useLocation()
  const read = (k: string) => { try { return Number(localStorage.getItem(k)) || 0 } catch { return 0 } }
  const points = done + (read('traffic-best') >= 2500 ? 3 : 0) + (read('sprint-best') >= 8 ? 3 : 0)
  const i = belts.filter(b => points >= b[1]).length - 1, next = belts[i + 1]
  return <div className="mb-3 rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-sm">
    <div className="h-3 rounded border border-slate-400" style={{ background: belts[i][2] }} />
    <b>{belts[i][0]} belt</b>, {points} points
    <small className="block">{next ? `${next[1] - points} to ${next[0]}. ` : ''}1 per lesson; 3 for scoring 2,500 in Traffic; 3 for 8/10 in Sprint.</small></div>
}
const stages: [string, string, string][] = [
  ['Basics', '#facc15', 'foundations networking scaling caching data storage partitioning replication consistency'],
  ['Distributed', '#22c55e', 'distributed consensus idempotency async queueing workflows streaming pipelines realtime geo'],
  ['Design', '#3b82f6', 'architecture dataarch multitenancy secarch auth privacy gateway edge interview'],
  ['Operate', '#fb923c', 'reliability observability security delivery cost capacity platform resilience migrations'],
  ['AI systems', '#a855f7', 'genai inference agents mcp search'],
  ['Practise', '#ef4444', 'katas refarch casebook tutorials paths glossary']]
const TopicMap = ({ done }: { done: string[] }) => <section className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Topic map">
  {stages.map(([name, colour, list]) => <div key={name} className="rounded-2xl border border-t-8 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4" style={{ borderTopColor: colour }}>
    <h2 className="mb-2 text-lg font-bold">{name}</h2>
    <ul>{list.split(' ').map(s => <li key={s}><Link className="block py-1 hover:underline" to={'/' + s}>{pages[s]}{done.includes(s) && ' ✓'}</Link></li>)}</ul></div>)}
</section>

function App() {
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('theme') !== 'light' } catch { return true } })
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState<string[]>(() => { try { const v = JSON.parse(localStorage.getItem('done') ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] } })
  const toggle = (s: string) => setDone(old => { const next = old.includes(s) ? old.filter(x => x !== s) : [...old, s]; try { localStorage.setItem('done', JSON.stringify(next)) } catch {} return next })
  const total = Object.keys(pages).length - 1
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch {} }, [dark])
  const links = [['/', 'Home'], ...Object.entries(pages).map(([k, v]) => ['/' + k, v]), ['/quiz', 'Quiz'], ['/flashcards', 'Flashcards'], ['/calculator', 'Calculator'], ['/availability', 'Availability'], ['/game', 'Game']]
  const [query, setQuery] = useState('')
  const [text, setText] = useState<Record<string, string>>({})
  const index = () => Object.keys(pages).forEach(k => { if (!text[k]) fetch(`${import.meta.env.BASE_URL}content/${k}.md`).then(r => r.ok ? r.text() : '').then(t => setText(old => ({ ...old, [k]: t.toLowerCase() }))).catch(() => {}) })
  const q = query.trim().toLowerCase()
  const shown = links.filter(([to, label]) => !q || label.toLowerCase().includes(q) || text[to.slice(1)]?.includes(q))
  return <HashRouter>
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
      <Button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">☰</Button>
      <Link to="/" aria-label="Home" className="flex items-center gap-3"><Logo /><b>System Design Dojo</b></Link><small className="hidden sm:inline">Draft Edition</small>
      <Button className="ml-auto" onClick={() => setDark(!dark)}>{dark ? '☀️ Day' : '🌙 Night'}</Button>
    </header>
    <div className="flex items-start">
      <nav className={`${open ? 'block' : 'hidden'} md:block fixed md:sticky top-16 z-10 w-60 shrink-0 h-[calc(100vh-4rem)] overflow-auto border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3`}>
        <input type="search" aria-label="Search lessons" placeholder="Search lessons" className="mb-2 w-full rounded-lg border px-3 py-1 text-slate-900" value={query} onFocus={index} onChange={e => setQuery(e.target.value)} />
        <Belt done={done.length} />
        <label className="mb-2 block px-1 text-sm">{done.length} of {total} completed<progress className="block w-full" max={total} value={done.length} /></label>
        {shown.map(([to, label]) => <NavLink key={to} to={to} end onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-indigo-600 text-white' : ''}`}>{label}{done.includes(to.slice(1)) && ' ✓'}</NavLink>)}
      </nav>
      <main className="min-w-0 flex-1 max-w-4xl mx-auto p-4 md:p-8"><Routes>
        <Route path="/" element={<><Hero /><TopicMap done={done} /><Lesson dark={dark} home /></>} />
        <Route path="/flashcards" element={<Flashcards />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/game" element={<Arena />} />
        <Route path="/calculator" element={<Calc />} />
        <Route path="/availability" element={<Availability />} />
        <Route path="/:slug" element={<Lesson dark={dark} done={done} toggle={toggle} />} />
      </Routes></main>
    </div>
  </HashRouter>
}
createRoot(document.getElementById('root')!).render(<App />)
