'use strict';
/* Local copies and drafts. No Drive tokens or automatic Cloud writes here. */
const TTTVLocal=(()=>{
const MAX=64*1024*1024,QUOTA=160*1024*1024,COUNT=24;
const keyOK=s=>typeof s==='string'&&/^local-[a-f0-9]{32}$/.test(s);
const uid=()=> 'local-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
function makeDraft(title,author,chapters,id=uid()){const b={format:'panda-cloud-book',version:1,book:{id,title:String(title).trim(),author:String(author).trim(),chapters:chapters.map((c,i)=>({id:c.id||'c-'+(i+1),title:String(c.title),body:String(c.body)}))}};return b;}
function snapshot(raw,key=uid(),source='local',position=null){if(!keyOK(key)||!['local','cloud-copy'].includes(source))throw Error('Bản lưu cục bộ lỗi.');const bytes=new TextEncoder().encode(JSON.stringify(raw)).length;if(bytes>MAX)throw Error('Bản lưu vượt 64 MiB.');return {key,source,raw,position,bytes,updated:Date.now()};}
function validPosition(p){return p&&typeof p.chapter==='string'&&typeof p.ratio==='number'&&Number.isFinite(p.ratio)&&p.ratio>=0&&p.ratio<=1?{chapter:p.chapter,ratio:p.ratio}:null;}
let opening;
function db(){if(!opening)opening=new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error('Trình duyệt không hỗ trợ lưu ngoại tuyến.'));return;}const r=indexedDB.open('tttv-local-130',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('books'))r.result.createObjectStore('books',{keyPath:'key'});};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();opening=null;};resolve(r.result);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Đóng các tab khác rồi thử lại.'));}).catch(e=>{opening=null;throw e;});return opening;}
async function all(){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('books','readonly').objectStore('books').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function put(row){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('books','readwrite'),s=t.objectStore('books'),r=s.getAll();let why='';r.onsuccess=()=>{const others=r.result.filter(x=>x.key!==row.key);if(others.length>=COUNT||others.reduce((n,x)=>n+x.bytes,0)+row.bytes>QUOTA){why='Kho ngoại tuyến đạt giới hạn 24 sách hoặc 160 MiB.';t.abort();return;}s.put(row);};t.oncomplete=()=>resolve(row);t.onabort=t.onerror=()=>reject(Error(why||t.error?.message||'Không lưu được sách trên thiết bị.'));});}
async function remove(key){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('books','readwrite');t.objectStore('books').delete(key);t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error);});}
async function position(key,p){const d=await db(),v=validPosition(p);if(!v)return;return new Promise((resolve,reject)=>{const t=d.transaction('books','readwrite'),s=t.objectStore('books'),r=s.get(key);r.onsuccess=()=>{if(r.result)s.put({...r.result,position:v});};t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error);});}
return {uid,makeDraft,snapshot,validPosition,all,put,remove,position,MAX};
})();
if(typeof module!=='undefined')module.exports=TTTVLocal;
