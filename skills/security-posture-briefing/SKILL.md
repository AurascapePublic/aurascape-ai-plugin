---
name: security-posture-briefing
description: Summarize an organization's AI security posture from Aurascape for a period, with enforcement detail. Use when someone asks for an executive briefing, the overall AI security picture, a weekly or daily security summary, or what changed in AI risk.
---

# Security posture briefing

1. Call `executive_briefing` with the period the user asked for (`period` such as `7d`, or `startDate` and `endDate`). Default to `7d`.
2. If the user asks what was blocked or warned, or the briefing shows enforcement activity worth explaining, call `enforcement_summary` for the same period.
3. Lead with three to five sentences: active users and apps, the block rate and its trend, the most common sensitive data types, and anything that changed sharply.
4. Follow with a short list of what needs attention, each with the app, the count and the policy involved where the result names one.

## Presenting any Aurascape result

- If the result has an `errors` list, say which part is missing and why. Never fill a gap with an estimate.
- Use the numbers as returned. Do not round a sample into a total; when a field says it is a sample, say so.
- User IDs may be tokenized for the signed-in role. Show them exactly as returned and never try to resolve them.
- Say which period the numbers cover, using the `period` in the result.
