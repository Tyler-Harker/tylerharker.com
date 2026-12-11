#!/usr/bin/env node
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyVendor } from '../tools/post-checks/verify-vendor.mjs';

const destination = fileURLToPath(new URL('../tools/post-checks/', import.meta.url));
const source = resolve(process.argv[2] || join(homedir(), 'Harksoft'), 'tools/post-checks');
const manifest = join(destination, 'UPSTREAM.json');
const vendor = join(destination, 'vendor');
if (!existsSync(manifest) || !existsSync(vendor)) {
  const raw = readFileSync(join(source, 'UPSTREAM.json'), 'utf8');
  const upstream = JSON.parse(raw);
  for (const [file, hash] of Object.entries(upstream.files)) {
    const actual = createHash('sha256').update(readFileSync(join(source, 'vendor', file))).digest('hex');
    if (actual !== hash) throw Error('Harksoft vendor file changed: ' + file);
  }
  cpSync(join(source, 'vendor'), vendor, { recursive: true });
  writeFileSync(manifest, raw);
}
console.log('Verified local vendor:', verifyVendor());
const result = spawnSync('npm', ['ci', '--prefix', destination, '--workspaces=false'], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 2;
