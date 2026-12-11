#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadArticles } from '../tools/post-checks/adapter.mjs';
import { parseArgs } from '../tools/post-checks/cli.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
try {
  const options = parseArgs(process.argv.slice(2));
  if (options['--help']) {
    console.log('Usage: npm run check:posts -- [--gates a,b | --stage style] [--output report.json] [--json]\nRuns all published articles offline. Use check:post for individual evidence or online reviews.');
  } else {
    const allowed = new Set(['files', '--gates', '--stage', '--output', '--json']);
    if (options.files.length || Object.keys(options).some(k => !allowed.has(k))) {
      throw Error('Batch checks support --gates, --stage, --output and --json only. Use check:post for individual evidence or online reviews.');
    }
    const gates = options['--gates'] ? ['--gates', options['--gates']] : options['--stage'] ? ['--stage', options['--stage']] : [];
    const report = { checkedAt: new Date().toISOString(), mode: 'offline', articles: [] };
    let error = false;
    for (const post of loadArticles()) {
      const child = spawnSync(process.execPath, [resolve(root, 'scripts/check-post.mjs'), '--slug', post.slug, '--json', ...gates], {
        cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 16 * 1024 * 1024,
      });
      let result;
      try {
        if (![0, 1, 3].includes(child.status)) throw Error(child.error?.message || child.stderr.trim() || 'Checker exited ' + child.status);
        result = JSON.parse(child.stdout);
      } catch (e) {
        error = true;
        result = { slug: post.slug, status: 'error', error: e.message, findings: [], unread: [], warnings: [] };
      }
      report.articles.push(result);
      if (!options['--json']) console.log(post.slug + ': ' + result.status + ' — ' + result.findings.length + ' findings, ' + result.unread.length + ' incomplete, ' + result.warnings.length + ' advisories' + (result.error ? '\n  ' + result.error : ''));
    }
    report.totals = {
      articles: report.articles.length,
      findings: report.articles.reduce((n, p) => n + p.findings.length, 0),
      incomplete: report.articles.reduce((n, p) => n + p.unread.length, 0),
      advisories: report.articles.reduce((n, p) => n + p.warnings.length, 0),
      errors: report.articles.filter(p => p.status === 'error').length,
    };
    report.status = error ? 'error' : report.totals.findings ? 'fail' : report.totals.incomplete ? 'incomplete' : 'pass';
    const output = resolve(options['--output'] || resolve(root, '.cache/post-checks/latest.json'));
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    if (options['--json']) console.log(JSON.stringify(report, null, 2));
    else console.log('\n' + report.status + ': ' + JSON.stringify(report.totals) + '\nFull report: ' + output);
    process.exitCode = error ? 2 : report.status === 'fail' ? 1 : report.status === 'incomplete' ? 3 : 0;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
