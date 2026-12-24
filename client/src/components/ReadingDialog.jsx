import React, { useRef, useEffect } from "react";
import { slots } from "../../../shared/readings.js";
import { pretty } from "../lib/dates.js";
import { X } from "lucide-react";
export function ReadingDialog({ form, submit, alert, close }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label="Reading editor">
      <form onSubmit={submit}>
        <section>
          <h2>{form.remove ? "Delete" : form.id ? "Edit" : "Add"} reading</h2>
          <button
            type="button"
            aria-label="Close"
            className="plain"
            onClick={close}
          >
            <X />
          </button>
        </section>
        {form.remove ? (
          <p>
            Remove {slots[form.slot]} ({form.value} mg/dl) on {pretty(form.day)}
            ?
          </p>
        ) : (
          <>
            <label>
              Date
              <input type="date" name="day" required defaultValue={form.day} />
            </label>
            <label>
              Time slot
              <select name="slot" defaultValue={form.slot}>
                {slots.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Glucose (mg/dl)
              <input
                name="value"
                type="number"
                step="any"
                defaultValue={form.value}
                placeholder="40 to 600"
              />
            </label>
          </>
        )}
        {alert}
        <button>{form.remove ? "Delete reading" : "Save reading"}</button>
      </form>
    </dialog>
  );
}
