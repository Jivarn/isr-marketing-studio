import { createHash } from "node:crypto";
import { existsSync, cpSync } from "node:fs";
import { resolve } from "node:path";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), false);
if (existsSync(".next/standalone/.studio-db")) {
  throw new Error(
    "Local database detected in build output. Check outputFileTracingExcludes and rebuild.",
  );
}
cpSync("public", ".next/standalone/public", { recursive: true });
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
process.env.HOSTNAME = "127.0.0.1";
process.env.STUDIO_LOCAL_ONLY = "true";
process.env.STUDIO_SOCKET =
  "/tmp/isr-" +
  createHash("sha256").update(resolve(".studio-db")).digest("hex").slice(0, 20);
await import("../.next/standalone/server.js");
