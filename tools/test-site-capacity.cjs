'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const c=require('./site-capacity.cjs');
for(const [n,want] of [[0,'safe'],[499999999,'safe'],[500000000,'watch'],[799999999,'watch'],[800000000,'high'],[899999999,'high'],[900000000,'critical'],[999999999,'critical'],[1000000000,'blocked'],[1000000001,'blocked']])assert.equal(c.level(n),want);
assert.throws(()=>c.level(-1));assert.throws(()=>c.level(NaN));
const root=fs.mkdtempSync(path.join(os.tmpdir(),'tttv-capacity-'));
try{
 fs.mkdirSync(path.join(root,'reader'));fs.writeFileSync(path.join(root,'reader/index.html'),'🐼');
 fs.writeFileSync(path.join(root,'index.html'),'home');fs.writeFileSync(path.join(root,'reader/a.js'),'test');fs.writeFileSync(path.join(root,'reader/cover.svg'),'img');fs.writeFileSync(path.join(root,'reader/config.json'),'{}');fs.writeFileSync(path.join(root,'misc.bin'),Buffer.alloc(11));
 const groups=c.scan(root);assert.equal(groups.readerCode.bytes,8);assert.equal(groups.siteCode.bytes,4);assert.equal(groups.images.bytes,3);assert.equal(groups.data.bytes,2);assert.equal(groups.other.bytes,11);
 const {data,json}=c.makeReport(groups,'2026-11-28T00:00:00.000Z',null);assert.equal(data.usedBytes,28+Buffer.byteLength(json));assert.equal(data.fileCount,7);assert.equal(data.remainingBytes,c.LIMIT-data.usedBytes);
 fs.writeFileSync(path.join(root,c.REPORT),json);assert.deepEqual(c.scan(root),groups);
 fs.symlinkSync(path.join(root,'index.html'),path.join(root,'bad'));assert.throws(()=>c.scan(root),/Symlink/);fs.unlinkSync(path.join(root,'bad'));
 const near=structuredClone(groups);near.other.bytes=999999999;assert.equal(c.makeReport(near,'2026-11-28T00:00:00.000Z',null).data.level,'blocked');
}finally{fs.rmSync(root,{recursive:true,force:true});}
console.log('PASS capacity thresholds, real file sizes, UTF-8, report overhead, resource groups, symlink and limit guard');
