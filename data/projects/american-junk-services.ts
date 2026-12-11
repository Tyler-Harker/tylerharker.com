import { Project } from '@/types';

export const americanJunkServices: Project = {
  id: 'american-junk-services',
  name: 'American Junk Services',
  description: 'A local-service website with guided pickup requests and practical junk-removal planning resources.',
  longDescription: 'The public site combines service and city pages, a structured quote-request form, and an illustrated information library. Requests flow into the HomeServices CRM so the business can review inquiries and coordinate its work.',
  technologies: ['HTML', 'CSS', 'JavaScript', 'Cloudflare Workers', 'Cloudflare D1'],
  features: [
    'Responsive public service and city pages',
    'Guided, multi-step pickup request form',
    'Illustrated planning articles and service guides',
    'Integrated lead management through HomeServices CRM',
  ],
  demoUrl: 'https://americanjunkservices.com/',
  featured: false,
  status: 'active',
};
