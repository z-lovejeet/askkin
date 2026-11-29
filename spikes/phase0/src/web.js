import { runCoreSuite, runAccuracy, runCloud, envInfo } from './suite.js';
import { triageModel } from './t1.js';
const log = (o) => { document.getElementById('log').textContent = (typeof o === 'string' ? o : JSON.stringify(o, null, 2)) + '\n' + document.getElementById('log').textContent; };
const base = '/';
document.getElementById('download').onclick = async () => { try { await triageModel.initializeDeviceModel(p => log(`download ${(p * 100).toFixed(1)}%`)); log('device model ready'); } catch (e) { log('init error ' + e); } };
document.getElementById('core').onclick = async () => log(await runCoreSuite('web', base));
document.getElementById('acc').onclick = async () => log(await runAccuracy('web', base, r => log(r)));
document.getElementById('cloud').onclick = async () => log(await runCloud('web'));
Object.assign(window, { runCoreSuite: () => runCoreSuite('web', base), runAccuracy: () => runAccuracy('web', base, r => log(r)), runCloud: () => runCloud('web'), envInfo });
envInfo().then(log);

import { probe, t5NoGrounding } from './probe.js';
window.probe = probe; window.t5NoGrounding = t5NoGrounding;
