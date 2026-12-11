// Source-level reader checks for technical articles. No inferred author experience.
import matter from 'gray-matter';

export function readerFirstFindings({ raw = '' }) {
  const findings = [], warnings = [];
  const lines = matter(raw).content.split('\n');
  let fence = null;
  const prose = [];
  const headings = new Set();
  for (const line of lines) {
    const match = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (match) {
      if (!fence) fence = match[1];
      else if (match[1][0] === fence[0] && match[1].length >= fence.length && !match[2].trim()) fence = null;
      continue;
    }
    if (fence) continue;
    prose.push(line);
    const heading = line.match(/^#{2,3} (.+)$/);
    if (heading) {
      // Same anchor generation used by lib/blog-utils.ts and the floating TOC.
      const id = heading[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!id || headings.has(id)) findings.push({ rule: 'heading-anchor', text: 'Heading has an empty or duplicate navigation anchor: ' + heading[1] });
      headings.add(id);
    }
  }
  if (fence) findings.push({ rule: 'unclosed-fence', text: 'An unclosed code fence can swallow the remaining article.' });
  const paragraphs = new Set();
  for (const paragraph of prose.join('\n').split(/\n\s*\n/)) {
    const normalized = paragraph.trim().replace(/\s+/g, ' ').toLowerCase();
    if (normalized.split(' ').length < 12 || normalized.startsWith('#')) continue;
    if (paragraphs.has(normalized)) warnings.push({ rule: 'repeated-paragraph', text: 'A paragraph repeats verbatim; review whether both copies are needed.', span: paragraph });
    paragraphs.add(normalized);
  }
  return { findings, warnings };
}
