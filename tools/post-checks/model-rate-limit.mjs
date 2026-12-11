import {mkdirSync,readFileSync,writeFileSync,rmSync,statSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';
// Paid Workers AI models currently allow 20 requests/minute/account/model.
// Reservations are shared by CLI processes; sleeping never holds the lock.
export async function reserveModelSlot(account,model,{interval=3200}={}){
 const dir=join(tmpdir(),'harksoft-model-rates');mkdirSync(dir,{recursive:true});const key=createHash('sha256').update(account+'\n'+model).digest('hex'),file=join(dir,key+'.json'),lock=file+'.lock';
 for(;;){try{mkdirSync(lock);break;}catch(e){if(e.code!=='EEXIST')throw e;try{if(Date.now()-statSync(lock).mtimeMs>30000)rmSync(lock,{recursive:true,force:true});}catch{}await new Promise(r=>setTimeout(r,100));}}
 let slot;try{let prior=0;try{prior=JSON.parse(readFileSync(file)).next||0;}catch{}slot=Math.max(Date.now(),prior);writeFileSync(file,JSON.stringify({next:slot+interval}));}finally{rmSync(lock,{recursive:true,force:true});}
 const wait=slot-Date.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));return slot;
}
