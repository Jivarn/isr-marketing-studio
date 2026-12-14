import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, lstatSync, appendFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { userInfo } from "node:os";
import { resolve } from "node:path";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), true);
if (process.env.DATABASE_URL) {
  console.log(
    "Using configured PostgreSQL. Skipping local cluster management.",
  );
  process.exit(0);
}
const data = resolve(".studio-db");
const socket =
  "/tmp/isr-" + createHash("sha256").update(data).digest("hex").slice(0, 20);
const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
const running = () => spawnSync("pg_ctl", ["-D", data, "status"]).status === 0;
if (process.argv[2] === "stop") {
  if (running()) run("pg_ctl", ["-D", data, "-m", "fast", "stop"]);
} else {
  mkdirSync(socket, { recursive: true, mode: 0o700 });
  const info = lstatSync(socket);
  if (!info.isDirectory() || info.uid !== userInfo().uid || info.mode & 0o077) {
    throw new Error("PostgreSQL requires a private socket directory.");
  }
  if (!existsSync(resolve(data, "PG_VERSION"))) {
    run("initdb", [
      "-D",
      data,
      "-E",
      "UTF8",
      "--locale=C",
      "--auth-local=peer",
      "--auth-host=reject",
    ]);
    appendFileSync(
      resolve(data, "postgresql.conf"),
      "\nlisten_addresses = ''\nunix_socket_directories = '" + socket + "'\n",
    );
  }
  if (!existsSync(resolve(data, ".gitignore")))
    appendFileSync(resolve(data, ".gitignore"), "*\n");
  if (!running())
    run("pg_ctl", [
      "-D",
      data,
      "-o",
      "-k " + socket,
      "-l",
      resolve(data, "server.log"),
      "-w",
      "start",
    ]);
}
