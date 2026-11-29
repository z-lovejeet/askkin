// Message adapters (SPEC B4 #6): read-only DOM readers that find incoming messages.
// The Kin Demo Inbox is the reference adapter used in the video; WhatsApp Web and Gmail are best
// effort (their markup changes often), never write to the page except our badge next to a message.
export interface FoundMessage { id: string; el: HTMLElement; anchor: HTMLElement; text: string; sender: string; channel: string; link?: string }
export interface Adapter { name: string; matches(loc: Location): boolean; find(root: ParentNode): FoundMessage[] }

const txt = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const firstLink = (el: Element) => (el.querySelector('a[href]') as HTMLAnchorElement | null)?.href;

export const kinInbox: Adapter = {
  name: 'kin-demo-inbox',
  matches: (l) => l.pathname.startsWith('/demo/inbox'),
  find: (root) => Array.from(root.querySelectorAll<HTMLElement>('[data-kin-message]')).map((el) => ({
    id: el.dataset.kinMessage!, el, anchor: (el.querySelector('[data-kin-sender]') as HTMLElement) ?? el,
    text: txt(el.querySelector('[data-kin-text]')), sender: el.dataset.sender ?? '', channel: el.dataset.channel ?? 'chat', link: firstLink(el),
  })),
};

export const whatsappWeb: Adapter = {
  name: 'whatsapp-web',
  matches: (l) => l.hostname === 'web.whatsapp.com',
  find: (root) => Array.from(root.querySelectorAll<HTMLElement>('div.message-in')).map((el, i) => {
    const meta = el.querySelector('[data-pre-plain-text]')?.getAttribute('data-pre-plain-text') ?? '';
    const sender = meta.replace(/^\[[^\]]*\]\s*/, '').replace(/:\s*$/, '') || txt(document.querySelector('header span[title]'));
    const body = el.querySelector('span.selectable-text') ?? el;
    return { id: `${meta}|${txt(body).slice(0, 40)}|${i}`, el, anchor: (body as HTMLElement), text: txt(body), sender, channel: 'chat', link: firstLink(el) };
  }),
};

export const gmail: Adapter = {
  name: 'gmail',
  matches: (l) => l.hostname === 'mail.google.com',
  find: (root) => Array.from(root.querySelectorAll<HTMLElement>('div.a3s')).map((el) => {
    const wrap = el.closest('.gs') ?? el.parentElement ?? el;
    const sender = txt(wrap.querySelector('.gD')) || 'Unknown sender';
    return { id: `${sender}|${txt(el).slice(0, 60)}`, el, anchor: (wrap.querySelector('.gD') as HTMLElement) ?? el, text: txt(el).slice(0, 2000), sender, channel: 'email', link: firstLink(el) };
  }),
};

export const ADAPTERS = [kinInbox, whatsappWeb, gmail];
