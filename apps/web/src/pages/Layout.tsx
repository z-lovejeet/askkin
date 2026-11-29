import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto max-w-5xl px-4 h-16 flex items-center justify-between" aria-label="Main">
          <Link to="/" className="flex items-center gap-2 font-semibold text-lg">
            <img src="/icons/icon48.png" alt="" className="size-8 rounded-lg" /> AskKin
          </Link>
          <div className="flex gap-5 text-base">
            <Link to="/privacy" className="hover:underline">Privacy</Link>
            <Link to="/demo" className="hover:underline">Demo pages</Link>
            <a href="/family/" className="hover:underline">Kin Family</a>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white text-sm text-ink-600">
        <div className="mx-auto max-w-5xl px-4 py-6 flex flex-wrap gap-4 justify-between">
          <span>AskKin · built on Firebase AI Logic hybrid inference · Apache-2.0</span>
          <span>All demo brands are fictional.</span>
        </div>
      </footer>
    </div>
  );
}
