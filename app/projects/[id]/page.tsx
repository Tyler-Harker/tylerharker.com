import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { projects } from '@/data/projects';

interface PageProps {
  params: Promise<{ id: string }>;
}

const statusStyles = {
  active: 'bg-green-100 text-green-700 ring-green-600/20 dark:bg-green-900/30 dark:text-green-400 dark:ring-green-400/20',
  archived: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-400/20',
  experimental: 'bg-amber-100 text-amber-700 ring-amber-600/20 dark:bg-amber-900/30 dark:text-amber-400 dark:ring-amber-400/20',
};

const statusLabels = {
  active: 'Active',
  archived: 'Archived',
  experimental: 'Experimental',
};

export async function generateStaticParams() {
  return projects.map((project) => ({
    id: project.id,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const project = projects.find((p) => p.id === id);

  if (!project) {
    return {
      title: 'Project Not Found',
    };
  }

  const url = `https://tylerharker.com/projects/${project.id}/`;

  return {
    title: project.name,
    description: project.description,
    openGraph: {
      title: project.name,
      description: project.description,
      type: 'website',
      url,
      images: [
        {
          url: '/images/og.png',
          width: 1200,
          height: 630,
          alt: project.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: project.name,
      description: project.description,
      images: ['/images/og.png'],
    },
    alternates: {
      canonical: url,
    },
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const { id } = await params;
  const project = projects.find((p) => p.id === id);

  if (!project) {
    notFound();
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: project.name,
    description: project.description,
    url: project.demoUrl ?? `https://tylerharker.com/projects/${project.id}/`,
    author: {
      '@type': 'Person',
      name: 'Tyler Harker',
      url: 'https://tylerharker.com/',
    },
    ...(project.githubUrl && { codeRepository: project.githubUrl }),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link
        href="/projects"
        className="group inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
      >
        <svg className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to projects
      </Link>

      <div className="mt-8 flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl md:text-4xl">
          {project.name}
        </h1>
        {project.status && (
          <span className={`mt-1 inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[project.status]}`}>
            {statusLabels[project.status]}
          </span>
        )}
      </div>

      <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
        {project.description}
      </p>

      {project.longDescription && (
        <p className="mt-4 text-base text-zinc-600 dark:text-zinc-400">
          {project.longDescription}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {project.technologies.map((tech) => (
          <span
            key={tech}
            className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700 ring-1 ring-inset ring-blue-600/10 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-400/20"
          >
            {tech}
          </span>
        ))}
      </div>

      {project.features.length > 0 && (
        <section className="mt-8 sm:mt-10">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Key Features
          </h2>
          <ul className="mt-3 space-y-2 text-base text-zinc-600 dark:text-zinc-400">
            {project.features.map((feature, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-zinc-400" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {project.blogLinks && project.blogLinks.length > 0 && (
        <section className="mt-8 sm:mt-10">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Related Articles
          </h2>
          <div className="mt-3 flex flex-col gap-2">
            {project.blogLinks.map((blog, index) => (
              <Link
                key={index}
                href={blog.url}
                className="group/link inline-flex items-center gap-2 text-base text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                <span className="group-hover/link:underline">{blog.title}</span>
                <svg className="h-3.5 w-3.5 flex-shrink-0 transition-transform group-hover/link:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-3 border-t border-zinc-200 pt-8 dark:border-zinc-800 sm:mt-10">
        {project.githubUrl && (
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            GitHub
          </a>
        )}
        {project.nugetUrl && (
          <a
            href={project.nugetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            NuGet
          </a>
        )}
        {project.docsUrl && (
          <a
            href={project.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-600"
          >
            Docs
          </a>
        )}
        {project.demoUrl && (
          <a
            href={project.demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            Visit Site
          </a>
        )}
      </div>
    </div>
  );
}
