"use client";
import { useId, useState } from "react";
import { Activity } from "lucide-react";
import type { Trend } from "@/types";

export default function TelemetryChart({ trend }: { trend: Trend }) {
  const [week, setWeek] = useState(false);
  const [point, setPoint] = useState<number | null>(null);
  const values = week ? trend.weekly : trend.hourly;
  const ix =
    point === null ? values.length - 1 : Math.min(point, values.length - 1);
  const low = Math.min(0, ...values),
    high = Math.max(0, ...values);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const x = (i: number) => 16 + (768 * i) / (values.length - 1);
  const y = (n: number) => 145 - (132 * (n - low)) / (high - low || 1);
  const name = (i: number) =>
    week
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]
      : String(i).padStart(2, "0") + ":00";
  const path = values
    .map((n, i) => (i ? "L" : "M") + x(i) + "," + y(n))
    .join(" ");
  return (
    <article className="panel pad series">
      <div className="tablehead">
        <h2>
          <Activity size={17} />
          {trend.label}
        </h2>
        <div className="segments" aria-label="Time range">
          {["24h", "7d"].map((t, i) => (
            <button
              key={t}
              aria-pressed={week === !!i}
              onClick={() => {
                setWeek(!!i);
                setPoint(null);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-value">
        <output>
          {values[ix]} {trend.unit}
        </output>{" "}
        <time>{name(ix)}</time>
      </div>
      <div
        className="plot"
        onPointerMove={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect();
          setPoint(
            Math.max(
              0,
              Math.min(
                values.length - 1,
                Math.round(
                  ((((e.clientX - bounds.left) * 800) / bounds.width - 16) /
                    768) *
                    (values.length - 1),
                ),
              ),
            ),
          );
        }}
        onPointerLeave={() => setPoint(null)}
      >
        <svg
          viewBox="0 0 800 154"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#5beaff" stopOpacity=".8" />
              <stop offset="1" stopColor="#4953ff" stopOpacity=".07" />
            </linearGradient>
          </defs>
          {[13, 46, 79, 112, 145].map((n) => (
            <path
              key={n}
              d={"M0 " + n + "H800"}
              stroke="#203251"
              strokeDasharray="4 5"
            />
          ))}
          {trend.style === "bars" ? (
            values.map((n, i) => (
              <rect
                key={i}
                x={x(i) - 12}
                y={y(n)}
                width={24}
                height={Math.max(1, 145 - y(n))}
                rx={3}
                fill={i === ix ? "#89f0ff" : "url(#" + id + ")"}
              />
            ))
          ) : trend.style === "wave" ? (
            values.map((n, i) => {
              const h = 64 * Math.pow((n - low) / (high - low || 1), 1.5) + 2;
              return (
                <g key={i}>
                  {[-2, -1, 0, 1, 2].map((j) => (
                    <rect
                      key={j}
                      x={x(i) + j * 6 - 1.7}
                      y={77 - h / (1 + Math.abs(j) * 0.22)}
                      width={3.4}
                      height={(h * 2) / (1 + Math.abs(j) * 0.22)}
                      rx={1.7}
                      fill={
                        i === ix
                          ? "#caffff"
                          : i % 3 === 0
                            ? "#738aff"
                            : "#4dccff"
                      }
                    />
                  ))}
                </g>
              );
            })
          ) : (
            <>
              <path
                d={path + "L784 145H16Z"}
                fill={"url(#" + id + ")"}
                opacity=".48"
              />
              <path
                d={path}
                stroke="#68e3ff"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeWidth="2.2"
                fill="none"
              />
            </>
          )}
          <path
            d={"M" + x(ix) + " 0V150"}
            stroke="#a9eaff"
            opacity=".55"
            strokeDasharray="3 4"
          />
          {trend.style === "area" && (
            <circle
              cx={x(ix)}
              cy={y(values[ix])}
              r="5"
              fill="#f1ffff"
              stroke="#68dcff"
            />
          )}
        </svg>
        <input
          type="range"
          aria-label={trend.label + " sample"}
          min={0}
          max={values.length - 1}
          value={ix}
          aria-valuetext={name(ix) + " " + values[ix] + " " + trend.unit}
          onChange={(e) => setPoint(e.target.valueAsNumber)}
        />
      </div>
      <div className="chartlabels">
        {(week ? [0, 1, 2, 3, 4, 5, 6] : [0, 6, 12, 18, 23]).map((i) => (
          <span key={i}>{name(i)}</span>
        ))}
      </div>
    </article>
  );
}
