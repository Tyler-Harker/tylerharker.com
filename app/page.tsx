import type { Metadata } from 'next';
import Link from 'next/link';
import { profile } from '@/data/profile';
import { blogPosts } from '@/data/blog';
import { projects, americanReviewCenter, americanJunkServices } from '@/data/projects';
import { BlogPostCard } from '@/components/blog/BlogPostCard';
import { ProjectCard } from '@/components/projects/ProjectCard';

export const metadata: Metadata = {
  description:
    'Tyler Harker is a software engineer specializing in .NET, Microsoft Orleans, distributed systems, and cloud architecture. Explore his projects, technical blog, and work experience.',
  alternates: {
    canonical: 'https://tylerharker.com/',
  },
};

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  jobTitle: profile.title,
  description: profile.bio,
  url: 'https://tylerharker.com',
  sameAs: [profile.github],
  knowsAbout: [
    '.NET',
    'C#',
    'Microsoft Orleans',
    'Distributed Systems',
    'Cloud Architecture',
  ],
};

export default function HomePage() {
  const recentPosts = [...blogPosts]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3);
  const featuredProjects = projects.filter((p) => p.featured).slice(0, 2);
  const highlightedProjects =
    featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 2);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />

      <section>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-4xl md:text-5xl">
          {profile.name}
        </h1>
        <p className="mt-2 text-lg font-medium text-blue-600 dark:text-blue-400 sm:text-xl">
          {profile.title}
        </p>
        <p className="mt-4 max-w-2xl text-base text-zinc-600 dark:text-zinc-400 sm:text-lg">
          {profile.bio}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/work-experience"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Work Experience
          </Link>
          <a
            href={profile.github}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            GitHub
          </a>
        </div>
      </section>

      <section className="mt-12 sm:mt-16">
        <h2 className="mb-4 text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-2xl">
          Websites
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {[americanReviewCenter, americanJunkServices].map((website) => website.demoUrl && (
            <a
              key={website.id}
              href={website.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-blue-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-blue-500"
            >
              <span className="flex items-center justify-between gap-3 text-base font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">
                {website.name}
                <span aria-hidden="true">↗</span>
              </span>
              <span className="mt-2 block text-sm text-zinc-600 dark:text-zinc-400">{website.description}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-2xl">
            Recent Articles
          </h2>
          <Link
            href="/blog"
            className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
          >
            View all →
          </Link>
        </div>
        <div className="space-y-4">
          {recentPosts.map((post) => (
            <BlogPostCard key={post.slug} post={post} />
          ))}
        </div>
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-2xl">
            Featured Projects
          </h2>
          <Link
            href="/projects"
            className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
          >
            View all →
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {highlightedProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </div>
  );
}
