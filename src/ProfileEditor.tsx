import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Hammer,
  KeyRound,
  ShieldCheck,
  TrendingUp,
  Scale,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Modal } from "./components";
import {
  goals,
  horizons,
  initial,
  limits,
  preferredMode,
  preset,
  risks,
  validProfile,
  type Investor,
} from "./profile";
import { estimate, money, type Listing } from "./investment";

const goalOptions = {
  Flipper: [Hammer, "Buy, renovate and resell for a return."],
  Landlord: [KeyRound, "Earn recurring rental income."],
  Conservative: [ShieldCheck, "Limit repairs and withstand cost increases."],
  Opportunist: [TrendingUp, "Prioritize larger potential profits."],
  Balanced: [Scale, "Keep both selling and renting open."],
} as const;
const riskHints = {
  Conservative: "Give more weight to lower repairs and stressed returns.",
  Balanced: "Weigh the base case alongside the downside.",
  Aggressive:
    "Give more weight to profit and return, even with larger repairs.",
};
const titles = [
  "What matters most?",
  "How much risk fits you?",
  "Set your limits",
  "How long will you hold?",
];

export function ProfileBar({
  profile,
  personalized,
  edit,
  switchFeed,
}: {
  profile: Investor | null;
  personalized: boolean;
  edit: () => void;
  switchFeed: (on: boolean) => void;
}) {
  if (!profile)
    return (
      <button className="profile-invite" onClick={edit}>
        <span className="spark">
          <Sparkles />
        </span>
        <span>
          <strong>Find deals that fit you</strong>
          <small>
            Tailor your feed to your goals, budget and risk tolerance.
          </small>
        </span>
        <b>
          Personalize <ArrowRight size={16} />
        </b>
      </button>
    );
  return (
    <section aria-label="Investor preferences" className="profile-bar">
      <div className="feed-options">
        <button aria-pressed={personalized} onClick={() => switchFeed(true)}>
          <Sparkles size={16} />
          For you
        </button>
        <button aria-pressed={!personalized} onClick={() => switchFeed(false)}>
          Explore
        </button>
      </div>
      <span className="profile-caption">
        {personalized
          ? [
              profile.goal,
              profile.risk + " risk",
              profile.total !== null
                ? money(profile.total) + " total"
                : "No total cap",
              profile.repairs !== null
                ? money(profile.repairs) + " repairs"
                : "",
            ]
              .filter(Boolean)
              .join(" · ")
          : "Browsing without profile limits"}
      </span>
      <button className="link" onClick={edit}>
        <SlidersHorizontal size={16} />
        Edit profile
      </button>
    </section>
  );
}

export function ProfileEditor({
  profile,
  data,
  save,
  close,
}: {
  profile: Investor | null;
  data: Listing[];
  save: (p: Investor | null) => void;
  close: () => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(profile ?? initial);
  const [confirm, setConfirm] = useState(false);
  const change = (patch: Partial<Investor>) => setDraft({ ...draft, ...patch });
  const count = data.filter(
    (p) => p.status !== "Pending" && !limits(estimate(p), draft).length,
  ).length;
  const valid = validProfile(draft);
  const cap = (key: "total" | "repairs", title: string) => (
    <label className="budget-input">
      {title}
      <span>
        $
        <input
          inputMode="numeric"
          aria-label={title}
          type="number"
          min={key === "total" ? 1 : 0}
          max={10000000}
          placeholder="No limit"
          value={draft[key] ?? ""}
          onChange={(e) =>
            change({
              [key]: e.target.value === "" ? null : Number(e.target.value),
            })
          }
        />
      </span>
    </label>
  );
  return (
    <Modal title="Investor profile" close={close}>
      <div className="steps">
        {titles.map((t, i) => (
          <button
            key={t}
            onClick={() => setStep(i)}
            aria-current={i === step ? "step" : undefined}
            disabled={!valid || (!profile && i > step)}
          >
            <span />
            {["Goal", "Risk", "Budget", "Horizon"][i]}
          </button>
        ))}
      </div>
      <div className="step" key={step}>
        <h2>{titles[step]}</h2>
        {step === 0 && (
          <>
            <p className="muted">
              Choosing a new goal resets risk and horizon. You can adjust both.
            </p>
            {goals.map((g) => {
              const [Icon, hint] = goalOptions[g];
              return (
                <button
                  key={g}
                  className="choice"
                  aria-pressed={draft.goal === g}
                  onClick={() => {
                    if (draft.goal !== g) setDraft(preset(g, draft));
                  }}
                >
                  <Icon />
                  <span>
                    {g}
                    <small>{hint}</small>
                  </span>
                  {draft.goal === g && <Check size={18} />}
                </button>
              );
            })}
          </>
        )}
        {step === 1 && (
          <>
            <p className="muted">
              We test a 20% repair overrun and 10% lower resale or rent. These
              are scenarios, not forecasts.
            </p>
            {risks.map((r) => (
              <button
                key={r}
                className="choice"
                aria-pressed={draft.risk === r}
                onClick={() => change({ risk: r })}
              >
                <span>
                  {r}
                  <small>{riskHints[r]}</small>
                </span>
                {r === draft.risk && <Check size={18} />}
              </button>
            ))}
            <h3>Target returns</h3>
            {(["flipTarget", "rentTarget"] as const).map((k) => (
              <label key={k} className="slider">
                <span className="line">
                  {k === "flipTarget" ? "Flip ROI" : "Net rental yield"}
                  <b>{draft[k]}%</b>
                </span>
                <input
                  aria-label={
                    k === "flipTarget"
                      ? "Flip ROI target"
                      : "Rental yield target"
                  }
                  type="range"
                  min={1}
                  max={k === "flipTarget" ? 60 : 25}
                  value={draft[k]}
                  onChange={(e) => change({ [k]: Number(e.target.value) })}
                />
              </label>
            ))}
          </>
        )}
        {step === 2 && (
          <>
            <p className="muted">
              For you only shows properties within both limits. Leave a field
              blank for no cap.
            </p>
            {cap("total", "Total investment budget")}
            <small>List price + 2% buying costs + estimated repairs.</small>
            {cap("repairs", "Maximum repairs")}
            <small>
              Part of the total budget. Enter 0 to exclude any repairs.
            </small>
            <p className="note" role="status">
              {valid
                ? count +
                  " available " +
                  (count === 1 ? "listing fits" : "listings fit") +
                  " before filters and passes."
                : "Use whole dollars up to $10,000,000. Total must be positive and repairs cannot be negative."}
            </p>
          </>
        )}
        {step === 3 && (
          <>
            <p className="muted">
              This changes the ranking emphasis. We don’t forecast appreciation.
            </p>
            {horizons.map((h, i) => (
              <button
                key={h}
                className="choice"
                aria-pressed={draft.horizon === h}
                onClick={() => change({ horizon: h })}
              >
                <span>
                  {h}
                  <small>
                    {
                      [
                        "Emphasize resale proceeds.",
                        "Give extra weight to the stress test.",
                        "Emphasize ongoing rental yield.",
                        "Keep the original weighting.",
                      ][i]
                    }
                  </small>
                </span>
                {draft.horizon === h && <Check size={18} />}
              </button>
            ))}
            <label className="learn">
              <input
                type="checkbox"
                checked={draft.learn}
                onChange={(e) => change({ learn: e.target.checked })}
              />
              <span>
                Learn from saves and passes
                <small>
                  Use city and property type for 5% of your score. Turn off
                  anytime.
                </small>
              </span>
            </label>
            <p className="muted">
              {draft.goal} · {draft.risk} risk · Starts in{" "}
              {preferredMode(draft)} · {count} within budget
            </p>
          </>
        )}
      </div>
      <div className="line sticky profile-actions">
        {step === 0 ? (
          <button className="link" onClick={close}>
            {profile ? "Cancel" : "Skip for now"}
          </button>
        ) : (
          <button className="link" onClick={() => setStep(step - 1)}>
            <ArrowLeft size={16} />
            Back
          </button>
        )}
        {profile && step < 3 && (
          <button
            className="link"
            disabled={!valid}
            onClick={() => save(draft)}
          >
            Save now
          </button>
        )}
        <button
          className="primary"
          disabled={!valid}
          onClick={() => (step === 3 ? save(draft) : setStep(step + 1))}
        >
          {step === 3 ? "Show my deals" : "Continue"}
          <ArrowRight size={16} />
        </button>
      </div>
      {profile && step === 0 && (
        <div className="remove-profile">
          {confirm ? (
            <>
              <p>Your saved deals, finalists and passes will stay.</p>
              <button onClick={() => save(null)}>
                Remove profile only
              </button>{" "}
              <button onClick={() => setConfirm(false)}>Cancel</button>
            </>
          ) : (
            <button className="link quiet" onClick={() => setConfirm(true)}>
              Remove profile
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
