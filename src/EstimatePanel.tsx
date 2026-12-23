import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Modal } from "./components";
import { money, percent, type Listing } from "./investment";
import {
  evaluate,
  fields,
  labels,
  validAmount,
  type Field,
  type Candidate,
  type ReviewItem,
} from "./quality";

export function Estimates({
  original,
  apply,
  modified = false,
  active,
}: {
  original: Candidate;
  apply?: (p: Listing) => void;
  modified?: boolean;
  active?: Listing;
}) {
  const [changes, edit] = useState<Partial<Record<Field, string>>>({});
  const row = { ...original };
  for (const key of fields) {
    const value = changes[key];
    if (value !== undefined) row[key] = value === "" ? null : Number(value);
  }
  const preview = { ...row };
  for (const k of fields)
    if (
      changes[k] !== undefined &&
      (!Number.isInteger(row[k]) || Number(row[k]) > 10000000)
    )
      preview[k] = null;
  const { issues, roi, yieldRate } = evaluate(preview);
  const invalid = fields.some(
    (k) =>
      changes[k] !== undefined &&
      (!validAmount(row[k], k === "repair_estimate") ||
        !Number.isInteger(row[k]) ||
        Number(row[k]) > 10000000),
  );
  const changed = fields.some((k) => row[k] !== original[k]);
  const pending = active && fields.some((k) => row[k] !== active[k]);
  const rate = (r: number | null) => (r === null ? "Unavailable" : percent(r));
  return (
    <details className="quality" open={!apply || undefined}>
      <summary>
        <ShieldCheck size={17} />
        {!apply
          ? "Check estimates"
          : modified
            ? "Using your estimates"
            : "Data quality & estimates"}
      </summary>
      <p className="muted">
        {original.source} · Synthetic · {original.id}
      </p>
      <p>
        {apply
          ? "Enter whole dollars, then apply to this analysis only. Closing restores the source figures."
          : "Try a whole-dollar estimate. Edits reset when you switch listings or close."}
      </p>
      {fields.map((k) => (
        <label key={k}>
          <span>
            {labels[k]}
            <small>
              {row[k] !== original[k] ? "Yours · was " : "Source · "}
              {original[k] == null ? "Missing" : money(original[k])}
            </small>
          </span>
          <input
            type="number"
            inputMode="numeric"
            aria-label={labels[k] + " estimate"}
            min={k === "repair_estimate" ? 0 : 1}
            max={10000000}
            step="1"
            value={changes[k] ?? original[k] ?? ""}
            placeholder="Missing"
            onChange={(e) => edit({ ...changes, [k]: e.target.value })}
          />
        </label>
      ))}
      {invalid && (
        <p className="warning">
          Enter whole dollars up to $10,000,000. Only repairs can be zero.
        </p>
      )}
      <div aria-live="polite">
        {invalid ? null : issues.length ? (
          issues.map((x) => (
            <p className="warning" key={x}>
              {x}
            </p>
          ))
        ) : (
          <p className="good">
            Checks passed · Verify estimates independently.
          </p>
        )}
        <b>
          {pending
            ? "Preview"
            : changed
              ? "Your estimates"
              : "Source estimates"}{" "}
          · Before stress
        </b>
        <div className="line">
          <span>Flip ROI</span>
          <strong>{rate(roi)}</strong>
        </div>
        <div className="line">
          <span>Net rental yield</span>
          <strong>{rate(yieldRate)}</strong>
        </div>
      </div>
      <div className="line quality-buttons">
        <button
          onClick={() => {
            edit({});
            apply?.(original as Listing);
          }}
        >
          Reset estimates
        </button>
        {apply && (
          <button
            className="primary"
            disabled={invalid || !pending}
            onClick={() => apply((changed ? row : original) as Listing)}
          >
            Apply estimates
          </button>
        )}
      </div>
    </details>
  );
}

export function ReviewQueue({
  items,
  close,
}: {
  items: ReviewItem[];
  close: () => void;
}) {
  const [index, select] = useState(0);
  const { row, duplicate } = items[index];
  return (
    <Modal title="Needs review" close={close}>
      <p className="muted">
        Flagged examples stay outside rankings and portfolios. Fill gaps to
        preview returns.
      </p>
      <select
        aria-label="Review listing"
        className="review-select"
        value={index}
        onChange={(e) => select(Number(e.target.value))}
      >
        {items.map(({ row: r, duplicate: d }, i) => (
          <option value={i} key={i}>
            {r.id} ·{" "}
            {d ? "Possible duplicate" : evaluate(r).issues[0].split(".")[0]}
          </option>
        ))}
      </select>
      <h3>{row.address}</h3>
      <p>
        {row.city}, {row.state} · {money(row.list_price)} asking
      </p>
      {duplicate ? (
        <p className="warning">
          Possible duplicate of {duplicate}. Verify the address and unit before
          counting this property again.
        </p>
      ) : (
        <Estimates key={index} original={row} />
      )}
    </Modal>
  );
}
