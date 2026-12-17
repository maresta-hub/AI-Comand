import assert from "node:assert/strict";
const base = "http://127.0.0.1:" + (Number(process.argv[2]) || 4192);
const assets = new Set();
const paths = [
  "/",
  "/network",
  "/approvals",
  "/finance",
  "/knowledge",
  "/security",
  "/voice",
  "/review",
];
for (const path of paths) {
  const res = await fetch(base + path);
  assert(res.ok, path + " returned " + res.status);
  const text = await res.text();
  assert(
    text.includes("JARVIS") && !text.includes("NEXT_HTTP_ERROR_FALLBACK;404"),
    path,
  );
  const js = Array.from(
    text.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+\.js[^"]*)"/g),
    (m) => m[1],
  );
  assert(js.length > 0, "Missing JS for " + path);
  for (const src of js) assets.add(src);
  console.log(res.status, path);
}
for (const src of assets) {
  const res = await fetch(base + src, {
    headers: { referer: base + "/", origin: base },
  });
  assert(
    res.ok && res.headers.get("content-type")?.includes("javascript"),
    src,
  );
  await res.arrayBuffer();
}
const wave = await fetch(base + "/core-voice.wav");
const audio = Buffer.from(await wave.arrayBuffer());
assert(
  wave.ok && audio.toString("ascii", 0, 4) === "RIFF" && audio.length > 44000,
);
console.log(assets.size + " scripts and demo WAV passed");
