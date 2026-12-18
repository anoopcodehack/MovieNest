const { spawn } = require("child_process");
const path = require("path");

const rootDir = path.resolve(__dirname, "../..");
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

const backend = spawn(npmCmd, ["--prefix", "server", "run", "dev"], {
  cwd: rootDir,
  stdio: "inherit",
  shell: true,
});

const frontend = spawn(npmCmd, ["start"], {
  cwd: rootDir,
  stdio: "inherit",
  shell: true,
});

function shutdown(signal) {
  backend.kill(signal);
  frontend.kill(signal);
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
