import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

const nav = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 transition-colors hover:bg-kin-teal-50 ${isActive ? 'text-kin-teal-700 font-semibold' : 'text-ink-600'}`;

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5" aria-label="Main">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <img src="/icons/icon128.png" alt="" className="size-8 rounded-[9px]" /> AskKin
          </Link>
          <div className="flex items-center gap-1 text-[15px]">
            <NavLink to="/privacy" className={nav}>Privacy</NavLink>
            <NavLink to="/demo" className={nav}>Demo pages</NavLink>
            <a href="/family/" className="ml-2 hidden sm:inline-flex h-10 items-center rounded-xl bg-ink-900 px-4 font-semibold text-white hover:bg-kin-teal-900">Open Kin Family</a>
          </div>
        </nav>
      </header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 text-[15px] text-ink-600 md:grid-cols-[1fr_auto]">
          <div>
            <p className="flex items-center gap-2 font-semibold text-ink-900"><img src="/icons/icon48.png" alt="" className="size-6 rounded-md" /> AskKin</p>
            <p className="mt-2 max-w-md">Help without the screen share. Built on Firebase AI Logic hybrid inference: Gemini Nano in Chrome, Gemini in the cloud only for redacted text.</p>
          </div>
          <div className="flex flex-col gap-1 md:text-right">
            <Link to="/privacy" className="hover:text-ink-900">What runs where</Link>
            <Link to="/demo" className="hover:text-ink-900">Training demo pages</Link>
            <span>Open source, Apache-2.0. Demo brands are fictional.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
