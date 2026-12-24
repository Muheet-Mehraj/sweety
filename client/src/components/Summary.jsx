import React, { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ListChecks,
} from "lucide-react";
import { pretty } from "../lib/dates.js";
export function Summary({ data, day }) {
  const [period, tab] = useState("daily");
  const stats = data?.reports[period];
  const start = day.slice(0, 8) + "01";
  const prevEnd = new Date(Date.parse(start) - 86400000)
    .toISOString()
    .slice(0, 10);
  return (
    <article className="summary">
      <section className="tabs">
        {Object.entries({
          daily: "Daily",
          month: "Month to date",
          previous: "Previous month",
        }).map(([key, title]) => (
          <button
            key={key}
            aria-pressed={period === key}
            onClick={() => tab(key)}
          >
            {title}
          </button>
        ))}
      </section>
      <p>
        {period === "daily"
          ? pretty(day)
          : period === "month"
            ? pretty(start) + " – " + pretty(day)
            : pretty(prevEnd.slice(0, 8) + "01") + " – " + pretty(prevEnd)}
      </p>
      {stats ? (
        <div className="grid">
          {[Activity, ArrowUpRight, ArrowDownRight, ListChecks].map(
            (Icon, i) => {
              const key = ["average", "highest", "lowest", "count"][i];
              return (
                <div key={key}>
                  <section>
                    <Icon />
                    {i === 3 ? "Readings" : key}
                  </section>
                  <b>{stats[key]}</b> {i !== 3 && "mg/dl"}
                </div>
              );
            },
          )}
        </div>
      ) : (
        <p>{data ? "No readings for this period yet." : "Loading…"}</p>
      )}
    </article>
  );
}
