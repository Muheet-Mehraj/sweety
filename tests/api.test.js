import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { schema } from "../server/database/schema.js";
import { PGlite } from "@electric-sql/pglite";
import { appFor } from "../server/api.js";
const db = new PGlite();
const cache = new Map();
const api = request(
  appFor(db, crypto.randomUUID(), {
    async get(k) {
      return cache.get(k);
    },
    async set(k, v) {
      cache.set(k, v);
    },
  }),
);
const path = "/api/readings";
const day = "2024-01-15";
const report = path + "?day=" + day;
const reading = { day, value: 100, slot: 0 };
async function account(name) {
  const body = { name, email: name + "@example.com", password: "sample123" };
  await api.post("/api/register").send(body).expect(200);
  const result = await api.post("/api/login").send(body).expect(200);
  return { Authorization: "Bearer " + result.body.token };
}
let auth;
test.before(async () => {
  await db.exec(schema);
  auth = await account("one");
});
test.after(() => db.close());
const add = (changes, status = 200) =>
  api
    .post(path)
    .set(auth)
    .send({ ...reading, ...changes })
    .expect(status);
test("rejects malformed dates, future days, invalid slots and glucose values", async () => {
  for (const value of [null, 39, 600.1, 601, 90.5, "100"])
    await add({ value }, 400);
  for (const day of ["2023-02-29", "9999-01-01"]) await add({ day }, 400);
  await add({ slot: 4 }, 400);
});
test("separates previous December, January to date and selected day", async () => {
  for (const day of [
    "2023-11-30",
    "2023-12-01",
    "2023-12-31",
    "2024-01-01",
    "2024-01-16",
  ])
    await add({ day });
  await add({ value: 40 });
  await add({ slot: 1, value: 600 });
  await add({ slot: 1 }, 409);
  const {
    body: { reports },
  } = await api.get(report).set(auth).expect(200);
  assert.deepEqual(reports.daily, {
    highest: 600,
    lowest: 40,
    count: 2,
    average: "320.0",
  });
  assert.equal(reports.month.average, "246.7");
  assert.equal(reports.previous.count, 2);
});
test("limits a day to four and allows owner edits and deletion", async () => {
  const date = "2024-02-29";
  let id;
  for (let slot = 0; slot < 4; slot++)
    id = (await add({ day: date, slot })).body.id;
  assert.match((await add({ day: date }, 409)).body.message, /4 readings/);
  await api
    .put(path + "/" + id)
    .set(auth)
    .send({ ...reading, day: date })
    .expect(409);
  await api
    .put(path + "/" + id)
    .set(auth)
    .send({ ...reading, day: "2024-03-01" })
    .expect(200);
  await api
    .delete(path + "/" + id)
    .set(auth)
    .expect(200);
});
test("blocks anonymous requests and isolates accounts", async () => {
  await api.get(report).expect(401);
  const other = await account("two");
  const id = (await add({ day: "2022-01-03" })).body.id;
  assert.deepEqual((await api.get(report).set(other)).body.rows, []);
  await api
    .put(path + "/" + id)
    .set(other)
    .send(reading)
    .expect(404);
  await api
    .delete(path + "/" + id)
    .set(other)
    .expect(404);
});
test("pagination has stable boundaries and validates limits", async () => {
  const page = (n) => api.get(path + "?page=" + n + "&limit=1").set(auth);
  const a = await page(1).expect(200),
    b = await page(2).expect(200);
  assert.equal(a.body.hasNext, true);
  assert.notEqual(a.body.rows[0].id, b.body.rows[0].id);
  await page(0).expect(400);
  await api
    .get(path + "?limit=101")
    .set(auth)
    .expect(400);
});
test("doctor can only read assigned reports, even on cache hits", async () => {
  const doctor = await account("clinician");
  await db.exec(
    "UPDATE users SET role='doctor' WHERE email='clinician@example.com'; INSERT INTO assignments SELECT d.id,p.id FROM users d,users p WHERE d.role='doctor' AND p.email='one@example.com'",
  );
  const id = (await db.query("SELECT patient FROM assignments")).rows[0]
    .patient;
  const url = report + "&patient=" + id;
  await api.get(url).set(doctor).expect(200);
  await api.get(url).set(auth).expect(403);
  await api.post(path).set(doctor).send(reading).expect(403);
  await db.exec("DELETE FROM assignments");
  await api.get(url).set(doctor).expect(403);
});
test("writes invalidate cached summaries", async () => {
  const date = "2020-03-04";
  const count = async () =>
    (
      await api
        .get(path + "?day=" + date)
        .set(auth)
        .expect(200)
    ).body.rows.length;
  assert.equal(await count(), 0);
  const r = await add({ day: date });
  assert.equal(await count(), 1);
  await api
    .delete(path + "/" + r.body.id)
    .set(auth)
    .expect(200);
  assert.equal(await count(), 0);
});
