import { Plus, Search, Smile } from 'lucide-react';
import { Frame } from './DemoFooter';

const chats = [['Family Group', 'Please send the photos from Sunday!'], ['Priya', 'See you at the temple'], ['Book Club', 'Next book is on the table'], ['Rahul', 'Call me when free']];

export function HelpChatApp() {
  return (
    <Frame title="ChatApp">
      <div className="flex h-[calc(100vh-2.5rem)] bg-[#efeae2] text-[15px]">
        <aside className="w-[340px] shrink-0 border-r border-slate-300 bg-white">
          <div className="flex items-center justify-between bg-[#f0f2f5] px-4 py-3 font-semibold">ChatApp <Search className="size-5 text-slate-500" /></div>
          {chats.map(([n, last], i) => (
            <div key={n} className={`border-b border-slate-100 px-4 py-3.5 ${i === 0 ? 'bg-[#f0f2f5]' : ''}`}>
              <p className="font-medium">{n}</p><p className="truncate text-sm text-slate-500">{last}</p>
            </div>
          ))}
        </aside>
        <section className="relative flex flex-1 flex-col">
          <header className="bg-[#f0f2f5] px-5 py-3 font-semibold">Family Group</header>
          <div className="flex-1 space-y-2 p-6">
            <p className="w-fit max-w-md rounded-lg bg-white px-3 py-2 shadow-sm">Please send the photos from Sunday!</p>
            <p className="ml-auto w-fit max-w-md rounded-lg bg-[#d9fdd3] px-3 py-2 shadow-sm">Yes, sending now</p>
          </div>
          <div className="absolute bottom-20 left-6 w-64 rounded-2xl bg-white py-2 shadow-xl" role="menu" aria-label="Attach">
            {['Document', 'Photos & Videos', 'Camera', 'Contact', 'Poll'].map((x) => <button key={x} role="menuitem" className="block w-full px-5 py-3 text-left hover:bg-slate-50">{x}</button>)}
          </div>
          <footer className="flex items-center gap-3 bg-[#f0f2f5] px-4 py-3">
            <Plus className="size-6 text-slate-600" aria-label="Attach" /><Smile className="size-6 text-slate-600" />
            <input className="flex-1 rounded-lg bg-white px-4 py-2.5 outline-none" placeholder="Type a message" />
          </footer>
        </section>
      </div>
    </Frame>
  );
}
