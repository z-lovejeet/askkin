export function DemoFooter() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] bg-ink-900/90 px-4 py-2 text-center text-sm font-medium text-white">
      AskKin training demo · fictional brand · nothing is collected. <a href="/demo" className="underline">All demos</a>
    </div>
  );
}
/** Browser-ish frame so demo screens look like real apps without real branding. */
export function Frame({ children, title }: { children: React.ReactNode; title: string }) {
  return <div className="min-h-screen pb-10" title={title}>{children}<DemoFooter /></div>;
}
