# AI log

## Tools used

OpenAI Codex helped compare approaches, inspect the seed data, implement the React and Worker application, and run Node and Playwright tests. Browser screenshots and test output guided revisions. No model runs in the deployed application.

## Three prompts that shaped the product

1. Compare all three tracks against the applicant’s experience, creativity and zero-subscription constraint. The answer explored several architectures. The implementation uses a local dataset and a single cloud provider.
2. Could property discovery feel as easy and lively as swiping a social feed? This led to swipe, pass recovery and a head-to-head comparison.
3. How could the feed reflect a preference for high profits versus a more cautious long-term investment? The profile now separates goals, risk, horizon and hard budget limits.

## Additional features

Danush requested a decision journal, an explanation of changes to the top three and a map. Codex implemented a browser-specific journal, a comparison that separates manual picks from return rankings and an offline map using city centers.

Codex drafted 40 more synthetic records for the requested inventory expansion. Tests check original IDs, photos, distinct property types and outcomes under both strategies. An initial map layout placed St. Louis and Memphis labels on top of each other on small screens. Moving the Memphis label below its point fixed the overlap, and a browser test checks the label bounds.

## What the AI got wrong

The first generated browser test counted visible saved hearts after a reload. It failed on mobile because Swipe hides saved listings. Inspecting the screen and checking the grid demonstrated that the database had retained the saves. A follow-up drag test found two buttons named Undo. The UI now shows only one undo action in an active deck.

A stressed Dallas listing initially showed a maximum bid even though projected repairs had risen to $32,400 against a $30,000 cap. The offer calculator now checks both limits, with a regression test that expects no viable bid in this case.

## Follow-up testing

A profile test encountered a conflict during rapid edits. Codex reproduced it by pausing the first save while reading its response, then saving a second property. The old code wrote the revision onto an outdated workspace object. Reading the response first and updating the latest workspace fixed the conflict. The [regression test](tests/rapid-save.mjs) checks both responses and reloads the page to verify the two saves.

## Verification

The model tests include a $100,000 purchase with $20,000 repairs and $180,000 resale. Selling costs are $14,400 and purchase costs $2,000, leaving $43,600. The offer tests recompute the forward return at the computed bid and one dollar higher across 600 cases. A separate exhaustive search confirmed the portfolio optimizer for 24 combinations of objective and budget. API tests check stale writes and session isolation. Browser tests check saved picks after refresh, recap export, city filtering, journal editing and a scenario swap followed by undo. A unit test checks that the explanation still includes a displaced base candidate when the user chose different finalists.

## Deployment

Codex deployed the app with Wrangler. The first deployment reported the preview database ID. Removing the preview override and redeploying bound the Worker to the intended D1 database. Once HTTPS was active, live checks verified the 70 listings, static assets, persistence and session isolation.

## Human decisions

Danush proposed the swipe-based discovery experience, challenged the initial generic feature list, set the no-paid-subscription constraint and selected Track 1. Implementation and automated verification used Codex. Personal review of the assumptions and walkthrough remains pending.

## Full history

The application was built and deployed before the first Git commit. Codex then organized the existing files into commits by feature, added the project to GitHub and checked the resulting CI runs. The commit timestamps record when the files were committed. The conversation documents the original order of development.

Pending the conversation export or share link. This summary does not replace the required history.
