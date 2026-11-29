import { Frame } from './DemoFooter';

export function HelpPrinter() {
  return (
    <Frame title="Printers & Scanners">
      <div className="flex h-[calc(100vh-2.5rem)] items-center justify-center bg-gradient-to-br from-[#3a6ea5] to-[#6aa6d8]">
        <div className="w-[520px] overflow-hidden rounded-xl bg-white shadow-2xl">
          <div className="flex items-center gap-2 border-b bg-slate-100 px-4 py-2.5 text-sm text-slate-700">
            <span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" /> Printers & Scanners
          </div>
          <div className="space-y-4 p-7 text-[17px]">
            <p className="text-xl font-semibold">Printer offline</p>
            <p className="text-slate-600">"Inkwell 2200" is offline. Check that the printer is turned on and connected to the same Wi-Fi network as this computer.</p>
            <div className="flex gap-3"><button className="rounded-lg bg-[#1a73e8] px-5 py-2.5 font-medium text-white">Troubleshoot</button><button className="rounded-lg border px-5 py-2.5">Cancel</button><button className="rounded-lg border px-5 py-2.5">Printer settings</button></div>
          </div>
        </div>
      </div>
    </Frame>
  );
}
