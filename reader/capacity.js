'use strict';
const TTTVCapacity=(()=>{
 const LIMIT=1000000000,MAX=32768,labels={readerCode:'Mã Nguồn Web App',siteCode:'Mã Nguồn Website',images:'Ảnh, Icon Và Font',data:'Tệp Dữ Liệu Tĩnh',other:'Tài Nguyên Khác',report:'Báo Cáo Dung Lượng'},levels={safe:'An Toàn',watch:'Cần Theo Dõi',high:'Cảnh Báo Cao',critical:'Cần Tối Ưu Ngay',blocked:'Chặn Triển Khai'};
 function level(n){return n>=LIMIT?'blocked':n>=LIMIT*.9?'critical':n>=LIMIT*.8?'high':n>=LIMIT*.5?'watch':'safe';}
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 function validate(x){
  if(x?.schema!==1||x.limitBytes!==LIMIT||!count(x.usedBytes)||!count(x.remainingBytes)||!count(x.fileCount)||x.remainingBytes!==Math.max(0,LIMIT-x.usedBytes)||x.level!==level(x.usedBytes)||typeof x.generatedAt!=='string'||!Number.isFinite(Date.parse(x.generatedAt))||x.generatedAt.length>40||!(x.commit===null||typeof x.commit==='string'&&/^[a-f0-9]{40}$/.test(x.commit)))throw Error('Báo cáo dung lượng không hợp lệ.');
  if(!x.groups||Object.keys(x.groups).length!==Object.keys(labels).length)throw Error('Nhóm tài nguyên không hợp lệ.');
  let bytes=0,files=0;for(const k of Object.keys(labels)){const g=x.groups[k];if(!count(g?.bytes)||!count(g?.files))throw Error('Số liệu nhóm không hợp lệ.');bytes+=g.bytes;files+=g.files;}
  if(bytes!==x.usedBytes||files!==x.fileCount||x.groups.report.files!==1||x.groups.report.bytes<1||x.groups.report.bytes>MAX)throw Error('Tổng dung lượng không khớp.');
  return x;
 }
 function pct(n){const p=100*n/LIMIT;return p>0&&p<.0001?'Dưới 0,0001%':(Math.floor(p*10000)/10000).toLocaleString('vi',{maximumFractionDigits:4})+'%';}
 function format(n){return (n/1000000).toLocaleString('vi',{minimumFractionDigits:3,maximumFractionDigits:3})+' MB · '+n.toLocaleString('vi')+' byte';}
 async function read(){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch('./site-capacity.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:c.signal});if(!r.ok||!r.body)throw Error('Chưa có báo cáo triển khai ('+r.status+').');const rd=r.body.getReader(),parts=[];let n=0;try{while(true){const x=await rd.read();if(x.done)break;n+=x.value.length;if(n>MAX)throw Error('Báo cáo quá lớn.');parts.push(x.value);}}catch(e){await rd.cancel().catch(()=>{});throw e;}finally{rd.releaseLock();}const bytes=new Uint8Array(n);let at=0;for(const p of parts){bytes.set(p,at);at+=p.length;}const report=validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));if(report.groups.report.bytes!==n)throw Error('Kích thước báo cáo không khớp.');return report;}finally{clearTimeout(t);}}
 function init(){const $=id=>document.getElementById(id);let busy=false,last=null;function render(r){$('capacityUsed').textContent=format(r.usedBytes);$('capacityRemaining').textContent=format(r.remainingBytes);$('capacityPercent').textContent=pct(r.usedBytes);$('capacityFiles').textContent=r.fileCount.toLocaleString('vi');$('capacityMeter').value=Math.min(100,100*r.usedBytes/LIMIT);$('capacityLevel').textContent=levels[r.level];$('capacityLevel').dataset.level=r.level;$('capacityTime').textContent='Đo lúc '+new Date(r.generatedAt).toLocaleString('vi')+(r.commit?' · commit '+r.commit.slice(0,12):'');const table=$('capacityGroups');table.replaceChildren();for(const k of Object.keys(labels)){const tr=document.createElement('tr');for(const v of [labels[k],format(r.groups[k].bytes),r.groups[k].files.toLocaleString('vi')]){const td=document.createElement('td');td.textContent=v;tr.append(td);}table.append(tr);}}
 async function refresh(){if(busy)return;busy=true;$('capacityRefresh').disabled=true;$('capacityStatus').textContent='Đang đọc báo cáo của bản đã triển khai…';try{last=await read();render(last);$('capacityStatus').textContent='Đã nhận báo cáo dung lượng từ website. Không đo dung lượng Google Drive hoặc trình duyệt.';}catch(e){$('capacityStatus').textContent=(last?'Đang hiển thị báo cáo cũ. ':'Chưa có số liệu xác minh. ')+e.message;}finally{busy=false;$('capacityRefresh').disabled=false;}}
 $('capacityRefresh').onclick=()=>void refresh();
 window.addEventListener('tttv-screen',e=>{if(e.detail==='securityPanel')void refresh();});
 if(location.hash==='#securityPanel')void refresh();
 }
 return {validate,level,pct,format,init};
})();
if(typeof module!=='undefined')module.exports=TTTVCapacity;
if(typeof window!=='undefined')TTTVCapacity.init();
