import { useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  NotebookPen,
  Trash2,
} from "lucide-react";
import { Modal } from "./components";
import { money, type Listing } from "./investment";
import {
  checklist,
  emptyEntry,
  hasContent,
  type Entry,
  type Journal,
} from "./review";

export function DecisionJournal({
  data,
  journal,
  start,
  save,
  close,
}: {
  data: Listing[];
  journal: Journal;
  start?: Listing;
  save: (v: Journal) => void;
  close: () => void;
}) {
  const [listing, setListing] = useState(start);
  const [draft, setDraft] = useState<Entry>(
    start ? (journal[start.id] ?? emptyEntry) : emptyEntry,
  );
  const [confirm, setConfirm] = useState<"exit" | "remove" | "back">();
  const entries = data
    .filter((p) => journal[p.id])
    .sort((a, b) => journal[b.id].updated - journal[a.id].updated);
  const original = listing ? journal[listing.id] : undefined;
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(original ?? emptyEntry);
  function exit(back = false) {
    if (dirty) {
      setConfirm(back ? "back" : "exit");
      return;
    }
    if (back) setListing(undefined);
    else close();
  }
  function pick(p: Listing) {
    setDraft(journal[p.id] ?? emptyEntry);
    setListing(p);
    setConfirm(undefined);
  }
  function commit(remove = false) {
    if (!listing) return;
    const next = { ...journal };
    if (remove) delete next[listing.id];
    else next[listing.id] = { ...draft, updated: Date.now() };
    save(next);
    close();
  }
  function field(
    key: "notes" | "questions" | "passed",
    title: string,
    placeholder: string,
    max: number,
  ) {
    return (
      <label>
        {title}
        <textarea
          value={draft[key]}
          maxLength={max}
          placeholder={placeholder}
          rows={key === "notes" ? 3 : 2}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <Modal title="Decision journal" close={() => exit()}>
      {!listing ? (
        <div className="journal-list">
          <p className="muted">
            Keep your reasoning even after passing on a deal or removing it from
            your shortlist. Entries stay in this browser’s workspace.
          </p>
          <select
            value=""
            aria-label="Choose a property"
            onChange={(e) => pick(data.find((p) => p.id === e.target.value)!)}
          >
            <option disabled value="">
              Choose a property…
            </option>
            {[...data]
              .sort((a, b) => a.city.localeCompare(b.city))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.city} · {p.address}
                </option>
              ))}
          </select>
          {!entries.length && (
            <div className="journal-empty">
              <NotebookPen size={32} />
              <h3>No entries yet</h3>
              <p>
                Open a listing and select Journal to record your first decision.
              </p>
            </div>
          )}
          {entries.map((p) => {
            const entry = journal[p.id];
            return (
              <button key={p.id} onClick={() => pick(p)}>
                <img alt="" src={"/homes/" + p.id + ".jpg"} />
                <span>
                  {p.address} · {p.city}
                  <small>
                    {entry.notes ||
                      entry.passed ||
                      entry.questions ||
                      "Inspection checklist"}
                  </small>
                  <small>
                    {entry.offer ? money(entry.offer) + " target · " : ""}
                    {entry.checks.length}/{checklist.length} checks ·{" "}
                    {new Date(entry.updated).toLocaleDateString("en-US")}
                  </small>
                </span>
                <ChevronRight />
              </button>
            );
          })}
        </div>
      ) : confirm ? (
        <section className="confirm-entry">
          <h3>
            {confirm === "remove"
              ? "Delete this entry?"
              : "Discard unsaved changes?"}
          </h3>
          <p>
            {listing.address}, {listing.city}
          </p>
          <div className="line">
            <button onClick={() => setConfirm(undefined)}>Keep editing</button>
            <button
              className="danger"
              onClick={() => {
                if (confirm === "remove") commit(true);
                else if (confirm === "back") {
                  setListing(undefined);
                  setConfirm(undefined);
                } else close();
              }}
            >
              {confirm === "remove" ? "Delete entry" : "Discard changes"}
            </button>
          </div>
        </section>
      ) : (
        <form
          className="journal-form"
          onSubmit={(e) => {
            e.preventDefault();
            commit();
          }}
        >
          {!start && (
            <button className="link" type="button" onClick={() => exit(true)}>
              <ArrowLeft />
              All entries
            </button>
          )}
          <div className="journal-property">
            <img alt="" src={"/homes/" + listing.id + ".jpg"} />
            <div>
              <h3>{listing.address}</h3>
              <small>
                {listing.city}, {listing.state} · {money(listing.list_price)}
              </small>
            </div>
          </div>
          {field(
            "notes",
            "Decision notes",
            "What makes this property worth a closer look?",
            600,
          )}
          <label>
            Target offer ($)
            <input
              type="number"
              min={1}
              max={10000000}
              step={1}
              inputMode="numeric"
              value={draft.offer ?? ""}
              placeholder="Optional"
              onChange={(e) =>
                setDraft({
                  ...draft,
                  offer: e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
          </label>
          {field(
            "questions",
            "Questions for the agent",
            "What do you need to verify?",
            300,
          )}
          <fieldset>
            <legend>
              Inspection checklist · {draft.checks.length}/{checklist.length}
            </legend>
            {checklist.map((label, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={draft.checks.includes(i)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      checks: e.target.checked
                        ? [...draft.checks, i]
                        : draft.checks.filter((n) => n !== i),
                    })
                  }
                />
                {label}
              </label>
            ))}
          </fieldset>
          {field("passed", "Reasons to pass", "Any deal breakers?", 200)}
          <small>
            Notes don’t affect rankings or save and pass decisions. Avoid
            personal information.
          </small>
          <div className="line sticky">
            {original ? (
              <button
                type="button"
                aria-label="Delete journal entry"
                className="circle danger"
                onClick={() => setConfirm("remove")}
              >
                <Trash2 />
              </button>
            ) : null}
            <button
              className="primary stretch"
              disabled={!dirty || !hasContent(draft)}
            >
              <Check />
              Save entry
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
