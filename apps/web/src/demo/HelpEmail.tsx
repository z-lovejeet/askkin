import { Frame } from './DemoFooter';

export function HelpEmail() {
  return (
    <Frame title="Mail">
      <div className="flex h-[calc(100vh-2.5rem)] bg-[#f6f8fc] text-[15px]">
        <aside className="w-56 shrink-0 space-y-1 p-4">
          <button className="mb-4 rounded-2xl bg-[#c2e7ff] px-6 py-4 font-medium">Compose</button>
          {['Inbox', 'Starred', 'Sent', 'Drafts'].map((x) => <p key={x} className="rounded-r-full px-4 py-1.5">{x}</p>)}
        </aside>
        <main className="relative flex-1 p-6">
          <div className="absolute bottom-0 right-10 w-[620px] overflow-hidden rounded-t-xl bg-white shadow-2xl">
            <div className="bg-[#404040] px-4 py-2.5 text-sm text-white">New message</div>
            <div className="px-5 text-slate-700">
              <p className="border-b py-2.5">To</p><p className="border-b py-2.5">Subject</p>
              <p className="h-56 py-3 text-slate-400">Write your message here</p>
              <div className="flex items-center gap-3 py-3">
                <button className="rounded-full bg-[#0b57d0] px-6 py-2 font-medium text-white">Send</button>
                <button className="rounded-lg border px-3 py-2">📎 Attach files</button>
                <button className="rounded-lg border px-3 py-2">Insert photo</button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </Frame>
  );
}
