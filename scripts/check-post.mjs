#!/usr/bin/env node
// Shared entry point. The upstream checker and project adapter are isolated from app dependencies.
import {main} from '../tools/post-checks/cli.mjs';
process.exitCode=await main(process.argv.slice(2));
