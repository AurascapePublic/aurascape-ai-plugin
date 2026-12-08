# Aurascape plugin for Claude, ChatGPT and Codex

Aurascape®, the AI security company, secures the AI applications and agents that enterprises use and build. This plugin lets an Aurascape administrator ask about their organization's AI activity from Claude, ChatGPT or Codex: which AI apps are riskiest, what sensitive data was sent to AI apps, which policies blocked or warned, which users drive the risk, and what Auri™, the Aurascape AI security coworking agent, found and whether a policy already covers it.

The plugin is read-only. It never changes a policy, setting or user, and it never returns conversation content, file names or file owners.

## What you need

- An Aurascape subscription with the plugin turned on for your organization.
- An Aurascape account. You sign in with it the first time the plugin calls Aurascape, by password or your company's SSO, and choose your organization then.

## Install

In Claude Code:

```
/plugin marketplace add Aurascape/aurascape-ai-plugin
/plugin install aurascape@aurascape
```

In Claude and ChatGPT, add Aurascape from the plugin directory.

## What you can ask

Ask in plain language. For example:

- "Give me this week's AI security briefing."
- "What are our riskiest AI apps over the last 30 days, and how is their use trending?"
- "What sensitive data went to AI apps this month, and which apps received the most?"
- "What critical findings does Auri have open, and does a policy rule already cover the top one?"

## Skills

- **Security posture briefing.** The overall AI security picture for a period. Tools: `executive_briefing`, `enforcement_summary`
- **Risky AI apps.** The riskiest of the most-used AI apps, and how their use is trending. Tools: `top_risky_apps_report`, `app_usage_trend`
- **Data exposure.** Sensitive data sent to AI apps, and shared files that expose sensitive data. Tools: `data_exposure_summary`, `overshared_assets_report`
- **User investigation.** Which users drive AI activity and risk. Tools: `user_activity_report`
- **Auri findings.** What Auri found on the Insights board, and the evidence behind a finding. Tools: `auri_findings`, `auri_finding_evidence`
- **Policy review.** What the Protection and Access rules do, and whether one already covers a finding. Tools: `aurascape_config`

## What the plugin runs, sends and stores

- **Runs:** nothing on your machine. The plugin is skills (instructions for the assistant) and one remote MCP server run by Aurascape.
- **Connects to:** Aurascape's MCP server, `https://plugin.aurascape.io/api/plugin/mcp`, over HTTPS, and nothing else. When you first sign in you name your Aurascape organization; the connection stays bound to it.
- **Sends:** the arguments of each tool call, such as a time period, a limit or a data category. It never sends your conversation with the assistant.
- **Returns:** counts and summaries from your Aurascape organization, read as you, with your Aurascape role: reports, Auri's findings with when and where each was seen, and policy rules by name, action, apps and data. Conversation content, file names and file owners are never returned, nor which users or groups a policy rule names. Auri's one-line suggestion and impact reason, model-written text checked on the server, are returned only to a role that can view conversation content in the console. User IDs are tokenized when your role cannot see identities.
- **Changes:** nothing. Every tool is read-only.
- **Stores:** Aurascape keeps an audit record of each call, as it does for the Aurascape console. The plugin stores nothing locally.

## Help

- **Documentation:** [Use Aurascape in Claude, ChatGPT and Codex](https://github.com/Aurascape/aurascape-ai-plugin/blob/main/docs/install-and-use.md)
- **Can't connect?** If you see "This connector requires additional permissions", disconnect and reconnect. This happens when Aurascape adds tools to an existing connection.
- **Support:** support@aurascape.ai or https://aurascape.ai/contact/

## Privacy and terms

- Aurascape's privacy policy: https://aurascape.ai/privacy-policy/
- Use of Aurascape is governed by your organization's license agreement: https://aurascape.ai/license-agreement

## For contributors

### Repository layout

- `skills/`: the skills, shared by Claude, ChatGPT and Codex. Each skill's `agents/openai.yaml` is read only by ChatGPT and Codex, and declares the Aurascape MCP server the skill needs.
- `.claude-plugin/` and `.mcp.json`: the Claude plugin and marketplace.
- `plugin.json` and `mcp.json`: the portable package uploaded to OpenAI.
- `docs/`: the user guide, [Use Aurascape in Claude, ChatGPT and Codex](docs/install-and-use.md). `CHANGELOG.md`: release notes for each version. Neither is used by the plugin.
- `scripts/`: the CI checks. `check.mjs` keeps the files above in agreement, `openai-package.mjs` builds and checks the OpenAI upload (`node scripts/openai-package.mjs`), and `public-check.mjs` checks that nothing internal is committed.

What each package holds:

- **Claude:** the repository root is the plugin, so installing it copies every file committed here. Claude uses only the skills, `.mcp.json`, `.claude-plugin/` and the icon in `assets/`; the other files are copied but never run or read.
- **OpenAI:** only `plugin.json`, `mcp.json`, `skills/`, `assets/` and this README, as `scripts/openai-package.mjs` builds it.

### Contributing

This repository is public, and so is everything sent to it: files, commit messages, branch names and pull request text. Before your first commit, turn on the hooks that run `scripts/public-check.mjs` on each commit and its message:

```
git config core.hooksPath .githooks
npm ci --prefix scripts
```

CI runs the same check on every push and pull request.

### Releasing

Raise `version` in both `plugin.json` and `.claude-plugin/plugin.json` for every release, using semantic versioning (CI fails if the two differ). OpenAI rejects an update whose version is unchanged, and Claude uses the version to tell installed copies that an update exists.

### License

Apache License 2.0. See [LICENSE](LICENSE).
