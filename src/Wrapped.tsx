import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Modal } from "./components";
import { estimate, money, percent, rate, type Listing } from "./investment";
import { recap } from "./planning";
import type { Prefs } from "./model";

function download(lines: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#064638";
  c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = "#19745d";
  c.lineWidth = 5;
  for (let i = 0; i < 10; i++) {
    c.beginPath();
    c.arc(1050, 50, 35 + i * 36, 0, Math.PI * 2);
    c.stroke();
  }
  const text = (s: string, y: number, size: number, color = "#fff") => {
    c.font = "bold " + size + "px DM, sans-serif";
    c.fillStyle = color;
    c.fillText(s, 80, y, 920);
  };
  text("Fliply  /  WRAPPED", 125, 46, "#c6f99b");
  lines.forEach((line, i) =>
    text(line, 280 + 115 * i, i === 0 ? 64 : 40, i === 4 ? "#c6f99b" : "white"),
  );
  text("Synthetic listings · Estimates only", 1270, 30, "#bbd9cc");
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "fliply-wrapped.png";
  a.click();
}

export function Wrapped({
  prefs,
  data,
  close,
}: {
  prefs: Prefs;
  data: Listing[];
  close: () => void;
}) {
  const [step, go] = useState(0);
  const { saved, passes, decisions, finalists, markets, top, best } = recap(
    data,
    prefs.saved,
    prefs.passed,
    prefs.finalists,
    prefs.strategy,
  );
  const mode = prefs.strategy,
    metric = mode === "Flip" ? "flip ROI" : "net rental yield";
  const label =
    prefs.profile?.goal ??
    (mode === "Flip" ? "Flip strategy" : "Rental strategy");
  const market =
    markets.length === 0
      ? "No saved market"
      : markets.length === 1
        ? markets[0]
        : markets.length + " markets tied";
  const highest = best ? percent(rate(estimate(best), mode)) : "—";
  const lines = [
    prefs.profile ? label + " · " + mode + " analysis" : label,
    decisions +
      " decisions · " +
      saved.length +
      " saves · " +
      passes +
      " passes",
    "Most saved • " + market,
    best
      ? "Highest " + metric + " • " + highest + " · " + best.address
      : "No saves yet",
    "Finalists · " + finalists.length + "/3",
    ...finalists.map(
      (p) =>
        p.address +
        ", " +
        p.city +
        "  ·  " +
        percent(rate(estimate(p), mode)) +
        " " +
        metric,
    ),
  ];
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "ArrowRight") go((i) => Math.min(3, i + 1));
      if (e.key === "ArrowLeft") go((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <Modal title="Fliply Wrapped" close={close}>
      <div className={"story story-" + step}>
        <div className="story-track">
          {["Activity", "Markets", "Top return", "Finalists"].map((s, i) => (
            <button
              key={s}
              aria-label={s}
              aria-current={step === i ? "step" : undefined}
              onClick={() => go(i)}
            >
              <span className={i <= step ? "lit" : ""} />
            </button>
          ))}
        </div>
        <div className="line">
          <b>
            <Sparkles size={16} /> {label}
          </b>
          <span>0{step + 1} / 04</span>
        </div>
        <div key={step} className="story-content" aria-live="polite">
          {step === 0 && (
            <>
              <h3>Your deal hunt</h3>
              <strong>{decisions}</strong>
              <h2>{decisions === 1 ? "decision" : "decisions"} so far</h2>
              <div className="story-numbers">
                <span>{saved.length} saved</span>
                <span>{passes} passed</span>
              </div>
              <p>
                {decisions
                  ? "A snapshot of your current saves and passes."
                  : "Save or pass on listings to start your recap."}
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <h3>Your most saved market</h3>
              <h2>{market}</h2>
              {markets.length > 1 && <p>{markets.join(" · ")}</p>}
              <p>
                {top
                  ? top +
                    " of your " +
                    saved.length +
                    " saves " +
                    (markets.length > 1
                      ? "in each tied market."
                      : "in this market.")
                  : "Save a property to see your leading market."}
              </p>
              <div className="story-photos">
                {saved
                  .filter((r) => markets.includes(r.city))
                  .slice(0, 3)
                  .map((p) => (
                    <img
                      key={p.id}
                      src={"/homes/" + p.id + ".jpg"}
                      alt="Illustrative home"
                    />
                  ))}
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <h3>Highest saved {metric}</h3>
              <strong>{highest}</strong>
              {best ? (
                <>
                  <h2>{best.address}</h2>
                  <p>
                    {best.city} · {money(estimate(best).cost)} total cost at
                    list price
                  </p>
                  <p>
                    {money(
                      mode === "Flip"
                        ? estimate(best).profit
                        : estimate(best).net,
                    )}{" "}
                    estimated{" "}
                    {mode === "Flip" ? "profit" : "net income per year"}
                  </p>
                </>
              ) : (
                <p>Save a property to compare returns.</p>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <h3>Your final three</h3>
              {finalists.map((p) => (
                <div className="story-home" key={p.id}>
                  <img
                    alt="Illustrative home"
                    src={"/homes/" + p.id + ".jpg"}
                  />
                  <span>
                    {p.address}
                    <small>
                      {p.city} · {money(p.list_price)}
                    </small>
                  </span>
                  <b>{percent(rate(estimate(p), mode))}</b>
                </div>
              ))}
              <p>
                {finalists.length < 3
                  ? "Choose up to three finalists in Compare. "
                  : ""}
                Returns show {metric} at list price.
              </p>
            </>
          )}
        </div>
        <div className="story-foot">
          Synthetic listings · Illustrative photos · Estimates only
        </div>
      </div>
      <div className="story-controls">
        <button
          className="circle"
          aria-label="Previous story"
          disabled={step === 0}
          onClick={() => go(step - 1)}
        >
          <ArrowLeft />
        </button>
        <button className="link" onClick={() => download(lines)}>
          <Download size={16} />
          Save recap
        </button>
        <button className="primary" onClick={() => go((step + 1) % 4)}>
          {step === 3 ? (
            <>
              Replay
              <RotateCcw />
            </>
          ) : (
            <>
              Next
              <ArrowRight />
            </>
          )}
        </button>
      </div>
    </Modal>
  );
}
