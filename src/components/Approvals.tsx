"use client";
import { useEffect, useRef, useState } from "react";
import { Check, X, RotateCcw, Undo2 } from "lucide-react";
import { approvals } from "@/mocks";
import type { Approval } from "@/types";

const key = "jarvis.demo.decisions.v1";
type Decision = Exclude<Approval["state"], "Pending">;
type Changes = Partial<Record<string, Decision>>;
export default function Approvals() {
  const [changes, setChanges] = useState<Changes>({});
  const [filter, setFilter] = useState("All");
  const [confirmation, setConfirmation] = useState<{
    item: Approval;
    decision: Decision;
  } | null>(null);
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      const data = JSON.parse(sessionStorage.getItem(key) || "{}");
      const valid: Changes = {};
      for (const item of approvals) {
        if (
          item.state === "Pending" &&
          ["Approved", "Denied"].includes(data?.[item.id])
        )
          valid[item.id] = data[item.id];
      }
      const id = requestAnimationFrame(() => setChanges(valid));
      return () => cancelAnimationFrame(id);
    } catch {
      /* Storage is optional in a private tab. */
    }
  }, []);
  const items = approvals.map((a) => ({
    ...a,
    state: changes[a.id] ?? a.state,
  }));
  const rows = items.filter((a) => filter === "All" || a.state === filter);
  function save(next: Changes, message: string) {
    setChanges(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
      setMessage(message);
    } catch {
      setMessage(message + " Changes stay on this page only.");
    }
  }
  function ask(item: Approval, decision: Decision) {
    setConfirmation({ item, decision });
    dialog.current?.showModal();
  }
  return (
    <>
      <section className="pagehead">
        <div>
          <div className="eyebrow">Control / Decisions</div>
          <h1>Approval queue</h1>
          <p>
            Decisions affect this demo tab only. No requests leave your device.
          </p>
        </div>
        <span className="tag">
          {items.filter((x) => x.state === "Pending").length} pending
        </span>
      </section>
      <div className="filterline">
        <div className="segments">
          {["All", "Pending", "Approved", "Denied"].map((s) => (
            <button
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
              key={s}
            >
              {s}
            </button>
          ))}
        </div>
        {Object.keys(changes).length > 0 && (
          <button
            className="quiet"
            onClick={() => {
              save({}, "Demo restored.");
              setFilter("All");
            }}
          >
            <RotateCcw size={14} /> Reset demo
          </button>
        )}
      </div>
      <div role="status" className="decision-note">
        {message}
      </div>
      <div className="approvalgrid">
        {rows.map((a) => (
          <article className="panel pad" key={a.id}>
            <header className="tablehead">
              <span className="eyebrow">
                {a.id} / {a.agent}
              </span>
              <span className={"tag " + (a.risk === "High" ? "warn" : "")}>
                {a.risk} risk
              </span>
            </header>
            <h2>{a.title}</h2>
            <p>{a.description}</p>
            <footer className="tablehead">
              <span className="tag">{a.state}</span>
              {a.state === "Pending" ? (
                <div className="actions">
                  <button className="quiet" onClick={() => ask(a, "Denied")}>
                    <X size={15} />
                    Deny
                  </button>
                  <button className="action" onClick={() => ask(a, "Approved")}>
                    <Check size={15} />
                    Approve
                  </button>
                </div>
              ) : (
                changes[a.id] && (
                  <button
                    className="quiet"
                    onClick={() => {
                      const next = { ...changes };
                      delete next[a.id];
                      save(next, a.id + " returned to pending.");
                    }}
                  >
                    <Undo2 size={14} />
                    Undo
                  </button>
                )
              )}
            </footer>
          </article>
        ))}
      </div>
      {!rows.length && <p className="empty">No requests in this state.</p>}
      <dialog
        ref={dialog}
        className="drawer"
        aria-label="Confirm demo decision"
      >
        {confirmation && (
          <div className="drawer-body">
            <div className="eyebrow">
              {confirmation.item.id} / {confirmation.item.risk} risk
            </div>
            <h2>
              {confirmation.decision === "Approved" ? "Approve" : "Deny"} this
              request?
            </h2>
            <p>{confirmation.item.title}</p>
            <p>Only the simulated queue will change.</p>
            <div className="actions">
              <button className="quiet" onClick={() => dialog.current?.close()}>
                Cancel
              </button>
              <button
                className="action"
                onClick={() => {
                  const { item, decision } = confirmation;
                  save(
                    { ...changes, [item.id]: decision },
                    item.id + " · " + decision,
                  );
                  dialog.current?.close();
                }}
              >
                Confirm{" "}
                {confirmation.decision === "Approved" ? "approval" : "denial"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
