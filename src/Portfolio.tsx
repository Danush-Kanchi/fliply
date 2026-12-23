import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChartPie,
  Coins,
  Map,
  ShieldCheck,
  TrendingUp,
  Bookmark,
  Trash2,
} from "lucide-react";
import { money, percent, estimate, type Listing } from "./investment";
import type { Prefs } from "./model";
import {
  objectives,
  optimize,
  totals,
  type Objective,
  type Allocation,
} from "./planning";
import { limits, stressCase } from "./profile";

const options = {
  "Flip profit": [TrendingUp, "Maximize total resale profit."],
  "Rental income": [Coins, "Maximize yearly net rent."],
  "Stress resilience": [
    ShieldCheck,
    "Maximize flip profit with 20% higher repairs and a 10% lower resale price.",
  ],
  "City diversity": [
    Map,
    "Cover the most cities, then maximize net rent. One home per city.",
  ],
} as const;
const colors = [
  "#06875e",
  "#8f78cf",
  "#f0a953",
  "#418cbf",
  "#b45177",
  "#4cbdb5",
  "#a98b39",
];

function PlanRows({
  plan,
  goal,
  open,
}: {
  plan: ReturnType<typeof totals>;
  goal: Objective;
  open: (p: Listing, goal: Objective) => void;
}) {
  const rental = goal === "Rental income" || goal === "City diversity";
  return (
    <div className="positions">
      {plan.positions.map(({ p, cost, value }, i) => (
        <button key={p.id} onClick={() => open(p, goal)}>
          <span
            className="swatch"
            style={{ background: colors[i % colors.length] }}
          />
          <img alt="" src={"/homes/" + p.id + ".jpg"} />
          <span className="holding-name">
            {p.address}
            <small>
              {p.city}, {p.state}
            </small>
          </span>
          <span className="holding-return">
            {money(cost)}
            <small>
              +{money(value)} {rental ? "/ yr" : "profit"}
            </small>
          </span>
          <ArrowUpRight size={16} />
        </button>
      ))}
    </div>
  );
}

export function Portfolio({
  prefs,
  data,
  save,
  open,
}: {
  prefs: Prefs;
  data: Listing[];
  save: (plan: Allocation | null) => void;
  open: (p: Listing, goal: Objective) => void;
}) {
  const stored = prefs.portfolio;
  const [goal, setGoal] = useState<Objective>(
    stored?.goal ??
      (prefs.strategy === "Rent" ? "Rental income" : "Flip profit"),
  );
  const [shortlist, setShortlist] = useState(stored?.shortlist ?? false);
  const [input, setInput] = useState(String(stored?.budget ?? 500000));
  const budget = Number(input);
  const valid = Number.isInteger(budget) && budget > 0 && budget <= 10000000;
  const rental = goal === "Rental income" || goal === "City diversity";
  const stress = goal === "Stress resilience";
  const rows = data.filter((p) =>
    shortlist ? prefs.saved.includes(p.id) : !prefs.passed.includes(p.id),
  );
  const plan = optimize(rows, valid ? budget : 0, goal, prefs.profile);
  const ids = plan.positions.map((x) => x.p.id);
  const current =
    stored?.budget === budget &&
    stored.goal === goal &&
    stored.shortlist === shortlist &&
    stored.ids.join() === ids.join();
  const savedRows = stored ? data.filter((p) => stored.ids.includes(p.id)) : [];
  const saved = stored ? totals(savedRows, stored.goal) : null;
  const outside =
    stored &&
    prefs.profile &&
    savedRows.some(
      (p) =>
        limits(
          estimate(
            p,
            stored.goal === "Stress resilience" ? stressCase : undefined,
          ),
          prefs.profile!,
        ).length,
    );
  const valueLabel = rental
    ? "Net rent / year"
    : stress
      ? "Stressed profit"
      : "Est. flip profit";
  return (
    <div className="portfolio">
      <section className="controls-panel">
        <h2>Build a portfolio</h2>
        <label className="budget-input">
          Total portfolio budget
          <span>
            $
            <input
              aria-label="Portfolio budget"
              inputMode="numeric"
              value={input.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
              onChange={(e) => {
                const raw = e.target.value.replace(/[$,\s]/g, "");
                if (/^\d{0,8}$/.test(raw)) setInput(raw);
              }}
            />
          </span>
        </label>
        {!valid && (
          <p className="warning" role="alert">
            Enter whole dollars from $1 to $10,000,000.
          </p>
        )}
        <div className="chips">
          {[250000, 500000, 1000000].map((n) => (
            <button
              key={n}
              aria-pressed={n === budget}
              onClick={() => setInput(String(n))}
            >
              {n === 1000000 ? "$1M" : "$" + n / 1000 + "k"}
            </button>
          ))}
        </div>
        <h3>Optimize for</h3>
        <div className="goal-options">
          {objectives.map((g) => {
            const [Icon, description] = options[g];
            return (
              <button
                key={g}
                aria-pressed={goal === g}
                onClick={() => setGoal(g)}
                className="choice"
              >
                <Icon />
                <span>
                  {g}
                  <small>{description}</small>
                </span>
                {goal === g && <Check />}
              </button>
            );
          })}
        </div>
        <p className="mobile-objective">{options[goal][1]}</p>
        <div className="segment">
          <button aria-pressed={!shortlist} onClick={() => setShortlist(false)}>
            All available
          </button>
          <button aria-pressed={shortlist} onClick={() => setShortlist(true)}>
            Saved only
          </button>
        </div>
        <p className="muted">
          Excludes pending and passed listings. Discover filters do not apply.{" "}
          {prefs.profile
            ? "Your per-property total and repair limits still apply."
            : "Includes purchase price, buying costs and repairs."}
        </p>
      </section>
      <div className="plan-column">
        <section className="mix">
          <div className="line">
            <h2>Suggested mix</h2>
            <ChartPie />
          </div>
          {ids.length > 0 ? (
            <>
              <div className="allocation">
                <div className="line">
                  <span>
                    {ids.length} {ids.length === 1 ? "property" : "properties"}{" "}
                    · {plan.cities} {plan.cities === 1 ? "city" : "cities"}
                  </span>
                  <b>{percent(plan.cost / budget)} allocated</b>
                </div>
                <div className="capital-bar">
                  {plan.positions.map(({ p, cost }, i) => (
                    <span
                      key={p.id}
                      style={{
                        width: percent(cost / budget),
                        background: colors[i % colors.length],
                      }}
                      title={p.address + " · " + money(cost)}
                    />
                  ))}
                </div>
                <div className="allocated-stats" aria-live="polite">
                  <span>
                    Invested<b>{money(plan.cost)}</b>
                  </span>
                  <span>
                    Left over<b>{money(budget - plan.cost)}</b>
                  </span>
                  <span>
                    {valueLabel}
                    <b>{money(plan.value)}</b>
                  </span>
                </div>
              </div>
              <div className="line">
                <h3>Allocation</h3>
                <small>
                  {percent(plan.value / plan.cost)}{" "}
                  {rental ? "net yield" : "ROI"}
                </small>
              </div>
              <PlanRows plan={plan} goal={goal} open={open} />
              <button
                disabled={!!current}
                className="primary stretch"
                onClick={() => save({ budget, goal, shortlist, ids })}
              >
                {current ? <Check /> : <Bookmark />}
                {current
                  ? "Portfolio saved"
                  : stored
                    ? "Replace saved portfolio"
                    : "Save portfolio"}
              </button>
              <p className="muted">
                One saved mix per browser. Your shortlist and finalists stay
                unchanged.
              </p>
            </>
          ) : (
            <div className="mix-empty">
              <h3>
                {!valid
                  ? "Set a valid budget"
                  : shortlist && !rows.length
                    ? "Save a few listings first"
                    : "No eligible mix"}
              </h3>
              <p>
                {shortlist
                  ? "Switch to all available or save more deals."
                  : "Try a larger budget, adjust your profile limits or change objectives."}
              </p>
            </div>
          )}
          <details>
            <summary>How we choose the mix</summary>
            <p>
              We compare combinations of whole properties using your budget.
              Each must contribute a positive amount to the objective. If
              results tie, we prefer lower spending. We never force the entire
              budget to be spent.
            </p>
            <p>
              {stress
                ? "Both invested capital and profit include the repair overrun. The resale estimate falls 10%."
                : rental
                  ? "Yearly rent uses a 35% expense and vacancy allowance."
                  : "Flip profit deducts purchase, closing, repairs and 8% selling costs."}{" "}
              This calculation excludes financing, taxes and carrying costs.
              Each deal is independent.
            </p>
          </details>
        </section>
        {stored && saved && (
          <section className="saved-plan">
            <div className="line">
              <h3>Saved portfolio</h3>
              <button className="link" onClick={() => save(null)}>
                <Trash2 size={15} />
                Remove
              </button>
            </div>
            <p>
              {stored.goal} · {money(saved.cost)} of {money(stored.budget)}
            </p>
            {outside && (
              <p className="warning">
                Your saved mix exceeds a current profile limit.
              </p>
            )}
            {!current && (
              <PlanRows plan={saved} goal={stored.goal} open={open} />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
