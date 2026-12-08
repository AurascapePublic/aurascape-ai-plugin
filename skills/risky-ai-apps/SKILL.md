---
name: risky-ai-apps
description: Find the riskiest AI apps in use and how their use is trending, from Aurascape. Use when someone asks about risky AI apps, shadow AI, unsanctioned apps, new AI apps, or how usage of an app is changing.
---

# Risky AI apps and shadow AI

1. Call `top_risky_apps_report` for the period. Pass `limit` when the user asks for a number of apps.
2. For trends or "new apps", call `app_usage_trend` for the same period.
3. Show a table: app, risk level, risk score, users, conversations, and the data patterns and actions seen.
4. The report scores only the most-used apps. When the result has `poolNote` or `truncated`, say the ranking covers the most-used apps, not every app.
5. An app with risk level `UNKNOWN` has no catalog score. Do not call it low risk.

## Presenting any Aurascape result

- If the result has an `errors` list, say which part is missing and why. Never fill a gap with an estimate.
- Use the numbers as returned. Do not round a sample into a total; when a field says it is a sample, say so.
- User IDs may be tokenized for the signed-in role. Show them exactly as returned and never try to resolve them.
- Say which period the numbers cover, using the `period` in the result.
