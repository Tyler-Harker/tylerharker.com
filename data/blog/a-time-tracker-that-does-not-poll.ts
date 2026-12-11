import { BlogPost } from '@/types';

export const aTimeTrackerThatDoesNotPoll: BlogPost = {
  slug: 'a-time-tracker-that-does-not-poll',
  title: 'A Time Tracker That Does Not Poll',
  description: 'Harksoft TimeTracker uses local snapshots and a shared Rust desktop core to provide quick logging without continuously waking its cloud database.',
  publishedAt: '2026-12-10',
  tags: ['Rust', '.NET', 'Desktop', 'Azure SQL', 'Architecture'],
  featured: true,
  content: `
A desktop time tracker should be available whenever I need to record work. It shouldn't need to contact a server every few seconds just to show how long the current session has been running.

That difference influenced how I built [Harksoft TimeTracker](/projects/harksoft-timetracker/). The web app organizes the work, while desktop clients for macOS and Omarchy Linux let me log time without first opening a browser. Their shared Rust core is designed around interaction-driven synchronization instead of continuous polling.

## A status indicator can defeat an idle database

The backend uses Azure Functions and Azure SQL. The database is configured to pause when idle, so a recurring request from a menu-bar indicator works against the hosting design.

A polling loop might seem insignificant because each request returns very little data. It is the timing that matters. A request can arrive before the database has an opportunity to become idle, and the next request repeats that pattern. Multiplying the loop across multiple desktop clients compounds the unnecessary activity.

I separated rendering from synchronization. The indicator displays cached information; operations that change business records go through the server.

## Rendering from a local snapshot

The desktop clients keep a local representation of previously fetched information. A cached selection of the client and project lets the quick-log panel open with familiar defaults instead of asking the user to pick the same project again for every entry.

\`\`\`mermaid
flowchart TB
    accTitle: Interaction-driven TimeTracker synchronization
    accDescr: The desktop indicator reads a local snapshot. User actions communicate with the API, and returned state updates that snapshot for subsequent display.
    A["Desktop status indicator"] -->|Reads| B["Local snapshot"]
    C["User action"] --> D["Desktop client"]
    D --> E["TimeTracker API"]
    E --> F["Azure SQL"]
    E -->|Updated state| B
\`\`\`

A timer display can derive elapsed time from a known start time and the local clock. Updating that display doesn't require a network request.

The distinction also affects how I think about stale information. A timer started in the web application might not immediately appear in the desktop indicator. The next interaction reconciles the desktop client's state with the service. This behavior is a deliberate tradeoff, and the snapshot should not be treated as proof that nothing has changed elsewhere.

The server remains the authoritative timesheet.

## Sharing the core between two desktop environments

The macOS menu bar and the Omarchy Linux bar are different interfaces. However, the workflow presented by both clients is nearly identical. Select a task, enter a duration, and record the time against the chosen project.

I put the platform-independent behavior in a shared Rust library to avoid implementing the workflow twice. It provides the quick-log panel using egui, the API client, cached selections, and the formatting and parsing logic. The individual desktop integrations handle their own indicators, menus, system notifications, and reminder scheduling. This separation limits the amount of platform code that needs to understand time tracking. A change to a duration format or task selection flow belongs in the shared library. A change to a macOS menu-bar interaction belongs in the macOS client.

The platform differences still matter when building and testing. The macOS-specific components depend on APIs that are not present on Linux, so the workspace and build configuration keep those platform dependencies separate.

## Knowing when to talk to the service

The service gets called when a person interacts with the app, including when recording time or managing project selections. This keeps the snapshot useful without a recurring background job.

There are circumstances where I'd choose a different tradeoff. A team dashboard that promises up-to-the-second shared status would need a different synchronization policy. Network failures also need visible feedback so a person knows whether a write succeeded.

The TimeTracker design prioritizes occasional quick logging and low background activity over continuous cross-device freshness. I don't have a measured cost reduction to report here. The desktop indicator can render independently of periodic API calls.

## What I'd reuse in another desktop app

It is worth deciding which information actually needs the server before building a synchronization loop. A local snapshot may be enough for rendering, even if the server must validate and persist every meaningful change.

I also like separating the workflow from the host environment. The shared Rust library makes both desktop interfaces part of the same product while letting each use its own native conventions.

The architecture still requires connectivity for writes, and cross-device updates wait for the next interaction. It serves the specific way I want to record work, while respecting the hosting model of the application.
`,
};
