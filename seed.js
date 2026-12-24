import { db } from "./db.js";
import { seed } from "./demo.js";
await seed(db);
await db.end();
