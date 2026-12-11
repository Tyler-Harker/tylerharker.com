import {createHash} from 'node:crypto';
import {reserveModelSlot} from './model-rate-limit.mjs';
import {localJudgeCache} from './local-judge-cache.mjs';
// Explicit direct Workers AI transport. No credentials are read from disk here.
export const FACT_MODEL='@cf/zai-org/glm-5.3';
export async function askWorkersFacts({system,stable,variable,context=''},{env=process.env,fetchImpl=fetch,cacheDir}={}){
 if(!env.CF_AIG_TOKEN||!env.CF_AIG_ACCOUNT_ID)throw Object.assign(Error('Workers AI credentials are missing'),{unconfigured:true});
 const cache=cacheDir?localJudgeCache(cacheDir):null,key='workers-facts:'+createHash('sha256').update(JSON.stringify({model:FACT_MODEL,system,stable,variable,context})).digest('hex');
 const kept=await cache?.get(key);if(typeof kept?.text==='string')return {...kept,cached:true};
 if(fetchImpl===globalThis.fetch)await reserveModelSlot(env.CF_AIG_ACCOUNT_ID,FACT_MODEL);
 const response=await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${env.CF_AIG_ACCOUNT_ID}/ai/run/${FACT_MODEL}`,{method:'POST',headers:{authorization:`Bearer ${env.CF_AIG_TOKEN}`,'content-type':'application/json'},body:JSON.stringify({messages:[{role:'system',content:system+(context?'\n\n'+context:'')},{role:'user',content:stable+'\n\n'+variable}],max_completion_tokens:6000,reasoning_effort:'low',temperature:0,response_format:{type:'json_object'}}),signal:AbortSignal.timeout(120000)});
 const data=await response.json();if(!response.ok||data.success===false)throw Object.assign(Error(`Workers AI factual reader answered ${response.status}: ${JSON.stringify(data.errors||[]).slice(0,300)}`),{status:response.status,...(/daily free allocation|upgrade.*Paid plan|credit.*exhaust/i.test(JSON.stringify(data.errors))?{unconfigured:true}:{})});
 const text=data.result?.response??data.result?.choices?.[0]?.message?.content;
 if(typeof text!=='string'||!text.trim())throw Error('Workers AI returned no factual review text');
 const result={text,usd:0,usage:data.result?.usage,model:FACT_MODEL};if(cache)await cache.put(key,result);return result;
}
