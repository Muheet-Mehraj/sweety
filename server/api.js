import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { slots, today, validDay } from "../shared/readings.js";
import { reports } from "./reports.js";

export function appFor(db, secret, cache) {
  if (!secret) throw Error("Set JWT_SECRET");
  const app = express();
  app.use(express.json());
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.fail = (message, status = 400) => res.status(status).json({ message });
    next();
  });
  app.post(["/api/register", "/api/login"], async (req, res) => {
    const { name, email, password } = req.body || {};
    if (
      typeof email !== "string" ||
      !/^\S+@[^@\s]+\.\S+$/.test(email.trim()) ||
      typeof password !== "string" ||
      !password ||
      Buffer.byteLength(password) > 72
    )
      return res.fail("Enter a valid email and password (up to 72 bytes).");
    const address = email.trim().toLowerCase();
    let user;
    if (req.path.endsWith("register")) {
      if (
        typeof name !== "string" ||
        !name.trim() ||
        name.length > 60 ||
        password.length < 8
      )
        return res.fail("Enter your name and at least 8 password characters.");
      const result = await db.query(
        "INSERT INTO users(name,email,hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,name",
        [name.trim(), address, await bcrypt.hash(password, 12)],
      );
      user = result.rows[0];
      if (!user) return res.fail("Email already registered.", 409);
    } else {
      user = (await db.query("SELECT * FROM users WHERE email=$1", [address]))
        .rows[0];
      if (!user || !(await bcrypt.compare(password, user.hash)))
        return res.fail("Incorrect email or password.", 401);
    }
    res.json({
      name: user.name,
      role: user.role || "patient",
      patients:
        user.role === "doctor"
          ? (
              await db.query(
                "SELECT id,name FROM users JOIN assignments ON patient=id WHERE doctor=$1 AND role='patient' ORDER BY name,id",
                [user.id],
              )
            ).rows
          : [],
      token: jwt.sign({ id: user.id }, secret, { expiresIn: "8h" }),
    });
  });
  app.use("/api", (req, res, next) => {
    try {
      req.owner = jwt.verify(
        req.get("Authorization")?.replace(/^Bearer /, ""),
        secret,
      ).id;
    } catch {
      return res.fail("Please sign in again.", 401);
    }
    next();
  });
  app.use("/api/readings", async (req, res, next) => {
    const viewer = (
      await db.query("SELECT role,revision FROM users WHERE id=$1", [req.owner])
    ).rows[0];
    if (!viewer) return res.fail("Sign in again.", 401);
    req.revision = viewer.revision;
    if (viewer.role === "doctor") {
      if (req.method !== "GET") return res.fail("Reports are read-only.", 403);
      const patient = Number(req.query.patient);
      if (!Number.isSafeInteger(patient))
        return res.fail("Choose an assigned patient.", 403);
      const assigned = (
        await db.query(
          "SELECT revision FROM assignments JOIN users ON patient=id WHERE doctor=$1 AND patient=$2 AND role='patient'",
          [req.owner, patient],
        )
      ).rows[0];
      if (!assigned) return res.fail("Patient not assigned.", 403);
      req.owner = patient;
      req.revision = assigned.revision;
    } else if (req.query.patient !== undefined)
      return res.fail("Patient access denied.", 403);
    next();
  });
  app.get("/api/readings", async (req, res) => {
    const { day } = req.query;
    if (day === undefined) {
      const { page = "1", limit = "20" } = req.query;
      if (
        ![page, limit].every(
          (x) => typeof x === "string" && /^[1-9]\d{0,7}$/.test(x),
        ) ||
        Number(limit) > 100
      )
        return res.fail("Choose a positive page and a limit from 1 to 100.");
      const { rows } = await db.query(
        "SELECT id,day::text AS day,slot,value FROM readings WHERE owner=$1 ORDER BY readings.day DESC,slot DESC LIMIT $2 OFFSET $3",
        [req.owner, Number(limit) + 1, (page - 1) * limit],
      );
      return res.json({
        rows: rows.slice(0, limit),
        page: Number(page),
        limit: Number(limit),
        hasNext: rows.length > limit,
      });
    }
    if (!validDay(day) || day > today())
      return res.fail("Choose a valid date through today.");
    const key = ["report", req.owner, req.revision, day].join(":");
    const hit = await cache?.get(key).catch(() => null);
    if (hit) return res.json(JSON.parse(hit));
    const { rows } = await db.query(
      `SELECT id,day::text AS day,slot,value FROM readings
WHERE owner=$1 AND day BETWEEN date_trunc('month',$2::date::timestamp)-interval '1 month' AND $2::date ORDER BY readings.day,slot`,
      [req.owner, day],
    );
    const result = { rows, reports: reports(rows, day) };
    await cache?.set(key, JSON.stringify(result), "EX", 300).catch(() => {});
    res.json(result);
  });
  async function save(req, res) {
    const { day, slot, value } = req.body || {};
    const id = req.params.id ? Number(req.params.id) : null;
    if (!validDay(day)) return res.fail("Enter a valid date.");
    if (day > today()) return res.fail("Date cannot be in the future.");
    if (!Number.isInteger(slot) || !slots[slot])
      return res.fail("Choose a time slot.");
    if (value == null || value === "")
      return res.fail("Please enter a glucose value.");
    if (!Number.isInteger(value) || value < 40 || value > 600)
      return res.fail("Enter a whole number between 40 and 600 mg/dl.");
    const args = [req.owner, day, slot, value];
    try {
      const result =
        id === null
          ? await db.query(
              "INSERT INTO readings(owner,day,slot,value) VALUES($1,$2,$3,$4) RETURNING id",
              args,
            )
          : await db.query(
              "UPDATE readings SET day=$2,slot=$3,value=$4 WHERE owner=$1 AND id=$5 RETURNING id",
              [...args, id],
            );
      if (!result.rows.length) return res.fail("Reading not found.", 404);
      res.json(result.rows[0]);
    } catch (e) {
      if (e.code !== "23505") throw e;
      const { rows } = await db.query(
        "SELECT count(*) AS total FROM readings WHERE owner=$1 AND day=$2",
        [req.owner, day],
      );
      res.fail(
        !id && Number(rows[0].total) === 4
          ? "You can add only 4 readings per day."
          : slots[slot] + " already has a reading for this date.",
        409,
      );
    }
  }
  app.post("/api/readings", save);
  app.put("/api/readings/:id", save);
  app.delete("/api/readings/:id", async (req, res) => {
    const result = await db.query(
      "DELETE FROM readings WHERE owner=$1 AND id=$2 RETURNING id",
      [req.owner, req.params.id],
    );
    if (!result.rows.length) return res.fail("Reading not found.", 404);
    res.json({ ok: true });
  });
  app.use(express.static("client/dist"));
  app.use((err, req, res, next) =>
    res
      .status(err.status || 500)
      .json({ message: "Unable to process request." }),
  );
  return app;
}
