'use strict';
// Measure actual uncompressed file bytes of the staged GitHub Pages site.
// No repository history, browser storage, Drive data or remote assets are included.
const fs=require('node:fs'),path=require('node:path');
const LIMIT=1000000000,REPORT='reader/site-capacity.json',GROUPS=['readerCode','siteCode','images','data','other','report'];
function classify(name){
 if(name===REPORT)return 'report';
 const ext=path.extname(name).toLowerCase();
 if(['.png','.jpg','.jpeg','.gif','.svg','.webp','.avif','.ico','.woff','.woff2','.ttf','.otf'].includes(ext))return 'images';
 if(['.json','.webmanifest','.xml','.txt','.csv'].includes(ext))return 'data';
 if(['.html','.js','.css','.mjs'].includes(ext))return name.startsWith('reader/')?'readerCode':'siteCode';
 return 'other';
}
function level(n){if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid byte count');return n>=LIMIT?'blocked':n>=LIMIT*.9?'critical':n>=LIMIT*.8?'high':n>=LIMIT*.5?'watch':'safe';}
function scan(root){const groups=Object.fromEntries(GROUPS.map(k=>[k,{bytes:0,files:0}]));function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name),name=path.relative(root,full).split(path.sep).join('/');if(entry.isSymbolicLink())throw Error('Symlink not allowed in site: '+name);if(entry.isDirectory()){walk(full);continue;}if(!entry.isFile())throw Error('Non-regular site file: '+name);const st=fs.statSync(full);if(st.nlink>1)throw Error('Hard link not allowed: '+name);if(name===REPORT)continue;const group=groups[classify(name)];group.bytes+=st.size;group.files++;if(!Number.isSafeInteger(group.bytes))throw Error('Byte count overflow');}}walk(root);return groups;}
function makeReport(groups,generatedAt,commit){const base=GROUPS.reduce((n,k)=>n+groups[k].bytes,0),files=GROUPS.reduce((n,k)=>n+groups[k].files,0);if(groups.report.bytes||groups.report.files||!Number.isSafeInteger(base))throw Error('Invalid report group');let reportBytes=0;for(let i=0;i<12;i++){const usedBytes=base+reportBytes;const data={schema:1,generatedAt,commit,limitBytes:LIMIT,usedBytes,remainingBytes:Math.max(0,LIMIT-usedBytes),fileCount:files+1,level:level(usedBytes),groups:{...groups,report:{bytes:reportBytes,files:1}}};const json=JSON.stringify(data,null,2)+'\n',actual=Buffer.byteLength(json,'utf8');if(actual===reportBytes)return {data,json};reportBytes=actual;}throw Error('Report size did not converge');}
function run(root){root=path.resolve(root);if(!fs.statSync(root).isDirectory()||fs.lstatSync(root).isSymbolicLink())throw Error('Invalid staging directory');const groups=scan(root);if(!fs.existsSync(path.join(root,'reader','index.html')))throw Error('Reader is missing');const commit=/^[a-f0-9]{40}$/i.test(process.env.SITE_COMMIT||'')?process.env.SITE_COMMIT.toLowerCase():null;const {data,json}=makeReport(groups,new Date().toISOString(),commit);const out=path.join(root,REPORT);fs.writeFileSync(out,json,{encoding:'utf8'});if(fs.statSync(out).size!==data.groups.report.bytes)throw Error('Capacity report size mismatch');const percent=(100*data.usedBytes/LIMIT).toFixed(4);
const lines=['## GitHub Pages — dung lượng triển khai','- Tổng dung lượng: '+data.usedBytes+' / '+LIMIT+' bytes ('+percent+'%)','- Còn lại: '+data.remainingBytes+' bytes','- Số tệp: '+data.fileCount,'- Mức: '+data.level,'','| Nhóm | Bytes | Tệp |','|---|---:|---:|',...GROUPS.map(k=>'| '+k+' | '+data.groups[k].bytes+' | '+data.groups[k].files+' |')];
console.log(lines.join('\n'));if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
if(data.level==='blocked'){console.error('::error::Website reaches or exceeds conservative 1 GB deployment limit. No upload.');process.exitCode=1;}else if(data.level!=='safe')console.log('::warning::GitHub Pages capacity '+data.level+' ('+percent+'%).');return data;}
if(require.main===module){try{if(process.argv.length!==3)throw Error('Usage: node tools/site-capacity.cjs _site');run(process.argv[2]);}catch(e){console.error('::error::Capacity measurement failed: '+e.message);process.exitCode=1;}}
module.exports={LIMIT,REPORT,GROUPS,classify,level,scan,makeReport,run};
