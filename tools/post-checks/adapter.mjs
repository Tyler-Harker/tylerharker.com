import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const repo = fileURLToPath(new URL('../../', import.meta.url));
export const SITE = 'tylerharker.com';

export function loadArticles() {
  // Compile the actual TypeScript index and its modules, rather than matching
  // source with regexes or maintaining a second, potentially stale post list.
  const source = join(repo, 'data/blog');
  const temp = mkdtempSync(join(tmpdir(), 'tylerharker-articles-'));
  try {
    writeFileSync(join(temp, 'package.json'), '{"type":"commonjs"}');
    for (const file of readdirSync(source).filter(file => file.endsWith('.ts'))) {
      const result = ts.transpileModule(readFileSync(join(source, file), 'utf8'), {
        fileName: file,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        reportDiagnostics: true,
      });
      const errors = result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) || [];
      if (errors.length) throw Error(ts.flattenDiagnosticMessageText(errors[0].messageText, '\n'));
      writeFileSync(join(temp, file.replace(/\.ts$/, '.js')), result.outputText);
    }
    const { blogPosts } = createRequire(import.meta.url)(join(temp, 'index.js'));
    if (!Array.isArray(blogPosts) || !blogPosts.length) throw Error('No blogPosts exported from data/blog/index.ts');
    const slugs = new Set();
    for (const post of blogPosts) {
      if (typeof post.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug) || slugs.has(post.slug))
        throw Error('Invalid or duplicate article slug: ' + post.slug);
      for (const field of ['title', 'description', 'publishedAt', 'content']) {
        if (typeof post[field] !== 'string') throw Error(post.slug + ' has an invalid ' + field);
      }
      if (!Array.isArray(post.tags) || post.tags.some(t => typeof t !== 'string'))
        throw Error(post.slug + ' has invalid tags');
      slugs.add(post.slug);
    }
    return blogPosts;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

export function articleMarkdown(post) {
  const fields = {
    title: post.title,
    metaTitle: post.title + ' | Tyler Harker', // app/layout.tsx title template
    description: post.description,
    author: 'Tyler Harker',
    date: post.publishedAt,
    tags: post.tags,
  };
  const frontmatter = Object.entries(fields).map(([key, value]) => key + ': ' + JSON.stringify(value)).join('\n');
  return '---\n' + frontmatter + '\n---\n' + post.content;
}

export async function loadSite(site, slug) {
  if (site !== SITE) throw Error('Unknown site: ' + site);
  const articles = loadArticles();
  const post = articles.find(p => p.slug === slug);
  if (!post) throw Error('Unknown article slug: ' + slug);
  return {
    slug,
    raw: articleMarkdown(post),
    posts: articles.map(p => ({ slug: p.slug, raw: articleMarkdown(p) })),
    sourceFile: 'data/blog/' + slug + '.ts',
    publicRoot: join(repo, 'public'),
    visibleImage: false,
    // The shared Open Graph image is metadata, not an article cover.
    shareImage: '/images/og.png',
  };
}
