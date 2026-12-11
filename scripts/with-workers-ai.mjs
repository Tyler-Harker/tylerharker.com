// Explicit opt-in bridge from a local Wrangler OAuth session to editorial reviews.
// Usage: node scripts/with-workers-ai.mjs --account <id> <node-script> [...args]
import {readFileSync} from 'node:fs';import {homedir} from 'node:os';import {resolve,join} from 'node:path';import {spawn} from 'node:child_process';
const args=process.argv.slice(2);if(args.shift()!=='--account')throw Error('Supply --account <Cloudflare account id> and a Node script.');const account=args.shift(),script=args.shift();if(!/^[a-f0-9]{32}$/.test(account||'')||!script)throw Error('A valid account id and Node script are required.');
const cfg=readFileSync(join(process.env.XDG_CONFIG_HOME||join(homedir(),'.config'),'.wrangler/config/default.toml'),'utf8'),token=cfg.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];if(!token)throw Error('Wrangler OAuth login is missing. Run wrangler login.');
const expiration=cfg.match(/^expiration_time\s*=\s*"([^"]+)"/m)?.[1];if(expiration&&Date.parse(expiration)<Date.now())throw Error('Wrangler OAuth login expired. Run wrangler whoami to refresh it.');
const child=spawn(process.execPath,[resolve(script),...args],{stdio:'inherit',env:{...process.env,CF_AIG_TOKEN:token,CF_AIG_ACCOUNT_ID:account}});child.on('exit',code=>{process.exitCode=code??2;});
