import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownWideNarrow,
  ArrowRight,
  Check,
  CircleHelp,
  Columns3,
  ChartPie,
  Sparkles,
  Compass,
  Hammer,
  Heart,
  History,
  House,
  KeyRound,
  LayoutGrid,
  Layers,
  MapPin,
  Map as MapIcon,
  BookOpen,
  Search,
  SlidersHorizontal,
  Wallet,
  X,
} from "lucide-react";
import { useWorkspace } from "./workspace";
import { Analysis, Assumptions, Card, Deck, Modal, Select } from "./components";
import { Compare } from "./Compare";
import {
  defaults,
  decide,
  money,
  ranked,
  type Listing,
  type Prefs,
  type Sort,
} from "./model";
import { ProfileEditor, ProfileBar } from "./ProfileEditor";
import { preferredMode, recommendations, signals, stealDeals } from "./profile";
import "./style.css";
import "./profile.css";
import type { Objective } from "./planning";
import { Portfolio } from "./Portfolio";
import { Wrapped } from "./Wrapped";
import "./planning.css";
import { DecisionJournal } from "./Journal";
import { MarketMap } from "./Markets";
import "./review.css";
import "./quality.css";
import { ReviewQueue } from "./EstimatePanel";

const tabs = [
  ["Discover", Compass],
  ["Shortlist", Heart],
  ["Compare", Columns3],
  ["Portfolio", ChartPie],
] as const;
type Tab = (typeof tabs)[number][0];
const unique = (arr: string[]) =>
  [...new Set(arr)].sort().map((s) => [s, s] as [string, string]);
function App() {
  const { workspace, update, saving, error } = useWorkspace();
  const [tab, setTab] = useState<Tab>("Discover");
  const [journal, setJournal] = useState<Listing | "index">();
  const [view, setView] = useState<"Grid" | "Swipe" | "Map">(
    window.matchMedia("(max-width: 620px)").matches ? "Swipe" : "Grid",
  );
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<
    "quality" | "filters" | "help" | "passed" | "search" | "profile" | "wrapped"
  >();
  const [portfolioGoal, setPortfolioGoal] = useState<Objective>();
  const [selected, inspect] = useState<Listing>();
  const [explain, setExplain] = useState(false);
  const explainMatch = (r: Listing) => {
    setExplain(true);
    inspect(r);
  };
  const [undo, setUndo] = useState<Prefs>();
  const [notice, notify] = useState("");
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => notify(""), 2350);
      return () => clearTimeout(t);
    }
  }, [notice]);
  if (error)
    return (
      <section className="empty" role="alert">
        <h2>{error}</h2>
        <button onClick={() => window.location.reload()}>Reload</button>
      </section>
    );
  if (!workspace)
    return <section className="empty">Loading properties…</section>;
  const { data, prefs: p } = workspace;
  const patch = (values: Partial<Prefs>) => {
    setUndo(undefined);
    update({ ...p, ...values });
  };
  const reset = () => {
    setSearch("");
    patch({
      ...defaults,
      journal: p.journal,
      portfolio: p.portfolio,
      profile: p.profile,
      personalized: p.personalized,
      sort: p.personalized ? "match" : "return",
      strategy: p.strategy,
      passed: p.passed,
      saved: p.saved,
      finalists: p.finalists,
    });
  };
  const byId = (id: string) => data.find((r) => r.id === id)!;
  const saved = p.saved.map(byId);
  const discover = tab === "Discover",
    flip = p.strategy === "Flip";
  const matches = recommendations(data, p);
  const deals = stealDeals(data, p.strategy, p.profile);
  const history = signals(data, p);
  const results = discover ? ranked(data, p, search, matches) : saved;
  const deck = results.filter((r) => !p.saved.includes(r.id));
  const swiping = discover && view === "Swipe";
  const count = swiping ? deck.length : results.length;
  const extra = Number(!!p.beds) + Number(!!p.kind) + Number(p.pending);
  const filtered = !!(p.city || p.budget || extra || search);
  const go = (t: Tab) => {
    setTab(t);
    setUndo(undefined);
    window.scrollTo(0, 0);
  };
  function choose(r: Listing, action: "save" | "pass" | "remove") {
    setUndo(p);
    update(decide(p, r.id, action));
    notify(
      action === "pass"
        ? "Passed " + r.address
        : action === "save"
          ? "Saved " + r.address
          : "Removed " + r.address,
    );
  }
  function restore() {
    if (undo) {
      update(undo);
      setUndo(undefined);
      notify("");
    }
  }
  function cardProps(r: Listing) {
    const active = p.saved.includes(r.id);
    return {
      p: r,
      saved: active,
      match: matches.get(r.id),
      steal: deals.get(r.id),
      explain: () => explainMatch(r),
      strategy: p.strategy,
      open: () => inspect(r),
      toggle: () => choose(r, active ? "remove" : "save"),
    };
  }
  const find = (
    <label className="find">
      <Search size={18} />
      <input
        type="search"
        placeholder="Search city, address, ZIP"
        aria-label="Search listings"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setUndo(undefined);
          if (!discover) go("Discover");
        }}
      />
    </label>
  );
  const strategy = (
    <div className="segment strategies">
      {(["Flip", "Rent"] as const).map((s) => (
        <button
          key={s}
          aria-pressed={p.strategy === s}
          onClick={() => patch({ strategy: s })}
        >
          {s === "Flip" ? <Hammer /> : <KeyRound />}
          {s}
        </button>
      ))}
    </div>
  );
  return (
    <div
      onErrorCapture={(e) => {
        const el = e.target;
        if (
          el instanceof HTMLImageElement &&
          el.getAttribute("src")?.startsWith("/homes/")
        ) {
          el.src = "/fallback.svg";
          el.alt = "Photo unavailable";
        }
      }}
    >
      <header>
        <div className="wrap bar">
          <button
            className="brand"
            aria-label="Fliply home"
            onClick={() => go("Discover")}
          >
            <img alt="" src="/mark.svg" />
            Fliply
          </button>
          <nav>
            {tabs.map(([name, Icon]) => (
              <button
                key={name}
                onClick={() => go(name)}
                aria-current={name === tab ? "page" : undefined}
              >
                <Icon />
                {name}
                {name === "Shortlist" && saved.length > 0 && (
                  <span className="counter">{saved.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="tools">
            {find}
            <button
              className="circle"
              title="Decision journal"
              aria-label="Decision journal"
              onClick={() => setJournal("index")}
            >
              <BookOpen />
            </button>
            <button
              className="circle small-search"
              aria-label="Search"
              onClick={() => setModal("search")}
            >
              <Search />
            </button>
            <button
              className="circle"
              title="Passed properties"
              aria-label="Passed properties"
              onClick={() => setModal("passed")}
            >
              <History />
            </button>
            <button
              className="circle"
              title="How Fliply works"
              aria-label="How Fliply works"
              onClick={() => setModal("help")}
            >
              <CircleHelp />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="line title">
          <h1>
            {discover
              ? "Discover deals"
              : tab === "Shortlist"
                ? "Shortlist"
                : tab === "Portfolio"
                  ? "Portfolio"
                  : "Compare deals"}
          </h1>
          {discover ? (
            <div className="segment views">
              {(["Grid", "Swipe", "Map"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                >
                  {v === "Grid" ? (
                    <LayoutGrid />
                  ) : v === "Map" ? (
                    <MapIcon />
                  ) : (
                    <Layers />
                  )}
                  {v}
                </button>
              ))}
            </div>
          ) : tab === "Portfolio" ? (
            <button
              className="wrapped-button"
              onClick={() => setModal("wrapped")}
            >
              <Sparkles />
              Fliply Wrapped
            </button>
          ) : (
            strategy
          )}
        </div>
        {discover && (
          <ProfileBar
            profile={p.profile}
            personalized={p.personalized}
            edit={() => setModal("profile")}
            switchFeed={(on) =>
              patch({ personalized: on, sort: on ? "match" : "return" })
            }
          />
        )}
        {discover ? (
          <div className="filters">
            {strategy}
            <span className="divider" />
            <Select
              icon={<MapPin />}
              label="Market"
              value={p.city}
              choices={[
                ["", "All markets"],
                ...unique(data.map((r) => r.city)),
              ]}
              change={(city) => patch({ city })}
              cls={p.city ? "chosen" : ""}
            />
            <Select
              icon={<Wallet />}
              label="Max price"
              value={String(p.budget)}
              choices={[
                ["0", "Max price"],
                ...[
                  75000, 100000, 125000, 150000, 175000, 200000, 250000, 300000,
                  350000, 400000, 500000, 600000, 700000,
                ].map((n) => [String(n), money(n)] as [string, string]),
              ]}
              change={(v) => patch({ budget: Number(v) })}
              cls={p.budget ? "chosen" : ""}
            />
            <button
              className={extra ? "chosen" : ""}
              onClick={() => setModal("filters")}
            >
              <SlidersHorizontal />
              Filters {extra || ""}
            </button>
            <Select
              cls="sort"
              icon={<ArrowDownWideNarrow />}
              label="Sort listings"
              value={p.sort}
              choices={[
                ...(p.personalized
                  ? [["match", "Best match"] as [string, string]]
                  : []),
                ["return", flip ? "Highest ROI" : "Highest yield"],
                ["income", flip ? "Highest profit" : "Highest net rent"],
                ["price", "Lowest price"],
                ["newest", "Newest first"],
              ]}
              change={(v) => patch({ sort: v as Sort })}
            />
          </div>
        ) : null}
        {(tab === "Shortlist" || tab === "Compare") && (
          <button className="recap-banner" onClick={() => setModal("wrapped")}>
            <Sparkles />
            <span>
              Fliply Wrapped
              <small>
                {p.saved.length} saved · {p.passed.length} passed ·{" "}
                {p.finalists.length} finalists
              </small>
            </span>
            <ArrowRight />
          </button>
        )}
        {tab !== "Compare" && tab !== "Portfolio" && (
          <div className="line results">
            <div>
              {count} {count === 1 ? "property" : "properties"}
              {swiping ? " left" : discover ? "" : " saved"}
              {discover && workspace.review?.length > 0 && (
                <button
                  className="link review-link"
                  onClick={() => setModal("quality")}
                >
                  Needs review ({workspace.review.length})
                </button>
              )}
              {filtered && discover && (
                <button className="link" onClick={reset}>
                  Clear filters <X size={14} />
                </button>
              )}
            </div>
            {!discover && saved.length > 0 ? (
              <button className="link" onClick={() => go("Compare")}>
                Compare {saved.length > 3 ? "& narrow down" : ""}
                <ArrowRight size={16} />
              </button>
            ) : (
              <button className="link quiet" onClick={() => setModal("help")}>
                How {flip ? "ROI" : "yield"} works <CircleHelp size={15} />
              </button>
            )}
          </div>
        )}
        {tab === "Portfolio" ? (
          <Portfolio
            prefs={p}
            data={data}
            save={(portfolio) => {
              patch({ portfolio });
              notify(portfolio ? "Portfolio saved" : "Portfolio removed");
            }}
            open={(item, goal) => {
              setPortfolioGoal(goal);
              inspect(item);
            }}
          />
        ) : tab === "Compare" ? (
          <Compare
            saved={saved}
            picks={p.finalists.map(byId)}
            mode={p.strategy}
            profile={p.profile}
            matches={matches}
            setPicks={(finalists) => patch({ finalists })}
            open={inspect}
            discover={() => go("Discover")}
          />
        ) : count === 0 ? (
          <section className="empty">
            <House size={42} />
            <h2>
              {!discover
                ? "No saved properties yet"
                : p.personalized
                  ? "No more matches in this view"
                  : filtered
                    ? "No matching properties"
                    : "You’ve reviewed every deal"}
            </h2>
            <p>
              {!discover
                ? "Use the heart on any property to add it here."
                : p.personalized
                  ? "Edit your limits or explore without them. Your saved deals stay on the shortlist."
                  : filtered
                    ? "Try a different market or price limit."
                    : "Review your picks or revisit passed properties."}
            </p>
            <div className="actions">
              {p.personalized && discover && (
                <button onClick={() => setModal("profile")}>Edit limits</button>
              )}
              {filtered && discover ? (
                <button onClick={reset}>Clear filters</button>
              ) : (
                <button
                  className="primary"
                  onClick={() => go(discover ? "Shortlist" : "Discover")}
                >
                  {discover ? "See shortlist" : "Discover deals"}
                </button>
              )}
              {discover && p.passed.length > 0 && (
                <button onClick={() => setModal("passed")}>
                  Review passed
                </button>
              )}
            </div>
          </section>
        ) : discover && view === "Map" ? (
          <MarketMap
            rows={results}
            mode={p.strategy}
            profile={p.profile}
            saved={p.saved}
            open={inspect}
            toggle={(r) =>
              choose(r, p.saved.includes(r.id) ? "remove" : "save")
            }
          />
        ) : swiping ? (
          <Deck
            key={deck[0].id}
            p={deck[0]}
            match={matches.get(deck[0].id)}
            steal={deals.get(deck[0].id)}
            explain={() => explainMatch(deck[0])}
            strategy={p.strategy}
            open={() => inspect(deck[0])}
            undo={undo ? restore : undefined}
            act={(yes) => choose(deck[0], yes ? "save" : "pass")}
          />
        ) : (
          <div className="grid">
            {results.map((r) => (
              <Card key={r.id} {...cardProps(r)} />
            ))}
          </div>
        )}
        <footer>
          Synthetic listings · Illustrative photos · Estimates only
        </footer>
      </main>
      {modal === "wrapped" && (
        <Wrapped prefs={p} data={data} close={() => setModal(undefined)} />
      )}
      {modal === "profile" && (
        <ProfileEditor
          profile={p.profile}
          data={data}
          close={() => setModal(undefined)}
          save={(profile) => {
            patch({
              profile,
              personalized: !!profile,
              strategy: profile ? preferredMode(profile) : p.strategy,
              sort: profile ? "match" : "return",
            });
            setModal(undefined);
            notify(profile ? "Investor profile saved" : "Profile removed");
          }}
        />
      )}
      {selected && (
        <Analysis
          sample={data}
          openJournal={() => setJournal(selected)}
          hasEntry={!!p.journal[selected.id]}
          profile={p.profile}
          history={history}
          {...cardProps(selected)}
          portfolioGoal={portfolioGoal}
          showScore={explain}
          close={() => {
            inspect(undefined);
            setPortfolioGoal(undefined);
            setExplain(false);
          }}
        />
      )}
      {modal === "quality" && (
        <ReviewQueue
          items={workspace.review}
          close={() => setModal(undefined)}
        />
      )}
      {modal === "filters" && (
        <Modal title="Filters" close={() => setModal(undefined)}>
          <div className="filter-form">
            <span>Property type</span>
            <Select
              label="Property type"
              value={p.kind}
              choices={[
                ["", "All types"],
                ...unique(data.map((r) => r.property_type)),
              ]}
              change={(kind) => patch({ kind })}
            />
            <span>Minimum bedrooms</span>
            <div className="beds">
              {[0, 1, 2, 3, 4, 5, 6, 8].map((n) => (
                <button
                  key={n}
                  aria-pressed={p.beds === n}
                  onClick={() => patch({ beds: n })}
                >
                  {n ? n + "+" : "Any"}
                </button>
              ))}
            </div>
            <label>
              <input
                type="checkbox"
                checked={p.pending}
                onChange={(e) => patch({ pending: e.target.checked })}
              />{" "}
              Include pending listings
            </label>
            <div className="line">
              <button className="link" onClick={reset}>
                Clear filters
              </button>
              <button className="primary" onClick={() => setModal(undefined)}>
                Show {count} {count === 1 ? "property" : "properties"}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {modal === "search" && (
        <Modal title="Search listings" close={() => setModal(undefined)}>
          {find}
          <button
            className="primary stretch"
            onClick={() => setModal(undefined)}
          >
            Show results
          </button>
        </Modal>
      )}
      {modal === "help" && (
        <Modal title="How Fliply works" close={() => setModal(undefined)}>
          <p>
            Choose Flip for resale or Rent for ongoing income. Personalize to
            rank by goal, risk and horizon. For you applies your total cost and
            repair limits. Explore ignores them. Both views keep any listing
            price and market filters. Tap a deal’s match to see its scoring
            rules.
          </p>
          <p>
            Use Map to compare cities. Open a property to stress-test the
            numbers or write a journal entry. Swipe right to save, left to pass.
            History lets you restore passed deals. Compare your first three
            saves or narrow a longer shortlist with head to head.
          </p>
          <p>
            Open a property to check three strengths, one caution and the Time
            Machine. See your Fliply Wrapped recap in Shortlist, or build a mix
            in Portfolio with a separate total budget.
          </p>
          <Assumptions />
          <p className="muted">
            All listings are synthetic. Photos are illustrative. A cookie
            connects this browser to your private shortlist. Clearing cookies
            will disconnect it.
          </p>
        </Modal>
      )}
      {modal === "passed" && (
        <Modal title="Passed properties" close={() => setModal(undefined)}>
          {p.passed.length ? (
            <>
              {p.passed.map(byId).map((r) => (
                <div className="line breakdown" key={r.id}>
                  {r.address}, {r.city}
                  <button
                    className="link"
                    onClick={() =>
                      patch({ passed: p.passed.filter((id) => id !== r.id) })
                    }
                  >
                    Restore
                  </button>
                </div>
              ))}
              <button
                className="primary stretch"
                onClick={() => {
                  patch({ passed: [] });
                  setModal(undefined);
                }}
              >
                Restore all
              </button>
            </>
          ) : (
            <p>When you pass on a deal in Swipe, you can bring it back here.</p>
          )}
        </Modal>
      )}
      {journal && (
        <DecisionJournal
          start={journal === "index" ? undefined : journal}
          journal={p.journal}
          data={data}
          save={(entries) => {
            patch({ journal: entries });
            notify("Journal updated");
          }}
          close={() => setJournal(undefined)}
        />
      )}
      {(notice || saving) && (
        <div
          className={swiping && count ? "toast floating" : "toast"}
          role="status"
        >
          <Check size={18} />
          {saving ? "Saving…" : notice}
          {undo && !saving && (!swiping || !count) && (
            <button className="link" onClick={restore}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
