import React from "react";
import { Sunrise, Coffee, Sun, Moon, Plus, Trash2, Pencil } from "lucide-react";
import { slots } from "../../../shared/readings.js";
import { pretty } from "../lib/dates.js";
export function ReadingLog({ rows, day, edit }) {
  return (
    <article className="journal">
      <section>
        <div>
          <h2>Daily readings</h2>
          <p>
            {pretty(day)} · {rows.length} of 4 recorded
          </p>
        </div>
        {edit && (
          <button
            disabled={rows.length === 4}
            onClick={() => {
              edit({
                day,
                slot: slots.findIndex(
                  (_, i) => !rows.some((r) => r.slot === i),
                ),
              });
            }}
          >
            <Plus /> Add reading
          </button>
        )}
      </section>
      <div className="log">
        {slots.map((slot, i) => {
          const r = rows.find((r) => r.slot === i),
            Icon = [Sunrise, Coffee, Sun, Moon][i];
          return (
            <section key={slot}>
              <i>
                <Icon />
              </i>
              {slot}
              <span>
                {r ? (
                  <>
                    <em>{r.value}</em> mg/dl
                  </>
                ) : (
                  "—"
                )}
              </span>
              {edit && (
                <button
                  className="plain"
                  aria-label={(r ? "Edit " : "Add ") + slot}
                  onClick={() => edit(r || { slot: i, day })}
                >
                  {r ? <Pencil /> : <Plus />}
                </button>
              )}
              {edit && (
                <button
                  disabled={!r}
                  className="plain"
                  aria-label={"Delete " + slot}
                  onClick={() => edit({ ...r, remove: true })}
                >
                  <Trash2 />
                </button>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
}
