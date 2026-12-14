import { Pool } from "pg";
import { createHash, randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { userInfo } from "node:os";
import { transitions, type Post, type Stage } from "../../workflow";

export const dynamic = "force-dynamic";
const globalDB = globalThis as typeof globalThis & { studioPool?: Pool };
function pool() {
  const socket =
    "/tmp/isr-" +
    createHash("sha256")
      .update(resolve(".studio-db"))
      .digest("hex")
      .slice(0, 20);
  if (globalDB.studioPool) return globalDB.studioPool;
  const db = new Pool({
    ...(process.env.DATABASE_URL
      ? { connectionString: process.env.DATABASE_URL }
      : {
          host: process.env.STUDIO_SOCKET || socket,
          user: userInfo().username,
          database: "postgres",
          port: 5432,
        }),
    connectionTimeoutMillis: 4000,
    max: 5,
  });
  db.on("error", () => console.warn("Idle database connection closed."));
  globalDB.studioPool = db;
  return db;
}

class Problem extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
function field(value: unknown, max: number, required = false) {
  if (
    typeof value !== "string" ||
    value.includes("\0") ||
    value.length > max ||
    (required && !value.trim())
  )
    throw new Problem("Check the required fields and character limits.");
  return value.trim();
}
function change(data: Record<string, unknown>, previous?: Post): Post {
  const at = new Date().toISOString();
  const history = previous?.history || [];
  if (data.action === "save") {
    if (previous && previous.status !== "Draft")
      throw new Problem("Return this item to draft before editing.");
    return {
      id: previous?.id ?? randomUUID(),
      version: (previous?.version ?? 0) + 1,
      title: field(data.title, 150, true),
      copy: field(data.copy, 3000),
      tag: field(data.tag, 60) || "General",
      scheduled: null,
      status: "Draft",
      history: [
        ...history,
        { status: "Draft", at, note: previous ? "Edited" : "Created" },
      ],
    };
  }
  const status = data.status as Stage;
  if (
    !previous ||
    data.action !== "move" ||
    typeof status !== "string" ||
    !Object.hasOwn(transitions[previous.status], status)
  )
    throw new Problem("Invalid workflow transition.");
  if (status === "In review" && !previous.copy)
    throw new Problem("Add a caption before requesting review.");
  const note = field(
    data.note ?? "",
    500,
    previous.status === "In review" && status === "Draft",
  );
  let scheduled = null;
  if (status === "Scheduled") {
    const time = Date.parse(field(data.scheduled, 40, true));
    if (!Number.isFinite(time) || time <= Date.now())
      throw new Problem("Choose a future date and time.");
    scheduled = new Date(time).toISOString();
  }
  if (status === "Published" && data.confirmed !== true)
    throw new Problem("Confirm manual publication first.");
  return {
    ...previous,
    version: previous.version + 1,
    status,
    scheduled,
    history: [
      ...history,
      { status, at, note: status === "Scheduled" ? scheduled! : note },
    ],
  };
}

async function handle(request: Request) {
  // This version is for a single local operator. Disable the data API on public hosts.
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  if (
    !host ||
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
    (origin && origin !== "http://" + host && origin !== "https://" + host) ||
    request.headers.get("x-studio") !== "local" ||
    (process.env.NODE_ENV === "production" &&
      process.env.STUDIO_LOCAL_ONLY !== "true")
  )
    return Response.json(
      { error: "This workspace only accepts local requests." },
      { status: 403 },
    );
  try {
    const db = pool();
    await db.query(`CREATE TABLE IF NOT EXISTS studio_posts (
      id uuid PRIMARY KEY, document jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    if (request.method === "GET") {
      const result = await db.query(
        "SELECT document FROM studio_posts ORDER BY updated_at DESC",
      );
      return Response.json(
        result.rows.map((row) => row.document),
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      throw new Problem("Expected JSON.");
    const data = await request.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new Problem("Invalid input.");
    let previous: Post | undefined;
    const conflict = new Problem(
      "This post changed in another tab. Close and refresh before retrying.",
      409,
    );
    if (data.id !== undefined) {
      if (
        typeof data.id !== "string" ||
        !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(data.id)
      )
        throw new Problem("Invalid post ID.");
      previous = (
        await db.query("SELECT document FROM studio_posts WHERE id=$1", [
          data.id,
        ])
      ).rows[0]?.document;
      if (!previous || previous.version !== data.version) throw conflict;
    }
    const post = change(data, previous);
    const result = previous
      ? await db.query(
          "UPDATE studio_posts SET document=$2, updated_at=now() WHERE id=$1 AND (document->>'version')::int=$3",
          [post.id, post, previous.version],
        )
      : await db.query(
          "INSERT INTO studio_posts (id,document) VALUES ($1,$2)",
          [post.id, post],
        );
    if (!result.rowCount) throw conflict;
    return Response.json(post);
  } catch (e) {
    if (e instanceof Problem)
      return Response.json({ error: e.message }, { status: e.status });
    console.error(
      "Studio database error",
      e instanceof Error ? e.name : "unknown",
    );
    return Response.json(
      {
        error:
          "Cannot reach the workspace database. Check PostgreSQL and retry.",
      },
      { status: 503 },
    );
  }
}

export { handle as GET, handle as POST };
