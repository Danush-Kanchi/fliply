import { useState, useRef, type PointerEvent } from "react";
import {
  ArrowLeft,
  Heart,
  Minus,
  Plus,
  Scan,
  ChevronRight,
} from "lucide-react";
import locations from "./data/markets.json";
import {
  estimate,
  money,
  percent,
  rate,
  type Listing,
  type Strategy,
} from "./investment";
import { marketStats } from "./review";
import { initial, type Investor } from "./profile";

const initialView = { zoom: 1, x: 0, y: 0 };
function clamp(n: number, z: number) {
  return Math.min(0, Math.max(1 - z, n));
}
export function MarketMap({
  rows,
  mode,
  profile,
  saved,
  open,
  toggle,
}: {
  rows: Listing[];
  mode: Strategy;
  profile: Investor | null;
  saved: string[];
  open: (p: Listing) => void;
  toggle: (p: Listing) => void;
}) {
  const [city, select] = useState("");
  const [view, setView] = useState(initialView);
  const drag = useRef<{
    x: number;
    y: number;
    view: typeof initialView;
  } | null>(null);
  const groups = marketStats(rows, mode);
  const active =
    groups.find((g) => g.city === city) ??
    (groups.length === 1 ? groups[0] : undefined);
  const target =
    (mode === "Flip"
      ? (profile ?? initial).flipTarget
      : (profile ?? initial).rentTarget) / 100;
  const metric = mode === "Flip" ? "flip ROI" : "net yield";
  function zoom(delta: number) {
    const z = Math.max(1, Math.min(3, view.zoom + delta));
    const scale = z / view.zoom;
    setView({
      zoom: z,
      x: clamp(0.5 + scale * (view.x - 0.5), z),
      y: clamp(0.5 + scale * (view.y - 0.5), z),
    });
  }
  function start(e: PointerEvent<HTMLDivElement>) {
    if (
      !e.isPrimary ||
      view.zoom === 1 ||
      (e.target as Element).closest("button")
    )
      return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, view };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || !drag.current) return;
    const { view: v, x, y } = drag.current;
    setView({
      ...v,
      x: clamp(v.x + (e.clientX - x) / e.currentTarget.clientWidth, v.zoom),
      y: clamp(v.y + (e.clientY - y) / e.currentTarget.clientHeight, v.zoom),
    });
  }
  const list = useRef<HTMLElement>(null);
  function showCity(name: string) {
    select(name);
    if (window.matchMedia("(max-width: 760px)").matches) {
      requestAnimationFrame(() =>
        list.current?.scrollIntoView({ block: "nearest" }),
      );
    }
  }
  function focus(name: string) {
    showCity(name);
    if (view.zoom !== 1) setView(initialView);
  }
  return (
    <section className="market-layout">
      <div className="map-panel">
        <div className="line map-header">
          <h2>Market map</h2>
          <div className="zoom">
            <button
              aria-label="Zoom out"
              disabled={view.zoom === 1}
              onClick={() => zoom(-0.5)}
            >
              <Minus />
            </button>
            <button
              aria-label="Reset map"
              onClick={() => {
                setView(initialView);
                select("");
              }}
            >
              <Scan />
            </button>
            <button
              aria-label="Zoom in"
              disabled={view.zoom === 3}
              onClick={() => zoom(0.5)}
            >
              <Plus />
            </button>
          </div>
        </div>
        <div
          className={"map-surface" + (view.zoom > 1 ? " magnified" : "")}
          onPointerDown={start}
          onPointerMove={move}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={() => (drag.current = null)}
        >
          <div
            className="map-layer"
            style={{
              width: view.zoom * 100 + "%",
              height: view.zoom * 100 + "%",
              left: view.x * 100 + "%",
              top: view.y * 100 + "%",
            }}
          />
          {groups.map((g) => {
            const coords = locations[g.city as keyof typeof locations];
            if (!coords) return null;
            const x = view.x + (view.zoom * coords[0]) / 780,
              y = view.y + (view.zoom * coords[1]) / 620;
            if (x < 0 || x > 1 || y < 0 || y > 1) return null;
            const down =
              ([
                "Dallas",
                "Houston",
                "Atlanta",
                "St. Louis",
                "Memphis",
              ].includes(g.city) &&
                y < 0.84) ||
              y < 0.16;
            const tone =
              g.median >= target
                ? "meets"
                : g.median < 0
                  ? "negative"
                  : "below";
            return (
              <div key={g.city}>
                <i
                  className={"map-point " + tone}
                  style={{ left: x * 100 + "%", top: y * 100 + "%" }}
                />
                <button
                  aria-label={"Show " + g.city + " listings"}
                  aria-pressed={active?.city === g.city}
                  className={"market-pin " + tone + (down ? " below-pin" : "")}
                  style={{
                    left: "clamp(48px," + x * 100 + "%,100% - 48px)",
                    top: y * 100 + "%",
                  }}
                  onClick={() => showCity(g.city)}
                >
                  {g.city}
                  <b>{percent(g.median)}</b>
                </button>
              </div>
            );
          })}
        </div>
        <div className="map-key">
          <b>Median {metric}</b>
          <span className="meets">Meets {percent(target)}</span>
          <span className="below">Below target</span>
          <span className="negative">Negative</span>
        </div>
        <p className="muted">
          Pins mark approximate city centers. Medians reflect current filters.
          Map data from Natural Earth.
        </p>
      </div>
      <aside className="market-list" ref={list}>
        {active ? (
          <>
            <div className="line">
              <h2>{active.city}</h2>
              {groups.length > 1 && (
                <button className="link" onClick={() => select("")}>
                  <ArrowLeft />
                  All cities
                </button>
              )}
            </div>
            <p className="muted">
              {active.items.length}{" "}
              {active.items.length === 1 ? "listing" : "listings"} ·{" "}
              {percent(active.median)} median {metric}
            </p>
            {active.items.map((p) => (
              <div className="market-home" key={p.id}>
                <button
                  onClick={() => open(p)}
                  aria-label={"Analyze " + p.address}
                >
                  <img alt="" src={"/homes/" + p.id + ".jpg"} />
                  <span>
                    {p.address}
                    <small>
                      {money(p.list_price)} · {percent(rate(estimate(p), mode))}{" "}
                      {mode === "Flip" ? "ROI" : "yield"}
                      {p.status === "Pending" ? " · Pending" : ""}
                    </small>
                  </span>
                </button>
                <button
                  className="circle"
                  aria-pressed={saved.includes(p.id)}
                  aria-label={
                    (saved.includes(p.id) ? "Unsave " : "Save ") + p.address
                  }
                  onClick={() => toggle(p)}
                >
                  <Heart
                    fill={saved.includes(p.id) ? "currentColor" : "none"}
                  />
                </button>
              </div>
            ))}
          </>
        ) : (
          <>
            <h2>Compare markets</h2>
            <p className="muted">
              Select a city to see listings. Sorted by median {metric}.
            </p>
            {groups.map((g) => (
              <button
                className="market-row"
                key={g.city}
                onClick={() => focus(g.city)}
              >
                <span>
                  {g.city}
                  <small>
                    {g.items.length}{" "}
                    {g.items.length === 1 ? "listing" : "listings"} · from{" "}
                    {money(g.min)}
                  </small>
                </span>
                <strong>{percent(g.median)}</strong>
                <ChevronRight size={16} />
              </button>
            ))}
          </>
        )}
      </aside>
    </section>
  );
}
