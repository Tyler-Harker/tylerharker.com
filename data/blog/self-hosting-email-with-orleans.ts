import { BlogPost } from '@/types';

export const selfHostingEmailWithOrleans: BlogPost = {
  slug: 'self-hosting-email-with-orleans',
  title: 'Self-Hosting Email with Orleans',
  description: 'How I built TGHarker.Email with Orleans and PostgreSQL search, and what I learned about mailbox permissions, hosting costs and distributed state.',
  publishedAt: '2026-01-26',
  tags: ['Orleans', '.NET', 'Email', 'Distributed Systems', 'Cost Optimization'],
  featured: true,
  content: `
I wanted email addresses on a domain I already owned without adding a subscription for each family member. That led me to build TGHarker.Email and use TGHarker.Orleans.Search for mailbox queries.

The project became an experiment in distributed state management, but self-hosting also means taking responsibility for delivery, security and uptime.

## Email for My Own Domain

I own the domain **harker.dev**, a pretty cool personal domain I use for professional stuff. Like many domain owners, I wanted to create email addresses for my family members under this domain.

I checked GoDaddy, my domain registrar: **$8 per month per email address**.

For four family members, that's **$32/month, or $384/year** just to give them @harker.dev email addresses. Let me repeat that: $384 a year to forward emails through a domain I already own.

This is where the engineer brain kicks in: "Wait... I can run my own mail server, right?"

Running my own mail platform was possible, but I had to weigh the operational cost against the subscriptions.

## Comparing Email Hosting Costs

I also looked at Microsoft 365, where the cost depends on the plan and the number of mailboxes.

Hosted mailboxes and transactional email services solve different problems. A sending service can handle delivery for an application without providing an inbox for each family member. Costs depend on the plan, sending volume and features.

For self-hosting, my rough estimate was $50–100 per month for compute and $15–30 for PostgreSQL, before storage and other charges. These were planning estimates, not verified bills or current quotes. [Azure Container Apps billing](https://learn.microsoft.com/azure/container-apps/billing) varies by plan and resource usage, so the cost of handling additional traffic is not fixed.

Self-hosting also means budgeting for backups, monitoring, delivery reputation and time spent maintaining the platform.

## Struggle #1: "We Need Distributed Architecture, Right?"

My first mistake (and there were many) was thinking I needed to overthink this.

"Sure, I could build a simple monolithic ASP.NET Core API," I thought. "But what if emails get backed up? What if we need to scale the SMTP processing separately from the HTTP API?"

Enter **Microsoft Orleans**, the distributed actor framework that makes you feel like a genius when it works and like you've made terrible decisions when it doesn't.

Orleans is fantastic for this problem space:
- Each email could be an actor (grain) that manages its own state
- We could have a separate silo dedicated to SMTP processing
- Horizontal scaling becomes almost trivial

**But here's the painful truth:** Building with Orleans means thinking about eventual consistency, grain activation patterns, and storage providers. It adds complexity early. For a weekend project, I'd just built a distributed system that didn't exist yet.

We didn't need distributed processing immediately, but I wanted to learn how Orleans would behave as the workload grew.

## Struggle #2: "How Do We Find an Email?"

This is where things got spicy. In a traditional application, you'd query a database:

\`\`\`sql
SELECT * FROM emails WHERE recipient_email = 'user@example.com'
\`\`\`

Simple, right?

In Orleans, grains are indexed by their primary key (in our case, the email ID, a GUID). But here's the problem: **finding an email by recipient requires searching across grain state**, which traditionally means either:

1. Iterate through every grain (yikes)
2. Maintain a separate lookup table (more work)
3. Use an external search service like Azure Cognitive Search (costs money, so we're back where we started)

I'd been down this road before with my earlier Orleans.Indexing library three years ago. That project taught me that bolting on external search services felt wrong, like admitting defeat.

Then I remembered: **I'd literally just built TGHarker.Orleans.Search**. Perfect timing.

## Combining Orleans with Search

We use **Orleans grains** to manage email state (the email itself, metadata, folder organization), and **TGHarker.Orleans.Search** to index searchable properties:

\`\`\`csharp
[Searchable(typeof(IEmailGrain))]
public class EmailState
{
    [Queryable]
    public string RecipientEmail { get; set; }

    [Queryable]
    public string SenderEmail { get; set; }

    [Queryable]
    public string MailboxId { get; set; }

    [Queryable]
    public string Subject { get; set; }

    [Queryable]
    public DateTime SentAt { get; set; }

    public string Body { get; set; }
    public List<Attachment> Attachments { get; set; }
}
\`\`\`

When an email grain writes state, the search library automatically syncs those \`[Queryable]\` properties to PostgreSQL. Now we can query emails like this:

\`\`\`csharp
var emails = await emailProvider.Search<IEmailGrain>()
    .Where(e => e.RecipientEmail == "user@example.com")
    .ToListAsync();
\`\`\`

The search library returns grain keys, Orleans activates those grains, and boom: you've got your emails without a single SQL query from your code.

## Struggle #3: Multi-Tenancy and Shared Mailboxes

Building for one user was straightforward. Shared mailboxes introduced a separate authorization problem because different users need different permissions.

A user should be able to:
- Create multiple mailboxes
- Share mailboxes with others
- Grant specific permissions (Read, Write, Admin)
- Collaborate on drafts and sent emails

Our solution uses Orleans grains to manage permissions:

\`\`\`csharp
public interface IMailboxGrain : IGrain
{
    Task<MailboxState> GetStateAsync();
    Task AddPermissionAsync(string userId, Permission permission);
    Task<bool> CanPerformActionAsync(string userId, MailboxAction action);
}
\`\`\`

Each mailbox grain manages its own permission state. When a user tries to access an email, the mailbox grain is activated first to verify permissions. Orleans handles the distributed state management automatically.

Keeping related grains close together could reduce network hops, but placement depends on the configured Orleans strategy. I would measure that behavior before relying on it.

## Struggle #4: Local Development Should Not Feel Like War

Setting up a real email service locally is painful. PostgreSQL, blob storage emulator, message queues - it's a DevOps nightmare.

I used **.NET Aspire** to orchestrate the stack locally:

\`\`\`bash
dotnet run --project src/TGHarker.Emails.AppHost
\`\`\`

This single command starts:
- PostgreSQL (with pgAdmin for debugging)
- Azure Storage Emulator (Azurite)
- Orleans Silo
- Email API
- Dashboard for monitoring

Starting the dependencies together made it much easier to test the system locally.

## Struggle #5: JWT Tokens and the Art of Not Getting Hacked

Authentication in a distributed application involved more than issuing JWTs. I also had to think about password storage and session revocation.

We implemented:
- JWT token generation on login
- Refresh token support (because access tokens expire)
- Argon2id password hashing (the fancy, slow-on-purpose kind)
- Token validation on every protected endpoint

The tricky part? In a distributed system, tokens need to be stateless (no database lookup required), but you also need to be able to revoke them. Our solution:

1. Short-lived access tokens (15 minutes)
2. Longer-lived refresh tokens (7 days)
3. Refresh tokens are tracked in a grain for revocation
4. Refresh token rotation helps protect the refresh flow; already-issued access tokens have their own validity window

This design still needs thorough security testing before it can be trusted in production.

## The Architecture That Almost Broke My Brain

Here's a simplified view of how everything fits together:

\`\`\`mermaid
flowchart TB
    accTitle: Email platform architecture
    accDescr: Web and mobile clients call an ASP.NET Core API, which coordinates email, mailbox and user grains with Azure Storage and PostgreSQL search.
    subgraph Client["Client"]
        Web["Web App<br/>(Next.js)"]
        Mobile["Mobile Client"]
    end

    subgraph API["API Layer"]
        Gateway["ASP.NET Core API<br/>- Authentication<br/>- Routing<br/>- Validation"]
    end

    subgraph Orleans["Orleans Cluster"]
        EmailGrain["Email Grains<br/>(Email State)"]
        MailboxGrain["Mailbox Grains<br/>(Permissions)"]
        UserGrain["User Grains<br/>(Profile)"]
    end

    subgraph Persistence["Persistence"]
        Storage["Azure Storage<br/>(Grain State)"]
        Search["PostgreSQL<br/>(Search Index)"]
    end

    Client -->|HTTP| Gateway
    Gateway -->|Orleans RPC| EmailGrain
    Gateway -->|Orleans RPC| MailboxGrain
    Gateway -->|Orleans RPC| UserGrain

    EmailGrain -->|State| Storage
    EmailGrain -->|Index| Search

    MailboxGrain -->|State| Storage
    MailboxGrain -->|Permissions| Storage

    UserGrain -->|State| Storage

    Search -.->|Query Results| Gateway
\`\`\`

The layers can scale separately in principle. Actual throughput depends on grain placement, persistence, indexing and the workload, so the diagram is a design overview rather than a performance guarantee.

## The Unexpected Benefit: Orleans.Search Validation

Building TGHarker.Email forced me to actually use TGHarker.Orleans.Search in a real scenario. That experience exposed three problems:

1. **I found bugs in my own library** - Nothing humbles you faster than trying to use your own code in production
2. **I understood the pain points** - Full-text search in PostgreSQL is powerful but needs thoughtful indexing
3. **I improved the API** - Real-world usage showed me what was clunky

My previous library had issues with bulk operations and index consistency. Using it in TGHarker.Email forced me to solve these problems. It's a virtuous cycle: one library makes another better.

## Deployment: The Azure Container Apps Adventure

Deploying a Orleans silo to the cloud requires:
- Cluster management (Orleans needs to know about all active silos)
- Persistent storage for grain state
- Full-text search database
- Load balancing

Azure Container Apps handles this reasonably well:

\`\`\`bash
azd up
\`\`\`

This Azure Developer CLI command:
1. Builds containers
2. Provisions Azure resources (Container Apps, PostgreSQL, Storage Accounts)
3. Deploys everything
4. Configures networking and secrets

Is it perfect? No. The Container Apps dashboard is less informative than I'd like. But it works and scales gracefully.

## What Worked and What Remains Untested

After weeks of struggles, debugging Orleans grain activation issues, fighting with source generators, and questioning my life choices, I had a working email platform.

I haven't load-tested the platform at that scale. Adding silos is an architectural option, not proof that the platform can deliver millions of emails reliably.

Whether it saves money depends on actual resource usage, delivery volume and the time I spend maintaining the system. I don't have a like-for-like cost comparison to establish that yet.

For me, the learning project justified the complexity. A production decision would require measured costs and reliability alongside the operational burden of maintaining an email service.

## Lessons Learned

1. **Orleans is powerful but adds cognitive load** - Use it when distribution is necessary, not just theoretical
2. **Building your own tools pays off** - TGHarker.Orleans.Search was invaluable for this project
3. **Local development tooling matters** - .NET Aspire made the difference between "this is painful" and "this is delightful"
4. **Real-world usage reveals library shortcomings** - Using your own code forces improvement
5. **Email is hard** - Not because of the protocol, but because of deliverability, spam filters, and compliance

## What's Next?

We're planning:
- SMTP relay integration (so apps can send via traditional SMTP)
- Complete OAuth integration (Google, GitHub, Microsoft)
- Email attachments support
- Webhook notifications
- Rate limiting and anti-spam

Is building an email service reasonable? Probably not. But we're doing it anyway, and honestly, it's been a blast.

The code is open source on GitHub: [TGHarker/TGHarker.Email](https://github.com/Tyler-Harker/TGHarker.Email)

If you're crazy enough to try self-hosting email, or if you're just curious about Orleans and distributed systems, check it out. And if you find bugs, please submit an issue. I could use the help.

## Epilogue

My spouse asked me yesterday, "So how much money are you actually saving?"

"Well," I said, "the time I spent building this project cost about $50,000 in lost billable hours, but we're saving $100/month, so we break even in about 42 years!"

They walked away again.

I think that means we're doing great.
`,
};
