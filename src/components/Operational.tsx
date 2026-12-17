"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight, ChevronRight, Radio, X } from "lucide-react";
import type { OperationalView, RecordRow, ModuleKey } from "@/types";
import TelemetryChart from "./TelemetryChart";
import VoiceCheck from "./VoiceCheck";

export default function Operational({
  data,
  section,
}: {
  data: OperationalView;
  section: ModuleKey;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [detail, setDetail] = useState<RecordRow | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const rows = data.records.filter(
    (r) =>
      (filter === "All" || r.status === filter) &&
      [r.id, r.name, r.detail]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function inspect(item?: RecordRow) {
    if (item) {
      setDetail(item);
      dialog.current?.showModal();
    }
  }
  return (
    <>
      <section className="pagehead">
        <div>
          <div className="eyebrow">{data.eyebrow}</div>
          <h1>{data.title}</h1>
          <p>{data.description}</p>
        </div>
      </section>
      <div className="metrics">
        {data.metrics.map((m) => (
          <section key={m.label} className="panel pad metric">
            <small>{m.label}</small>
            <strong>{m.value}</strong>
            {m.level !== undefined && (
              <div className="bar">
                <b style={{ width: m.level + "%" }} />
              </div>
            )}
            <p>{m.detail}</p>
          </section>
        ))}
      </div>
      <div className="analysis-grid">
        <TelemetryChart trend={data.trend} />
        <aside className="panel pad activity">
          <h2>
            <Radio size={17} />
            Event log
          </h2>
          {data.log.map((l) => (
            <div className="logline" key={l.time}>
              <time>{l.time}</time>
              {l.detail}
            </div>
          ))}
          {section === "voice" ? (
            <VoiceCheck />
          ) : (
            <button
              className="alert-card"
              onClick={() =>
                inspect(data.records.find((r) => r.id === data.alert.recordId))
              }
            >
              <span>{data.alert.title}</span>
              <ArrowUpRight size={16} />
            </button>
          )}
        </aside>
      </div>
      <section className="panel pad">
        <div className="tablehead">
          <h2>{data.section}</h2>
          <div className="record-tools">
            <label className="search">
              <Search size={15} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search records"
                aria-label="Search records"
              />
            </label>
            <select
              value={filter}
              aria-label="Filter by status"
              onChange={(e) => setFilter(e.target.value)}
            >
              {["All", ...new Set(data.records.map((r) => r.status))].map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
          </div>
        </div>
        <div className="records">
          {rows.map((r) => (
            <button className="record" key={r.id} onClick={() => inspect(r)}>
              <span className="mono">{r.id}</span>
              <span>
                <strong>{r.name}</strong>
                <small>{r.detail}</small>
              </span>
              <span className={"tag " + (r.status === "Review" ? "warn" : "")}>
                {r.status}
              </span>
              <ChevronRight size={15} />
            </button>
          ))}
          {!rows.length && (
            <button
              className="action"
              onClick={() => {
                setQuery("");
                setFilter("All");
              }}
            >
              No matches · Clear filters
            </button>
          )}
        </div>
      </section>
      <dialog
        className="drawer"
        ref={dialog}
        aria-label="Record details"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="drawer-body">
          <button
            className="dismiss"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
          {detail && (
            <>
              <div className="eyebrow">
                {detail.id} / {detail.status}
              </div>
              <h2>{detail.name}</h2>
              <p>{detail.detail}</p>
              {detail.id === data.alert.recordId && (
                <>
                  <h3>{data.alert.title}</h3>
                  <p>{data.alert.detail}</p>
                </>
              )}
              <Link
                className="action"
                href={
                  section === "voice"
                    ? "/"
                    : section === "finance" || section === "security"
                      ? "/approvals"
                      : "/network"
                }
              >
                {section === "voice"
                  ? "Open Chief Brain"
                  : section === "knowledge"
                    ? "Explore agent network"
                    : "Review approval queue"}
                <ArrowUpRight size={15} />
              </Link>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
