import { Project } from '@/types';

export const weddingSites: Project = {
  id: 'wedding-sites',
  name: 'Wedding Sites',
  description: 'A wedding-website platform: save-the-date pages, guest RSVP with party and dinner choices, and a planning dashboard on your own domain.',
  longDescription: 'A platform for couples to run their wedding online. Each wedding gets a save-the-date page on its own domain, guest RSVP flows that handle whole parties and dinner selections, and a private planning dashboard for the couple to manage it all.',
  technologies: [
    'Next.js',
    'React',
    'TypeScript',
    'Docker',
  ],
  features: [
    'Save-the-date page on a custom domain per wedding',
    'Guest RSVP with party management and dinner choices',
    'Private planning dashboard for the couple',
    'Multi-wedding platform with sign-in for managing your event',
  ],
  githubUrl: 'https://github.com/Tyler-Harker/TGHarker.Weddings',
  demoUrl: 'https://wedding.harker.dev',
  featured: false,
  status: 'active',
};
