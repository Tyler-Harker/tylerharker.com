# tylerharker.com

Personal website built with Next.js and hosted on Cloudflare Workers Static Assets. Next.js exports the entire site (including blog posts, project pages, and SEO metadata) to `out/`. Cloudflare serves those files directly; no server-side Next.js runtime is needed.

## Local development

Use Node.js 24 LTS and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000 for Next.js development with hot reload.

To build and preview the actual static site using the Workers runtime:

```bash
npm run preview
```

Open http://localhost:8787. If you have already built the site, use `npm start` to preview the existing output without rebuilding.

## Check blog articles

The editorial checker is ported from Harksoft, with a site adapter for the
TypeScript articles exported by `data/blog/index.ts`. It reads the current
articles, projects their existing metadata and Markdown into a temporary
workspace, and checks them without modifying or publishing anything.

### Setup

After `npm ci`, install the checker once:

```bash
npm run check:post:install
```

The installer verifies and copies the private upstream snapshot from
`~/Harksoft/tools/post-checks` if it is not already available locally. If
Harksoft is checked out elsewhere, pass its repository path:

```bash
npm run check:post:install -- /path/to/Harksoft
```

The original vendored engine and its provenance manifest are intentionally
Git-ignored because no public redistribution permission is documented for the upstream
source. Do not force-add them to this public repository. Its
separate npm dependencies are installed from the checker lockfile.

### Run and review

```bash
# Audit all articles and save the detailed JSON report
npm run check:posts

# Audit one article, or choose specific gates
npm run check:post -- --slug building-orleans-search-library
npm run check:post -- --slug building-orleans-search-library --gates humanizer,title,meta
npm run check:post -- --list-gates

# JSON report at a custom path, and checker regression tests
npm run check:posts -- --output .cache/post-checks/review.json
npm run test:post-checks
```

The default batch report is `.cache/post-checks/latest.json`; it includes
every article, every selected gate, the upstream version and source hash,
findings, warnings and incomplete readings. The checker also accepts standalone
Markdown/MDX files. For clean JSON on stdout, invoke npm with `--silent`.

The personal-blog profile targets engineering readers, preserves authored
dates and tags, checks the real ` | Tyler Harker` title suffix, and does not
require decorative cover images or corporate case-study claims. Mermaid
diagrams are optional, but existing diagrams need accessible titles and
descriptions; browser rendering also requires a separate review. Editorial style rules are heuristics, not proof of AI authorship.
The checker compares lexical overlap against the site's actual post corpus.

Checks are offline by default. Online model/evidence checks, author voice
approval, uncalibrated helpfulness thresholds and missing factual source
material are explicitly reported as incomplete rather than passed. Online
single-post reviews require `--online` and explicit provider credentials;
see [checker documentation](tools/post-checks/README.md). The checker is
opt-in and does not block deployment.

Exit codes: `0` all selected gates pass, `1` findings, `2` setup/execution
error, `3` no findings but incomplete checks.

## Deploy to Cloudflare Workers

```bash
npx wrangler login
npm run deploy
```

Wrangler uploads the generated `out/` directory to the `tylerharker-com` Worker. The configuration attaches the `tylerharker.com` custom domain, preserves trailing-slash URLs and serves Next.js's exported 404 page with a 404 status. The Worker also has a `workers.dev` URL for verification.

### Automatic deployments

The GitHub Actions workflow deploys on pushes to `master` or when triggered manually. Add these repository secrets in **Settings → Secrets and variables → Actions**:

- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID.
- `CLOUDFLARE_API_TOKEN`: a token using the Cloudflare **Edit Cloudflare Workers** template, scoped to the account and the `tylerharker.com` zone.

See [Cloudflare's GitHub Actions documentation](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) for authentication setup.

### Production routing

- `https://tylerharker.com/` is attached to the Worker as a Cloudflare custom domain; Cloudflare manages its DNS record and TLS certificate.
- `https://tylerharker-com.tylerharker.workers.dev/` is available for deployment verification.
- `www.tylerharker.com` uses a proxied DNS record (`192.0.2.0`) and a Cloudflare Single Redirect rule named **Redirect www to the canonical site**. It permanently redirects both HTTP and HTTPS requests to the apex, preserving paths and query strings.

The old GitHub Pages website A records have been replaced. The mail and verification DNS records are unchanged.

See [Cloudflare's custom domain documentation](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) for DNS and certificate setup.
