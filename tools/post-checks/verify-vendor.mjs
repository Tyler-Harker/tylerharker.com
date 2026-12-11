import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
export function verifyVendor(){
 const manifest=JSON.parse(readFileSync(new URL('./UPSTREAM.json',import.meta.url)));
 for(const [file,expected] of Object.entries(manifest.files)){
  const actual=createHash('sha256').update(readFileSync(new URL('./vendor/'+file,import.meta.url))).digest('hex');
  if(actual!==expected)throw Error('Vendored upstream file changed: '+file);
 }
 return {commit:manifest.commit,files:Object.keys(manifest.files).length};
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(verifyVendor()));
