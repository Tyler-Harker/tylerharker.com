import { Project } from '@/types';

export const homeServicesCrm: Project = {
  id: 'homeservices-crm',
  name: 'HomeServices CRM',
  description: 'A multi-tenant operations platform that turns home-service inquiries into customer records and scheduled jobs.',
  longDescription: 'Built around a shared lead workflow for independent service businesses, the CRM organizes incoming requests, assignments, estimates, customer history, and job scheduling. Its browser interface uses a lightweight frontend, with Cloudflare Workers and D1 handling application logic and storage. A temporary demo workspace lets visitors explore the workflow with sample records.',
  technologies: ['JavaScript', 'HTML', 'CSS', 'Cloudflare Workers', 'Cloudflare D1', 'SQLite'],
  features: [
    'Business workspaces with team and membership management',
    'Lead stages, assignments, estimates, and activity notes',
    'Conversion of inquiries into customers and jobs',
    'Job scheduling and status tracking',
    'Website intake integrations and a sample-data demo',
  ],
  demoUrl: 'https://homeservices.harker.dev/',
  featured: true,
  status: 'active',
};
