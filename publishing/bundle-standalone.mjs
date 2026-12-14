import {readFileSync,writeFileSync} from 'node:fs';
import './build-dashboard.mjs';
const read=f=>readFileSync(f,'utf8');
const common=[read('auth.js'),read('zip.js')].map(s=>s.replace(/^export /gm,'')).join('\n')+'\n'+read('index.js').replace(/^import .*\n/gm,'').replace('export default {async fetch','const worker = {async fetch');
for(const name of ['admin','feed']) {
 const adapter=read('dashboard-'+name+'.entry.mjs').replace(/^import .*\n/gm,'');
 writeFileSync('dashboard-'+name+'.mjs',common+adapter);
}
