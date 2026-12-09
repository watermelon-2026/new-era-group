import {zipStream} from './zip.js';

const button=document.getElementById('export-link');
const status=document.getElementById('export-status');
const report=(message,error=false)=>{status.textContent=message;status.classList.toggle('error',error);};
async function privateFetch(url){
 const r=await fetch(url,{credentials:'same-origin',cache:'no-store'});
 if(!r.ok||r.redirected)throw new Error('读取备份失败，请确认登录有效后重试。');
 return r;
}
button.addEventListener('click',async()=>{
 button.disabled=true;
 let handle;
 try{
  if(typeof window.showSaveFilePicker==='function'){
   handle=await window.showSaveFilePicker({suggestedName:'neg-posts.zip',types:[{description:'ZIP',accept:{'application/zip':['.zip']}}]});
  }
  report('正在整理帖子和照片…');
  const manifest=await (await privateFetch('/api/admin/export-manifest')).json();
  if(!Array.isArray(manifest.posts))throw new Error('备份格式有误。');
  const photos=new Map();
  for(const post of manifest.posts)for(const p of post.photos??[]){
   if(!p||!/^images\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/.test(p.path)||!p.path.startsWith('images/'+p.id+'.')||!Number.isSafeInteger(p.bytes)||p.bytes<1)throw new Error('备份包含无效的图片记录。');
   photos.set(p.path,p);
  }
  if(!handle&&[...photos.values()].reduce((n,p)=>n+p.bytes,0)>128*1024*1024){
   throw new Error('此备份超过 128 MB，请用电脑 Chrome 或 Edge 导出并直接保存到磁盘。');
  }
  const data=new TextEncoder().encode(JSON.stringify(manifest,null,2));
  let completed=0;
  const entries=[{path:'posts.json',bytes:data.length,read:async()=>[data]},...[...photos.values()].map(p=>({
    path:p.path,bytes:p.bytes,
    read:async()=>{
     const res=await privateFetch('/api/admin/photos/'+encodeURIComponent(p.id));
     if(!res.headers.get('Content-Type')?.startsWith('image/')||!res.body)throw new Error('有图片无法读取，请重新导出。');
     completed++;report('正在读取照片 '+completed+' / '+photos.size);
     return res.body;
    }
   }))];
  const zip=zipStream(entries);
  if(handle){const target=await handle.createWritable();await zip.pipeTo(target);}
  else{
   const blob=await new Response(zip,{headers:{'Content-Type':'application/zip'}}).blob(), url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='neg-posts.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }
  report('导出完成。ZIP 包括帖子 JSON 和 '+photos.size+' 张照片。');
 }catch(error){if(error.name==='AbortError')report('已取消导出。');else report(error.message||'导出失败，请稍后再试。',true);}
 finally{button.disabled=false;}
});
