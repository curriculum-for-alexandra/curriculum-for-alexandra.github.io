import {
  readdirSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import assert from "node:assert/strict";

// Only include known production files. Start a fresh ZIP on each run.
const files = [];
const images = new Set([
  "cover",
  "airport",
  "bench",
  "cosmo",
  "spells",
  "road",
  "kirillsitting",
  "kirillstanding",
  "kirillthink",
  "kirillwindow",
  "kirillreader",
  "kirillgoat",
  "kirillsay",
  "mandarinsgift",
  "mandarinsjuggling",
  "mandarinsendless",
  "mandarinscaught",
  "onemandarin",
  "sharedmandarin",
  "monastery",
  "musicon",
  "driversinging",
  "musicoff",
  "goat",
  "tbilisi",

  "sky",
  "coffee",
  "brew",
  "room",
  "tonic",
  "vanity",
  "ribbon",
  "top",
  "bottom",
  "flower",
  "fruit",
  "spine",
  "vine",
  "paper",
  "edge",
]);
for (const item of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (
    item.isDirectory() &&
    item.name === "assets" &&
    resolve(item.parentPath) === resolve("dist")
  )
    continue;
  const name = resolve(item.parentPath, item.name).slice(
    resolve("dist").length + 1,
  );
  assert(item.isFile(), "Unexpected entry " + name);
  if (/^assets\/icon-[\w-]+\.svg$/.test(name)) {
    assert.deepEqual(
      readFileSync("dist/" + name),
      readFileSync("src/art/icon.svg"),
    );
  } else if (
    name !== "index.html" &&
    !/^assets\/index-[\w-]+\.(css|js)$/.test(name)
  ) {
    const image = /^assets\/([a-z]+)-[\w-]+\.webp$/.exec(name);
    assert(image && images.delete(image[1]), "Unexpected file " + name);
  }
  files.push(name);
}

assert(files.includes("index.html"));
const html = readFileSync("dist/index.html", "utf8");
for (const ext of [".css", ".js", ".svg"]) {
  const entries = files.filter((f) => f.endsWith(ext));
  assert.equal(entries.length, 1);
  assert(
    html.includes('"./' + entries[0] + '"'),
    "Expected a relative " + ext + " URL",
  );
}
// Vite embeds small ornaments directly in CSS.
const css = readFileSync(
  "dist/" + files.find((f) => f.endsWith(".css")),
  "utf8",
);
for (const name of images) {
  const encoded = readFileSync("src/art/" + name + ".webp", "base64");
  assert(
    css.includes("data:image/webp;base64," + encoded),
    "Missing illustration " + name,
  );
}
const zip = execFileSync("zip", ["-Xq", "-", ...files.sort()], {
  cwd: "dist",
  maxBuffer: 32 * 1024 * 1024,
});
mkdirSync("release", { recursive: true });
const path = "release/yes-book-pages.zip";
writeFileSync(path + ".tmp", zip);
renameSync(path + ".tmp", path);
console.log(
  path,
  files.length + " files",
  zip.length + " bytes",
  "SHA-256",
  createHash("sha256").update(zip).digest("hex"),
);
