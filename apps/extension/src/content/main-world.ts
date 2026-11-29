// Runs in the PAGE's JavaScript world at document_start (manifest world: MAIN) to observe pop-up
// takeover tricks that an isolated content script cannot see: fullscreen requests, beforeunload traps,
// repeated alerts, autoplaying audio. It only reports signals; it never reads form values.
(() => {
  // Also record on the <html> element: these tricks often run before the isolated content script loads,
  // so a postMessage alone would be missed. The DOM is shared between worlds.
  const post = (signal: string) => {
    const el = document.documentElement;
    const cur = new Set((el.dataset.askkinSig ?? '').split(',').filter(Boolean));
    cur.add(signal); el.dataset.askkinSig = [...cur].join(',');
    window.postMessage({ __askkin: 'signal', signal }, '*');
  };
  const rfs = Element.prototype.requestFullscreen;
  if (rfs) Element.prototype.requestFullscreen = function (this: Element, ...a: Parameters<typeof rfs>) { post('fullscreen'); return rfs.apply(this, a); };
  const ael = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, ...rest: unknown[]) {
    if (type === 'beforeunload' && this === window) post('beforeunload');
    return (ael as (...x: unknown[]) => void).call(this, type, ...rest);
  } as typeof ael;
  let alerts = 0;
  const al = window.alert;
  window.alert = function (...a: Parameters<typeof al>) { if (++alerts >= 2) post('alerts'); return al.apply(window, a); };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { post('audio'); return play.call(this); };
  const osc = window.AudioContext?.prototype.createOscillator;
  if (osc) window.AudioContext.prototype.createOscillator = function (this: AudioContext) { post('audio'); return osc.call(this); };
})();
