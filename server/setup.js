import { db } from "./db.js";
import { readFileSync } from "node:fs";
await db.query(readFileSync("server/schema.sql", "utf8"));
await db.end();
