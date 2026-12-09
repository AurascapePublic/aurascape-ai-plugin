# Changelog

Each release raises `version` in `.claude-plugin/plugin.json`.

## 1.0.2

- The MCP configuration for other tools is no longer in this repository. Claude connects through `.mcp.json`, unchanged.
- No change to the skills, the tools or what the plugin reads.

## 1.0.1

- The repository now holds only the plugin: skills, MCP configuration, manifests, the user guide and the logo. No scripts or hooks.
- Moved the icon.
- No change to the skills, the tools or what the plugin reads.

## 1.0.0

First release of the Aurascape plugin for Claude, ChatGPT and Codex.

- Ask about your organization's AI usage and risk in plain language, with six skills:
  - **Security posture briefing:** the overall AI security picture for a period, with what policies blocked or warned on.
  - **Risky AI apps:** the riskiest AI apps among the most-used ones, and how their use is trending.
  - **Data exposure:** sensitive data sent to AI apps, and shared files that expose sensitive data.
  - **User investigation:** the most active AI users, with their apps, actions and data patterns.
  - **Auri findings:** what Auri™ found on the Insights board, and the evidence behind a finding, each with a link to the Aurascape console.
  - **Policy review:** what your Protection and Access rules do, and whether a rule already covers a finding.
- Sign in with your Aurascape account, by password or your company's SSO. Answers follow your Aurascape role.
- Read-only: the plugin never changes a policy, setting or user, and never returns conversation content, file names or file owners.
