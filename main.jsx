import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Droplet,
  Sunrise,
  Coffee,
  Sun,
  Moon,
  LogOut,
  Pencil,
  Trash2,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  ListChecks,
  X,
} from "lucide-react";
import { slots, today } from "./shared";
import "./style.css";

function App() {
  const [user, login] = useState(JSON.parse(sessionStorage.user || "null"));
  const [register, toggle] = useState(false),
    [error, fail] = useState("");
  const [day, select] = useState(today),
    [data, set] = useState(null),
    [period, tab] = useState("daily");
  const [form, edit] = useState(null),
    [revision, reload] = useState(0);
  function logout() {
    sessionStorage.clear();
    login(null);
    set(null);
    edit(null);
    fail("");
    toggle(false);
  }
  async function api(path, method = "GET", body) {
    const r = await fetch("/api/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + user?.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const json = await r.json();
    if (!r.ok) {
      if (r.status === 401 && user) logout();
      throw Error(json.message);
    }
    return json;
  }
  useEffect(() => {
    let active = true;
    if (user)
      api("readings?day=" + day)
        .then((d) => {
          if (active) set(d);
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    return () => {
      active = false;
    };
  }, [user, day, revision]);
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.target));
    fail("");
    try {
      if (!user) {
        const u = await api(register ? "register" : "login", "POST", fields);
        sessionStorage.user = JSON.stringify(u);
        login(u);
      } else {
        await api(
          "readings" + (form.id ? "/" + form.id : ""),
          form.remove ? "DELETE" : form.id ? "PUT" : "POST",
          {
            ...fields,
            slot: Number(fields.slot),
            value: fields.value === "" ? null : Number(fields.value),
          },
        );
        edit(null);
        select(fields.day || day);
        reload((n) => n + 1);
      }
    } catch (e) {
      fail(e.message);
    }
  }
  const rows = data?.rows.filter((r) => r.day === day) || [];
  const stats = data?.reports[period];
  const alert = error && <p role="alert">{error}</p>;
  const brand = (
    <strong>
      <Droplet fill="#20bb97" stroke="none" size={36} />
      Sweety
    </strong>
  );
  const pretty = (d) =>
    new Date(d).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  const start = day.slice(0, 8) + "01";
  const prevEnd = new Date(Date.parse(start) - 86400000)
    .toISOString()
    .slice(0, 10);
  if (!user)
    return (
      <main className="center">
        <form onSubmit={submit}>
          {brand}
          <h1>{register ? "Create account" : "Welcome back"}</h1>
          <p>
            {register
              ? "Start tracking your glucose."
              : "Sign in to your glucose tracker."}
          </p>
          {register && (
            <label>
              Name
              <input name="name" required maxLength={60} />
            </label>
          )}
          <label>
            Email
            <input type="email" name="email" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              placeholder={register ? "At least 8 characters" : ""}
              required
            />
          </label>
          {alert}
          <button>{register ? "Create account" : "Sign in"}</button>
          <button
            type="button"
            className="plain"
            onClick={() => {
              toggle(!register);
              fail("");
            }}
          >
            {register ? "Already registered? Sign in" : "Create an account"}
          </button>
        </form>
      </main>
    );
  return (
    <>
      <header>
        <nav>
          {brand}
          <span>{user.name}</span>
          <button className="plain" onClick={logout}>
            <LogOut /> Sign out
          </button>
        </nav>
      </header>
      <main>
        <section>
          <div>
            <small>GLUCOSE TRACKER</small>
            <h1>Overview</h1>
          </div>
          <input
            aria-label="Report date"
            type="date"
            value={day}
            min="1000-01-01"
            max={today()}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid) {
                select(e.target.value);
                set(null);
                fail("");
              }
            }}
          />
        </section>
        {!form && alert}
        <article>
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
        <section>
          <div>
            <h2>Daily readings</h2>
            <p>
              {pretty(day)} · {rows.length} of 4 recorded
            </p>
          </div>
          <button
            disabled={rows.length === 4 || !data}
            onClick={() => {
              fail("");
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
        </section>
        <article className="log">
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
                <button
                  className="plain"
                  aria-label={"Edit " + slot}
                  onClick={() => edit(r || { slot: i, day })}
                >
                  {r ? <Pencil /> : <Plus />}
                </button>
                <button
                  disabled={!r}
                  className="plain"
                  aria-label={"Delete " + slot}
                  onClick={() => edit({ ...r, remove: true })}
                >
                  <Trash2 />
                </button>
              </section>
            );
          })}
        </article>
      </main>
      {form && (
        <div className="overlay">
          <form onSubmit={submit}>
            <section>
              <h2>
                {form.remove ? "Delete" : form.id ? "Edit" : "Add"} reading
              </h2>
              <button
                type="button"
                aria-label="Close"
                className="plain"
                onClick={() => {
                  edit(null);
                  fail("");
                }}
              >
                <X />
              </button>
            </section>
            {form.remove ? (
              <p>
                Remove {slots[form.slot]} ({form.value} mg/dl) on {pretty(day)}?
              </p>
            ) : (
              <>
                <label>
                  Date
                  <input
                    type="date"
                    name="day"
                    required
                    defaultValue={form.day}
                  />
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
        </div>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
