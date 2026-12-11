# Editorial checker integration

This local-only editorial engine is imported from the authorized Harksoft
checkout. Keep the vendor files and UPSTREAM.json private. The installer
verifies the original file hashes before use; site adaptations are outside
the vendor directory. The original license notices are preserved locally.

- `adapter.mjs` loads the real TypeScript blog index using the site's existing
  TypeScript dependency, and projects its posts as Markdown with frontmatter.
- `profiles/tylerharker.com.json` defines the target reader, editorial voice,
  optional visuals and advisory rhythm rules. The generic profile supports
  standalone Markdown/MDX.
- `cli.mjs`, `runtime.mjs` and `engine.mjs` run the shared checks in an isolated
  temporary directory. The profile does not inherit another company's partner
  claims, SEO template inventory, measured thresholds or approval baselines.
- `reader-first.mjs` checks technical article source for duplicate heading
  anchors, unclosed code fences and repeated paragraphs.
- `diagram-check.mjs` checks present Mermaid blocks for accessible titles and
  descriptions. Actual browser rendering is verified separately.

The shared engine's Markdown line numbers refer to projections, not TypeScript
source lines. Search the reported span in the source file named in the report.
The projected renderer is not the Next.js article renderer; a pass does not
certify browser accessibility, diagram rendering, factual accuracy or ranking.

## Evidence and online checks

Use the single-post command with `--help` for available options. Optional
evidence files include `--sources sources.json` (an array of objects with
`url` and actual `text` fields), `--notes author-notes.txt`, `--citations`,
and `--attestations` with `--author`. Author statements and sources must be
real; do not fabricate records to satisfy a gate.

The manual author-voice gate accepts `--review review.json` only for the exact
SHA-256 reported for the article:

```json
{
  "sha256": "<article hash>",
  "gates": {
    "company-voice": {
      "decision": "approved",
      "reviewer": "<actual reviewer>",
      "note": "<what the reviewer actually verified>"
    }
  }
}
```

Online reviews explicitly send article/evidence text to the configured
provider and may incur charges. Set `CF_AIG_TOKEN`, `CF_AIG_ACCOUNT_ID` and
`CF_AIG_GATEWAY` in the environment, then run:

```bash
npm run check:post -- --slug building-orleans-search-library --online --gates facts,quality,buyer
```

Direct Workers AI is available through `--online --workers-ai` with the token
and account ID (no gateway). With an existing local Wrangler OAuth login,
the optional bridge passes the login credential only to the child process:

```bash
node scripts/with-workers-ai.mjs --account <account-id> scripts/check-post.mjs --slug building-orleans-search-library --online --workers-ai
```

Use `--cache-dir .cache/post-checks/judges` for optional local model snapshots.
They are not approvals. The helpfulness gate stays incomplete until calibrated
against this site's own samples and controls. The imported calibration utility
requires at least five labeled useful samples and three negative controls and
makes three model calls per sample; four published posts are insufficient for
that calibration without additional samples. Do not reuse another site's floors.
