---
name: policy-review
description: Explain the organization's Aurascape Protection (DLP) and Access policy rules, data patterns and data combination lists - what a rule does, which apps and data it covers, whether it is on, and whether a rule already covers something Auri found. Use when the user asks what a policy does, whether an app or data is blocked, why something was or was not blocked, or to check Auri's suggestion against the current rules.
---

# Policy review

`aurascape_config` reads the organization's current configuration, one resource per call. It only reads: changes
are made in the Aurascape console.

## Resources

- **protection_policy**: Protection (DLP) rules, each with its name, order (`ruleIndex`), whether it is on, its action
  (Allow, Warn, Confirm, Block), direction, severity, what it scans, the apps it selects, and the data patterns,
  categories and combination lists it looks for.
- **access_policy**: Access rules, each with its name, order, whether it is on, its action, the apps it selects, and any
  intentions, entitlements, login domains or models it is limited to.
- **data_patterns**: the data patterns the organization can select, by id and name.
- **data_combination_lists**: the data combination lists, by id and name.

## Reading rules

- Rules apply in `ruleIndex` order and the first matching rule's action applies. A rule that is off (`enabled` false)
  or past its `expires` time does nothing.
- An app or data matched only through a category, family or tag is covered only if that category includes it. Say so
  rather than guessing.
- `allUsers` false means the rule applies only to some users or groups; null means it is not known. Which ones is
  never returned: say the rule is limited to some users and point the user to the console for who.
- `limitedBy` names what else narrows the rule (client app, traffic source, file type, MCP tools, intentions,
  entitlements, app attributes) without saying how. A rule with any of these covers less than its apps and data
  suggest: say so.
- A field shown as null (for example `direction`, or a model name) was saved in a form this read does not recognise.
  Say it is unknown; never guess it.
- When the result has `truncated`, only the first rules were returned; say the answer may be incomplete.
- When the result has `errors`, say what could not be read. Never fill it in from memory.

## With Auri's findings

- To check a finding or Auri's `suggested` action against today's rules, read the relevant policy and say whether a
  rule already covers it, and what that rule does. Auri's suggestion was written at its nightly review; the rules may
  have changed since.
- Never present your own change as Auri's suggestion. When you suggest a change, say it is yours and that the user
  makes it in the console.

## Presenting any Aurascape result

- If the result has an `errors` list, say which part is missing and why. Never fill a gap with an estimate.
- Use the numbers as returned. Do not round a sample into a total; when a field says it is a sample, say so.
- User IDs may be tokenized for the signed-in role. Show them exactly as returned and never try to resolve them.
