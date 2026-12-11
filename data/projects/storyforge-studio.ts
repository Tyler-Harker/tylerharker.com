import { Project } from '@/types';

export const storyforgeStudio: Project = {
  id: 'storyforge-studio',
  name: 'StoryForge Studio',
  description: 'An AI-assisted, local-first workspace for developing illustrated children’s books from the first idea to production proofs.',
  longDescription: 'StoryForge connects editorial planning, manuscript editing, visual references, and publishing preparation in one workspace. Generated text and illustrations enter review as proposals rather than replacing approved work automatically. The studio is a local development project; print prepress and marketplace submission still require human review.',
  technologies: ['.NET 10', 'ASP.NET Core', 'PostgreSQL', 'Entity Framework Core', '.NET Aspire', 'Next.js', 'OpenAI Responses API', 'Codex'],
  features: [
    'Series and character bibles with reusable visual references',
    'Structured AI proposals with explicit approval and version history',
    'Manuscript editing, illustration planning, and page layout previews',
    'Production readiness checks and PDF, DOCX, EPUB, and metadata exports',
    'Manual KDP submission and sales tracking',
  ],
  blogLinks: [{ url: '/blog/building-an-ai-publishing-studio/', title: 'Building an AI Publishing Studio' }],
  featured: true,
  status: 'experimental',
};
