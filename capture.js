import { chromium } from "playwright";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { appFor } from "./server/api.js";
import { seed } from "./server/demo.js";
const db = new PGlite();
await db.exec(readFileSync("server/schema.sql", "utf8"));
await seed(db);
const server = appFor(db, crypto.randomUUID()).listen(0, "127.0.0.1");
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 960 } });
  p.setDefaultTimeout(5000);
  await p.goto("http://127.0.0.1:" + server.address().port);
  await p.fill("[name=email]", "demo@example.com");
  await p.fill("[name=password]", "DemoOnly42");
  await p.click("text=Sign in >> visible=true >> nth=-1");
  await p.waitForSelector(".grid");
  console.log(await p.innerText("body"));
  await p.screenshot({ path: "daily.png", fullPage: true });
  await p.click("text=Previous month");
  await p.screenshot({ path: "monthly.png", fullPage: true });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click("text=Add reading");
  await p.fill("[name=value]", "124");
  await p.screenshot({ path: "editor.png" });
  await p.click("text=Save reading");
  await p.waitForSelector("text=4 of 4");
} finally {
  await browser.close();
  server.close();
  await db.close();
}
