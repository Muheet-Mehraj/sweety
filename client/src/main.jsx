import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";

import { Droplet, LogOut } from "lucide-react";
import { today } from "../../shared/readings.js";
import { Auth } from "./components/Auth";
import { Summary } from "./components/Summary";
import { ReadingLog } from "./components/ReadingLog";
import { ReadingDialog } from "./components/ReadingDialog";
import { Trend } from "./components/Trend";
import { request } from "./lib/api.js";
import "./style.css";

function App() {
  const [user, login] = useState(JSON.parse(sessionStorage.user || "null"));
  const [register, toggle] = useState(false),
    [error, fail] = useState("");
  const [day, select] = useState(today),
    [data, set] = useState(null);
  const [form, edit] = useState(null),
    [revision, reload] = useState(0);
  function logout() {
    sessionStorage.removeItem("user");
    login(null);
    set(null);
    edit(null);
    fail("");
    toggle(false);
  }

  const api = (...args) => request(user, logout, ...args);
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
        set(null);
        select(fields.day || day);
        reload((n) => n + 1);
      }
    } catch (e) {
      fail(e.message);
    }
  }
  const rows = data?.rows.filter((r) => r.day === day) || [];
  const alert = error && <p role="alert">{error}</p>;
  const brand = (
    <strong>
      <Droplet fill="#6853e5" stroke="none" size={36} />
      Sweety
    </strong>
  );

  if (!user)
    return <Auth {...{ register, toggle, fail, alert, brand, submit }} />;
  return (
    <>
      <header>
        <nav>
          {brand}
          <span>
            <b className="avatar">{user.name[0].toUpperCase()}</b>
            {user.name}
          </span>
          <button className="plain" onClick={logout}>
            <LogOut /> Sign out
          </button>
        </nav>
      </header>
      <main>
        <section>
          <div>
            <h1>Glucose overview</h1>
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

        <Summary data={data} day={day} />
        {data && (
          <div className="columns">
            <Trend day={day} rows={data.rows} />
            <ReadingLog {...{ rows, day, edit }} />
          </div>
        )}
      </main>
      {form && (
        <ReadingDialog
          {...{ form, submit, alert }}
          close={() => {
            edit(null);
            fail("");
          }}
        />
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
