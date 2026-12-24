import React from "react";
import { pretty } from "../lib/dates.js";

export function series(rows, day, length) {
  return Array.from({ length }, (_, i) => {
    const date = new Date(Date.parse(day) - (length - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10);
    const readings = rows.filter((r) => r.day === date);
    const value = readings.length
      ? Number(
          (
            readings.reduce((total, r) => total + r.value, 0) / readings.length
          ).toFixed(1),
        )
      : null;
    return { date, value };
  });
}
export function Trend({ rows, day }) {
  const [range, setRange] = React.useState("week");
  const end =
    range === "previous"
      ? new Date(Date.parse(day.slice(0, 8) + "01") - 86400000)
          .toISOString()
          .slice(0, 10)
      : day;
  const length = range === "week" ? 7 : Number(end.slice(-2));
  const points = series(rows, end, length);
  const values = points.map((p) => p.value).filter((v) => v !== null);
  const low = Math.floor((Math.min(...values) - 5) / 10) * 10;
  const step = Math.ceil((Math.max(...values) + 5 - low) / 20) * 5;
  const y = (v) => 210 - ((v - low) * 45) / step;
  const x = (i) => 54 + (i * 462) / Math.max(1, length - 1);
  return (
    <article className="trend">
      <section>
        <h2>Trend</h2>
        <select
          style={{ width: "auto", margin: 0 }}
          aria-label="Chart range"
          value={range}
          onChange={(e) => setRange(e.target.value)}
        >
          <option value="week">7 days</option>
          <option value="month">Month to date</option>
          <option value="previous">Last month</option>
        </select>
      </section>
      <p>
        Daily average · mg/dl · {pretty(points[0].date)} – {pretty(end)}
      </p>
      {values.length ? (
        <svg
          viewBox="0 0 550 260"
          role="img"
          aria-label={points
            .map((p) => pretty(p.date) + " " + (p.value ?? "no reading"))
            .join(", ")}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <text x="4" y={215 - 45 * i}>
                {low + i * step}
              </text>
              <path
                d={"M44 " + (210 - 45 * i) + "h490"}
                stroke="#e2e4ef"
                strokeDasharray="5 5"
              />
            </g>
          ))}
          {points.map(({ date, value }, i) => (
            <g key={date}>
              {i % Math.ceil(length / 7) === 0 && (
                <text textAnchor="middle" x={x(i)} y="245">
                  {pretty(date).slice(0, 6)}
                </text>
              )}
              {value !== null && (
                <>
                  {i > 0 && points[i - 1].value !== null && (
                    <line
                      x1={x(i - 1)}
                      x2={x(i)}
                      y1={y(points[i - 1].value)}
                      y2={y(value)}
                      stroke="#6752de"
                      strokeWidth="3"
                    />
                  )}
                  <circle
                    cx={x(i)}
                    cy={y(value)}
                    r="6"
                    fill="#6752de"
                    stroke="white"
                    strokeWidth="2"
                  >
                    <title>
                      {pretty(date)} · {value} mg/dl
                    </title>
                  </circle>
                  {length <= 7 && (
                    <text
                      className="number"
                      x={x(i)}
                      y={y(value) - 14}
                      textAnchor="middle"
                    >
                      {value}
                    </text>
                  )}
                </>
              )}
            </g>
          ))}
        </svg>
      ) : (
        <p>No readings for this range.</p>
      )}
    </article>
  );
}
