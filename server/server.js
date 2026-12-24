import Redis from "ioredis";
import { db } from "./database/db.js";
import { appFor } from "./api.js";
const cache = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      enableOfflineQueue: false,
      commandTimeout: 800,
    })
  : null;
cache?.on("error", () => console.warn("Redis unavailable, using PostgreSQL"));
appFor(db, process.env.JWT_SECRET, cache).listen(process.env.PORT || 3000);
