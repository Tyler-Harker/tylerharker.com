import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { loadArticles, loadSite, articleMarkdown, SITE } from '../adapter.mjs';
import { readerFirstFindings } from '../reader-first.mjs';
import { diagramFindings } from '../diagram-check.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const run = (script, args) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', timeout: 90000 });

test('projects every indexed TypeScript article without rewriting content or metadata', async () => {
  const articles = loadArticles();
  assert.ok(articles.length > 0);
  for (const article of articles) {
    const input = await loadSite(SITE, article.slug);
    const parsed = matter(input.raw);
    assert.equal(parsed.content, article.content);
    assert.equal(parsed.data.title, article.title);
    assert.equal(parsed.data.metaTitle, article.title + ' | Tyler Harker');
    assert.equal(parsed.data.description, article.description);
    assert.equal(parsed.data.date, article.publishedAt);
    assert.deepEqual(parsed.data.tags, article.tags);
    assert.equal(input.posts.length, articles.length);
    assert.equal(input.raw, articleMarkdown(article));
    assert.equal(input.cover, undefined);
  }
  await assert.rejects(loadSite(SITE, 'missing'), /Unknown article slug/);
});

test('reader-first checks duplicate anchors and unclosed fences without treating code as prose', () => {
  const raw = '## One\n\n```csharp\n## One\n```\n\n## One\n\n```csharp\n';
  const result = readerFirstFindings({ raw });
  assert.deepEqual(result.findings.map(f => f.rule), ['heading-anchor', 'unclosed-fence']);
});

test('site checks use all 21 gates with no execution failures or unrelated cover requirements', () => {
  const article = loadArticles()[0];
  const result = run('scripts/check-post.mjs', ['--slug', article.slug, '--json']);
  assert.ok([0, 1, 3].includes(result.status), result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.results.length, 21);
  assert.equal(data.results.find(g => g.gate === 'covers').status, 'pass');
  assert.equal(data.results.find(g => g.gate === 'facts').status, 'unread');
  assert.equal(data.results.find(g => g.gate === 'helpful').status, 'unread');
  assert.ok(!data.unread.some(u => /Cannot find|ENOENT|Gate could not complete/.test(u.why)), JSON.stringify(data.unread));
  assert.ok(data.results.find(g => g.gate === 'overlap').measurements);
});

test('batch report includes every indexed article and aggregates findings with a matching exit status', () => {
  const temp = mkdtempSync(join(tmpdir(), 'post-batch-test-'));
  try {
    const output = join(temp, 'report.json');
    const result = run('scripts/check-posts.mjs', ['--gates', 'meta,covers,overlap', '--output', output]);
    assert.ok([0, 1, 3].includes(result.status), result.stdout + result.stderr);
    const report = JSON.parse(readFileSync(output, 'utf8'));
    assert.deepEqual(report.articles.map(a => a.slug), loadArticles().map(a => a.slug));
    assert.equal(report.totals.findings, report.articles.reduce((n, a) => n + a.findings.length, 0));
    assert.equal(report.totals.errors, 0);
    assert.equal(result.status, report.status === 'fail' ? 1 : report.status === 'incomplete' ? 3 : 0);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('diagrams are optional but each existing Mermaid diagram needs an accessible description', () => {
  assert.deepEqual(diagramFindings('Plain text.'), { count: 0, findings: [] });
  const unlabeled = diagramFindings('```mermaid\nflowchart LR\nA --> B\n```');
  assert.equal(unlabeled.count, 1);
  assert.equal(unlabeled.findings.length, 2);
  assert.equal(diagramFindings('```mermaid\nflowchart LR\naccTitle: \naccDescr: \nA --> B\n```').findings.length, 2);
  const labeled = diagramFindings('```mermaid\nflowchart LR\naccTitle: Example\naccDescr {\nAn arrow from A to B.\n}\nA --> B\n```');
  assert.deepEqual(labeled, { count: 1, findings: [] });
});
