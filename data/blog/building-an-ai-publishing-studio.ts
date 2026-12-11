import { BlogPost } from '@/types';

export const buildingAnAiPublishingStudio: BlogPost = {
  slug: 'building-an-ai-publishing-studio',
  title: 'Building an AI Publishing Studio',
  description: 'How StoryForge Studio separates AI-generated proposals from approved manuscripts and artwork, using structured outputs and versioned assets.',
  publishedAt: '2026-12-10',
  tags: ['AI', '.NET', 'OpenAI', 'Codex', 'Publishing', 'Architecture'],
  featured: true,
  content: `
A children's book is more than a manuscript and a folder of illustrations. Characters need to look consistent from page to page, an edited paragraph can affect a layout, and the final production files need to correspond to the work someone approved.

I built [StoryForge Studio](/projects/storyforge-studio/) as a local-first workspace for those connected decisions. The interesting engineering problem is fitting AI-generated material into an editing process while keeping the editor in control.

## The book as a collection of related records

A book in StoryForge can belong to a series, which can have a shared setting, cast, and style. The series bible records the details that should remain consistent between books. Characters have their own model sheets and appearance descriptions, and locations and reusable scenes carry visual context for individual pages.

That structure helps because a prompt on its own is a poor place to maintain an entire fictional world. Imagine that a character's jacket is blue in the series bible, while a draft image depicts it in green. The image is a new candidate, not an instruction to update the character. The author can compare the candidate with the existing reference and decide how to proceed.

Manuscript versions let the editor compare and restore revisions.

## Generation is separate from approval

StoryForge represents a request for AI-assisted work as a job. The job is associated with the relevant book or series and carries context from the records already in the studio. Its output is a proposal with a defined structure.

\`\`\`mermaid
flowchart LR
    accTitle: StoryForge proposal and approval workflow
    accDescr: Existing publishing records inform an AI job. Its draft output is reviewed by a person before an accepted version becomes part of the publishing workspace.
    A["Book and series context"] --> B["Generation job"]
    B --> C["Structured proposal"]
    C --> D{"Human review"}
    D -->|Accept| E["Versioned artifact"]
    D -->|Reject| F["Keep existing work"]
\`\`\`

The text workflow can use the OpenAI Responses API or a locally configured Codex CLI adapter. Both providers return proposed changes in a shape that the editor understands. A parser can validate the shape of the result, but it cannot decide whether a character is portrayed accurately or whether a passage belongs in the story.

This distinction is important for error handling. A provider may return an invalid result, time out, or be unavailable. In those cases, the job has not produced something a person can approve. StoryForge exposes progress and cancellation, and does not automatically submit the same generation to another provider after a failed call. That avoids treating an uncertain provider outcome as permission to repeat potentially billable work.

## Illustrations depend on approved references

A manuscript and its art have different revision cycles. Editing a page does not necessarily mean the illustration needs replacing, and a new version of an illustration should be reviewed against the surrounding pages.

The artwork workspace maintains page-level assignments and a history of alternate versions. Art briefs use the character and scene descriptions maintained elsewhere in the studio. Approved reference assets can inform subsequent generation, but the new artwork still arrives as a separate candidate.

Illustrators can still work outside the software and import revised files directly.

## A production stage is not a publishing claim

The studio tracks a book as it moves through writing, editing, illustrating, layout, and proofreading. Some internal stages can advance after an approved proposal, but an external event such as a publisher accepting the manuscript requires a separate status change.

The export logic checks the relevant artwork and production information and generates files tied to a specific source revision. A proof can be regenerated after an edit, and its revision can be compared with the current book. The existence of a PDF is not proof that the file satisfies a printer's requirements.

The layout tools provide page ordering and previews; a full desktop publishing canvas is outside the current scope. The print outputs need prepress review, and marketplace submissions remain manual. The development API remains private.

## The implementation behind the workspace

StoryForge has a static Next.js client, an ASP.NET Core API, and a PostgreSQL database managed through Entity Framework Core. The API handles the book records and files, while .NET Aspire brings the development services together. The architecture keeps the persistent editorial state separate from the generation provider. The code includes tests for manuscript page separation, proposal handling, and production readiness. These tests are useful because the same operation can affect several related records, such as when an approved series proposal introduces characters and scenes.

The design pattern I want to carry into other AI applications is a reviewable change with clear ownership. Generation produces a candidate; the application's ordinary domain rules determine when that candidate becomes part of the product. For an editor, that means faster iteration without giving up a reliable history of decisions.
`,
};
