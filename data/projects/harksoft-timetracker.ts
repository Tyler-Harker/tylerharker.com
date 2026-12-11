import { Project } from '@/types';

export const harksoftTimeTracker: Project = {
  id: 'harksoft-timetracker',
  name: 'Harksoft TimeTracker',
  description: 'Time tracking for consulting teams with a web dashboard and native desktop quick-logging clients.',
  longDescription: 'A multi-tenant application for organizing clients, projects, tasks and time entries, with reporting and billing workflows. Its Rust desktop clients share a common core and use local snapshots to keep routine status displays from repeatedly waking the cloud database.',
  technologies: ['C#', 'Azure Functions', 'Azure SQL', '.NET Aspire', 'Next.js', 'Rust', 'egui'],
  features: [
    'Client, project, task, and time-entry management',
    'Timers, calendar views, and reporting',
    'Billing profiles and invoice workflows',
    'Native quick-log clients for macOS and Omarchy Linux',
    'Locally cached desktop status with interaction-driven synchronization',
  ],
  demoUrl: 'https://timetracker.harker.dev/',
  blogLinks: [{ url: '/blog/a-time-tracker-that-does-not-poll/', title: 'A Time Tracker That Does Not Poll' }],
  featured: true,
  status: 'active',
};
