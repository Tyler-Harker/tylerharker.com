import { marked } from 'marked';

// The site renders fenced Mermaid directly in the browser. No decorative
// diagram is required, but every diagram present should be self-describing.
export function diagramFindings(body) {
  const diagrams = marked.lexer(body).filter(token => token.type === 'code' && token.lang === 'mermaid');
  const findings = [];
  for (const [index, diagram] of diagrams.entries()) {
    const title = diagram.text.match(/^[ \t]*accTitle:[ \t]*([^\n]+)$/m)?.[1]?.trim();
    const description = diagram.text.match(/^[ \t]*accDescr:[ \t]*([^\n]+)$/m)?.[1]?.trim()
      || diagram.text.match(/^[ \t]*accDescr[ \t]*\{([\s\S]*?)\}/m)?.[1]?.trim();
    if (!title) findings.push('Mermaid diagram ' + (index + 1) + ' needs an accessible accTitle.');
    if (!description) findings.push('Mermaid diagram ' + (index + 1) + ' needs a meaningful accDescr.');
  }
  return { count: diagrams.length, findings };
}
