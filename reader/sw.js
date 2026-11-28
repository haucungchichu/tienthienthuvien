'use strict';
// Cache only public application shell. Never cache Drive responses, credentials or books.
const CACHE='tttv-reader-shell-134';
const assets=['./','./index.html','./import.js?v=134','./local.js?v=134','./reader.js?v=134','./sources.js?v=134','./export.js?v=134','./damdao.js?v=134','./source-ui.js?v=134','./pwa.js?v=134','./manifest.webmanifest','./icon.svg'];
const allowed=new Set(assets.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets)));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tttv-reader-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('Authorization'))return;
if(r.mode==='navigate'&&(u.pathname===new URL('./',self.registration.scope).pathname||u.pathname===new URL('./index.html',self.registration.scope).pathname)){e.respondWith(fetch(r).catch(async()=>{const c=await caches.open(CACHE);return await c.match('./index.html')||Response.error();}));return;}
if(!allowed.has(u.href))return;e.respondWith(caches.open(CACHE).then(async c=>{const cached=await c.match(r);return cached||fetch(r);}));});
self.addEventListener('message',e=>{if(e.data?.type==='TTTV_ACTIVATE_UPDATE')e.waitUntil(self.skipWaiting());});
