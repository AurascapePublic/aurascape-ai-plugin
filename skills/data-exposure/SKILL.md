---
name: data-exposure
description: Report how much sensitive data was sent to AI apps over a period, by data category and app, and which shared files expose sensitive data, from Aurascape. Use when someone asks about data leakage or DLP activity, what PII, credentials or source code was sent to AI apps, or overshared files.
---

# Data exposure

1. For data sent to AI apps, call `data_exposure_summary` for the period. Pass a data category when the user names one.
2. For shared files that expose sensitive data, call `overshared_assets_report`. It is a snapshot with no period, and returns counts only: no file names or owners. Give `totalAssets` as the number of overshared files; the breakdowns by category, file type and sharing scope count only the files listed.
3. Show the top data categories and the top apps as two lists, each with its counts. The result does not say which category went to which app, or what action was taken on a category, so never pair a category with an app or say a category was allowed or blocked.

## Presenting any Aurascape result

- If the result has an `errors` list, say which part is missing and why. Never fill a gap with an estimate.
- Use the numbers as returned. Do not round a sample into a total; when a field says it is a sample, say so.
- User IDs may be tokenized for the signed-in role. Show them exactly as returned and never try to resolve them.
- Say which period the numbers cover, using the `period` in the result.
