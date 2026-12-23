import { useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import {
  type Listing,
  type Strategy,
  estimate,
  money,
  percent,
} from "./investment";
import { highlights, project, scenarios, type Scenario } from "./planning";
import type { Investor } from "./profile";

export function Brief({
  p,
  mode,
  profile,
  sample,
}: {
  sample: Listing[];
  p: Listing;
  mode: Strategy;
  profile: Investor | null;
}) {
  const { strengths, caution } = highlights(p, mode, profile, sample);
  return (
    <section className="brief">
      <div className="line">
        <h3>Three strengths</h3>
        <small>Base estimates</small>
      </div>
      <ul>
        {strengths.map((text) => (
          <li key={text}>
            <Check size={16} />
            {text}
          </li>
        ))}
      </ul>
      <div className="caution">
        <TriangleAlert size={17} />
        <div>
          <b>One thing to check</b>
          {caution}
        </div>
      </div>
      <small>
        This review uses the base estimates and a fixed test of 20% higher
        repairs and 10% lower resale or rent. The sliders below are independent.
      </small>
    </section>
  );
}

function Chart({ points }: { points: ReturnType<typeof project> }) {
  const years = points.length - 1;
  const values = points.flatMap((p) => [p.value, p.cumulative]);
  const high = Math.ceil(Math.max(...values) / 50000) * 50000;
  const x = (i: number) => 54 + (280 * i) / years;
  const y = (v: number) => 136 - (120 * v) / high;
  const ticks = years > 5 ? [0, 2, 4, 6, 8, 10] : points.map((p) => p.year);
  return (
    <div className="projection-chart">
      <div className="legend">
        <span>Home value</span>
        <span>Net rent collected</span>
      </div>
      <svg
        viewBox="0 0 350 163"
        role="img"
        aria-label={
          "Estimated home value and cumulative net rent over " +
          years +
          " years. Yearly numbers in the table below."
        }
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (high * i) / 4;
          return (
            <g key={i}>
              <text x="45" y={y(v) + 4} textAnchor="end">
                {v ? "$" + +(v / 1000).toFixed(1) + "k" : "$0"}
              </text>
              <line
                x1={54}
                x2={334}
                y1={y(v)}
                y2={y(v)}
                stroke="#d6e5de"
                strokeDasharray={i ? "3 3" : ""}
              />
            </g>
          );
        })}
        {ticks.map((i) => (
          <text key={i} x={x(i)} y={154} textAnchor="middle">
            {i ? "Yr " + i : "Start"}
          </text>
        ))}
        {(["value", "cumulative"] as const).map((key, i) => {
          const color = i ? "#8557c1" : "#007953";
          return (
            <g key={key} stroke={color}>
              <polyline
                fill="none"
                strokeWidth={3}
                strokeLinejoin="round"
                points={points.map((p, j) => x(j) + "," + y(p[key])).join(" ")}
              />
              {points.map((p, j) => (
                <circle
                  key={j}
                  cx={x(j)}
                  cy={y(p[key])}
                  r={j === years ? 4 : 2.7}
                  strokeWidth={2}
                  fill="white"
                >
                  <title>
                    Year {j} · {money(p[key])}
                  </title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function TimeMachine({
  p,
  profile,
}: {
  p: Listing;
  profile: Investor | null;
}) {
  const [years, setYears] = useState(
    profile?.horizon === "Over 5 years"
      ? 10
      : profile?.horizon === "Under 1 year"
        ? 1
        : 5,
  );
  const [inputs, change] = useState(scenarios.Base);
  const points = project(p, years, inputs);
  const end = points.at(-1)!;
  const slider = (
    key: keyof Scenario,
    label: string,
    min: number,
    max: number,
  ) => (
    <label className="slider">
      <span className="line">
        {label}
        <b>{inputs[key]}%</b>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step="0.5"
        value={inputs[key]}
        onChange={(e) => change({ ...inputs, [key]: Number(e.target.value) })}
      />
    </label>
  );
  const row = (label: string, value: string) => (
    <div className="line breakdown">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
  return (
    <section className="machine">
      <h3>What if you held and rented?</h3>
      <p className="muted">
        Start at the estimated after-repair value. Collect rent, then sell at
        the end of the hold. This scenario uses its own assumptions.
      </p>
      <div className="years">
        {[1, 3, 5, 10].map((n) => (
          <button
            key={n}
            aria-pressed={n === years}
            onClick={() => setYears(n)}
          >
            {n} {n === 1 ? "year" : "years"}
          </button>
        ))}
      </div>
      <div className="projection">
        <div className="line">
          <div>
            <small>Year {years} value</small>
            <b>{money(end.value)}</b>
          </div>
          <div>
            <small>Net rent to date</small>
            <b>{money(end.cumulative)}</b>
          </div>
        </div>
        <Chart points={points} />
        <div className="line projected-gain">
          <span>
            Gain after sale <strong>{money(end.gain)}</strong>
          </span>
          <div>
            <b>{percent(end.roi)}</b>
            <small>Total ROI</small>
          </div>
        </div>
      </div>
      <div className="segment stretch">
        {Object.entries(scenarios).map(([name, s]) => (
          <button
            key={name}
            onClick={() => change(s)}
            aria-pressed={Object.keys(s).every(
              (k) => s[k as keyof Scenario] === inputs[k as keyof Scenario],
            )}
          >
            {name}
          </button>
        ))}
      </div>
      {slider("appreciation", "Annual home value change", -10, 10)}
      {slider("growth", "Annual rent growth", -5, 10)}
      {slider("vacancy", "Vacancy allowance", 0, 30)}
      <details>
        <summary>Year by year</summary>
        <table>
          <thead>
            <tr>
              <th>Year</th>
              <th>Value</th>
              <th>Net rent</th>
              <th>Gain if sold</th>
            </tr>
          </thead>
          <tbody>
            {points.slice(1).map((n) => (
              <tr key={n.year}>
                <td>{n.year}</td>
                <td>{money(n.value)}</td>
                <td>{money(n.net)}</td>
                <td>{money(n.gain)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <h3>Exit math</h3>
      {row("Sale after 8% selling costs", money(end.proceeds))}
      {row("Plus total net rent", money(end.cumulative))}
      {row("Less total investment", money(estimate(p).cost))}
      {row("Cumulative gain", money(end.gain))}
      <p className="muted">
        Illustration only. Growth compounds yearly. Year one starts at the
        listed rent. We deduct 30% of gross rent for operations plus the vacancy
        allowance. No financing, income tax, renovation delays, reinvestment or
        inflation adjustment. ROI covers the entire hold.
      </p>
    </section>
  );
}
