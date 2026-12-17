import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const port = "4192";
const url = "http://127.0.0.1:" + port + "/";
const next = "node_modules/next/dist/bin/next";
const checkOnly = process.argv.includes("--check");

async function probe() {
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(2000),
    });
    const html = await res.text();
    if (!res.ok || !html.includes("JARVIS") || !html.includes("Chief Brain")) {
      throw new Error("Port 4192 sedang dipakai aplikasi lain.");
    }
    return true;
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED" || error.name === "TimeoutError") return false;
    throw error;
  }
}

function openBrowser() {
  console.log("Jarvis siap di " + url);
  if (!checkOnly && process.platform === "win32") {
    const browser = spawn("explorer.exe", [url], { stdio: "ignore", windowsHide: true });
    browser.on("error", () => console.log("Buka manual di " + url));
    browser.unref();
  }
}

async function main() {
  if (await probe()) return openBrowser();
  if (checkOnly) throw new Error("Server belum hidup.");
  if (!existsSync(next)) throw new Error("Jalankan npm ci di folder proyek ini, lalu coba lagi.");
  const args = existsSync(".next/BUILD_ID") ? ["start"] : ["dev", "--webpack"];
  console.log("Membuka Jarvis. Biarkan jendela ini terbuka. Tekan Ctrl+C untuk berhenti.");
  const server = spawn(process.execPath, [next, ...args, "--hostname", "127.0.0.1", "--port", port], {
    stdio: "inherit",
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  });
  server.on("exit", code => { if (code) process.exitCode = code; });
  for (let i = 0; i < 75 && server.exitCode === null; i++) {
    await delay(650);
    if (await probe()) return openBrowser();
  }
  console.log("Periksa pesan server di atas. Alamat lokal " + url);
}
main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
