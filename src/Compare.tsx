import { Scenarios } from "./Scenarios";
import { useState } from "react";
import {
  ChartNoAxesCombined,
  Swords,
  Plus,
  X,
  ArrowUpRight,
  Check,
} from "lucide-react";
import {
  estimate,
  money,
  percent,
  rate,
  type Listing,
  type Strategy,
} from "./model";
import { stressCase, type Investor, type Match } from "./profile";
import { Photo, Modal } from "./components";

function scores(p: Listing, mode: Strategy, match?: Match) {
  const e = estimate(p),
    flip = mode === "Flip";
  return [
    [flip ? "Flip ROI" : "Net yield", percent(rate(e, mode))],
    ...(match
      ? [
          [
            "Profile fit",
            match.eligible ? Math.round(match.score) + "%" : "Over limit",
          ],
        ]
      : []),
    ["Price", money(p.list_price)],
    ["Repairs", money(e.repair)],
    ["Total cost", money(e.cost)],
    [flip ? "After repair" : "Rent / mo", money(flip ? e.sale : e.rent)],
    [flip ? "Profit" : "Net / yr", money(flip ? e.profit : e.net)],
    ["Stress test¹", percent(rate(estimate(p, stressCase), mode))],
  ];
}
function Table({
  picks,
  mode,
  matches,
  open,
  remove,
}: {
  picks: Listing[];
  mode: Strategy;
  matches: Map<string, Match>;
  open?: (p: Listing) => void;
  remove?: (p: Listing) => void;
}) {
  const rows = picks.map((p) => scores(p, mode, matches.get(p.id)));
  return (
    <>
      <div
        className="compare"
        style={{
          gridTemplateColumns:
            "minmax(72px, 0.7fr) repeat(" + picks.length + ", minmax(0, 1fr))",
        }}
      >
        <span />
        {picks.map((p) => (
          <div className="candidate" key={p.id}>
            <Photo p={p} />
            {remove && (
              <button
                className="circle"
                onClick={() => remove(p)}
                aria-label={"Remove finalist " + p.address}
              >
                <X size={16} />
              </button>
            )}
            {open ? (
              <button className="link" onClick={() => open(p)}>
                {p.address} <ArrowUpRight size={14} />
              </button>
            ) : (
              <strong>{p.address}</strong>
            )}
            <small>{p.city}</small>
          </div>
        ))}
        {rows[0].map(([label], i) => (
          <div className="compare-row" key={label}>
            <span>{label}</span>
            {rows.map((r, j) => (
              <b key={j}>{r[i][1]}</b>
            ))}
          </div>
        ))}
      </div>
      <p className="muted">
        ¹ Return if repairs run 20% over budget and{" "}
        {mode === "Flip" ? "resale value" : "rent"} drops 10%.
      </p>
    </>
  );
}
function Battle({
  saved,
  mode,
  matches,
  finish,
  close,
}: {
  saved: Listing[];
  mode: Strategy;
  matches: Map<string, Match>;
  finish: (p: Listing[]) => void;
  close: () => void;
}) {
  const [pool, setPool] = useState(saved);
  const [a, b, ...rest] = pool;
  function choose(p: Listing) {
    const next = [...rest, p];
    if (next.length === 3) finish(next);
    else setPool(next);
  }
  return (
    <Modal title="Head to head" close={close} wide>
      <p>
        Pick one to keep. {pool.length - 3}{" "}
        {pool.length === 4 ? "round" : "rounds"} left until your final three.
        All properties stay saved.
      </p>
      <Table picks={[a, b]} mode={mode} matches={matches} />
      <div className="line battle">
        {[a, b].map((p) => (
          <button key={p.id} onClick={() => choose(p)} className="primary">
            <Check size={16} />
            Keep {p.address}
          </button>
        ))}
      </div>
    </Modal>
  );
}
export function Compare({
  saved,
  profile,
  picks,
  mode,
  matches,
  setPicks,
  open,
  discover,
}: {
  saved: Listing[];
  profile: Investor | null;
  picks: Listing[];
  mode: Strategy;
  matches: Map<string, Match>;
  setPicks: (ids: string[]) => void;
  open: (p: Listing) => void;
  discover: () => void;
}) {
  const [simulate, show] = useState(false);
  const [previous, remember] = useState<string[]>();
  const [battle, setBattle] = useState(false);
  const others = saved.filter((p) => !picks.includes(p));
  return (
    <div className="comparison">
      <div className="line">
        <div>
          <h2>Your final three · {picks.length}/3</h2>
          <p className="muted">
            Your first three saves start here. Swap them anytime without losing
            a saved deal.
          </p>
        </div>
        {saved.length > 3 && (
          <button className="primary" onClick={() => setBattle(true)}>
            <Swords />
            Head to head
          </button>
        )}
      </div>
      {saved.length > 0 && (
        <div className="scenario-launch">
          <button onClick={() => show(true)}>
            <ChartNoAxesCombined />
            What changed my top three?
          </button>
          {previous && (
            <button
              className="link"
              onClick={() => {
                setPicks(
                  previous.filter((id) => saved.some((p) => p.id === id)),
                );
                remember(undefined);
              }}
            >
              Undo scenario
            </button>
          )}
        </div>
      )}
      {simulate && (
        <Scenarios
          saved={saved}
          picks={picks}
          mode={mode}
          profile={profile}
          close={() => show(false)}
          apply={(ids) => {
            remember(picks.map((p) => p.id));
            setPicks(ids);
            show(false);
          }}
        />
      )}
      {picks.length > 0 && (
        <Table
          picks={picks}
          mode={mode}
          matches={matches}
          open={open}
          remove={(p) =>
            setPicks(picks.filter((x) => x !== p).map((x) => x.id))
          }
        />
      )}
      {others.length > 0 && (
        <>
          <h3>On your shortlist</h3>
          <p className="muted">
            {picks.length === 3
              ? "Remove a finalist above to open a spot, or play head to head."
              : "Tap a property to add it to the comparison."}
          </p>
          <div className="remaining">
            {others.map((p) => (
              <button
                key={p.id}
                disabled={picks.length === 3}
                onClick={() => {
                  remember(undefined);
                  setPicks([...picks.map((x) => x.id), p.id]);
                }}
              >
                <Plus size={16} />
                {p.address}
              </button>
            ))}
          </div>
        </>
      )}
      {picks.length < 3 && (
        <button className="link" onClick={discover}>
          Discover more properties <ArrowUpRight />
        </button>
      )}
      {battle && (
        <Battle
          saved={saved}
          mode={mode}
          matches={matches}
          close={() => setBattle(false)}
          finish={(winners) => {
            remember(undefined);
            setPicks(winners.map((p) => p.id));
            setBattle(false);
          }}
        />
      )}
    </div>
  );
}
