import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Modal } from "./components";
import { base, percent, type Listing, type Strategy } from "./investment";
import { stressCase, type Investor } from "./profile";
import { compareScenario } from "./review";

export function Scenarios({
  saved,
  picks,
  mode,
  profile,
  apply,
  close,
}: {
  saved: Listing[];
  picks: Listing[];
  mode: Strategy;
  profile: Investor | null;
  apply: (ids: string[]) => void;
  close: () => void;
}) {
  const [stress, setStress] = useState(stressCase);
  const flip = mode === "Flip";
  const { next, baseIds, changes, target, added, removed } = compareScenario(
    saved,
    picks,
    mode,
    profile,
    stress,
  );
  const baselineChanged = baseIds.join() !== next.join();
  const same = picks.map((r) => r.id).join() === next.join();
  const name = (id: string) => saved.find((r) => r.id === id)!.address;
  const dropped = changes.find((c) => c.was && !c.rank);
  const replacement = next.find((id) => !baseIds.includes(id));
  return (
    <Modal title="What changed my top three?" wide close={close}>
      <p className="muted">
        Testing {saved.length} saved properties by{" "}
        {flip ? "flip ROI" : "net yield"} against a {percent(target)} target.
        Pending listings and deals above your spending limits are excluded.
      </p>
      <div className="line scenario-controls">
        <div className="segment stretch">
          {(
            [
              ["Base", base],
              ["Stress", stressCase],
              ["Severe", { repairs: 30, downside: 15 }],
            ] as const
          ).map(([title, s]) => (
            <button
              key={title}
              aria-pressed={
                s.repairs === stress.repairs && s.downside === stress.downside
              }
              onClick={() => setStress(s)}
            >
              {title}
            </button>
          ))}
        </div>
      </div>
      <div className="shock">
        {(["repairs", "downside"] as const).map((k) => (
          <label key={k} className="slider">
            <span className="line">
              {k === "repairs"
                ? "Repair overrun"
                : flip
                  ? "Resale price drop"
                  : "Rent drop"}
              <b>{stress[k]}%</b>
            </span>
            <input
              type="range"
              aria-label={
                k === "repairs"
                  ? "Portfolio repair increase"
                  : "Portfolio value drop"
              }
              min={0}
              max={k === "repairs" ? 50 : 30}
              value={stress[k]}
              onChange={(e) =>
                setStress({ ...stress, [k]: Number(e.target.value) })
              }
            />
          </label>
        ))}
      </div>
      <div className="scenario-answer" aria-live="polite">
        <h3>
          {!next.length
            ? "No saved deals meet the criteria"
            : same
              ? "Your picks hold their positions"
              : added.length
                ? added.length +
                  " new " +
                  (added.length === 1 ? "pick" : "picks") +
                  " suggested"
                : removed.length
                  ? "Fewer deals qualify"
                  : "Same properties, different order"}
        </h3>
        <p>
          {dropped ? (
            <>
              {dropped.p.address} drops out ({percent(dropped.before)} →{" "}
              {percent(dropped.after)}, {dropped.reason}).{" "}
              {replacement && name(replacement) + " moves in."}
            </>
          ) : baselineChanged ? (
            "The same qualifying properties change rank."
          ) : (
            "The ranked list is unchanged from the base case."
          )}{" "}
          {!same && !baselineChanged
            ? "The difference comes from comparing your choices with the return ranking."
            : ""}
        </p>
        {next.length > 0 && next.length < 3 && (
          <p>
            Only {next.length} {next.length === 1 ? "qualifies" : "qualify"}.
            Save more properties to test other options.
          </p>
        )}
      </div>
      <div className="scenario-columns">
        {(
          [
            ["Your picks", picks.map((p) => p.id)],
            ["Base ranking", baseIds],
            ["Scenario", next],
          ] as const
        ).map(([title, ids]) => (
          <div key={title}>
            <b>{title}</b>
            {[0, 1, 2].map((i) => (
              <div key={i}>{ids[i] ? name(ids[i]) : "—"}</div>
            ))}
          </div>
        ))}
      </div>
      {changes.map((c) => (
        <div className="scenario-item" key={c.p.id}>
          <div className="line">
            <b>{c.p.address}</b>
            <span>
              {percent(c.before)} <ArrowRight size={14} /> {percent(c.after)}
            </span>
          </div>
          <div className="explanation">
            <b className={c.status === "Out" ? "warning" : "good"}>
              {c.status}
            </b>{" "}
            · {c.reason}
            {!c.was && c.status === "Out"
              ? " · Outside the base top three"
              : ""}
          </div>
        </div>
      ))}
      <div className="sticky scenario-apply">
        <small>
          Only your finalists will change. Your shortlist stays intact.
        </small>
        <button
          className="primary"
          disabled={same || !next.length}
          onClick={() => apply(next)}
        >
          {!next.length
            ? "No picks qualify"
            : same
              ? "Already selected"
              : "Apply " +
                next.length +
                (next.length === 1 ? " pick" : " picks")}
        </button>
      </div>
    </Modal>
  );
}
