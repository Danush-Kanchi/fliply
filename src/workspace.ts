import type { ReviewItem } from "./quality";
import { useEffect, useRef, useState } from "react";
import type { Listing, Prefs } from "./model";

type Workspace = {
  review: ReviewItem[];
  data: Listing[];
  prefs: Prefs;
  revision: number;
};
export function useWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const current = useRef<Workspace | undefined>(undefined);
  const busy = useRef(false);
  useEffect(() => {
    fetch("/api/workspace")
      .then(async (res) => {
        if (!res.ok) throw Error();
        const body: Workspace = await res.json();
        current.current = body;
        setWorkspace(body);
      })
      .catch(() =>
        setError(
          "Couldn’t load your properties. Check your connection and try again.",
        ),
      );
  }, []);
  // Serialize writes. Coalesce rapid swipes while an earlier version is in flight.
  async function update(prefs: Prefs) {
    if (!current.current || error) return;
    current.current = { ...current.current, prefs };
    setWorkspace(current.current);
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      while (true) {
        const { revision, prefs: sent } = current.current;
        const body = JSON.stringify({ prefs: sent, revision });
        const res = await fetch("/api/workspace", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: new TextEncoder().encode(body).length < 64000,
        });
        if (res.status === 409) {
          setError(
            "Another tab changed your picks. Reload to see the latest saved version.",
          );
          break;
        }
        if (!res.ok) throw Error();
        // An edit can replace current.current while the response body is read.
        const ack = await res.json();
        current.current.revision = ack.revision;
        if (current.current.prefs === sent) break;
      }
    } catch {
      setError(
        "Changes weren’t saved. Check your connection and reload the saved version.",
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return { workspace, error, saving, update };
}
