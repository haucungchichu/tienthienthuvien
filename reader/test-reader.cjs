const assert=require('node:assert/strict');const {parse,heads,readPos,samePosition,canAppendPosition,makePosition,displayTitle,shouldAutoSave,cleanPrefs}=require('./reader.js');const {createHash,webcrypto}=require('node:crypto');globalThis.crypto??=webcrypto;
const b={id:'b1',title:'T',chapters:[{id:'c1',title:'Chương 1',body:'中文 🐼'},{id:'c2',title:'Chương 2',body:''}]};
const raw={format:'panda-cloud-book',version:1,book:b};assert.equal(parse(raw).ready,1);assert.throws(()=>parse({...raw,book:{...b,chapters:[b.chapters[0],b.chapters[0]]}}));assert.throws(()=>parse({...raw,book:{...b,id:'constructor'}}));assert.equal(parse({...raw,format:'panda-web-book',position:{chapter:'c1',ratio:0.5}}).position.ratio,0.5);
const a='a'.repeat(64),z='b'.repeat(64),c='c'.repeat(64),f=(id,h,p)=>({id,size:'100',appProperties:{panda:'cloud-book-162',book:'b1',sha256:h,...(p?{parentHash:p}:{})}});
assert.equal(heads([f('x',a),f('y',z,a)],'cloud-book-162')[0].file.id,'y');assert.equal(heads([f('x',a),f('y',z,a),f('v',c,a)],'cloud-book-162')[0].conflict,true);assert.equal(heads([f('y',z,a)],'cloud-book-162')[0].conflict,true);
(async()=>{const pos={format:'panda-cloud-position',version:1,book:'b1',chapter:'c1',ratio:.3,hash:createHash('sha256').update(b.chapters[0].body).digest('hex')};assert.equal((await readPos(pos,parse(raw))).chapter,'c1');await assert.rejects(readPos({...pos,hash:a},parse(raw)));assert(canAppendPosition('',''));assert(!canAppendPosition('a','b'));assert(!canAppendPosition(null,''));const made=await makePosition(parse(raw),0,.3);assert(samePosition(made,{...pos,anchor:null}));await assert.rejects(makePosition(parse(raw),1,.5));console.log('PASS Web Reader schema, history branches and reading position content hash');})().catch(e=>{console.error(e);process.exitCode=1;});
assert.equal(displayTitle('A.tttv.json'),'A');assert.equal(displayTitle('A.txt B'),'A.txt B');assert(shouldAutoSave(true,true,false,true,true));assert(!shouldAutoSave(true,true,true,true,true));assert(!shouldAutoSave(true,true,false,true,false));assert.equal(cleanPrefs({font:99,theme:'bad'}).font,32);

const importer=require('./import.js');
assert.equal(importer.crc32(new TextEncoder().encode('123456789')),0xcbf43926);
assert.equal(importer.resolvePath('OEBPS/book.opf','Text/a.xhtml'),'OEBPS/Text/a.xhtml');
assert.throws(()=>importer.resolvePath('book.opf','../a.xhtml'));
assert.throws(()=>importer.resolvePath('book.opf','https://evil.invalid/x'));
assert.equal(importer.splitTxt('Chương 1: A\nNội dung\nChương 2: B\nĐoạn cuối','test.txt').length,2);
assert.equal(importer.splitTxt('Không có tiêu đề','test.txt')[0].title,'test');
(async()=>{const input=new Blob(['Chương 1: A\nNội dung tiếng Việt']);Object.defineProperty(input,'name',{value:'test.txt'});const data=await importer.prepare(input);assert.equal(data.raw.book.id,'ebook-'+createHash('sha256').update(await input.text()).digest('hex'));assert.equal(data.raw.book.chapters[0].id,'c-1');assert.equal(parse(data.raw).ready,1);assert.throws(()=>importer.zipIndex(new Uint8Array(30)));console.log('PASS TXT import, deterministic Android IDs, bounded ZIP validation');})().catch(e=>{console.error(e);process.exitCode=1;});

assert.equal(typeof importer.coverOnly,'function');
(async()=>{await assert.rejects(importer.coverOnly(new Uint8Array(22)));console.log('PASS invalid original ZIP rejected by cover-only recovery');})().catch(e=>{console.error(e);process.exitCode=1;});
const fs=require('node:fs'),src=fs.readFileSync(__dirname+'/reader.js','utf8'),html=fs.readFileSync(__dirname+'/index.html','utf8');
for(const key of ['keepSession','repairCover'])assert(html.includes('id="'+key+'"'));
assert(src.includes("sessionStorage.setItem(SESSION"));
assert(!src.includes("localStorage.setItem(SESSION"));
assert(src.includes("expected!==uid"));
assert(src.includes("parentHash:oldHash"));
assert(src.includes("await verifyBytes(o,32*1024*1024,e)"));
console.log('PASS web session and cover repair integration guards');

assert.equal(typeof importer.coverFile,'function');
(async()=>{await assert.rejects(importer.coverFile(new Blob(['not image'])));await assert.rejects(importer.coverFile(new Blob([])));console.log('PASS manual image validation');})().catch(e=>{console.error(e);process.exitCode=1;});
assert(html.includes('id="chooseCover"'));assert(src.includes('incompleteSearch'));assert(src.includes('JSON.stringify(check.chapters)!==JSON.stringify(parsed.chapters)'));assert(src.includes('manualFile?await TTTVImport.coverFile(manualFile)'));
console.log('PASS 1.5.29 cover update and catalogue regression guards');

const local=require('./local.js');
const draft=local.makeDraft('Sách thử','Tác giả',[{title:'Chương 1',body:'Văn bản'}],'local-'+'a'.repeat(32));assert.equal(parse(draft).ready,1);
const localRow=local.snapshot(draft,'local-'+'b'.repeat(32),'local',{chapter:'c-1',ratio:.25});assert.equal(localRow.raw.book.id,draft.book.id);assert.equal(localRow.position.ratio,.25);
assert.throws(()=>local.snapshot(draft,'invalid'));assert.throws(()=>local.snapshot(draft,'local-'+'b'.repeat(32),'other'));
assert.equal(local.validPosition({chapter:'c-1',ratio:1.1}),null);assert.equal(local.validPosition({chapter:'c-1',ratio:0}).ratio,0);
const sw=fs.readFileSync(__dirname+'/sw.js','utf8');assert(sw.includes("u.origin!==self.location.origin"));assert(sw.includes("r.headers.has('Authorization')"));assert(!sw.includes('googleapis'));assert(!sw.includes('config.json'));
for(const key of ['homeCloudCount','homeLocalCount','localList','saveOffline','newDraft','draftTitle','saveDraft','restoreLocal','voiceChoice','pauseAudio','pwaStatus'])assert(html.includes('id="'+key+'"'),key);
assert(src.includes('Không ghi đè.'));assert(src.includes("cloudBook=null;positionBase=null"));assert(src.includes("TTTVLocal.position(localKey"));
console.log('PASS local draft schema, backup validation, local positions and static-only PWA guards');

const {cleanAppearance}=require('./reader.js');
assert.deepEqual(cleanAppearance({skin:'bamboo',spacing:2.2,width:600}),{skin:'bamboo',spacing:2.2,width:600});
assert.deepEqual(cleanAppearance({skin:'bad',spacing:99,width:-1}),{skin:'panda',spacing:1.85,width:800});
const link={account:'account1',head:'a'.repeat(64),base:'position1'};
assert.deepEqual(local.cloudLink(link),link);
assert.equal(local.cloudLink({...link,head:'invalid'}),null);
assert.equal(local.cloudLink({...link,base:'bad id'}),null);
assert(local.sameLocalPosition({chapter:'c1',ratio:.2},{chapter:'c1',ratio:.2}));
assert(!local.sameLocalPosition({chapter:'c1',ratio:.2},{chapter:'c2',ratio:.2}));
const backup=local.backupRows([{...localRow,link,pendingPosition:true}]);assert.equal(backup.books.length,1);assert(!('link' in backup.books[0]));assert(!('pendingPosition' in backup.books[0]));assert.equal(local.validateBackup(backup)[0].raw.book.id,draft.book.id);assert.throws(()=>local.validateBackup({format:'tttv-local-library',version:1,books:Array(25).fill(localRow)}));
for(const key of ['cloudSort','cloudFilter','localSort','localFilter','skin','spacing','readerWidth','backupAll','restoreAll','autoOffline','saveSettingsCloud','loadSettingsCloud'])assert(html.includes('id="'+key+'"'),key);
assert(src.includes("link.account!==account"));assert(src.includes("canAppendPosition(link.base,current2?.id||'')"));assert(src.includes('saved.pendingPosition'));assert(sw.includes('tttv-reader-shell-135'));assert(sw.includes('reader.js?v=135'));assert(html.includes('reader.js?v=135'));
console.log('PASS 1.5.31 appearance, account-linked offline positions, backup isolation, UI and cache version');

const sources=require('./sources.js'), exporter=require('./export.js');
const config=sources.config({name:'Nguồn thử',origin:'https://example.com',lang:'zh',search:'/search?q={q}',toc:'.toc a',body:'.body'});
assert.equal(sources.searchURL(config,'中文'),'https://example.com/search?q=%E4%B8%AD%E6%96%87');
assert.throws(()=>sources.publicURL('http://example.com'));assert.throws(()=>sources.publicURL('https://127.0.0.1'));assert.throws(()=>sources.publicURL('https://user:pass@example.com'));
assert.throws(()=>sources.sameURL('https://other.example.com/x',config.origin,config.origin));
assert.deepEqual(sources.range(300,1,200),[0,200]);assert.throws(()=>sources.range(300,1,201));assert.throws(()=>sources.range(10,3,2));
assert.equal(sources.added([{url:'a'}],[{url:'a'},{url:'b'}]).length,1);
assert.equal(exporter.esc('<&"'), '&lt;&amp;&quot;');
(async()=>{const d={url:'https://example.com/book',title:'Truyện & thử',author:'Tác giả',toc:[{url:'https://example.com/c1',title:'Chương 1'},{url:'https://example.com/c2',title:'Chương 2'}]},result=new Map([[d.toc[0].url,{title:'Chương 1',body:'Văn bản < thử'}]]),book=await sources.bookRaw(d,result);assert.equal(parse(book).chapters.length,1);assert.equal((await sources.bookRaw(d,result)).book.id,book.book.id);const blob=exporter.epub(book,importer.crc32),bytes=new Uint8Array(await blob.arrayBuffer()),zip=importer.zipIndex(bytes);assert.equal([...zip.keys()][0],'mimetype');assert.equal(new TextDecoder().decode(await importer.extract(bytes,zip,'mimetype')),'application/epub+zip');assert(zip.has('META-INF/container.xml'));assert(zip.has('OEBPS/nav.xhtml'));assert(new TextDecoder().decode(await importer.extract(bytes,zip,'OEBPS/c1.xhtml')).includes('Văn bản &lt; thử'));assert((await exporter.txt(book).text()).includes('Chương 1'));console.log('PASS source stable ID, selective chapter export, EPUB ZIP CRC and XML escaping');})().catch(e=>{console.error(e);process.exitCode=1;});
for(const key of ['sourcePanel','sourceChoice','sourceSearch','sourceOpen','sourceCheck','sourceToc','sourceStart','sourcePause','sourceResume','sourceSave','sourcePublish','sourceTxt','sourceEpub'])assert(html.includes('id="'+key+'"'),key);
assert(sw.includes('sources.js?v=135'));assert(sw.includes('source-ui.js?v=135'));assert(src.includes('TTTVLocal.putSource(row)'));
console.log('PASS 1.5.32 source UI and static cache');

for(const key of ['homePanel','cloudPanel','localPanel','importPanel','editorPanel','sourcePanel','sourceDetailPanel','sourceDownloadPanel','sourceReadPanel','beautyPanel','accountPanel','syncPanel','backupPanel','reading','resumeReading','globalStatus','globalSourceStatus','homeCloudChapters','homeLocalChapters'])assert(html.includes('id="'+key+'"'),key);
assert(src.includes("id!==target"));assert(src.includes("history.pushState"));assert(src.includes("history.replaceState"));assert(src.includes("window.addEventListener('popstate'"));assert(src.includes("parkedRatio=currentRatio()"));assert(src.includes("ratio=currentRatio(),i=idx"));assert(src.includes("activeScreen!=='reading'||restoringRatio"));assert(!src.includes("nav.dataset.jump).scrollIntoView"));
const routeUI=fs.readFileSync(__dirname+'/source-ui.js','utf8');assert(routeUI.includes("TTTVRoute('sourceDetailPanel')"));assert(routeUI.includes("TTTVRoute('sourceReadPanel')"));
console.log('PASS 1.5.33 routed screens, browser history and position-safe reader parking');

const dd=require('./damdao.js');
assert.equal(dd.validKey({kty:'EC',crv:'P-256',x:'a'.repeat(43),y:'b'.repeat(43)}),true);
assert.equal(dd.validKey({kty:'EC',crv:'P-256',x:'a'.repeat(43),y:'b'.repeat(43),d:'private'}),false);
assert.throws(()=>dd.document({schema:1,revision:-1,sources:[]}));
assert.throws(()=>dd.document({schema:1,revision:1,sources:[{name:'A',category:'vi',origin:'https://example.org'},{name:'A',category:'vi',origin:'https://example.org/x'}]}));
(async()=>{const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),key=await crypto.subtle.exportKey('jwk',keys.publicKey),payload=JSON.stringify({schema:1,revision:7,sources:[]}),sig=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,new TextEncoder().encode(payload))).toString('base64url');assert.equal((await dd.verify({payload,signature:sig},key)).revision,7);await assert.rejects(dd.verify({payload:payload.replace('"revision":7','"revision":8'),signature:sig},key));console.log('PASS signed common catalog and tamper rejection');})().catch(e=>{console.error(e);process.exitCode=1;});
for(const id of ['homeRecent','historyDevice','clearRecent','lastSync','sessionState','checkRemotePosition','remotePositionState','damdaoStatus','syncDamdao','damdaoList'])assert(html.includes('id="'+id+'"'),id);
assert(src.includes('recordVerifiedPosition'));assert(src.includes('positionHeadFor(b,e)'));assert(src.includes('checkRemotePosition(false)'));assert(sw.includes('damdao.js?v=135'));assert(!sw.includes('config.json'));
console.log('PASS 1.5.34 recent reading, session state and dynamic source UI integration');

const cap=require('./capacity.js'),buildCap=require('../tools/site-capacity.cjs');
const capGroups=Object.fromEntries(buildCap.GROUPS.map(k=>[k,{bytes:0,files:0}]));capGroups.readerCode={bytes:500,files:1};
const capReport=buildCap.makeReport(capGroups,'2026-11-28T00:00:00.000Z',null).data;
assert.equal(cap.validate(capReport),capReport);assert.throws(()=>cap.validate({...capReport,usedBytes:capReport.usedBytes+1}));assert.throws(()=>cap.validate({...capReport,remainingBytes:0}));assert.throws(()=>cap.validate({...capReport,level:'blocked'}));
for(const n of [0,499999999,500000000,799999999,800000000,900000000,999999999,1000000000])assert.equal(cap.level(n),buildCap.level(n));
for(const k of ['securityPanel','capacityUsed','capacityRemaining','capacityPercent','capacityFiles','capacityMeter','capacityLevel','capacityTime','capacityStatus','capacityRefresh','capacityGroups'])assert(html.includes('id="'+k+'"'),k);
assert(src.includes("'securityPanel'"));assert(src.includes("new CustomEvent('tttv-screen'"));assert(sw.includes('capacity.js?v=135'));assert(!sw.includes('site-capacity.json'));assert(html.includes('capacity.js?v=135'));
console.log('PASS 1.5.35 capacity report validation, route, thresholds and noncached report');
