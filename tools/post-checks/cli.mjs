import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {verifyVendor} from './verify-vendor.mjs';
const here=fileURLToPath(new URL('.',import.meta.url));
const help=`Usage:
  node scripts/check-post.mjs [--json] [--gates a,b | --stage style] post.mdx
  node scripts/check-post.mjs --slug building-orleans-search-library [--json]
  node scripts/check-post.mjs --list-gates
Options: --profile <json>, --public-root <dir>, --sources <json>, --notes <file>,
  --citations <json>, --attestations <json>, --author <email>, --review <json>,
  --online [--workers-ai], --cache-dir <dir>, --output <json>.
Offline by default. Exit 0 = selected gates passed, 1 = findings, 2 = usage/setup,
3 = selected gates incomplete. Missing judges/evidence never count as a full pass.
Install once: npm run check:post:install`;
export function parseArgs(args){
 const flags=new Set(['--json','--online','--workers-ai','--list-gates','--help']),values=new Set(['--cache-dir','--gates','--stage','--site','--slug','--profile','--public-root','--sources','--notes','--citations','--attestations','--author','--output','--review']);const o={files:[]};
 for(let i=0;i<args.length;i++){const k=args[i];if(flags.has(k)){if(o[k])throw Error('Repeated flag: '+k);o[k]=true;}else if(values.has(k)){if(o[k]!==undefined)throw Error('Repeated option: '+k);if(!args[i+1]||args[i+1].startsWith('--'))throw Error('Missing value for '+k);o[k]=args[++i];}else if(k.startsWith('--'))throw Error('Unknown option: '+k);else o.files.push(k);}
 if(o['--workers-ai']&&!o['--online'])throw Error('--workers-ai requires --online.');
 if(o['--stage']&&o['--gates'])throw Error('Choose --gates or --stage, not both.');return o;
}
export async function main(args){
 let root;
 try{
  const o=parseArgs(args);if(o['--help']){console.log(help);return 0;}
  if(!existsSync(join(here,'node_modules/gray-matter')))throw Error('Dependencies missing. Run npm run check:post:install.');
  if(!existsSync(join(here,'UPSTREAM.json')))throw Error('Local vendor snapshot missing. Run npm run check:post:install.');
  const verified=verifyVendor(),{POST_GATES}=await import('./vendor/scripts/check-post.mjs');
  const extra=[{id:'facts',stage:'facts'},{id:'restatement',stage:'helpful'},{id:'overlap',stage:'helpful'},{id:'reader-first',stage:'style'}],available=[...POST_GATES,...extra];
  if(o['--list-gates']){console.log(JSON.stringify({upstreamCommit:verified.commit,gates:available},null,2));return 0;}
  if(o['--stage']&&!available.some(g=>g.stage===o['--stage']))throw Error('Unknown stage: '+o['--stage']);
  const gates=o['--gates']?o['--gates'].split(','):available.filter(g=>!o['--stage']||g.stage===o['--stage']).map(g=>g.id);
  if(!gates.length||gates.some(g=>!available.some(x=>x.id===g)))throw Error('Unknown or empty gate selection. Use --list-gates.');
  if(new Set(gates).size!==gates.length)throw Error('Duplicate gate selection.');
  let input,profile;
  if(o['--site']||o['--slug']){
   if(o.files.length||!o['--slug'])throw Error('--slug is required for site mode and cannot be combined with a file.');
   const {loadSite,SITE}=await import('./adapter.mjs');const site=o['--site']||SITE;input=await loadSite(site,o['--slug']);profile=JSON.parse(readFileSync(join(here,'profiles',site+'.json')));
  }else{
   if(o.files.length!==1||o['--slug'])throw Error('Supply one .md/.mdx file, or --site with --slug.');
   const file=resolve(o.files[0]);if(!/\.mdx?$/.test(file))throw Error('File must be Markdown or MDX.');
   const matter=(await import('gray-matter')).default,raw=readFileSync(file,'utf8'),data=matter(raw).data;
   input={raw,slug:basename(file).replace(/\.mdx?$/,''),sourceFile:file,cover:data.cover||data.image};profile=JSON.parse(readFileSync(join(here,'profiles/generic.json')));
  }
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(input.slug))throw Error('Unsupported article filename.');
  if(input.reader)profile.reader=input.reader;
  if(o['--profile'])profile=JSON.parse(readFileSync(resolve(o['--profile'])));
  if(!profile.name||!profile.reader?.name||!profile.reader.description)throw Error('Profile needs a name and reader name/description.');
  if(profile.helpfulFloors){const values=Object.values(profile.helpfulFloors);if(!values.length||values.some(n=>!Number.isFinite(n)||n<0||n>1))throw Error('Helpful floors must be finite probabilities between 0 and 1.');if(!profile.helpfulCalibration?.evidence)throw Error('Helpful floors require helpfulCalibration.evidence describing this project calibration.');const {QUESTIONS}=await import('./vendor/scripts/check-helpful.mjs');if(Object.keys(profile.helpfulFloors).some(k=>!Object.hasOwn(QUESTIONS,k)))throw Error('Helpful floors contain unknown questions.');}
  if(o['--review']){input.review=JSON.parse(readFileSync(resolve(o['--review'])));if(input.review.sha256!==createHash('sha256').update(input.raw).digest('hex'))throw Error('Review receipt does not match the current article content hash.');}
  input.sha256=createHash('sha256').update(input.raw).digest('hex');
  if(o['--cache-dir'])input.judgeCacheDir=resolve(o['--cache-dir']);
  if(o['--public-root'])input.publicRoot=resolve(o['--public-root']);
  if(input.publicRoot&&!existsSync(input.publicRoot))throw Error('Public assets not found. Build the site or use --public-root.');
  if(o['--sources']){input.sources=JSON.parse(readFileSync(resolve(o['--sources'])));if(!Array.isArray(input.sources)||input.sources.some(s=>typeof s.url!=='string'||typeof s.text!=='string'))throw Error('Sources must be [{url,text}].');}
  const env={...process.env};delete env.POST_CHECK_WORKERS_AI;
  // Never inherit paid provider access or another project's evidence implicitly.
  for(const key of Object.keys(env))if(/^(CF_AIG_|CLOUDFLARE_|DATAFORSEO_|GSC_|FACT_CHECK_|FIRST_HAND_|CLIENT_ATTESTATIONS|POST_ATTACHMENTS|OVERRIDE_LEDGER_PATH|IDEAS_|SEO_|OPENROUTER_|ANTHROPIC_|OPENAI_|AIG_)/.test(key))delete env[key];
  if(o['--online']){
   if(!process.env.CF_AIG_TOKEN||!process.env.CF_AIG_ACCOUNT_ID||(!o['--workers-ai']&&!process.env.CF_AIG_GATEWAY))throw Error('--online requires explicit CF_AIG_TOKEN and CF_AIG_ACCOUNT_ID, plus CF_AIG_GATEWAY unless --workers-ai is selected.');
   for(const key of ['CF_AIG_TOKEN','CF_AIG_ACCOUNT_ID','CF_AIG_GATEWAY'])if(process.env[key])env[key]=process.env[key];
   if(o['--workers-ai'])env.POST_CHECK_WORKERS_AI='1';
  }
  for(const [flag,key] of [['--notes','FACT_CHECK_NOTES'],['--citations','FACT_CHECK_CITATIONS'],['--attestations','FIRST_HAND_ATTESTATIONS']])if(o[flag]){const p=resolve(o[flag]);readFileSync(p);env[key]=p;}
  if(o['--author'])env.FIRST_HAND_AUTHOR=o['--author'];
  const {createRuntime}=await import('./runtime.mjs');root=createRuntime(input,profile);
  const request=JSON.parse(readFileSync(join(root,'request.json')));Object.assign(request,{gates,commit:verified.commit});writeFileSync(join(root,'request.json'),JSON.stringify(request));
  const child=spawnSync(process.execPath,[join(here,'engine.mjs'),root],{cwd:root,env,encoding:'utf8',timeout:o['--online']?300000:60000,maxBuffer:16*1024*1024});
  if(child.status!==0)throw Error('Checker could not complete: '+(child.error?.message||child.stderr.slice(-2000)));
  const result=JSON.parse(child.stdout.trim().split('\n').filter(l=>l.startsWith('{')).at(-1));
  if(o['--output'])writeFileSync(resolve(o['--output']),JSON.stringify(result,null,2)+'\n');
  if(o['--json'])console.log(JSON.stringify(result,null,2));else{for(const r of result.results){console.log(`${r.gate}: ${r.status}`);for(const f of r.findings)console.log('  '+f.text);for(const u of r.unread)console.log('  '+u.why);for(const w of r.warnings||[])console.log('  Warning ['+w.rule+']: '+w.text);}console.log(`Result: ${result.status}; ${result.findings.length} findings, ${result.unread.length} incomplete readings, ${result.warnings?.length||0} advisories.`);}
  return result.status==='fail'?1:result.status==='incomplete'?3:0;
 }catch(e){console.error(e.message+'\n'+help);return 2;}finally{if(root)rmSync(root,{recursive:true,force:true});}
}
