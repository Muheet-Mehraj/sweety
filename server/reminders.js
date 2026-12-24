import { Queue, Worker } from "bullmq";
import Redis from "ioredis";
import { db } from "./database/db.js";
import { today } from "../shared/readings.js";
if (!process.env.REDIS_URL) throw Error("Set REDIS_URL");
const connection = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});
const queue = new Queue("sweety-reminders", { connection });
const worker = new Worker(
  queue.name,
  async (job) => {
    const day = today();
    const { rows } = await db.query(
      "SELECT u.id FROM users u LEFT JOIN readings r ON r.owner=u.id AND r.day=$1 WHERE u.role='patient' GROUP BY u.id HAVING count(r.id)<4",
      [day],
    );
    for (const patient of rows)
      console.log("Reminder", day, "patient ID", patient.id);
    console.log("Processed reminders:", rows.length);
  },
  { connection },
);
worker.on("failed", () => console.error("Reminder job failed"));
await queue.upsertJobScheduler(
  "daily",
  { pattern: "0 21 * * *", tz: "UTC" },
  { name: "daily", opts: { removeOnComplete: 7, removeOnFail: 7 } },
);
if (process.argv.includes("--now"))
  await queue.add("manual", {}, { removeOnComplete: true });
