import { Project } from '@/types';

export const babyRegistry: Project = {
  id: 'baby-registry',
  name: 'Baby Registry',
  description: 'A consumer baby-registry app built on the Gift Registry API: curated essentials lists, items from any store, one shareable link.',
  longDescription: 'A baby registry frontend built on top of the Gift Registry API. Parents start from curated essentials lists, add products from any store by pasting a link, and share a single page where friends and family claim gifts — with the claim system guaranteeing nobody shows up with the same stroller.',
  technologies: [
    'Next.js',
    'React',
    'TypeScript',
  ],
  features: [
    'Curated starter checklists of baby essentials',
    'Add items from any store by pasting a product link',
    'One shareable link for friends and family',
    'Claim tracking that prevents duplicate gifts',
  ],
  demoUrl: 'https://baby-registry.americanreviewcenter.com',
  featured: false,
  status: 'active',
};
