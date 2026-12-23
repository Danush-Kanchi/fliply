import { useState } from "react";
import { Sparkles, ArrowLeftRight } from "lucide-react";
import {
  estimate,
  money,
  percent,
  rate,
  type Listing,
  type Strategy,
  type Stress,
} from "./investment";
import {
  assess,
  goals,
  initial,
  limits,
  preferredMode,
  preset,
  type Investor,
  type Signals,
} from "./profile";

export function MatchInfo({
  showScore,
  p,
  mode,
  profile,
  history,
}: {
  p: Listing;
  mode: Strategy;
  profile: Investor | null;
  history: Signals;
  showScore: boolean;
}) {
  const [preview, setPreview] = useState<Investor["goal"] | "">("");
  const investor = preview ? preset(preview, profile ?? initial) : profile;
  const lens = preview && investor ? preferredMode(investor) : mode;
  const match = investor && assess(p, investor, lens, history);
  return (
    <details
      open={showScore}
      className="match-info"
      onToggle={(e) => {
        if (!e.currentTarget.open) setPreview("");
      }}
    >
      <summary>
        <Sparkles size={16} />
        {match
          ? match.eligible
            ? Math.round(match.score) + "% match · Why this score?"
            : "Outside profile limits"
          : "Preview investor profiles"}
      </summary>
      <div className="line">
        <label htmlFor="view-as">View as</label>
        <select
          id="view-as"
          value={preview}
          onChange={(e) => setPreview(e.target.value as typeof preview)}
        >
          <option value="">
            {profile ? "My profile" : "Select a profile"}
          </option>
          {goals.map((goal) => (
            <option key={goal} value={goal}>
              {goal}
            </option>
          ))}
        </select>
      </div>
      {match && investor && (
        <>
          <p>
            {investor.goal} · {investor.risk} risk · {investor.horizon} · {lens}
          </p>
          {preview && (
            <small>
              Preview only. Your budget, targets and saved profile stay
              unchanged.
            </small>
          )}
          {match.issues.map((i) => (
            <p className="warning" key={i}>
              {i}
            </p>
          ))}
          <p>
            {money(estimate(p).cost)} total.{" "}
            {match.meetsPrimary ? "Meets" : "Falls below"} your{" "}
            {lens === "Flip" ? investor.flipTarget : investor.rentTarget}%
            target at list price. Under stress, the return is{" "}
            {percent(match.downside)}
            {match.stressIssues.length
              ? ". This puts the deal " + match.stressIssues.join(" and ")
              : ""}
            .
          </p>
          <div className="line">
            <b>Base case fit</b>
            <b>{match.score.toFixed(1)} / 100</b>
          </div>
          {match.breakdown.map((f) => (
            <div key={f.label} className="factor">
              <div className="line">
                <span>{f.label}</span>
                <strong>{f.points.toFixed(1)} pts</strong>
              </div>
              <div className="meter">
                <div style={{ width: percent(f.value) }} />
              </div>
              <div className="line">
                <small>{f.detail}</small>
                <small>{percent(f.weight)} weight</small>
              </div>
            </div>
          ))}
          <p>
            Fit measures your preferences, not the chance of profit. The score
            uses base estimates and a fixed test of 20% higher repairs and 10%
            lower resale or rent.
          </p>
          <details>
            <summary>Scoring rules</summary>
            <p>
              Each bar shows how much of its weight the deal earned. Full credit
              requires 1.5× the primary target, $100,000 profit or $30,000
              yearly net rent, and 1× the respective targets for stress and
              fallback. Repair credit falls from full at zero to none at 25% of
              price. Each factor stops at zero or full credit.
            </p>
            <p>
              Risk sets the starting weights. Your goal adds 10 weight units, as
              does a specified horizon. We normalize the result to 100%.
            </p>
            {investor.learn && (
              <p>
                Prior saves add a positive signal per matching city and type.
                Passes add negative signals. This deal is excluded. One neutral
                pair keeps the first signal in proportion.
              </p>
            )}
          </details>
        </>
      )}
    </details>
  );
}

export function PlanB({
  p,
  profile,
  mode,
  stress,
  targets,
  switchMode,
}: {
  p: Listing;
  profile: Investor | null;
  mode: Strategy;
  stress: Stress;
  targets: Record<Strategy, number>;
  switchMode: () => void;
}) {
  const backup = mode === "Flip" ? "Rent" : "Flip";
  const e = estimate(p, stress);
  const hits = (s: Strategy) => rate(e, s) >= targets[s] / 100;
  const issues = profile ? limits(e, profile) : [];
  const status = hits(backup)
    ? hits(mode)
      ? "Both strategies meet their targets."
      : "Only the fallback meets its target."
    : hits(mode)
      ? "Only the primary strategy meets its target."
      : "Both strategies fall short.";
  return (
    <section className="plan">
      <div className="line">
        <h3>Plan B · {backup === "Rent" ? "Hold and rent" : "Resell"}</h3>
        <button className="link" onClick={switchMode}>
          <ArrowLeftRight size={15} />
          Switch
        </button>
      </div>
      <p className="muted">
        At list price with the same repair overrun and {stress.downside}% drop
        applied to both rent and resale.
      </p>
      {([mode, backup] as const).map((s) => (
        <div key={s} className="line plan-row">
          <span>
            {s}
            <small>
              {s === "Flip"
                ? money(e.profit) + " profit"
                : money(e.net) + " net / year"}
            </small>
          </span>
          <span className={hits(s) ? "good" : "warning"}>
            {percent(rate(e, s))}
            <small>{targets[s]}% target</small>
          </span>
        </div>
      ))}
      <p role="status">{status}</p>
      {issues.length > 0 && (
        <p className="warning">
          Scenario exceeds limits · {issues.join(" · ")}
        </p>
      )}
    </section>
  );
}
