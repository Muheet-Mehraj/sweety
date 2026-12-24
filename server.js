import { db } from "./db.js";
import { appFor } from "./api.js";
appFor(db, process.env.JWT_SECRET).listen(process.env.PORT || 3000);
