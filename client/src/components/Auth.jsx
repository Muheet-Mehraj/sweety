import React from "react";
export function Auth({ register, toggle, fail, alert, brand, submit }) {
  return (
    <main className="center">
      <aside>
        <h1>
          Every reading
          <br />
          tells a story.
        </h1>
        <p>Track your glucose and see how it changes over time.</p>
      </aside>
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
}
