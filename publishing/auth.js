const keys = new Map();
const decoder = new TextDecoder('utf-8',{fatal:true});
function decode(text) {
 if (!/^[A-Za-z0-9_-]+$/.test(text)) throw Error('invalid jwt encoding');
 return Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(text.length/4)*4,'=')), c=>c.charCodeAt(0));
}
function memberFor(env, email) {
 if(typeof email!=='string')return null;
 const members=JSON.parse(env.MEMBERS_JSON||'{}'), normalized=email.trim().toLowerCase();
 if(!Object.hasOwn(members,normalized))return null;
 const m=members[normalized];
 return m&&typeof m.id==='string'&&typeof m.name==='string'&&['admin','member'].includes(m.role)?{id:m.id,name:m.name,role:m.role}:null;
}
const audienceList=env=>String(env.ACCESS_AUD||'').trim().split(/[\s,]+/).filter(v=>/^[a-f0-9]{64}$/i.test(v));
export async function verifyMember(req, env, ctx) {
 const auds=audienceList(env);
 if(ctx?.access&&typeof ctx.access.getIdentity==='function'){
  try {
   const received=Array.isArray(ctx.access.aud)?ctx.access.aud:[ctx.access.aud];
   if(received.some(aud=>auds.includes(aud))){
    const identity=await ctx.access.getIdentity();
    const member=memberFor(env,identity?.email);
    if(member)return member;
   }
  }catch{}
 }
 try {
  const token=req.headers.get('Cf-Access-Jwt-Assertion'), issuer=(env.ACCESS_ISSUER||'').replace(/\/$/,'');
  if (!token||token.length>10000||!env.ACCESS_AUD||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)) return null;
  const parts=token.split('.'); if(parts.length!==3)return null;
  const [h,p,s]=parts, header=JSON.parse(decoder.decode(decode(h))), claims=JSON.parse(decoder.decode(decode(p))), time=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.some(aud=>auds.includes(aud))||!Number.isSafeInteger(claims.exp)||claims.exp<=time||!Number.isSafeInteger(claims.iat)||claims.iat>time+30||(claims.nbf!==undefined&&(!Number.isSafeInteger(claims.nbf)||claims.nbf>time+30))||typeof claims.email!=='string')return null;
  let set=keys.get(issuer);
  if(!set||set.until<Date.now()||(!set.keys.some(k=>k.kid===header.kid)&&Date.now()-set.fetched>30000)) {
   const res=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!res.ok)return null;const data=await res.json();if(!Array.isArray(data.keys))return null;
   set={keys:data.keys,fetched:Date.now(),until:Date.now()+300000};keys.set(issuer,set);
  }
  const jwk=set.keys.find(k=>k.kid===header.kid&&k.kty==='RSA');if(!jwk)return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(h+'.'+p)))return null;
  return memberFor(env,claims.email);
 } catch {return null;}
}
