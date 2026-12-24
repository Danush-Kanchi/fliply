# How I built Fliply with Codex

[Live app](https://fliply-deals.fliply.workers.dev/) · [Video walkthrough](https://drive.google.com/file/d/1T0Axd_hZwAARVyEJ_CaiD_KK5ntnoZ5q/view?usp=sharing) · [Decision log](DECISION_LOG.md)

I chose Track 1 because I wanted to see if an investor could browse homes as easily as scrolling through a social feed and still explain why three homes made the shortlist. I asked Codex to compare the tracks with two constraints in mind. I wanted room to design my own experience, and I needed to ship without paid subscriptions.

## Product decisions I made

- **Make discovery feel familiar.** The first feature list felt generic to me. I suggested a swipeable feed inspired by Instagram and Tinder. For a property decision, an accidental pass matters, so the flow includes undo and a grid for finding a home again.
- **Ask what the investor wants.** I questioned whether someone chasing a higher flip profit should see the same picks as someone seeking long-term rental income. That led to separate strategies and a profile for risk tolerance, time horizon and budget. I also asked for three strengths and one drawback so Maya could see a reason to hesitate before saving.
- **Keep one badge meaningful.** I proposed Steal Deal and rejected adding more labels because a badge on every card would lose its value. I set the cutoff at the top 5%. With 60 available listings, that leaves at most three candidates before the [additional checks](README.md#why-steal-deal-stays-rare).
- **Make a decision easy to revisit.** I asked for the Decision Journal, the map and “What Changed My Top Three?” so Maya could revisit her reasoning when assumptions changed. I also chose the Investment Time Machine, Portfolio Builder and Fliply Wrapped to explore outcomes across time and across properties.

## What I caught after CI passed

The [earlier build passed CI](https://github.com/Danush-Kanchi/fliply/actions/runs/51348982105). When I reviewed the mobile search dialog, I noticed that the green focus outline was cut off along the top of the input. I shared a screenshot and asked Codex to check other dialogs for the same problem. The [UI fix](https://github.com/Danush-Kanchi/fliply/commit/d8326cc) adjusted focus spacing and wrapping. The [browser checks](tests/quality.mjs) cover widths from 320 to 1360 pixels.

I also went back to the four open questions in the challenge. Could Maya explain the ranking, compare the right numbers, handle incomplete data and trust the result enough to act? I asked for another implementation pass. One concrete outcome was **Needs review**. A missing rent estimate leaves the flip calculation usable, while missing repair costs block both strategies. Maya can try her own estimates without changing the original data or silently moving a flagged home into the rankings.

## How I used Codex

Codex inspected the seed data, implemented the React and Worker application, drafted 40 additional synthetic listings, wrote and ran Node and Playwright tests, and deployed the app. The running app uses explicit formulas and requires no AI service.

The automated checks below verify how the formulas behave on synthetic examples. The [financial assumptions](README.md#known-limitations) still need independent market evidence before use in a real investment.

An initial map layout placed St. Louis and Memphis labels on top of each other on small screens. Moving the Memphis label below its point fixed the overlap, and a browser test checks the label bounds.

## What the AI got wrong

The first generated browser test counted visible saved hearts after a reload. It failed on mobile because Swipe hides saved listings. Inspecting the screen and checking the grid demonstrated that the database had retained the saves. A follow-up drag test found two buttons named Undo. The UI now shows only one undo action in an active deck.

A stressed Dallas listing initially showed a maximum bid even though projected repairs had risen to $32,400 against a $30,000 cap. The offer calculator now checks both limits, with a regression test that expects no viable bid in this case.

## Follow-up testing

A profile test encountered a conflict during rapid edits. Codex reproduced it by pausing the first save while reading its response, then saving a second property. The old code wrote the revision onto an outdated workspace object. Reading the response first and updating the latest workspace fixed the conflict. The [regression test](tests/rapid-save.mjs) checks both responses and reloads the page to verify the two saves.

## Verification

The model tests include a $100,000 purchase with $20,000 repairs and $180,000 resale. Selling costs are $14,400 and purchase costs $2,000, leaving $43,600. The offer tests recompute the forward return at the computed bid and one dollar higher across 600 cases. A separate exhaustive search confirmed the portfolio optimizer for 24 combinations of objective and budget. API tests check stale writes and session isolation. Browser tests check saved picks after refresh, recap export, city filtering, journal editing and a scenario swap followed by undo. A unit test checks that the explanation still includes a displaced base candidate when the user chose different finalists.

## Deployment

Codex deployed the app with Wrangler. The first deployment reported the preview database ID. Removing the preview override and redeploying bound the Worker to the intended D1 database. Once HTTPS was active, live checks verified the 70 listings, static assets, persistence and session isolation.

## Full history

The application was built and deployed before the first Git commit. Codex then organized the existing files into commits by feature, added the project to GitHub and checked the resulting CI runs. The commit timestamps record when the files were committed. The conversation documents the original order of development.

[Read the Codex conversation](AI_TRANSCRIPT.md) for the original prompts, responses and progress updates.
