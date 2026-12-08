---
name: user-investigation
description: Show which users drive AI activity and risk in Aurascape, with their apps, actions and data patterns. Use when someone asks who the riskiest or most active users are, or about one user's AI activity.
---

# User investigation

1. Call `user_activity_report` for the period. It returns per-user counts, apps, actions and data patterns. It never returns conversation content, and Aurascape cannot show what a user typed through this plugin.
2. Rank users by blocked and warned actions first, then by sensitive data patterns, then by volume.
3. If one user dominates the blocks, say so, and note when their detections look like policy testing, such as test-named patterns.

## Presenting any Aurascape result

- If the result has an `errors` list, say which part is missing and why. Never fill a gap with an estimate.
- Use the numbers as returned. Do not round a sample into a total; when a field says it is a sample, say so.
- User IDs may be tokenized for the signed-in role. Show them exactly as returned and never try to resolve them.
- Say which period the numbers cover, using the `period` in the result.
