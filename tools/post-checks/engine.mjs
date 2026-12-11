import {readerFirstFindings} from './reader-first.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.argv[2],request=JSON.parse(readFileSync(join(root,'request.json'))),{input,profile,gates}=request;
process.chdir(root);
const upstream=await import(pathToFileURL(join(root,'scripts/check-post.mjs')));
const {readPost}=upstream,post=readPost(input.raw),out={file:input.sourceFile,slug:input.slug,sha256:input.sha256,profile:profile.name,upstreamCommit:request.commit,scope:'Source and projected Markdown checks; not a full-page accessibility or technical accuracy certification',results:[]};
let quotaExhausted=false;
if(input.judgeCacheDir){const {localJudgeCache}=await import('./local-judge-cache.mjs');const {enableSharedJudgeCache}=await import(pathToFileURL(join(root,'scripts/judge-cache.mjs')));enableSharedJudgeCache({store:localJudgeCache(input.judgeCacheDir)});}
const finding=(gate,text)=>({gate,text});
for(const gate of gates){
 let result={gate,status:'pass',findings:[],unread:[],notes:[],warnings:[]};
 try{
  if(quotaExhausted&&['facts','helpful','quality','buyer'].includes(gate)){result.status='unread';result.unread.push({gate,why:'Cloudflare daily AI allowance was exhausted earlier in this run; no further request was made.'});out.results.push(result);continue;}
  if(gate==='reader-first'){
   const r=readerFirstFindings({raw:input.raw});
   result.findings=r.findings.map(f=>({...f,gate,text:'['+f.rule+'] '+f.text}));result.warnings=r.warnings;
  }else if(gate==='facts'&&!process.env.CF_AIG_TOKEN){
   result.unread.push({gate,why:'Offline mode does not fetch or judge sources. Use --online with evidence and your configured provider credentials.'});
  }else if(gate==='company-voice'){
   result.notes.push({text:profile.voice});
   const approval=input.review?.gates?.['company-voice'];
   if(approval?.decision==='approved'&&approval.reviewer?.trim()&&approval.note?.trim())result.notes.push({text:'Author voice manually approved for this exact content hash by '+approval.reviewer+': '+approval.note});
   else result.unread.push({gate,why:'The corporate own-work judge is not applicable to this site. An author/editor must review author voice; provide a hash-bound --review receipt. Source notes alone are not automatic proof.'});
  }else if(gate==='known-errors'){
   for(const rule of profile.knownErrors||[])if(new RegExp(rule.pattern,'i').test(input.raw))result.findings.push(finding(gate,rule.message));
   if(!profile.knownErrors?.length)result.unread.push({gate,why:'No project-specific known-errors rules are configured.'});
  }else if(gate==='claims'&&profile.personalBlog){
   result.unread.push({gate,why:'The upstream partner-tier and company project-ownership rules do not apply here. Review experience, performance, and technical claims against author evidence (facts gate).'});
  }else if(gate==='meta'&&profile.personalBlog){
   const {snippetFindings}=await import(pathToFileURL(join(root,'scripts/check-meta.mjs')));
   const {default:matter}=await import('gray-matter');
   const date=String(matter(input.raw).data.date||'');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)result.findings.push(finding(gate,'Invalid publication date: '+date));
   for(const f of snippetFindings({title:post.metaTitle??post.title,desc:post.description}))result.findings.push(finding(gate,f.text));
   for(const peer of input.posts||[])if(peer.slug!==input.slug&&readPost(peer.raw).metaTitle===post.metaTitle)result.findings.push(finding(gate,'Duplicate search title with '+peer.slug));
   if(input.shareImage&&!existsSync(join(root,'public',input.shareImage)))result.findings.push(finding(gate,'Shared Open Graph image is missing: '+input.shareImage));
   result.notes.push({text:'Checks actual site title template, description, date, duplicate titles and shared social image; no upstream programmatic SEO inventory.'});
  }else if(gate==='diagrams'&&profile.requireDiagram===false){
   const {diagramFindings}=await import('./diagram-check.mjs');
   const diagrams=diagramFindings(post.body);
   result.findings.push(...diagrams.findings.map(text=>finding(gate,text)));
   result.notes.push({text:'Diagrams are optional. Checked '+diagrams.count+' Mermaid diagrams for accessible titles and descriptions; actual browser rendering and visual quality require separate review.'});
  }else if(gate==='covers'){
   if(!input.cover&&profile.requireCover!==false)result.findings.push(finding(gate,'No cover image is declared.'));
   else if(!input.cover)result.notes.push({text:'This project does not require a decorative cover image.'});
   else if(!input.publicRoot)result.unread.push({gate,why:'Use --public-root to verify the declared cover exists.'});
   else if(!existsSync(join(root,'public',input.cover))||!statSync(join(root,'public',input.cover)).isFile())result.findings.push(finding(gate,'Declared cover is not served by the project: '+input.cover));
   if(input.visibleImage===false&&profile.requireVisibleCover!==false)result.findings.push(finding(gate,'The current article layout omits the visible article image.'));
   if(input.visibleImage===false&&profile.requireVisibleCover===false)result.notes.push({text:'An inline article image is optional. Declared cover assets are still checked; Use an illustration when it helps the reader.'});
   result.notes.push({text:'Cover gate checks presence, not visual quality.'});
  }else if(gate==='restatement'){
   if(!input.sources?.length)result.unread.push({gate,why:'Provide --sources with [{url,text}] for the actual sources used. A bibliography alone does not provide source text.'});
   else{
    const {restatement,breaches}=await import(pathToFileURL(join(root,'scripts/restatement.mjs')));
    result.measurements=restatement(post.body,input.sources);
    result.findings.push(...breaches(result.measurements,profile.restatementLimits).map(b=>finding(gate,`${b.measure} ${b.value} exceeds local review ceiling ${b.limit}; review original value.`)));
    result.notes.push({text:profile.thresholdNote});
   }
  }else if(gate==='overlap'){
   if(!input.posts||input.posts.length<2)result.unread.push({gate,why:'No peer article corpus is available for comparison.'});
   else{
    const {sameness}=await import(pathToFileURL(join(root,'scripts/check-helpful.mjs')));
    const route='/blog/'+input.slug;
    const texts=new Map(input.posts.map(p=>['/blog/'+p.slug,readPost(p.raw).body]));
    const row=sameness(texts,new Map([['blog',[...texts.keys()]]])).find(r=>r.route===route);
    result.measurements=row;
    if(row.shared>profile.overlapCeiling)result.findings.push(finding(gate,`${row.shared.toFixed(3)} shared five-word sequences with ${row.closest}; review distinct purpose before publication.`));
    result.notes.push({text:'Lexical overlap is not semantic intent detection or a Google cannibalization verdict.'});
   }
  }else if(gate==='helpful'&&!profile.helpfulFloors){
   result.unread.push({gate,why:'This project has no calibrated helpfulness floors. Upstream thresholds are reference only, not evidence for this project. Configure helpfulFloors after project calibration.'});
  }else if(gate==='helpful'&&!process.env.CF_AIG_TOKEN){
   result.unread.push({gate,why:'--online and CF_AIG_TOKEN are required for the helpfulness judge.'});
  }else if(gate==='helpful'){
   const {pageOfMdx,readPage,missesOf}=await import(pathToFileURL(join(root,'scripts/check-helpful.mjs')));
   const {clef}=await import(pathToFileURL(join(root,'scripts/seo/services.mjs')));
   const page=pageOfMdx(input.raw),state={url:(profile.origin||'https://example.invalid')+'/blog/'+input.slug+'/',title:page.title,description:page.description,heading:page.h1,page:page.text},readings=[],answers=await readPage(state,profile.helpfulFloors,{clef:async(...args)=>{const r=await clef(...args);readings.push(r);return r;}});answers.readings=readings;answers.preciseAnswers=Object.fromEntries(Object.keys(answers.answers).map(k=>[k,readings.reduce((sum,r)=>sum+r[k],0)/readings.length]));
   if(Object.keys(profile.helpfulFloors).some(k=>!Number.isFinite(answers.answers?.[k])))throw Error('Helpfulness judge returned missing or invalid scores.');
   result.measurements=answers;result.findings.push(...missesOf(answers.preciseAnswers,profile.helpfulFloors).map(m=>finding(gate,JSON.stringify(m))));
  }else{
   const deps={env:process.env,noClef:!process.env.CF_AIG_TOKEN,before:null,published:null,posts:input.posts||[{slug:input.slug,raw:input.raw}]};
   if(gate==='facts'){const facts=await import(pathToFileURL(join(root,'scripts/fact-check.mjs')));deps.factInput=async(raw,options)=>{const prepared=await facts.inputFor(raw,{...options,repo:{files:{},known:[],work:'',skill:''}});prepared.sources.push(...(input.sources||[]));for(const match of raw.matchAll(/\]\(\/blog\/([a-z0-9-]+)\/?(?:#[^)]*)?\)/g)){const peer=input.posts?.find(p=>p.slug===match[1]);if(peer)prepared.sources.push({url:profile.origin+'/blog/'+peer.slug+' (existing internal explanatory page; not independent evidence of author experience)',text:peer.raw});}result.evidence=prepared.sources.map(s=>({url:s.url,characters:s.text?.length||0,sha256:createHash('sha256').update(s.text||'').digest('hex'),...(s.unread?{unread:s.unread}:{})}));return prepared;};if(process.env.POST_CHECK_WORKERS_AI==='1'){const {askWorkersFacts,FACT_MODEL}=await import('./workers-ai.mjs');deps.factCheck=prepared=>facts.factCheckDraft(prepared,{deps:{ask:brief=>askWorkersFacts({...brief,context:''},{cacheDir:input.judgeCacheDir}),store:null},cacheDir:''});result.notes.push({text:'Factual review via Cloudflare Workers AI '+FACT_MODEL+'; upstream fact-check rubric and parser, without inherited verdict caches. Cost is billed by Cloudflare; upstream usd=0 is not a cost measurement.'});}}
   const r=await upstream.runPostGates(join(root,input.rel),{gates:[gate],deps});
   result.findings=r.findings;
   if(gate==='humanizer'){const advisory=new Set(profile.advisoryHumanizerRules||[]);result.warnings=result.findings.filter(f=>advisory.has(f.text.match(/\[([^\]]+)\]/)?.[1])).map(f=>({rule:f.text.match(/\[([^\]]+)\]/)[1],text:f.text.match(/\[([^\]]+)\]/)[1]==='uniform-rhythm'?'Sentence lengths are similar under the upstream heuristic. Read the passage aloud; this is not a blocker or evidence of AI authorship.':f.text,upstreamFinding:f.text}));result.findings=result.findings.filter(f=>!advisory.has(f.text.match(/\[([^\]]+)\]/)?.[1]));}
   result.unread=r.unread;result.notes.push(...(r.notes||[]));if(r.reader)result.reader=r.reader;
  }

  if(result.findings.length)result.status='fail';else if(result.unread.length)result.status='unread';
 }catch(error){result.status='unread';result.unread.push({gate,why:'Gate could not complete: '+error.message});}
 if(result.unread.some(u=>/daily free allocation|daily AI allowance|upgrade.*Paid plan/i.test(u.why)))quotaExhausted=true;
 out.results.push(result);
}
out.warnings=out.results.flatMap(r=>r.warnings||[]);out.findings=out.results.flatMap(r=>r.findings);out.unread=out.results.flatMap(r=>r.unread);out.status=out.findings.length?'fail':out.unread.length?'incomplete':'pass';
console.log(JSON.stringify(out));
