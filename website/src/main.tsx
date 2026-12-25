import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Link, Routes, Route, useParams } from 'react-router-dom'
import { marked } from 'marked'
import { Button, Card, Logo } from './ui'
import Quiz from './Quiz'
import Game from './Game'
import Incident from './Incident'
import Timeline from './Timeline'
import Tradeoff from './Tradeoff'
import './index.css'

const pages: Record<string, string> = { foundations: 'Foundations', networking: 'Networking & APIs', scaling: 'Scaling & caching', data: 'Data', distributed: 'Distributed systems', architecture: 'Architecture styles', dataarch: 'Data architectures', secarch: 'Security architectures', async: 'Messaging', pipelines: 'Search & pipelines', realtime: 'Real-time', reliability: 'Reliability', observability: 'Observability', security: 'Security', delivery: 'Cloud & delivery', cost: 'Cost & capacity', genai: 'GenAI', katas: 'Use cases', refarch: 'Reference architectures', tutorials: 'Tutorials', downloads: 'Downloads' }

function Lesson({ dark, home }: { dark: boolean; home?: boolean }) {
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
  return <Card><Button onClick={() => setDeep(!deep)}>{deep ? 'Core view' : 'Deep dive'}</Button><div key={`${slug}${dark}`} ref={ref} className={`md ${deep ? 'all' : ''}`} /></Card>
}

const Hero = () => <section className="mb-6 rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-10 text-white">
  <Logo /><h1 className="mt-4 text-4xl md:text-6xl font-extrabold">Train like an architect.</h1>
  <p className="my-4 max-w-xl text-lg">Learn system design through lessons, diagrams, a quiz and a traffic survival game.</p>
  {[['/foundations', 'Start training'], ['/quiz', 'Take the quiz'], ['/game', 'Play the game']].map(([to, label]) =>
    <Link key={to} to={to} className="mr-3 mt-2 inline-block rounded-lg bg-white px-5 py-3 font-semibold text-indigo-700">{label}</Link>)}
</section>

function App() {
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('theme') !== 'light' } catch { return true } })
  const [open, setOpen] = useState(false)
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch {} }, [dark])
  const links = [['/', 'Home'], ...Object.entries(pages).map(([k, v]) => ['/' + k, v]), ['/quiz', 'Quiz'], ['/game', 'Game']]
  return <HashRouter>
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
      <Button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">☰</Button>
      <Link to="/" aria-label="Home" className="flex items-center gap-3"><Logo /><b>System Design Dojo</b></Link><small className="hidden sm:inline">Draft Edition</small>
      <Button className="ml-auto" onClick={() => setDark(!dark)}>{dark ? '☀️ Day' : '🌙 Night'}</Button>
    </header>
    <div className="flex items-start">
      <nav className={`${open ? 'block' : 'hidden'} md:block fixed md:sticky top-16 z-10 w-60 shrink-0 h-[calc(100vh-4rem)] overflow-auto border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3`}>
        {links.map(([to, label]) => <NavLink key={to} to={to} end onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-indigo-600 text-white' : ''}`}>{label}</NavLink>)}
      </nav>
      <main className="min-w-0 flex-1 max-w-4xl mx-auto p-4 md:p-8"><Routes>
        <Route path="/" element={<><Hero /><Lesson dark={dark} home /></>} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/game" element={<><Tradeoff /><div className="h-6" /><Timeline /><div className="h-6" /><Incident /><div className="h-6" /><Game /></>} />
        <Route path="/:slug" element={<Lesson dark={dark} />} />
      </Routes></main>
    </div>
  </HashRouter>
}
createRoot(document.getElementById('root')!).render(<App />)
