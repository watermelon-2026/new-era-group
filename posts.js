const config = key => document.querySelector('meta[name="neg-publishing-'+ key +'"]')?.content.trim();
function httpsOrigin(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.origin : ''; }
  catch { return ''; }
}
const host = httpsOrigin(config('feed'));
const admin = httpsOrigin(config('admin'));
const dictionary = {
  zh:{admin:'成员发布',upcoming:'即将举行',past:'往期回顾',bonds:'最近动态',eventsEmpty:'暂无公开活动记录。',pastEmpty:'暂无往期活动。',bondsEmpty:'暂无公开动态。',loading:'正在加载…',error:'动态暂时加载不了。',reload:'重试',photo:'放大照片',close:'关闭照片',prev:'上一张',next:'下一张',gallery:'照片预览',eventDate:'活动日期：',published:'发布于：',photoError:'这张照片暂时加载不了。'},
  en:{admin:'Member publishing',upcoming:'Coming up',past:'Past events',bonds:'Recent posts',eventsEmpty:'No public events yet.',pastEmpty:'No past events yet.',bondsEmpty:'No public posts yet.',loading:'Loading…',error:'Posts are temporarily unavailable.',reload:'Try again',photo:'Enlarge photo',close:'Close photo',prev:'Previous photo',next:'Next photo',gallery:'Photo viewer',eventDate:'Event date: ',published:'Published: ',photoError:'This photo could not be loaded.'}
};
const lang = () => document.documentElement.lang.startsWith('en') ? 'en' : 'zh';
const t = key => dictionary[lang()][key];
function node(tag, cls = '', content = '') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (content) el.textContent = content;
  return el;
}
function dateText(value, dateOnly = false) {
  if (typeof value !== 'string' || !value) return '';
  const d = new Date(dateOnly ? value+'T00:00:00+08:00' : value);
  if (!Number.isFinite(+d)) return '';
  return new Intl.DateTimeFormat(lang() === 'en' ? 'en-GB' : 'zh-CN', {dateStyle:'medium',...(dateOnly?{}:{timeStyle:'short',hourCycle:'h23'}),timeZone:'Asia/Shanghai'}).format(d);
}
function chinaToday() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Shanghai'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}
let viewer;
function openPhoto(photos,index,trigger) {
  if(!viewer) {
    const dialog=node('dialog','neg-photo-dialog');
    const stage=node('figure','neg-photo-stage');
    const image=node('img','neg-photo-full');
    const caption=node('figcaption','neg-photo-caption');
    const description=node('span','neg-photo-description');
    const count=node('span','neg-photo-count');
    caption.append(description,count);
    const error=node('p','neg-photo-error'); error.hidden=true;
    image.addEventListener('error',()=>{error.hidden=false;image.hidden=true;});
    const controls=node('div','neg-photo-controls');
    const make=(kind,caption)=>{const b=node('button','neg-photo-'+kind,caption);b.type='button';return b;};
    const close=make('close','×'),prev=make('prev','‹'),next=make('next','›');
    stage.append(image,error,caption);
    controls.append(prev,next);
    dialog.append(stage,controls,close);
    dialog.addEventListener('close',()=>{
      const origin=viewer.trigger;
      viewer.trigger=null;
      if(origin?.isConnected)origin.focus({preventScroll:true});
    });
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    dialog.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault();
        move(event.key==='ArrowLeft'?-1:1);
      }
    });
    let touch;
    stage.addEventListener('touchstart',event=>{touch=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;},{passive:true});
    stage.addEventListener('touchend',event=>{
      if(!touch||!event.changedTouches.length)return;
      const point=event.changedTouches[0], dx=point.clientX-touch.x, dy=point.clientY-touch.y;
      touch=null;
      if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.45)move(dx>0?-1:1);
    },{passive:true});
    stage.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
    function move(dir) {
      if(!viewer.photos||viewer.photos.length<2)return;
      viewer.index=(viewer.index+dir+viewer.photos.length)%viewer.photos.length; viewer.draw();
    }
    close.addEventListener('click',()=>dialog.close());
    prev.addEventListener('click',()=>move(-1));
    next.addEventListener('click',()=>move(1));
    document.body.append(dialog);
    viewer={dialog,close,photos:[],index:0,trigger:null,draw(){
      const item=viewer.photos[viewer.index];
      const many=viewer.photos.length>1;
      dialog.setAttribute('aria-label',t('gallery'));
      close.setAttribute('aria-label',t('close'));prev.setAttribute('aria-label',t('prev'));next.setAttribute('aria-label',t('next'));
      prev.hidden=next.hidden=!many;
      caption.hidden=!item.alt&&!many;
      description.textContent=item.alt;count.textContent=many?(viewer.index+1)+' / '+viewer.photos.length:'';
      error.textContent=t('photoError');error.hidden=true;image.hidden=false;
      image.alt=item.alt;image.src=item.url;
    }};
  }
  const {dialog,close}=viewer;
  viewer.photos=photos;viewer.index=index;viewer.trigger=trigger;viewer.draw();
  if(!dialog.open)dialog.showModal();
  close.focus({preventScroll:true});
}
function desktopPhotoRows(count) {
  const sizes=[];
  while(count>4) {
    sizes.push(3);
    count-=3;
  }
  if(count===4) sizes.push(2,2);
  else if(count) sizes.push(count);
  return sizes;
}
function card(post, alignedPhotos=false, sideBySide=false) {
  const article = node('article','neg-post');
  article.append(node('h3','',post.title));
  const meta = node('div','neg-post-meta');
  const author = post.author?.name ? node('span','neg-post-author',post.author.name) : null;
  if (author && !sideBySide) meta.append(author);
  if (post.section === 'bonds' && Number.isInteger(post.bondMask)) {
    const bondLabel = document.querySelector('#page-bonds [data-bond-filter="' + post.bondMask + '"]')?.textContent.trim();
    if (bondLabel) meta.append(node('span','neg-post-bond-tag',bondLabel));
  }
  for(const [when,key,dateOnly] of [[post.eventDate,'eventDate',true],[post.publishedAt,'published',false]]) {
    const text=dateText(when,dateOnly);
    if(!text)continue;
    const entry=node('span','neg-post-timestamp',t(key));
    const time=node('time','',text);time.dateTime=when;entry.append(time);meta.append(entry);
  }
  if (sideBySide) {
    const copy = node('div','neg-post-copy');
    if (author) copy.append(author);
    copy.append(article.firstElementChild);
    if (post.body) copy.append(node('p','neg-post-body',post.body));
    if (meta.childElementCount) copy.append(meta);
    article.append(copy);
  } else {
    article.append(meta);
    if (post.body) article.append(node('p','neg-post-body',post.body));
  }
  const gallery = node('div','neg-post-gallery');
  const photos=[];
  for (const photo of Array.isArray(post.photos) ? post.photos.slice(0,9) : []) {
    if (!photo || typeof photo.url !== 'string') continue;
    let url;
    try { url = new URL(photo.url, host); } catch { continue; }
    if (url.origin !== host || !/^\/media\/[a-f0-9-]+$/.test(url.pathname) || url.search || url.hash) continue;
    photos.push({url:url.href,alt:typeof photo.alt==='string'?photo.alt:''});
  }
  const rows=alignedPhotos && photos.length>1 ? desktopPhotoRows(photos.length) : [];
  let row=null;
  let remaining=0;
  for(const [index,photo] of photos.entries()) {
    if(rows.length && remaining===0) {
      row=node('div','neg-bond-photo-row');
      remaining=rows.shift();
      gallery.append(row);
    }
    if(row) remaining--;
    const a = node('a');
    a.href = photo.url; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label',photo.alt?t('photo')+': '+photo.alt:t('photo'));
    const img = node('img'); img.src=photo.url;img.alt=photo.alt;
    img.loading='lazy';img.decoding='async';a.append(img);
    if(row) {
      const syncRatio=()=>{
        if(img.naturalWidth>0 && img.naturalHeight>0) {
          a.style.setProperty('--neg-photo-ratio',String(img.naturalWidth/img.naturalHeight));
        }
      };
      img.addEventListener('load',syncRatio,{once:true});
      if(img.complete) syncRatio();
    }
    (row||gallery).append(a);
    a.addEventListener('click',event=>{
      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof globalThis.HTMLDialogElement?.prototype.showModal!=='function')return;
      event.preventDefault();openPhoto(photos,index,a);
    });
  }
  if (gallery.childElementCount) article.append(gallery);
  return article;
}
const pinnedPostIds = Object.freeze({"events":"fc30fcfc-9354-4c51-bc4b-94741b81ef48","bonds":"d54f3ac9-cdaa-4b72-b9bd-48132bb7a207"});
const sections = [...document.querySelectorAll('[data-neg-feed]')].map(el=>({el,key:el.dataset.negFeed,page:el.closest('[data-page]'),phase:'idle',posts:[]}));
const bondFeed = sections.find(f=>f.key==='bonds');
const bondsPanel = document.getElementById('page-bonds');
const bondMaskSet = new Set(Array.from(bondsPanel?.querySelectorAll('button[data-bond-filter]')||[], el=>Number(el.dataset.bondFilter)));
function filterBonds(mask) {
  if(!bondFeed || (mask!==null && !bondMaskSet.has(mask)) || (bondFeed.mask??null)===mask) return;
  bondFeed.mask=mask;
  bondFeed.posts=[];
  bondFeed.pinned=null;
  bondFeed.olderPending=false;
  bondFeed.tailFailed=false;
  bondFeed.nextOffset=null;
  void load(bondFeed,0,true);
}
if(host && bondFeed && bondsPanel) bondsPanel.addEventListener('click',event=>{
  const option=event.target.closest('button[data-bond-filter]');
  if(option) filterBonds(Number(option.dataset.bondFilter));
});
const desktopBonds = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)');
desktopBonds.addEventListener('change',()=>sections.forEach(render));
const recapTitle = document.getElementById('events-recap-heading');
const recapList = document.getElementById('events-recap-list');
function renderTail(feed,target) {
  if(!Number.isInteger(feed.nextOffset)||feed.olderPending) return;
  const offset=feed.nextOffset;
  if(feed.tailFailed) {
    const retry=node('button','neg-feed-more neg-feed-tail-retry',t('reload'));
    retry.type='button';
    retry.addEventListener('click',()=>void load(feed,offset));
    target.append(retry);
    return;
  }
  const end=node('div','neg-feed-sentinel');
  end.setAttribute('aria-hidden','true');
  end.style.height='1px';
  target.append(end);
  if(!('IntersectionObserver' in window)) {
    queueMicrotask(()=>{if(end.isConnected&&!feed.page.hidden) void load(feed,offset);});
    return;
  }
  const observer=new IntersectionObserver(entries=>{
    if(!end.isConnected||feed.page.hidden||!entries.some(entry=>entry.isIntersecting)) return;
    observer.disconnect();
    if(feed.nextOffset===offset) void load(feed,offset);
  },{rootMargin:'320px 0px'});
  feed.tailObserver=observer;
  observer.observe(end);
}
function render(feed) {
  if (!host || feed.phase === 'idle') return;
  feed.tailObserver?.disconnect();
  feed.tailObserver=null;
  const pane = feed.el;
  const recap = feed.key === 'events' ? recapList : null;
  const statusPane = recap || pane;
  pane.hidden=false;
  pane.replaceChildren();
  recap?.replaceChildren();
  document.getElementById('events-fallback').hidden = true;
  function status(key) { const p=node('p','neg-feed-status',t(key)); p.setAttribute('role','status'); statusPane.append(p); }
  if(feed.key==='bonds' && Number.isInteger(feed.mask)) {
    const label=bondsPanel.querySelector('[data-bond-filter="'+feed.mask+'"]')?.textContent.trim();
    const controls=node('div','neg-feed-filter-controls');
    if(label) controls.append(node('span','neg-post-bond-tag',label));
    const all=node('button','neg-feed-more',lang()==='zh'?'全部动态':'All posts');
    all.type='button';
    all.addEventListener('click',()=>filterBonds(null));
    controls.append(all);pane.append(controls);
  }
  if(feed.phase==='loading') { status('loading'); return; }
  if(feed.phase==='failed') {
    status('error'); const retry=node('button','neg-feed-more',t('reload')); retry.type='button';
    retry.addEventListener('click',()=>void load(feed)); statusPane.append(retry); return;
  }
  const pinned=feed.pinned;
  if(feed.key==='bonds' && desktopBonds.matches && (pinned || feed.posts.length)) {
    const group=node('section','neg-bond-desk');
    group.append(node('h2','',t('bonds')));
    const list=node('div','neg-bond-waterfall');
    const posts=feed.posts.filter(p=>p.id!==pinned?.id);
    if(pinned) {
      const article=card(pinned,true);
      article.classList.add('neg-post-pinned');
      article.prepend(node('span','neg-post-pin',lang()==='zh'?'置顶':'Pinned'));
      list.append(article);
    }
    for(const post of posts) list.append(card(post,true));
    group.append(list);
    pane.append(group);
    renderTail(feed,statusPane);
    return;
  }
  if(pinned) {
    const group=node('section','neg-feed-pinned');
    const article=card(pinned);
    article.classList.add('neg-post-pinned');
    article.prepend(node('span','neg-post-pin',lang()==='zh'?'置顶':'Pinned'));
    group.append(article);pane.append(group);
  }
  if(!feed.posts.length && !pinned) {
    if(feed.key==='bonds' && Number.isInteger(feed.mask)) {
      const empty=node('p','neg-feed-status',lang()==='zh'?'这组羁绊还没有发布的帖子。':'No published posts for this group yet.');
      empty.setAttribute('role','status');pane.append(empty);
    } else status(feed.key==='events'?'eventsEmpty':'bondsEmpty');
    renderTail(feed,statusPane);
    return;
  }
  const today=chinaToday();
  const ordinary=feed.posts.filter(p=>p.id!==pinned?.id);
  const upcoming=ordinary.filter(p=>p.eventDate && p.eventDate>=today).sort((a,b)=>a.eventDate.localeCompare(b.eventDate));
  const past=ordinary.filter(p=>!p.eventDate || p.eventDate<today).sort((a,b)=>String(b.eventDate||b.publishedAt).localeCompare(String(a.eventDate||a.publishedAt)));
  const groups=feed.key==='events' ? [['upcoming',upcoming],['past',past]] : [['bonds',ordinary]];
  for(const [key,posts] of groups) {
    const isRecap = key === 'past' && recap;
    if(!posts.length) {
      if (isRecap && (!pinned || (pinned.eventDate && pinned.eventDate>=today))) status('pastEmpty');
      continue;
    }
    const target = (isRecap || (recap && desktopBonds.matches)) ? recap : pane;
    const group = node(isRecap ? 'div' : 'section');
    const list=node('div','neg-post-list');
    if(!isRecap) group.append(node('h2','',t(key)));
    group.append(list);
    for(const p of posts) list.append(card(p,false,!!recap && target===recap && desktopBonds.matches));
    target.append(group);
  }
  renderTail(feed,statusPane);
}
async function getFeedPage(key, mask, offset, signal=AbortSignal.timeout(8000)) {
  const query=new URLSearchParams({section:key,offset:String(offset)});
  if(mask!==null) query.set('bond',String(mask));
  const res=await fetch(host+'/api/posts?'+query,{credentials:'omit',signal});
  if(!res.ok) throw Error('Unavailable');
  const data=await res.json();
  if(!Array.isArray(data.posts)) throw Error('Unavailable');
  const posts=data.posts.filter(p=>p && p.section===key && p.status==='published' && (mask===null||p.bondMask===mask) && typeof p.title==='string' && typeof p.body==='string');
  return {posts,nextOffset:Number.isInteger(data.nextOffset)&&data.nextOffset>offset?data.nextOffset:null};
}
async function locatePinned(feed,mask,offset,request) {
  // The two tutorial posts can age past the first page as the group adds posts.
  // Continue in the same public filter; never surface an unmatched or withdrawn post.
  const signal=AbortSignal.timeout(14000);
  try {
    for(let n=0; n<12 && Number.isInteger(offset) && feed.request===request && !feed.pinned; n++) {
      const page=await getFeedPage(feed.key,mask,offset,signal);
      if(feed.request!==request || feed.pinned) return;
      const post=page.posts.find(p=>p.id===pinnedPostIds[feed.key]);
      if(post) { feed.pinned=post; render(feed); return; }
      offset=page.nextOffset;
    }
  } catch {}
}
async function load(feed, offset = 0, replace = false) {
  if(!host || ((feed.phase==='loading'||feed.olderPending) && !replace)) return;
  const request = feed.request = (feed.request||0)+1;
  const mask=Number.isInteger(feed.mask)?feed.mask:null;
  feed.tailFailed=false;
  if(offset) {
    feed.olderPending=true;
    feed.tailObserver?.disconnect();
    const pane=feed.key==='events' && recapList ? recapList : feed.el;
    const loading=node('p','neg-feed-status',t('loading'));
    loading.setAttribute('role','status');
    const last=pane.lastElementChild;
    if(last?.classList.contains('neg-feed-sentinel')||last?.classList.contains('neg-feed-tail-retry')) last.replaceWith(loading);
    else pane.append(loading);
  } else {
    feed.olderPending=false;
    feed.phase='loading';
    render(feed);
  }
  try {
    const {posts:page,nextOffset}=await getFeedPage(feed.key,mask,offset);
    if(feed.request!==request) return;
    const known=new Set(offset?feed.posts.map(p=>p.id):[]);
    const fresh=page.filter(p=>!known.has(p.id)&&known.add(p.id));
    feed.posts=offset?[...feed.posts,...fresh]:fresh;
    feed.nextOffset=nextOffset;
    feed.pinned=feed.posts.find(p=>p.id===pinnedPostIds[feed.key])||(offset?feed.pinned:null);
    if(!offset && !feed.pinned && feed.nextOffset!==null) void locatePinned(feed,mask,feed.nextOffset,request);
    feed.phase='ready';
    feed.loadedAt=Date.now();
  } catch {
    if(feed.request!==request) return;
    if(offset) feed.tailFailed=true;
    else feed.phase='failed';
  }
  feed.olderPending=false;
  render(feed);
}
function updateLanguage() {
  if (recapTitle) recapTitle.textContent = t('past');
  for(const link of document.querySelectorAll('[data-posts-admin]')) {
    const key=link.dataset.postsAdmin;
    link.hidden=!admin || !['events','bonds'].includes(key);
    if(!link.hidden){
      const target=new URL('/admin/',admin);
      target.searchParams.set('section',key);
      link.href=target.href;
      link.querySelector('[data-publish-label]').textContent=t('admin');
      link.title=t('admin');
    }
  }
  sections.forEach(render);
}
if(host) for(const feed of sections) {
  const watch=()=>{if(!feed.page.hidden && (feed.phase==='idle' || (feed.phase==='ready' && Date.now()-feed.loadedAt>60000))) void load(feed);};
  new MutationObserver(watch).observe(feed.page,{attributes:true,attributeFilter:['hidden']}); watch();
}
new MutationObserver(updateLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
updateLanguage();
