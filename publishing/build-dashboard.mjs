import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const mime = {html:'text/html',css:'text/css',js:'text/javascript'};
const assets = Object.fromEntries(readdirSync('admin-ui/admin').sort().map((file) => [
  '/admin/' + (file === 'index.html' ? '' : file),
  [mime[file.split('.').pop()] + '; charset=UTF-8', readFileSync('admin-ui/admin/' + file,'utf8')]
]));
const adapter = `
const assetFiles = ${JSON.stringify(assets)};
const ASSETS = { fetch(req) {
 const asset = assetFiles[new URL(req.url).pathname];
 return asset ? new Response(req.method === 'HEAD' ? null : asset[1], {headers:{'Content-Type':asset[0]}}) : new Response('Not found',{status:404});
}};
export default {fetch(req, env, ctx) {
 return worker.fetch(req,{DB:env.DB,PHOTOS:env.PHOTOS,ACCESS_ISSUER:env.ACCESS_ISSUER,ACCESS_AUD:env.ACCESS_AUD,MEMBERS_JSON:env.MEMBERS_JSON,ASSETS},ctx);
}};
`;
writeFileSync('dashboard-admin.entry.mjs',"import worker from './index.js';\n" + adapter);
writeFileSync('dashboard-feed.entry.mjs',`import worker from './index.js';
export default {fetch(req,env){return worker.fetch(req,{DB:env.DB,PHOTOS:env.PHOTOS,FEED_ONLY:'1',PUBLIC_ORIGIN:'https://watermelon-2026.github.io'});}};
`);
