import {cpSync,mkdirSync,writeFileSync,mkdtempSync,symlinkSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
export function createRuntime(input,profile){
 const root=mkdtempSync(join(tmpdir(),'tylerharker-post-check-'));
 cpSync(join(here,'vendor'),root,{recursive:true});
 symlinkSync(join(here,'node_modules'),join(root,'node_modules'),'dir');
 const json=(file,value)=>{mkdirSync(dirname(join(root,file)),{recursive:true});writeFileSync(join(root,file),JSON.stringify(value));};
 for(const dir of ['app','components','content/blog','content/case-studies','content/covers','content/diagrams','content/voice','out','public','video'])mkdirSync(join(root,dir),{recursive:true});
 json('content/humanizer-baseline.json',{entries:[]});json('content/author-projects.json',{projects:[]});json('content/voice/baseline.json',{known:[]});
 json('content/personas.json',{personas:{reader:profile.reader}});json('content/page-personas.json',{routes:[{match:'^/blog/',persona:'reader',sells:false,why:'Project-specific reader; no TechFabric leadership assumptions.'}]});json('content/voice/internal-language.json',{banned:[],allow:[]});json('content/known-errors.json',{rules:[]});
 const role=join(root,'agents/blog-writer/.fabricharness/roles/fact-checker.md');
 writeFileSync(role,readFileSync(role,'utf8').replaceAll('techfabric.com',profile.origin||profile.name).replaceAll('TechFabric',profile.name).replaceAll('an engineer', 'an author').replaceAll('engineer’s', 'author’s').replaceAll("engineer's", "author's"));
 // No upstream exceptions, published approvals, client registers, or baselines are inherited.
 if(input.publicRoot){rmSync(join(root,'public'),{recursive:true});symlinkSync(resolve(input.publicRoot),join(root,'public'),'dir');}
 const rel='content/blog/'+input.slug+'.mdx';
 for(const p of input.posts||[])writeFileSync(join(root,'content/blog',p.slug+'.mdx'),p.raw);
 writeFileSync(join(root,rel),input.raw);
 for(const file of ['workers-ai.mjs','local-judge-cache.mjs','model-rate-limit.mjs'])cpSync(join(here,file),join(root,file));
 writeFileSync(join(root,'request.json'),JSON.stringify({input:{...input,rel},profile}));
 return root;
}
