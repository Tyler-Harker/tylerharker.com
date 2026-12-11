import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';import {createHash,randomUUID} from 'node:crypto';import {join} from 'node:path';
export function localJudgeCache(dir,{ttl=6*60*60*1000,now=Date.now}={}){
 const file=key=>join(dir,createHash('sha256').update(key).digest('hex')+'.json');
 return {async get(key){try{const r=JSON.parse(readFileSync(file(key)));return r.key===key&&Number.isFinite(r.at)&&now()-r.at>=0&&now()-r.at<ttl?r.value:null;}catch{return null;}},async put(key,value){mkdirSync(dir,{recursive:true});const target=file(key),temp=target+'.'+randomUUID()+'.tmp';writeFileSync(temp,JSON.stringify({key,at:now(),value})+'\n',{mode:0o600});renameSync(temp,target);}};
}
