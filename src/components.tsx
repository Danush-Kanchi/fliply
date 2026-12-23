import { Estimates } from "./EstimatePanel";
import { stealDealPercent, stealDeals, type StealDeal } from "./profile";
import { Brief, TimeMachine } from "./TimeMachine";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bath,
  NotebookPen,
  BedDouble,
  Check,
  ChevronDown,
  Heart,
  Flame,
  Info,
  MapPin,
  MoveHorizontal,
  RotateCcw,
  Scan,
  TrendingUp,
  X,
} from "lucide-react";
import {
  base,
  maxOffer,
  estimate,
  locationText,
  money,
  percent,
  rate,
  type Listing,
  type Strategy,
} from "./model";

import { MatchInfo, PlanB } from "./MatchInfo";
import type { Objective } from "./planning";
import { stressCase, type Investor, type Match, type Signals } from "./profile";

export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? "wide" : ""}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal-body">
        <div className="line modal-top">
          <h2>{title}</h2>
          <button aria-label="Close" className="circle" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Select({
  icon,
  label,
  value,
  choices,
  change,
  cls = "",
}: {
  icon?: ReactNode;
  label: string;
  value: string;
  choices: [string, string][];
  change: (value: string) => void;
  cls?: string;
}) {
  return (
    <label className={"select " + cls}>
      {icon}
      {choices.find((c) => c[0] === value)?.[1]}
      <ChevronDown size={15} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {choices.map(([k, s]) => (
          <option value={k} key={k}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Photo({ p }: { p: Listing }) {
  return (
    <img
      className="photo"
      src={"/homes/" + p.id + ".jpg"}
      alt="Illustrative exterior, not the listed property"
      draggable={false}
      loading="lazy"
    />
  );
}
export function Facts({ p }: { p: Listing }) {
  return (
    <div className="facts">
      <span>
        <BedDouble />
        {p.beds} beds
      </span>
      <i />
      <span>
        <Bath />
        {p.baths} baths
      </span>
      <i />
      <span>
        <Scan />
        {p.sqft.toLocaleString("en-US")} sqft
      </span>
    </div>
  );
}
export function Metric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: ReactNode;
  accent?: boolean;
}) {
  return (
    <div className={"metric" + (accent ? " accent" : "")}>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}
type CardProps = {
  match?: Match;
  steal?: StealDeal;
  explain: () => void;
  p: Listing;
  strategy: Strategy;
  saved: boolean;
  toggle: () => void;
  open: () => void;
};
export function Card({
  p,
  strategy,
  saved,
  toggle,
  open,
  match,
  steal,
  explain,
}: CardProps) {
  const e = estimate(p),
    flip = strategy === "Flip",
    r = rate(e, strategy);
  return (
    <article className="card">
      <div className="image">
        <Photo p={p} />
        {match && (
          <button
            onClick={explain}
            aria-label={"Explain match for " + p.address}
            className={"fit-badge" + (match.eligible ? "" : " outside")}
          >
            {match.eligible
              ? Math.round(match.score) + "% match"
              : "Outside limits"}
            <Info size={13} />
          </button>
        )}
        {steal ? (
          <span className="tag steal-tag">
            <Flame size={15} fill="currentColor" />
            Steal Deal
          </span>
        ) : (
          <span className="tag">
            {p.status === "Pending" ? "Pending" : p.property_type}
          </span>
        )}
      </div>
      <div className="body">
        <div className="line price">
          <strong>{money(p.list_price)}</strong>
          <span className={"rate " + (r < 0 ? "loss" : "")}>
            <TrendingUp size={16} />
            {percent(r)} {flip ? "ROI" : "yield"}
          </span>
        </div>
        <button
          className="address"
          onClick={open}
          aria-label={"Analyze " + p.address}
        >
          <MapPin size={16} />
          {p.address}, {locationText(p)}
        </button>
        <Facts p={p} />
        <div className="stats">
          <Metric
            label={flip ? "After repair" : "Monthly rent"}
            value={money(flip ? e.sale : e.rent)}
          />
          <Metric label="Repairs" value={money(e.repair)} />
          <Metric
            label={flip ? "Est. profit" : "Net / year"}
            value={money(flip ? e.profit : e.net)}
            accent={(flip ? e.profit : e.net) > 0}
          />
        </div>
      </div>
      <button
        aria-label={(saved ? "Unsave " : "Save ") + p.address}
        aria-pressed={saved}
        className="circle heart"
        onClick={toggle}
      >
        <Heart fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
export function Deck({
  match,
  steal,
  explain,
  p,
  strategy,
  act,
  undo,
  open,
}: {
  p: Listing;
  strategy: Strategy;
  match?: Match;
  steal?: StealDeal;
  explain: () => void;
  act: (save: boolean) => void;
  undo?: () => void;
  open: () => void;
}) {
  const [x, setX] = useState(0);
  const origin = useRef<number | null>(null);
  const moved = useRef(false);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        document.querySelector("dialog") ||
        e.repeat
      )
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        act(e.key === "ArrowRight");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act]);
  return (
    <div className="deck">
      <div
        className="drag"
        style={{
          transform: "translateX(" + x + "px) rotate(" + x / 28 + "deg)",
        }}
        onPointerDown={(e) => {
          if (e.button === 0 && e.isPrimary) {
            origin.current = e.clientX;
            moved.current = false;
          }
        }}
        onPointerMove={(e) => {
          if (origin.current !== null && e.isPrimary) {
            const dx = e.clientX - origin.current;
            if (Math.abs(dx) > 8) {
              moved.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              setX(dx);
            }
          }
        }}
        onPointerCancel={() => {
          origin.current = null;
          setX(0);
        }}
        onPointerUp={(e) => {
          if (
            origin.current !== null &&
            Math.abs(e.clientX - origin.current) > 72
          )
            act(e.clientX > origin.current);
          origin.current = null;
          setX(0);
        }}
        onClickCapture={(e) => {
          if (moved.current && e.detail) {
            e.stopPropagation();
            moved.current = false;
          }
        }}
      >
        <Card
          p={p}
          saved={false}
          match={match}
          steal={steal}
          explain={explain}
          strategy={strategy}
          toggle={() => act(true)}
          open={open}
        />
        {Math.abs(x) > 30 && (
          <strong className={"stamp " + (x < 0 ? "pass" : "")}>
            {x > 0 ? "SAVE" : "PASS"}
          </strong>
        )}
      </div>
      <div className="actions">
        <button
          className="circle"
          disabled={!undo}
          onClick={undo}
          aria-label="Undo"
        >
          <RotateCcw />
        </button>
        <button onClick={() => act(false)}>
          <X />
          Pass
        </button>
        <button className="primary" onClick={() => act(true)}>
          <Heart />
          Save
        </button>
        <button className="circle" aria-label="Analyze" onClick={open}>
          <ArrowUpRight />
        </button>
      </div>
      <p className="hint">
        <MoveHorizontal size={17} />
        Swipe left to pass, right to save
      </p>
    </div>
  );
}
export function Assumptions() {
  return (
    <div className="explain">
      <h3>Flip ROI</h3>
      <p>
        We assume a cash purchase. Total cost is list price, repairs and 2% of
        the price for closing. Profit is after-repair value less 8% selling
        costs and total cost. ROI is profit divided by total cost, without
        annualizing.
      </p>
      <h3>Rental yield on cost</h3>
      <p>
        Annual rent less 35% for vacancy and operating costs, divided by the
        same total cost. Gross yield uses annual rent divided by list price
        alone.
      </p>
      <p>
        These percentages are screening assumptions. Estimates exclude
        financing, income taxes and carrying costs during renovation. Verify
        costs and rents before making an offer.
      </p>
    </div>
  );
}
export function Analysis({
  openJournal,
  hasEntry,
  portfolioGoal,
  sample,
  profile,
  showScore,
  history,
  p: original,
  strategy,
  saved,
  toggle,
  close,
}: Omit<CardProps, "open" | "explain" | "match" | "steal"> & {
  sample: Listing[];
  openJournal: () => void;
  hasEntry: boolean;
  portfolioGoal?: Objective;
  showScore: boolean;
  close: () => void;
  profile: Investor | null;
  history: Signals;
}) {
  const [mode, setMode] = useState<Strategy>(
    portfolioGoal
      ? portfolioGoal === "Rental income" || portfolioGoal === "City diversity"
        ? "Rent"
        : "Flip"
      : strategy,
  );
  const [p, apply] = useState(original);
  const modified = p !== original;
  const deal = !modified && stealDeals(sample, mode, profile).get(p.id);
  const [timeline, showTimeline] = useState(false);
  const [stress, setStress] = useState(
    portfolioGoal === "Stress resilience" ? stressCase : base,
  );
  const [targets, setTargets] = useState({
    Flip: profile?.flipTarget ?? 20,
    Rent: profile?.rentTarget ?? 8,
  });
  const target = targets[mode];
  const ceiling = maxOffer(p, mode, stress, target, profile);
  const basedOnReturns = maxOffer(p, mode, stress, target);
  const gap = ceiling - p.list_price;
  const e = estimate(p, stress),
    orig = estimate(p),
    flip = mode === "Flip";
  const row = (label: string, value: string) => (
    <div className="line breakdown">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
  return (
    <Modal title={p.address} close={close}>
      <div className="detail-photo">
        <Photo p={p} />
        <small>Illustrative photo</small>
      </div>
      <div className="line">
        <h3>
          {locationText(p)} {p.zip}
        </h3>
        <strong>{money(p.list_price)}</strong>
      </div>
      <Facts p={p} />
      <button className="journal-launch" onClick={openJournal}>
        <NotebookPen /> {hasEntry ? "View journal entry" : "Decision journal"}
        <ArrowUpRight />
      </button>
      <p className="muted">
        {p.property_type} · Built {p.year_built} · {p.days_listed}{" "}
        {p.days_listed === 1 ? "day" : "days"} listed · {p.status}
      </p>
      {["Duplex", "Triplex", "Fourplex"].includes(p.property_type) && (
        <p className="muted">
          Beds, baths, rent and repair estimates cover all units combined.
        </p>
      )}
      {p.property_type === "Condo" && (
        <p className="muted">
          Check association dues, assessments and rental restrictions. The model
          uses a flat expense allowance without separate condo fees.
        </p>
      )}
      {deal && !timeline && (
        <section className="steal-note">
          <strong>
            <Flame size={16} fill="currentColor" />
            Steal Deal
          </strong>
          <span>
            #{deal.rank} of {deal.available} available listings by{" "}
            {flip ? "flip ROI" : "net rental yield"} (top {stealDealPercent}%).
            With repairs up {stressCase.repairs}% and {flip ? "resale" : "rent"}{" "}
            down {stressCase.downside}%, {percent(deal.stressedReturn)} still
            meets {profile ? "your" : "the default"} {percent(deal.target)}{" "}
            target.
          </span>
        </section>
      )}
      <Estimates
        active={p}
        original={original}
        apply={apply}
        modified={modified}
      />
      {modified && (
        <p className="muted">
          Your estimates are active. Saving keeps the source listing.
        </p>
      )}
      <MatchInfo
        showScore={showScore}
        p={p}
        mode={mode}
        profile={profile}
        history={history}
      />
      <div className="segment stretch analysis-tabs">
        {(["Flip", "Rent"] as const).map((m) => (
          <button
            key={m}
            aria-pressed={!timeline && mode === m}
            onClick={() => {
              setMode(m);
              showTimeline(false);
            }}
          >
            {m}
          </button>
        ))}
        <button aria-pressed={timeline} onClick={() => showTimeline(true)}>
          Time Machine
        </button>
      </div>
      <div hidden={!timeline}>
        <TimeMachine p={p} profile={profile} />
      </div>
      <div hidden={timeline}>
        {(stress.repairs > 0 || stress.downside > 0) && (
          <p className="muted">
            Scenario · Repairs +{stress.repairs}% · {flip ? "Resale" : "Rent"} −
            {stress.downside}%
          </p>
        )}
        <div className="summary">
          <Metric
            label={flip ? "Est. profit" : "Net income / year"}
            value={money(flip ? e.profit : e.net)}
          />
          <Metric
            label={flip ? "Flip ROI" : "Yield on cost"}
            value={percent(rate(e, mode))}
          />
          <Metric
            label={flip ? "Break-even sale" : "Gross yield"}
            value={flip ? money(e.breakEven) : percent(e.grossYield)}
          />
        </div>
        <Brief sample={sample} p={p} profile={profile} mode={mode} />
        <div className="line">
          <h3>Stress test</h3>
          <button className="link" onClick={() => setStress(base)}>
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
        {(["repairs", "downside"] as const).map((k) => (
          <label className="slider" key={k}>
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
              aria-label={k}
              min={0}
              max={k === "repairs" ? 50 : 30}
              step={1}
              value={stress[k]}
              onChange={(ev) =>
                setStress({ ...stress, [k]: Number(ev.target.value) })
              }
            />
          </label>
        ))}
        <p className="note">
          <Info />
          {stress.downside || stress.repairs
            ? "Base case " +
              percent(rate(orig, mode)) +
              ". This scenario changes the estimate by " +
              money(flip ? e.profit - orig.profit : e.net - orig.net) +
              (flip ? " in profit." : " per year.")
            : "Try higher repairs or lower " +
              (flip ? "resale value." : "rent.") +
              " Your rankings keep the base case."}
        </p>
        <section className="offer">
          <div className="line">
            <h3>Maximum offer</h3>
            <strong>{ceiling ? money(ceiling) : "No viable bid"}</strong>
          </div>
          <label className="slider">
            <span className="line">
              Target {flip ? "ROI" : "net yield"}
              <b>{target}%</b>
            </span>
            <input
              type="range"
              min={1}
              max={flip ? 60 : 25}
              aria-label="Target return"
              value={target}
              onChange={(ev) =>
                setTargets({ ...targets, [mode]: Number(ev.target.value) })
              }
            />
          </label>
          <p>
            {profile?.repairs != null && e.repair > profile.repairs
              ? "Repairs exceed your limit by " +
                money(e.repair - profile.repairs) +
                ". Lowering the bid cannot change that."
              : !ceiling
                ? basedOnReturns
                  ? "Your total budget does not cover repairs and a purchase."
                  : "Even at $1, the return falls short."
                : gap < 0
                  ? "Offer " +
                    money(-gap) +
                    " below list to meet your limits and target."
                  : gap === 0
                    ? "The list price just meets your target."
                    : "List price is " +
                      money(gap) +
                      " below your ceiling."}{" "}
            {ceiling > 0 &&
              (ceiling < basedOnReturns
                ? "Your total budget sets the ceiling in this scenario."
                : "Your target sets the ceiling in this scenario.")}
          </p>
        </section>
        <PlanB
          p={p}
          profile={profile}
          mode={mode}
          stress={stress}
          targets={targets}
          switchMode={() => setMode(flip ? "Rent" : "Flip")}
        />
        <h3>Where the numbers come from</h3>
        {row("Purchase price", money(p.list_price))}
        {row("Buying costs · 2%", money(e.buying))}
        {row("Repairs", money(e.repair))}
        {row("Total cost", money(e.cost))}
        {flip ? (
          <>
            {row("After-repair value", money(e.sale))}
            {row("Selling costs · 8%", money(e.selling))}
          </>
        ) : (
          <>
            {row("Monthly rent", money(e.rent))}
            {row("Annual operating costs · 35%", money(e.gross - e.net))}
          </>
        )}
        <details>
          <summary>Formulas & assumptions</summary>
          <Assumptions />
        </details>
      </div>
      <p className="muted">
        {p.id} · {p.source} · Synthetic listing
      </p>
      <div className="sticky">
        <button className="primary stretch" onClick={toggle}>
          {saved ? <Check /> : <Heart />}
          {saved ? "Remove from shortlist" : "Save to shortlist"}
        </button>
      </div>
    </Modal>
  );
}
