import { Project } from '@/types';

export const giftRegistryApi: Project = {
  id: 'gift-registry-api',
  name: 'Gift Registry API',
  description: 'A headless gift-registry service powering wedding wish lists, baby registries, and more across multiple sites.',
  longDescription: 'A multi-tenant registry backend that owns the hard parts of gift registries — item sources, claims, and ownership — so each consumer site only builds its own look and feel. Amazon products are first-class citizens stored by ASIN, any other https product page works as a generic link, and gift claims run transactionally so the same item is never bought twice.',
  technologies: [
    'Next.js',
    'React',
    'TypeScript',
  ],
  features: [
    'Items from any store: Amazon by ASIN plus generic product links',
    'Transactional claims so gifts are never double-purchased',
    'Lists for every occasion: wedding, baby, birthday, holiday, and more',
    'Headless API consumed by multiple frontend sites',
    'Typed client and browser extension for adding items',
  ],
  demoUrl: 'https://registry.americanreviewcenter.com',
  featured: false,
  status: 'active',
};
