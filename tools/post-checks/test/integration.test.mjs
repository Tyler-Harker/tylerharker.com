import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyVendor} from '../verify-vendor.mjs';
import {parseArgs} from '../cli.mjs';
const repo=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('../fixtures/example.mdx',import.meta.url));
const cli=(args,env={})=>spawnSync(process.execPath,['scripts/check-post.mjs',...args],{cwd:repo,env:{...process.env,...env},encoding:'utf8',timeout:60000});
test('vendored files match the recorded upstream commit byte for byte',()=>{assert.ok(verifyVendor().files>=100);});
test('all 17 upstream gates and the 4 portable editorial/evidence gates are exposed',()=>{const r=cli(['--list-gates']);assert.equal(r.status,0,r.stderr);const d=JSON.parse(r.stdout);assert.equal(d.gates.length,21);for(const id of ['humanizer','facts','helpful','overlap','company-voice','restatement'])assert.ok(d.gates.some(g=>g.id===id));});
test('unknown gates, stages and contradictory options fail rather than silently skipping',()=>{for(const args of [['--gates','typo',fixture],['--stage','typo',fixture],['--stage','style','--gates','title',fixture],['--made-up',fixture]]){const r=cli(args);assert.equal(r.status,2,r.stdout+r.stderr);}assert.throws(()=>parseArgs(['--gates']),/Missing value/);});
test('the imported title gate passes a concrete title and rejects a vague one',()=>{
 let r=cli(['--json','--gates','title',fixture]);assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).results[0].status,'pass');
 const dir=mkdtempSync(join(tmpdir(),'post-check-test-'));try{const file=join(dir,'bad.mdx');writeFileSync(file,readFileSync(fixture,'utf8').replace('Planning furniture pickup',"Here is what we deleted"));r=cli(['--json','--gates','title',file]);assert.equal(r.status,1,r.stdout+r.stderr);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('offline fact-checking and helpfulness remain incomplete, even if credentials are inherited',()=>{
 const r=cli(['--json','--gates','facts,helpful',fixture],{CF_AIG_TOKEN:'must-not-be-used',CF_AIG_ACCOUNT_ID:'test',CF_AIG_GATEWAY:'test'});assert.equal(r.status,3,r.stderr);const d=JSON.parse(r.stdout);assert.equal(d.status,'incomplete');assert.ok(d.results.every(r=>r.status==='unread'));
});
test('real source texts are scored with the upstream restatement implementation',()=>{
 const dir=mkdtempSync(join(tmpdir(),'post-check-test-'));try{const sources=join(dir,'sources.json'),text=readFileSync(fixture,'utf8').split('---')[2];writeFileSync(sources,JSON.stringify([{url:'https://example.com/source',text}]));const r=cli(['--json','--gates','restatement','--sources',sources,fixture]);assert.equal(r.status,1,r.stderr);assert.equal(JSON.parse(r.stdout).results[0].measurements.copied,1);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('manual company-voice approval is bound to the exact article hash',()=>{
 const dir=mkdtempSync(join(tmpdir(),'post-check-test-'));try{const file=join(dir,'review.json'),receipt={sha256:createHash('sha256').update(readFileSync(fixture)).digest('hex'),gates:{'company-voice':{decision:'approved',reviewer:'Owner',note:'Reviewed the actual process and voice.'}}};writeFileSync(file,JSON.stringify(receipt));let r=cli(['--json','--gates','company-voice','--review',file,fixture]);assert.equal(r.status,0,r.stderr);receipt.sha256='outdated';writeFileSync(file,JSON.stringify(receipt));r=cli(['--gates','company-voice','--review',file,fixture]);assert.equal(r.status,2);assert.match(r.stderr,/does not match/);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('every imported code module initializes in a clean runtime with its data dependencies',async()=>{
 const {createRuntime}=await import('../runtime.mjs');const {pathToFileURL}=await import('node:url');
 const profile=JSON.parse(readFileSync(new URL('../profiles/generic.json',import.meta.url))),raw=readFileSync(fixture,'utf8'),runtime=createRuntime({raw,slug:'example'},profile),manifest=JSON.parse(readFileSync(new URL('../UPSTREAM.json',import.meta.url)));
 try{for(const file of Object.keys(manifest.files).filter(f=>f.endsWith('.mjs')))await import(pathToFileURL(join(runtime,file)));}finally{rmSync(runtime,{recursive:true,force:true});}
});
