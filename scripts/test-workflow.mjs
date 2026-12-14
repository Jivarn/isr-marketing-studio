import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { resolve } from "node:path";
import { userInfo } from "node:os";
import pg from "pg";
import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd(), true);
if (process.env.DATABASE_URL)
  throw new Error("Run against the private development cluster only.");
const host =
  "/tmp/isr-" +
  createHash("sha256").update(resolve(".studio-db")).digest("hex").slice(0, 20);
const client = new pg.Client({
  host,
  port: 5432,
  user: userInfo().username,
  database: "postgres",
});
await client.connect();
const title = "Workflow check " + randomUUID();
async function api(body, expected = 200, origin = "http://127.0.0.1:3000") {
  const response = await fetch("http://127.0.0.1:3000/api/studio", {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      "x-studio": "local",
      origin,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  assert.equal(response.status, expected, data.error);
  return data;
}
let post;
try {
  await api(null, 403, "https://example.org");
  const draft = { action: "save", title, tag: "Workflow test", copy: "" };
  await api({ ...draft, title: " " }, 400);
  post = await api(draft);
  const move = (status, extra = {}, expected) =>
    api(
      { action: "move", id: post.id, version: post.version, status, ...extra },
      expected,
    );
  await move("In review", {}, 400);
  await move("Approved", {}, 400);
  post = await api({
    ...draft,
    copy: "Test caption",
    id: post.id,
    version: post.version,
  });
  await move("In review", { version: 1 }, 409);
  post = await move("In review");
  await move("Draft", {}, 400);
  post = await move("Draft", { note: "Revise title" });
  post = await move("In review");
  post = await move("Approved");
  await api({ ...draft, id: post.id, version: post.version }, 400);
  await move("Scheduled", { scheduled: "2000-01-01" }, 400);
  const scheduled = new Date(Date.now() + 3600000).toISOString();
  post = await move("Scheduled", { scheduled });
  assert.equal(
    (await api()).find((item) => item.id === post.id).scheduled,
    scheduled,
  );
  post = await move("Approved");
  assert.equal(post.scheduled, null);
  post = await move("Scheduled", { scheduled });
  await move("Published", {}, 400);
  post = await move("Published", { confirmed: true });
  post = await move("Archived");
  post = await move("Draft");
  assert.equal(post.status, "Draft");
  assert.equal(post.history.length, post.version);
  assert.equal(post.history[3].note, "Revise title");
  console.log("Workflow checks passed.");
} finally {
  if (post)
    await client.query(
      "DELETE FROM studio_posts WHERE id=$1 AND document->>'title'=$2",
      [post.id, title],
    );
  await client.end();
}
