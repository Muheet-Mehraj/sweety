import React from "react";
import { pretty } from "../lib/dates.js";

export function week(rows, day) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.parse(day) - (6 - i) * 86400000)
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
  const points = week(rows, day);
  const values = points.map((p) => p.value).filter((v) => v !== null);
  const low = Math.floor((Math.min(...values) - 5) / 10) * 10;
  const step = Math.ceil((Math.max(...values) + 5 - low) / 20) * 5;
  const y = (v) => 210 - ((v - low) * 45) / step;
  const x = (i) => 54 + i * 77;
  return (
    <article className="trend">
      <h2>7-day trend</h2>
      <p>Daily average · mg/dl</p>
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
              <text textAnchor="middle" x={x(i)} y="245">
                {pretty(date).slice(0, 6)}
              </text>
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
                  <text
                    className="number"
                    x={x(i)}
                    y={y(value) - 14}
                    textAnchor="middle"
                  >
                    {value}
                  </text>
                </>
              )}
            </g>
          ))}
        </svg>
      ) : (
        <p>No readings in the last seven days.</p>
      )}
    </article>
  );
}
