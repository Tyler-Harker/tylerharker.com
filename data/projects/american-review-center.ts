import { Project } from '@/types';

export const americanReviewCenter: Project = {
  id: 'american-review-center',
  name: 'American Review Center',
  description: 'A first-party product review site with honest, spec-grounded reviews and buying guides across categories.',
  longDescription: 'A product review publication where every review is written first-party by a named reviewer who knows their category. Rankings are grounded in the specs that matter rather than fabricated ratings, covering categories from baby gear and headphones to tumblers and PC hardware.',
  technologies: [
    'Next.js',
    'React',
    'TypeScript',
  ],
  features: [
    'First-party reviews written by named reviewers',
    'Category-based buying guides and rankings',
    'Spec-grounded comparisons instead of fabricated ratings',
    'Reviewer profiles with per-category expertise',
  ],
  demoUrl: 'https://americanreviewcenter.com',
  featured: false,
  status: 'active',
};
