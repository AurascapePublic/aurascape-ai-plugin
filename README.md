# Aurascape plugin for Claude and ChatGPT

Aurascape secures how people and agents use AI across the enterprise. This plugin lets an Aurascape administrator ask about their organization's AI activity from Claude, ChatGPT or Codex: which AI apps are riskiest, what sensitive data was sent to AI apps, which policies blocked or warned, which users drive the risk, and what Auri found and whether a policy already covers it.

## Install

In Claude Code:

```
/plugin marketplace add Aurascape/aurascape-ai-plugin
/plugin install aurascape@aurascape
```

In Claude and ChatGPT, add Aurascape from the plugin directory.

## What you need

- An Aurascape organization with external AI clients allowed by an administrator.
- An Aurascape account. You sign in with it the first time the plugin calls Aurascape, and choose your organization then.

## Skills

| Skill | What it answers | Aurascape tools it calls |
| --- | --- | --- |
| Security posture briefing | The overall AI security picture for a period | `executive_briefing`, `enforcement_summary` |
| Risky AI apps | The riskiest apps, shadow AI and usage trends | `top_risky_apps_report`, `app_usage_trend` |
| Data exposure | Sensitive data sent to AI apps, and overshared files | `data_exposure_summary`, `overshared_assets_report` |
| User investigation | Which users drive AI activity and risk | `user_activity_report` |
| Auri findings | What Auri found on the Insights board, and the evidence behind a finding | `auri_findings`, `auri_finding_evidence` |
| Policy review | What the Protection and Access rules do, and whether one already covers a finding | `aurascape_config` |

## What the plugin runs, sends and stores

- **Runs:** nothing on your machine. The plugin is skills (instructions for the assistant) and one remote MCP server run by Aurascape.
- **Connects to:** Aurascape's MCP server, `https://plugin.aurascape.io/api/plugin/mcp`, over HTTPS, and nothing else. When you first sign in you name your Aurascape organization; the connection stays bound to it.
- **Sends:** the arguments of each tool call, such as a time period, a limit or a data category. It never sends your conversation with the assistant.
- **Returns:** counts and summaries from your Aurascape organization, read as you, with your Aurascape role: reports, Auri's findings with when and where each was seen, and policy rules by name, action, apps and data. Conversation content, file names and asset owners are never returned, nor which users or groups a policy rule names. Auri's one-line suggestion and impact reason, model-written text checked on the server, are returned only to a role that can view conversation content in the console. User IDs are tokenized when your role cannot see identities.
- **Changes:** nothing. Every tool is read-only.
- **Stores:** Aurascape keeps an audit record of each call, as it does for the Aurascape console. The plugin stores nothing locally.

## Repository layout

- `skills/`: the skills, shared by Claude, ChatGPT and Codex. Each skill's `agents/openai.yaml` is read only by ChatGPT and Codex, and declares the Aurascape MCP server the skill needs.
- `.claude-plugin/` and `.mcp.json`: the Claude plugin and marketplace.
- `plugin.json` and `mcp.json`: the portable package uploaded to OpenAI.
- `CHANGELOG.md`: release notes for each version.
- `scripts/`: the CI checks. `check.mjs` keeps the files above in agreement, `openai-package.mjs` builds and checks the OpenAI upload (`node scripts/openai-package.mjs`), and `public-check.mjs` checks that nothing internal is committed.

What each package holds:

- **Claude:** the repository root is the plugin, so installing it copies every file committed here. Claude uses only the skills, `.mcp.json`, `.claude-plugin/` and the icon in `assets/`; the other files are copied but never run or read.
- **OpenAI:** only `plugin.json`, `mcp.json`, `skills/`, `assets/` and this README, as `scripts/openai-package.mjs` builds it.

## Contributing

This repository is public, and so is everything sent to it: files, commit messages, branch names and pull request text. Before your first commit, turn on the hooks that run `scripts/public-check.mjs` on each commit and its message:

```
git config core.hooksPath .githooks
npm ci --prefix scripts
```

CI runs the same check on every push and pull request.

## Releasing

Raise `version` in both `plugin.json` and `.claude-plugin/plugin.json` for every release, using semantic versioning (CI fails if the two differ). OpenAI rejects an update whose version is unchanged, and Claude uses the version to tell installed copies that an update exists.

## Privacy

Aurascape's privacy policy: https://aurascape.ai/privacy-policy/

## Support

https://aurascape.ai/contact/

## License

Apache License 2.0. See [LICENSE](LICENSE).
