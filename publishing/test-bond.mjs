import assert from 'node:assert/strict';
import {readFileSync as file} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from './index.js';
const db=new DatabaseSync(':memory:');
db.exec(file('schema.sql','utf8').replace(/, bond_mask INTEGER CHECK \(bond_mask IS NULL OR \(section='bonds' AND bond_mask IN \([^)]*\)\)\)/,''));
db.exec("INSERT INTO posts VALUES ('legacy','bonds','old','old',NULL,'published','old','Old','2026-01-01','2026-01-01','2026-01-01');");
db.exec(file('migrations/001-bond-mask.sql','utf8'));
assert.equal(db.prepare("SELECT bond_mask FROM posts WHERE id='legacy'").get().bond_mask,null);
const DB={prepare(q){
 const s=db.prepare(q);const bind=(p)=>({bind:(...v)=>bind(v),all:async()=>({results:s.all(...p)}),first:async()=>s.get(...p),run:async()=>s.run(...p)});return bind([]);
},async batch(s){db.exec('BEGIN');try{const out=[];for(const x of s)out.push(await x.all());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}};
const aud='a'.repeat(64), env={DB,ACCESS_AUD:aud,MEMBERS_JSON:JSON.stringify({'a@example.invalid':{id:'local',name:'Synthetic',role:'admin'}})}, ctx={access:{aud,getIdentity:async()=>({email:'a@example.invalid'})}};
const o='https://test.invalid';
async function req(path,method='GET',body,context=ctx){
 const r=await worker.fetch(new Request(o+path,{method,headers:{'Content-Type':'application/json','Origin':o},body:body===undefined?undefined:JSON.stringify(body)}),env,context);return [r.status,await r.json()];
}
const row={section:'bonds',title:'synthetic test',body:'local only',status:'draft',photos:[],bondMask:13};
let [status,v]=await req('/api/admin/posts','POST',row);
assert.equal(status,201);const id=v.post.id;assert.equal(v.post.bondMask,13);
assert.deepEqual((await req('/api/posts?section=bonds'))[1].posts.map(p=>p.id),['legacy']);
assert.equal((await req('/api/admin/posts'))[1].posts.find(p=>p.id===id).bondMask,13);
assert.equal((await req('/api/admin/posts/'+id,'PUT',{...row,bondMask:8}))[0],400);
assert.equal((await req('/api/admin/posts','POST',{...row,section:'events'}))[0],400);
assert.equal((await req('/api/admin/posts','POST',row,null))[0],403);
const {bondMask,...oldTab}=row;
assert.equal((await req('/api/admin/posts/'+id,'PUT',{...oldTab,status:'published'}))[1].post.bondMask,13);
assert.equal((await req('/api/posts?section=bonds'))[1].posts.find(p=>p.id===id).bondMask,13);
assert.equal((await req('/api/admin/export-manifest'))[1].posts.find(p=>p.id===id).bondMask,13);
assert.equal((await req('/api/admin/posts/'+id,'PUT',{...row,bondMask:null}))[1].post.bondMask,null);
assert.equal((await req('/api/admin/posts','POST',{...row,section:'events',bondMask:null,status:'published'}))[0],201);
for (const invalid of [{...oldTab,status:'published'},{...row,bondMask:null,status:'published'}]) {
 const r=await req('/api/admin/posts','POST',invalid);assert.deepEqual(r,[400,{error:'bond_required'}]);
}
assert.equal((await req('/api/admin/posts','POST',{...row,bondMask:null,status:'draft'}))[0],201);
assert.equal((await req('/api/admin/posts/'+id,'PUT',{...row,bondMask:null,status:'withdrawn'}))[0],200);
assert.equal((await req('/api/admin/posts/'+id,'PUT',{...row,bondMask:15,status:'published'}))[1].post.bondMask,15);
const html=file('admin-ui/admin/index.html','utf8');
assert.equal((html.split('id="bond-mask"')[1].split('</select>')[0].match(/<option value="\d+"/g)||[]).length,11);
for(let n=0;n<28;n++) await req('/api/admin/posts','POST',{...row,title:'synthetic '+n,status:'published',bondMask:3});
const paged=(await req('/api/posts?section=bonds&bond=3'))[1];
assert.equal(paged.posts.length,25);assert.equal(paged.nextOffset,25);assert.ok(paged.posts.every(p=>p.bondMask===3));
assert.equal((await req('/api/posts?section=bonds&bond=3&offset=25'))[1].posts.length,3);
assert.equal((await req('/api/posts?section=bonds&bond=15'))[1].posts.length,1);
assert.equal((await req('/api/posts?section=bonds&bond=5'))[1].posts.length,0);
assert.equal((await req('/api/posts?section=events&bond=3'))[0],400);
assert.equal((await req('/api/posts?section=bonds&bond=1'))[0],400);
assert.equal((await req('/api/posts?section=bonds&bond=%2003'))[0],400);
console.log('PASS migration keeps old posts, 11 choices, tag save/edit/publish, privacy, export, invalid rejection');
