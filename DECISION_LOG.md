# Decision log

Maya needs to find three promising investments between meetings. She should be able to explain why a deal made the cut and what would make her reconsider it.

## Product and engineering decisions

1. Phones open on a swipe deck. Desktops open on a grid so multiple prices fit side by side. Both views support buttons, and a pass is reversible.
2. Keep ROI and net yield visible. An optional profile ranks by five explainable factors. Total and repair budgets are hard limits in For you because a high return cannot fund a cash shortfall.
3. Start with three finalists and leave the shortlist uncapped. Pairwise choices narrow a larger set without deleting saves. The user can override the outcome because the order of the matchups matters.
4. Store one versioned workspace per browser in D1. Browser-only storage would make server-side checks impossible, while accounts create login friction. Conditional updates protect a newer tab’s edits.
5. Target a Worker serving the frontend and API with one D1 binding. Separate frontend and database providers add credential and deployment work for a small catalog.
6. Map synthetic listings by city. A street pin would imply more precision than the seed data supports. Bundled boundaries keep the map available without a paid subscription.
7. Separate manual picks, the base return ranking and a stress scenario. This lets Maya see which changes came from her own judgment and which came from altered estimates. Journal entries survive a pass so she can revisit that judgment later.

## Why extend the data

The original 30 listings had three housing types and no zero-repair option. I kept them intact and added 40 synthetic examples to test how Maya narrows a larger inbox. Condos, triplexes, fourplexes and three additional cities give her more options for comparing renovation costs and rental income. The 60 available listings include zero-repair and major rehabilitation cases. Ten pending listings let her test availability filtering.

## Assumptions and cuts

The ranked catalog uses complete estimates. Seven flawed examples go to a separate review queue so incomplete and duplicate records cannot influence rankings. Estimate edits stay local to the open analysis. Buying costs are 2%, selling costs 8%, and rental operating costs and vacancy together consume 35%. Those assumptions should become editable for different markets. The first version leaves out live listings, accounts, financing models and automated valuations to keep the three-pick flow testable.

## What broke

A browser check initially reported zero saved deals after a phone refresh. Swipe intentionally excludes saved and passed deals. Checking Grid after refresh verified all four saves. The next drag test found duplicate Undo buttons, so the toast now defers to the deck control when it is visible.

## Hosting and cost

Deployed [Fliply](https://fliply-deals.fliply.workers.dev/) to Cloudflare Workers and D1. Verified that saves persist and a separate browser session starts empty. Target cost is $0 at demo volume within the free quotas. With 1,000 visitors, repeated writes and retries are worth monitoring first. Thirty decisions each would be roughly 30,000 updates before other edits. Anonymous records also need a retention policy.

## Next week

1. Validate predictions with investors by timing a session and asking why they chose their three.
2. Add holding time and financing assumptions to reduce overoptimistic flip estimates.
3. Support shareable read-only comparisons once access controls are in place.
