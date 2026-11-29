import { runCoreSuite, runAccuracy, runCloud } from './suite.js';
const base = chrome.runtime.getURL('/');
const log = (o) => { document.getElementById('log').textContent = JSON.stringify(o, null, 2) + '\n' + document.getElementById('log').textContent; };
document.getElementById('core').onclick = async () => log(await runCoreSuite('ext-sidepanel', base));
document.getElementById('acc').onclick = async () => log(await runAccuracy('ext-sidepanel', base, log));
document.getElementById('cloud').onclick = async () => log(await runCloud('ext-sidepanel'));
document.getElementById('off').onclick = () => chrome.runtime.sendMessage({ type: 'rerun-offscreen' });
