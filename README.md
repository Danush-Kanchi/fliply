<h1 align="center"><img src="public/mark.svg" width="36" alt=""> Fliply</h1>

<p align="center">
  <strong>Ten minutes. Seventy properties. Which three deserve a closer look?</strong><br>
  Compare flip profit and rental income, test the downside, and save your finalists.
</p>

<p align="center">
  <a href="https://fliply-deals.fliply.workers.dev/"><strong>Open Fliply ↗</strong></a> ·
  <a href="https://drive.google.com/file/d/1c5k_qvkur_MJ1e-DkzjOtKfSruHMPEAK/view?usp=sharing">Watch the walkthrough</a> ·
  <a href="#try-it">Try the four-home demo</a> ·
  <a href="https://github.com/manpow/intern-build-challenge/blob/main/tracks/01-investor-marketplace.md">New Western · Track 1</a>
</p>

<p align="center">
  <a href="https://github.com/Danush-Kanchi/fliply/actions/workflows/checks.yml"><img src="https://github.com/Danush-Kanchi/fliply/actions/workflows/checks.yml/badge.svg?branch=main" alt="Verify Fliply"></a>
</p>

[![Fliply desktop showing the top three flip returns across the available listings](docs/desktop.png)](https://fliply-deals.fliply.workers.dev/)

**10 markets · 6 property types · 70 synthetic listings** · No sign-in required. Saves belong to the browser you use.

| Explore the product | Inspect the logic | Run the project |
| --- | --- | --- |
| [Design decisions](#how-the-idea-evolved) | [Investment math](#how-the-numbers-work) | [Tech stack](#tech-stack) |
| [Discovery and comparison](#from-discovery-to-a-decision) | [Personalization](#personalization) | [Cloudflare architecture](#how-fliply-uses-cloudflare) |
| [Time Machine and portfolios](#planning-beyond-the-shortlist) | [Data quality](#what-if-the-data-is-wrong) · [Decision log](DECISION_LOG.md) · [Limitations](#known-limitations) | [Local setup](#run-locally) · [Tests](#verify) · [AI log](AI_LOG.md) |

## The problem

Maya buys houses to renovate and resell, and sometimes keeps them as rentals. About 40 listings arrive each week. Between meetings, she has ten minutes to decide which three deserve a call or a closer look.

A spreadsheet can tell her which property has the highest projected return. It takes more work to answer the questions that follow. Can she afford the repairs? Would the deal still work if the resale price fell? Is a fourth property worth keeping in reserve?

Fliply gives Maya a quick way to save possibilities, a place to challenge the estimates, and a shortlist she can return to after speaking with an agent.

## Try it

This walkthrough works in a fresh browser session with the default **Flip** strategy and no profile. On a phone, switch from **Swipe** to **Grid** to search for specific homes.

1. In **Discover**, search by street address, such as `754 Mesquite Dr`, and tap the heart on each result. Save them in the order shown. Clear the search between properties.
2. Open **Compare**. The first three saves are your finalists. Willow is still on the shortlist.
3. Open **What changed my top three?** and switch between **Base** and **Stress**. Stress raises repair costs by 20% and cuts the projected resale price by 10%.
4. Choose **Apply 3 picks** to accept the new order. Try **Undo scenario** before leaving Compare. All four listings stay saved either way.

| Save order | Property | Base flip ROI | Stressed flip ROI | What changes |
| ---: | --- | ---: | ---: | --- |
| 1 | 754 Mesquite Dr, Dallas | 50.7% | 32.4% | Stays second by return |
| 2 | 1238 Ash Dr, Atlanta | 54.3% | 36.0% | Leads both return rankings |
| 3 | 923 Birch Ave, Houston | 36.9% | 19.1% | Falls below the 20% target |
| 4 | 1264 Willow Blvd, Indianapolis | 36.0% | 20.0% | Moves into third place |

**Why the swap?** Birch starts with a $42,000 repair estimate, twice Willow’s $21,000. The same 20% overrun adds $8,400 to Birch and $4,200 to Willow. After the resale cut, Willow clears the target by a narrow margin. The app evaluates the unrounded return before displaying it to one decimal place.

<p align="center">
  <a href="docs/map.png"><img width="31%" src="docs/map.png" alt="Explore ten markets by median flip ROI"></a>
  <a href="docs/mobile.png"><img width="31%" src="docs/mobile.png" alt="Swipe through available properties"></a>
  <a href="docs/changes.png"><img width="31%" src="docs/changes.png" alt="See Willow replace Birch after the stress test"></a>
</p>

*Explore a market, save homes, then see which ones survive the stress test. Select any screenshot to enlarge it.*

## How the idea evolved

The idea started with two familiar interactions. Instagram makes it easy to scan a visual feed, and Tinder lets you make one quick choice at a time. What if an investor could browse houses just as easily? Fliply borrowed the photo cards and swipes, then put repair costs, estimated profit and return on the face of the card. Maya can judge the economics before opening the property.

That raised a harder question. If saving a property takes one swipe, how does Maya decide which three deserve a phone call?

Three decisions shaped the product.

1. **Make quick choices reversible.** A swipe records interest. A separate set of three finalists gives the investor room to change their mind without losing earlier research.
2. **Show the trade-off behind a recommendation.** An investor looking for a fast resale and one looking for steady rent can reasonably disagree about the same house. Fliply shows the dollars, return, downside and alternative use behind each match.
3. **Make every claim checkable.** A prominent badge needs a strict rule, a stress test needs visible assumptions, and a suggested change needs an explanation. The calculations run in TypeScript so the same inputs can be reproduced in tests.

These are design hypotheses based on the challenge brief. A useful next test is to time an investor using Fliply and ask them to explain each of their three choices.

## From discovery to a decision

### Grid, Swipe and Map

Each view answers a different question using the same filtered inventory.

| View | Why it exists | How it works |
| --- | --- | --- |
| [Grid](docs/desktop.png) | Compare prices and returns at a glance | Wider screens open here. Saved homes stay visible with filled hearts. |
| [Swipe](docs/mobile.png) | Review one property at a time on a phone | At widths up to 620 pixels the app starts here. Swipe right to save or left to pass. Buttons and desktop arrow keys do the same. The deck skips both saved and passed homes. |
| [Map](docs/map.png) | Decide which market to explore first | Each city shows the median flip ROI or net rental yield among matching listings. Select a city to see the count, inspect homes and save them. |

Search by city, street, state or ZIP. Filter by price, market, bedrooms, property type and pending status. Sort by return, dollar profit or net rent, asking price or listing age. **Max price** checks the asking price alone. A profile’s **Total investment budget** also covers buying costs and repairs.

The median limits the influence of a single unusually profitable listing. A city with two matches can still be misleading, so the market list includes the sample size. Filters change the map immediately. **Undo** reverses a recent choice, and **Passed properties** lets you restore a home later.

The map uses approximate city centers because the addresses are synthetic. Bundled boundaries and coordinates keep it usable without a paid map service. The [map script](scripts/market-map.py) regenerates both assets with `python3 scripts/market-map.py` and internet access. It uses [Natural Earth data](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) under the [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/).

### Why Steal Deal stays rare

The original idea was to flag listings with a high ROI. A fixed threshold could put a badge on nearly every card in a strong market. **Steal Deal** is the only promotional badge, and it has two tests.

```mermaid
flowchart LR
    A["60 available homes"] -->|"Top 5%"| B["3 candidates"]
    B --> C{"Meets target and caps<br/>under stress?"}
    C -->|Yes| D["Steal Deal"]
    C -->|No| E["Slot stays empty"]
    style D fill:#007953,color:#ffffff,stroke:#005a40
    style E fill:#fff1dc,color:#804000,stroke:#d68b35
```

1. Rank **all available listings** by the active strategy’s unrounded return. Break ties by listing ID. Reserve the top 5%, rounded down. Today’s 60 available homes produce three slots.
2. Recalculate those candidates with 20% higher repairs and 10% lower resale value or rent. Each must still meet the investor’s target and fit their spending limits. Defaults are 20% flip ROI and 8% net rental yield.

If a candidate fails, its slot stays empty. A city filter, a pass or a temporary slider change cannot promote a lower-ranked home. This keeps the benchmark consistent as the investor browses. [Badge example](docs/steal-deal.png) · [Ranking code](src/profile.ts)

### Three strengths and one caution

A percentage alone gives Maya little to ask an agent about. The [property brief](docs/brief.png) selects the first three applicable strengths from an ordered set of rules. It checks returns, performance under stress, budget headroom, relative costs and property details. A separate priority order selects one caution, starting with pending status, spending limits and potential losses.

For **1238 Ash Dr**, the Flip brief highlights a 54.3% base return, $56,088 of profit under stress and repairs $17,500 below the sample median. The caution is its 87 days on the market. That gives Maya a specific follow-up about pricing history and inspection reports.

The brief uses the base case and a fixed stress case, so moving a slider leaves the original reasoning visible. Cost comparisons use all 70 listings, including pending homes. [Selection rules](src/planning.ts)

### Shortlist, Head to head and scenario changes

Shortlisting and choosing finalists solve two different problems. An investor needs to remember promising leads even after a stronger deal takes the last spot. The **Shortlist** holds every saved property. **Compare** starts with the first three and lets the investor replace a finalist without removing it from the shortlist.

With four or more saves, **Head to head** presents the first two candidates. The chosen home goes to the back of the queue, the other leaves the round, and the process repeats until three remain. Seven saves take four decisions. Pairing order can affect the outcome, so the result remains editable. [Comparison code](src/Compare.tsx)

**What changed my top three?** separates three lists so a personal preference cannot be mistaken for a change in the economics.

- **Your picks** preserves the investor’s current choices and order.
- **Base ranking** sorts the full shortlist by return at the original estimates.
- **Scenario** repeats the ranking with the selected repair overrun and resale or rent reduction.

Both calculated lists exclude pending properties and enforce return targets and spending limits. The app explains which properties move, shows before-and-after returns and can suggest fewer than three. No qualifying properties means no replacement. Applying a scenario changes only the finalists. [Scenario logic](src/review.ts)

### Decision Journal and Fliply Wrapped

The [Decision Journal](docs/journal.png) answers “Why did I pass on this one?” Each property has one editable entry with notes, a target offer, questions for the agent, inspection checks and reasons to pass. Save explicitly from the property or the book icon. Passing or removing the home preserves its entry. The journal’s target offer records the investor’s judgment and never changes the calculated offer or ranking.

[Fliply Wrapped](docs/wrapped.png) turns the current workspace into a short recap. Open it from Shortlist, Compare or Portfolio to review patterns that are hard to see one swipe at a time. It counts each current save and pass once, includes ties for the most-saved market, highlights the strongest saved return for the active strategy and shows the finalists. **Save recap** creates a [PNG](docs/recap-example.png) in the browser. Journal notes stay out of the image.

<p align="center">
  <a href="docs/brief.png"><img width="31%" src="docs/brief.png" alt="Read three strengths and one caution"></a>
  <a href="docs/journal.png"><img width="31%" src="docs/journal.png" alt="Record inspection questions and a target offer"></a>
  <a href="docs/wrapped.png"><img width="31%" src="docs/wrapped.png" alt="Review the finalists in Fliply Wrapped"></a>
</p>

*Read the property brief, record the questions worth asking, and review the final picks.*

## What if the data is wrong?

Open **Discover → Needs review (7)** to inspect seven intentionally flawed records. The [intake checks](src/quality.ts) run before ranking. The 70 original demo homes remain in the catalog, including 60 available and 10 pending. The seven review cases stay separate from the feed, map, Steal Deal benchmark and portfolio optimizer. Entering an estimate lets Maya test a hypothesis without silently promoting a flagged listing.

<p align="center">
  <a href="docs/quality.png"><img src="docs/quality.png" width="31%" alt="Q001 shows flip ROI while rent is missing"></a>
  <a href="docs/estimates.png"><img src="docs/estimates.png" width="31%" alt="An investor replaces the original repair quote for one analysis"></a>
  <a href="docs/search.png"><img src="docs/search.png" width="31%" alt="Mobile search with the entire focus outline visible"></a>
</p>

| Example | What Maya sees |
| --- | --- |
| Q001 · Missing rent | Flip ROI remains available. Enter a monthly rent to calculate the rental yield. |
| Q002 · Missing after-repair value | Rental yield remains available. Flip ROI waits for a resale estimate. |
| Q003 · Missing repairs | Both returns wait for a repair estimate. An explicit zero means no repairs. |
| Q004 · Negative price | Both calculations are blocked until the source price is corrected. |
| Q005 · Zero floor area | No price per square foot is shown. The two return calculations still work. |
| Q006 · Unusual return | A warning prompts verification at 75% flip ROI or 20% net yield. These are demo thresholds. |
| Q007 · Possible duplicate | The original listing ID appears for review. A repeated ID or matching normalized address, city, state and ZIP triggers the check. Unit numbers are retained. |

**Try your own estimates.** Open **1238 Ash Dr → Data quality & estimates**. Change repairs from $16,000 to $30,000 and choose **Apply estimates**. At the original resale value, flip profit falls from $82,840 to $68,840. The analysis, stress test, offer ceiling, Plan B and Time Machine use the revised inputs. **Reset estimates** or closing the listing restores the source values. Saving a property saves its original ID. To remember a contractor quote, record it in the journal.

The editor shows the synthetic source label, listing ID and original values next to edits. Source labels describe the demo records. Passing input checks does not verify the seller, appraisal or condition. Missing property photos use a bundled illustration. The [browser tests](tests/quality.mjs) exercise the fallback, field validation, and spacing between the sticky search header and keyboard focus ring at phone widths.

## How the numbers work

The [investment model](src/investment.ts) assumes a cash purchase. It rounds individual dollar costs to whole dollars and keeps full precision for return comparisons. Buying and selling costs are fixed demo assumptions. The investor can change the return targets and stress scenarios.

| Measure | Calculation |
| --- | --- |
| Total investment | Purchase price + 2% buying costs + estimated repairs |
| Estimated flip profit | After-repair value (ARV) − 8% selling costs on ARV − total investment |
| Flip ROI | Flip profit ÷ total investment for the project |
| Gross rental yield | Monthly rent × 12 ÷ purchase price |
| Annual net rent | Monthly rent × 12 × 65%, allowing 35% for expenses and vacancy |
| Net rental yield on cost | Annual net rent ÷ total investment |
| Break-even resale price | Lowest whole-dollar sale price that covers the investment after the rounded selling fee |

**Worked example for 1238 Ash Dr.** A $134,000 purchase, $2,680 in buying costs and $16,000 in repairs require $152,680. Selling at $256,000 costs $20,480, leaving $82,840 in profit. Dividing by $152,680 gives **54.3% flip ROI**. Renting at $1,960 a month produces $15,288 in estimated annual net rent, or **10.0% annual net yield**. The flip covers one project. The yield covers one year.

### Maximum offer and Plan B

Open a listing and use the repair and resale or rent sliders to test an estimate. The app recalculates the affected costs and proceeds before computing the return. The listing page leaves the original feed order intact. To rerank all saved deals under the same assumptions, use **Compare → What changed my top three?**

A promising home can still be too expensive. **Maximum offer** works backward from the target to find the highest whole-dollar purchase price that fits. For a 20% flip target, divide net sale proceeds by 1.20 to get the maximum total investment. For an 8% rental target, divide annual net rent by 0.08. Apply the total budget cap, subtract repairs and account for the rounded 2% buying fee at the new price. If repairs alone exceed their cap, no bid qualifies.

Under the default stress case, **923 Birch Ave** has a $194,000 asking price and a **$192,088** maximum offer at a 20% flip target without other caps. That gap gives Maya a concrete question about price flexibility.

[Plan B](docs/plan-b.png) checks both exits at list price with the same repair overrun and percentage drop applied to resale and rent. Each strategy has its own target. For **5206 Magnolia Quay**, an immediate resale loses $18,940 at base estimates, while renting yields 8.1%. Under stress, yield falls to 7.1%. Switching strategies preserves the scenario. [Plan B logic](src/MatchInfo.tsx)

<details>
<summary>See a worked example on screen · 754 Mesquite Dr</summary>

At a 20% repair overrun and 10% resale price drop, the offer ceiling is $211,765 without spending caps. With a $30,000 repair cap, the same home needs $32,400 in repairs. The second screen shows why a lower purchase price cannot fix that constraint.

<p align="center">
  <img src="docs/offer.png" width="40%" alt="Stress test and maximum bid without a repair cap">
  <img src="docs/plan-b.png" width="40%" alt="Plan B with the stressed repair budget exceeded">
</p>

</details>

## Personalization

<p align="center">
  <a href="docs/setup.png"><img width="31%" src="docs/setup.png" alt="Select an investment goal"></a>
  <a href="docs/personalized.png"><img width="31%" src="docs/personalized.png" alt="Browse listings ranked by investor fit"></a>
  <a href="docs/match.png"><img width="31%" src="docs/match.png" alt="Inspect the match score and preview a different goal"></a>
</p>

*Choose a goal, browse the personalized feed, then open a match score to see what influenced it.* [Scoring code](src/profile.ts)

Choose **Personalize** to set a goal, risk tolerance, targets, budget and holding period. Flipper starts in Flip, Landlord in Rent. Other goals start in Rent for holds over five years and Flip otherwise. You can switch at any time.

A budget is a constraint. Risk tolerance is a preference. Fliply handles them separately so a high score cannot make an unaffordable property appear in **For you**.

- **For you** checks total investment and repair caps, then defaults to sorting by match. Falling short of a return target can lower the score while leaving the home visible. A blank cap is unlimited. A zero repair cap permits only homes with a zero repair estimate.
- **Explore** keeps the listing filters, shows over-budget homes with a warning and defaults to sorting by return.
- **View as** previews a different investor goal without changing saved preferences. **Edit profile** updates the saved targets. Sliders on an individual listing affect only that analysis.

An 85% match means the property earned 85 of 100 preference points. Tap the match percentage to inspect the contribution of each factor.

| Starting risk weights | ROI or yield | Profit or annual net | Stressed return | Low repair exposure | Other strategy |
| --- | ---: | ---: | ---: | ---: | ---: |
| Conservative | 10 | 5 | 40 | 30 | 15 |
| Balanced | 25 | 20 | 25 | 15 | 15 |
| Aggressive | 35 | 35 | 10 | 5 | 15 |

<details>
<summary>How a property earns points</summary>

1. Start with the risk weights above. Add 10 weight units for the goal. Flipper favors resale ROI, Landlord favors net yield, Opportunist favors dollars, Conservative favors smaller repairs and Balanced favors the fallback.
2. Add 10 units for the horizon. Under one year favors flip profit in Flip or the resale fallback in Rent. One to five years favors stressed return. Over five years favors rental yield. Exploring leaves the weights alone.
3. Scale each factor between zero and one. The active return earns full credit at 1.5 times its target. The dollar benchmark is $100,000 in flip profit or $30,000 in annual net rent. Stressed and fallback returns earn full credit at their respective targets. Repair credit falls from full at zero repairs to zero at 25% of the purchase price.
4. Divide each weight by the sum of all weights, multiply by its scaled factor and add the contributions. Multiply by 100 for the displayed score. Filtering never rescales a home against the visible results.
5. With optional swipe learning enabled and other decisions available, reserve 5% of the total score for history. Every other save or pass contributes one match for a shared city and one for a shared property type. The factor is `(1 + positive matches) / (2 + positive matches + negative matches)`. The starting counts soften the effect of the first few swipes. A property never influences its own score.

</details>

For example, with default targets and no history, the **Flipper** preset scores Ash at 89.7 and Mesquite at 92.9. Ash has the higher ROI, but Mesquite projects $111,420 of profit versus $82,840 for Ash. The **Conservative** preset reverses their order, scoring Ash at 81.9 and Mesquite at 79.2. Ash has the stronger stressed ROI and a lower repair cost relative to price.

## Planning beyond the shortlist

### Investment Time Machine

The [Time Machine](docs/time-machine.png) grew out of the question “What if I kept the house?” A single year of rent cannot show the effect of a longer hold. Choose 1, 3, 5 or 10 years and compare three starting scenarios, or edit the assumptions.

| Scenario | Annual value change | Annual rent growth | Vacancy allowance |
| --- | ---: | ---: | ---: |
| Downside | −2% | 0% | 12% |
| Base | 3% | 2% | 5% |
| Upside | 5% | 4% | 2% |

Year zero starts at the repaired value. Rent starts in year one and grows from year two. The model deducts 30% of gross rent for operations plus the selected vacancy rate. At exit, add accumulated net rent to sale proceeds after 8% selling costs, then subtract the original investment once.

For **1238 Ash Dr**, the five-year base case produces $79,560 of cumulative net rent and $273,032 of net sale proceeds. Subtracting $152,680 invested leaves $199,912 in modeled gain. The displayed ROI covers the entire hold. This tool uses its own assumptions and resets when the property closes. [Projection code](src/planning.ts)

### Portfolio Builder

Maya’s three favorite homes might all compete for the same cash. The [Portfolio Builder](docs/portfolio.png) answers a separate question. Which combination of whole properties fits one shared budget?

[![Portfolio Builder showing the allocation for a $500,000 budget](docs/portfolio.png)](docs/portfolio.png)

Try **$500,000** with the full inventory, no passes and no profile limits. Each row is a separate run.

| Objective | What the builder maximizes | Spend | Result |
| --- | --- | ---: | --- |
| Flip profit | Combined base resale profit | $487,040 | $247,120 profit |
| Rental income | Annual net rent | $499,620 | $62,790 per year in one city |
| Stress resilience | Resale profit after the default stress test, including stressed repairs in the budget | $492,360 | $149,340 profit |
| City diversity | Number of cities, then annual net rent, with one home per city | $489,020 | $53,781 per year across four cities |

In this example, spreading the investment across four cities gives up $9,009 of projected annual rent. Showing both outcomes makes the cost of that choice visible.

The builder can use all available homes or just saved ones. It excludes passes, pending listings, homes outside per-property spending caps and candidates that contribute zero or less to the objective. It maximizes the selected objective without enforcing individual return targets. Save one allocation independently from the finalists.

The [optimizer](src/planning.ts) builds partial combinations one property at a time, or one city at a time for diversity. It discards any combination that costs more without improving the objective. Both combinations have the same remaining choices, so the cheaper one can still afford every future addition the more expensive one could make. Equal results favor lower spending. [Tests](tests/planning.test.ts) compare the result with exhaustive search for four objectives at six budgets.

## Demo inventory

The [catalog](src/catalog.ts) preserves the [30 original challenge records](src/data/properties.json) and adds [40 synthetic examples](src/data/additional.json). The original set had single-family homes, townhouses and duplexes, all with estimated repairs. The expanded set adds condos, triplexes and fourplexes, plus Oklahoma City, St. Louis and New Orleans. The additions give the filters and ranking model more varied cases, including inexpensive homes with major repairs, rentals with weak resale margins and larger multi-unit buildings.

- **70 listings** across ten markets and six property types. The default view shows 60 available homes. **Filters → Include pending listings** reveals ten more.
- Asking prices range from **$48,000 to $675,000**. Repair estimates range from **$0 to $115,000**.
- Try a zero repair cap in **Oklahoma City** to find the Juniper Row condo. In **St. Louis**, select **Fourplex** and **8+** bedrooms to find Silver Ferry.

Multi-unit prices, rent, repair costs, bedrooms and bathrooms cover the entire building. Condo lot size is recorded as zero for shared land. The [illustrative photos](docs/photos.md) are bundled with the app and do not depict the listed addresses.

## Tech stack

Fliply uses one responsive web app for phones and desktops. TypeScript runs in both the browser and the Cloudflare Worker, so the app can share listing types and validation rules across the two.

| Area | Technology | What it does in Fliply |
| --- | --- | --- |
| Frontend | React 19, TypeScript 5.9, CSS | Renders [Discover](src/main.tsx), the swipe deck, property analysis and [Compare](src/Compare.tsx). The browser recalculates returns immediately as sliders move. |
| Interface and graphics | Lucide React, Fontsource, SVG, Canvas | Provides icons and locally bundled DM Sans and Manrope fonts. SVG draws the [market map](src/Markets.tsx) and hold projections. Canvas produces the [Wrapped PNG](src/Wrapped.tsx). |
| Investment logic | TypeScript, JSON | Calculates [returns and offers](src/investment.ts), [profile matches](src/profile.ts) and [portfolio combinations](src/planning.ts) using the same synthetic catalog. |
| Hosting and API | Cloudflare Workers, Workers Static Assets | Serves the built site and the [workspace API](src/worker.ts) at a single HTTPS address. |
| Persistence | Cloudflare D1, SQL | Stores one versioned workspace per browser. The [migration](migrations/0001_investors.sql) creates the table and checks that preferences contain valid JSON. |
| Build and deployment | Vite 7, Cloudflare Vite plugin, Wrangler 4 | Builds the browser and Worker bundles, runs the local Cloudflare emulator, applies migrations and publishes releases. See [Vite configuration](vite.config.ts) and [deployment commands](#deploy-to-cloudflare). |
| Testing and CI | Node.js 24, `node:test`, Playwright, GitHub Actions | Checks investment math, API behavior and browser interactions. The [CI workflow](.github/workflows/checks.yml) tests a production preview on pushes and pull requests. |
| Map preparation | Python 3, Natural Earth | A [one-time script](scripts/market-map.py) turns geographic data into state boundaries and city coordinates. The published site serves the generated files directly. |

[Package manifest](package.json) · [Locked dependency versions](package-lock.json) · [Test commands](#verify)

## Architecture

### How Fliply uses Cloudflare

The [live app](https://fliply-deals.fliply.workers.dev/) uses a single deployment named `fliply-deals`. Cloudflare serves the interface, runs the API and stores saved decisions. Keeping those services together gives the browser one origin for both the app and its session cookie. The project targets $0 monthly hosting at demo traffic within the [Workers](https://developers.cloudflare.com/workers/platform/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) free quotas.

```mermaid
flowchart LR
    Browser["Browser · React"] -->|"Load site and images"| Assets["Workers Static Assets"]
    Browser -->|"GET or PUT /api/workspace"| Worker["Worker · fliply-deals"]
    Catalog["70 listings · bundled JSON"] --> Worker
    Worker <-->|"DB binding · SQL"| D1[("D1 · fliply")]
```

#### 1. Deliver the app

Vite builds the HTML, JavaScript and CSS. Workers Static Assets serves those files alongside the property photos, fonts and map. The [Worker configuration](wrangler.jsonc) enables single-page application fallback so a browser navigation can load the React app.

The screenshots below come from a [production browser test](tests/smoke.mjs) at a phone width of 390 pixels. On the left, a new session starts with 60 available properties. On the right, the same session has saved four homes and reloaded the page. Three of those homes appear in Compare.

<p align="center">
  <img src="docs/mobile.png" width="36%" alt="Fliply on Cloudflare showing the mobile swipe deck with 60 available properties">
  <img src="docs/cloudflare-compare.png" width="36%" alt="Compare after reload showing four saved homes and three finalists">
</p>

#### 2. Load the catalog and workspace

The [Worker](src/worker.ts) handles `GET /api/workspace`. On the first visit it issues an HttpOnly cookie containing a random workspace ID. On later visits it uses that ID to fetch the saved preferences and revision from D1. The response also includes the [catalog](src/catalog.ts), which combines two JSON files bundled with the Worker. The browser can filter all 70 records and run scenarios without another request for each slider movement.

The terminal capture shows the active Worker receiving 100% of deployment traffic. A separate request to the public API counts 70 listings, including 60 available homes and 10 pending. The commands use `jq` to display only the relevant fields.

![Wrangler deployment status for fliply-deals and listing counts from the live workspace API](docs/cloudflare-worker.png)

#### 3. Save a decision in D1

The `DB` binding in [wrangler.jsonc](wrangler.jsonc) gives the Worker access to the D1 database named `fliply`. The browser communicates only with the Worker. The [investors table](migrations/0001_investors.sql) stores a workspace ID, a revision number, preferences encoded as JSON and the last update time. The property catalog stays in the deployment, so each workspace only needs to reference homes by ID.

![Read-only Wrangler query showing the four columns of the remote D1 investors table](docs/cloudflare-d1.png)

This schema query reads column definitions only. It reveals no saved decisions, journal entries or session IDs.

**What happens when Maya taps a heart?**

1. The [workspace client](src/workspace.ts) updates the shortlist immediately. It queues writes and combines rapid changes while a request is in flight.
2. A same-origin `PUT /api/workspace` sends the preferences and current revision. The Worker validates the request and checks [workspace rules](src/model.ts), including that every finalist is a saved listing.
3. D1 accepts the update only if the stored revision matches. If another tab saved first, the API returns `409` and the app asks Maya to reload. This prevents an older tab from silently overwriting newer decisions.

The profile, listing filters, passes, saves, finalists, journal entries and saved portfolio persist across reloads. Search text, scenario sliders and unfinished head-to-head rounds are temporary.

## Run locally

Use Node.js 24 and npm. The local D1 emulator runs independently of the hosted database. No cloud credentials or environment variables are required for local development.

```sh
git clone https://github.com/Danush-Kanchi/fliply.git
cd fliply
npm ci
npm run db
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [Fliply locally](http://127.0.0.1:5173). Use the same hostname each time so the browser sends the same cookie. The migration initializes local D1 in `.wrangler/state` and can run again safely.

## Verify

```sh
npm test
npm run build

# In another terminal with the local server running
npm run api
npm run smoke
npm run profile
npm run planning
npm run review
npm run quality
```

| Command | What it checks |
| --- | --- |
| `npm test` | Cash flows, maximum offers, profile weights, badge cutoffs, catalog integrity, portfolio optimization, journal validation and shortlist rules |
| `npm run build` | TypeScript checks and production bundles |
| `npm run api` | Session isolation, invalid input, cross-origin rejection, competing writes and persistence |
| `npm run smoke` | Discovery, swipe gestures, undo, saved deals after refresh and comparison |
| `npm run profile` | Profile setup, score explanations, spending limits and Plan B |
| `npm run planning` | Property briefs, hold scenarios, saved portfolios and recap export |
| `npm run review` | Map filters and label placement, journal edits and a scenario swap followed by undo |
| `npm run quality` | Partial estimates, missing photos, focus visibility and two rapid saves during a delayed response |

The Playwright suites use installed Google Chrome at 320, 390, 768 and 1360 pixels, including simulated touch. Set `APP_URL` to test another server. The [GitHub Actions workflow](.github/workflows/checks.yml) runs the suites against a local production preview on pushes and pull requests.

## AI usage

OpenAI Codex helped compare challenge tracks, turn the swipe and investor-profile ideas into working screens, draft synthetic records, write tests and deploy the app. The deployed app computes rankings, explanations and scenarios with explicit rules. It requires no model API or paid AI subscription.

One error illustrates why the tests matter. An earlier calculator suggested a bid when a $27,000 repair estimate rose to $32,400 under stress, exceeding a $30,000 cap. Lowering the purchase price cannot fix that constraint. The corrected calculator returns **No viable bid**. A [regression test](tests/profile.test.ts) covers the case. The [offer tests](tests/model.test.ts) also check the computed bid and one dollar above it across 600 combinations.

[AI log](AI_LOG.md) · [Decision log](DECISION_LOG.md) · [Submission checklist](docs/submission.md)

[Video walkthrough](https://drive.google.com/file/d/1c5k_qvkur_MJ1e-DkzjOtKfSruHMPEAK/view?usp=sharing) · The full AI interaction history is a separate submission item.

## Known limitations

- **Screening assumptions.** All listings and estimates are synthetic. The cash model omits financing, renovation carrying costs, income taxes and separate condo assessments. Verify rents, renovation scope, resale comparables and association rules independently.
- **Small samples.** City medians reflect only the filtered demo inventory. Neighborhood pricing, street locations and live market conditions are outside the dataset.
- **Browser identity.** Anyone using the same browser profile can access its workspace. Switching devices or clearing cookies starts a separate workspace. Avoid sensitive notes. Cross-device recovery and automatic retention limits remain future work.
- **Scale.** Loading all listings and optimizing combinations in the browser works for this sample. A larger inventory would warrant paginated queries and performance testing of the optimizer.

## Deploy to Cloudflare

The [deployment](#how-fliply-uses-cloudflare) uses Worker `fliply-deals` and D1 database `fliply`. The [deploy script](package.json) checks TypeScript, builds the site and Worker with Vite, then publishes both with Wrangler. GitHub Actions runs tests. Publishing is a separate manual step.

For updates on the same account, run `npm test` and `npm run deploy`. For a schema change, first run `npx wrangler d1 migrations apply fliply --remote --config wrangler.jsonc` and review the pending migrations.

To deploy a separate copy, run `npx wrangler login` and `npx wrangler d1 create fliply --no-update-config` in your account. Replace the database ID in `wrangler.jsonc` with the returned ID, keeping the binding named `DB`. If account discovery fails, set `CLOUDFLARE_ACCOUNT_ID` in an ignored local `.env` file. Apply the remote migration above, then run `npm run deploy`. Check that a saved property survives a reload on the new URL.
