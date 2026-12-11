import test from 'node:test';import assert from 'node:assert/strict';import {parseArgs} from '../cli.mjs';
test('direct Workers AI remains an explicit online opt-in',()=>{assert.throws(()=>parseArgs(['--workers-ai']),/requires --online/);assert.equal(parseArgs(['--online','--workers-ai'])['--workers-ai'],true);});
