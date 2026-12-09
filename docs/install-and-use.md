# Use Aurascape in Claude

Use Aurascape in Claude alongside the integrations and plugins you already use. Bring insights about AI usage and security risk into your everyday work in Claude, whether you’re investigating a finding or preparing for a review, with less switching between tools and copying information across them.

Ask in plain language who in your organization uses AI, how usage is changing, where users may be sharing sensitive data, and what Auri, the Aurascape copilot, has found. For example, ask “What are our riskiest AI apps this month?” and then have Claude turn the answer into a summary for your team.

The Aurascape plugin connects Claude to your Aurascape organization through the Model Context Protocol (MCP) and includes skills for common questions. It’s available in claude.ai, Claude Desktop and Claude Code.

The plugin only reads data. It never changes a policy, a setting or a user. To act on a finding or update a policy, follow the link in the answer to the Aurascape console.

## What you can ask

| Topic | Example question |
| --- | --- |
| Security posture | "Give me this week's AI security briefing." |
| Risky AI apps and shadow AI | "What are our riskiest AI apps over the last 30 days, and how is their use trending?" |
| Sensitive data | "What sensitive data was sent to AI apps this week?" |
| Overshared files | "Are any shared files exposing sensitive data?" |
| Policy enforcement | "What did our policies block or warn on this week, and in which apps?" |
| Users | "Who were our most active AI users this week?" |
| Auri's findings | "What critical findings are open?" |
| Policies | "Does our Protection policy block source code sent to ChatGPT?" |

You can ask about a preset timeframe (the last 7, 30, or 90 days, this month, or last month) or any custom date range up to 92 days.

## Before you start

- Your organization must have Auri enabled (**Settings > AI Configuration** on the Aurascape console). Auri is the Aurascape AI Copilot.
- You need to have administrative access on your Aurascape tenant. When you connect the Aurascape plugin, you sign in using your local password or your company's single sign-on (SSO).
- Your Aurascape role assigned to you determines what you see. The plugin shows only what your role can access and see in the Aurascape console. If your role cannot see user identities, user IDs appear anonymized.

## Install

### Claude (claude.ai, Claude Desktop)

1. Open the Claude public directory from **Plugins** and search for Aurascape.

   ![Claude Plugins page with the search box](images/Claude-connector-search.png)

2. **Connect** the Aurascape plugin.

3. The first time Claude calls Aurascape, sign in (see [Sign in](#sign-in)). After you sign in, you can ask Aurascape questions in chat.

### Claude Code

Run these two commands:

```
/plugin marketplace add AurascapePublic/aurascape-ai-plugin
/plugin install aurascape@aurascape
```

## Sign in

The first time the plugin connects, it opens a sign-in page in your browser:

1. **Organization page.** Enter your organization ID and your work email. The ID is the first part of your Aurascape console address. You can also get this Organization ID from the Aurascape console **Settings > Administrator**.

   ![Aurascape sign-in page asking for organization and work email](images/Claude-connector-login.png)

2. **Aurascape sign-in.** Sign in with your Aurascape password. If your organization uses SSO, choose **Login with SSO**, or you are redirected to your company's sign-in page.

   ![Aurascape sign-in page with Login with SSO and Continue with Email options](images/Claude-connector-login2.png)

3. **Approval page.** Check the organization name and the access requested, then approve access.

   ![Aurascape approval page asking to allow Claude to access Aurascape](images/Claude-connector-oauth.png)

You return to the plugin, and can now start using the chat to get answers from data available on your tenant.

Connections made with SSO need a new sign-in every 7 days.

## What the plugin sends and keeps

- **What it sends to Aurascape:** only the settings of each request, such as the time period, a number of results or a data category. Your chat with the assistant is never sent to Aurascape.
- **What it returns:** reports from your organization, read with your Aurascape role. These are counts and summaries, Auri's findings with when and where each was seen and a link to the console, and your policy rules by name, action, apps and data. It never returns the content of AI conversations, file names, file owners, or which users or groups a policy rule applies to. Auri's one-line suggestion for a finding is returned only if your role can view conversation content in the console.
- **Where answers go:** the results become part of your conversation with Claude and are handled under your agreement with that provider.
- **What Aurascape keeps:** an audit record of each request, as it does for the Aurascape console. The plugin stores nothing on your computer.

Privacy policy: <https://aurascape.ai/privacy-policy/>

## Disconnect

- **In Claude:** Remove or disconnect Aurascape in the plugin settings.
- **In Aurascape:** Removing the connection only in the assistant does not end it in Aurascape. To end a connection, contact Aurascape support.

When an administrator turns Auri off for the organization, removes a user or changes their role, the change applies to that user's next question when using the plugin.

## Troubleshooting

| Message | What to do |
| --- | --- |
| "AI clients are not available for this organization and email; check both with your administrator" | Check the organization ID and your work email. If both are right, the plugin may not be turned on for your organization. Ask your administrator. |
| "The AI plugin is not enabled for this organization" | The plugin is turned off for your organization. Ask your administrator. |
| "Your organization requires SSO, but no sign-in method is set up. Ask your admin." | Your organization requires SSO, but no SSO connection is set up. Ask your administrator. |
| "This connector requires additional permissions" | Aurascape has added something your connection was not approved for. In Claude's connector settings, disconnect Aurascape, then connect again and approve. |
| "Too many tool calls in progress for this user. Retry after 2 s." | The assistant sent several requests at once. Ask again. |
| An answer says part of the data is missing | Aurascape could not read that part. The assistant says which part is missing rather than estimating it. Try again later. |

## More help

For the full product documentation, sign in to the Aurascape management console. For questions about the plugin, contact support@aurascape.ai.
