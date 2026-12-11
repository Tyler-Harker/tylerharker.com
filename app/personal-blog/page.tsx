import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Personal Blog',
  description: 'Personal stories, reflections, and life outside of software engineering.',
  alternates: {
    canonical: 'https://tylerharker.com/personal-blog/',
  },
  // Keep the placeholder out of search until there are personal articles.
  robots: { index: false, follow: true },
};

export default function PersonalBlogPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl md:text-4xl">
        Personal Blog
      </h1>
      <p className="mt-3 text-base text-zinc-600 dark:text-zinc-400 sm:mt-4 sm:text-lg">
        Stories and reflections from my life outside of software engineering.
      </p>
      <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-8 text-center dark:border-zinc-700 dark:bg-zinc-800/50 sm:mt-12">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Coming soon</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          No personal posts yet. Check back for new stories.
        </p>
      </div>
    </div>
  );
}
