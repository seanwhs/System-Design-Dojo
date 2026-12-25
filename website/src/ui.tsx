import type { ButtonHTMLAttributes, ReactNode } from 'react'
export const Button = ({ className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button {...p} className={`rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium hover:bg-indigo-600 hover:text-white disabled:opacity-60 ${className}`} />
export const Card = ({ children }: { children: ReactNode }) =>
  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">{children}</div>
export const Logo = () => <svg viewBox="0 0 40 40" className="h-10 w-10" role="img" aria-label="Dojo logo">
  <rect width="40" height="40" rx="10" fill="#4f46e5"/><path d="M7 14h26M10 10h20M13 14v18M27 14v18M13 21h14" stroke="#fff" strokeWidth="3" fill="none"/></svg>
