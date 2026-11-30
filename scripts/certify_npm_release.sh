#!/usr/bin/env bash
# The consumer controller packs once. Every subsequent check uses its archive.
set -euo pipefail

if [[ $# -ne 3 || $1 != /* || $2 != /* || ! $3 =~ ^sha256:[0-9a-f]{64}$ ]]; then
  echo 'Usage: certify_npm_release.sh <absolute-proof-root> <absolute-starter-checkout> <local-image-id>' >&2
  exit 2
fi
root=$(realpath -m "$1")
starter=$(realpath "$2")
image=$3
repo=$(cd "$(dirname "$0")/.." && pwd -P)
cd "$repo"
workspace=$(realpath "$repo/../../..")
for checkout in "$workspace" "$starter"; do
  if [[ $root == / || $root/ == "$checkout/"* || $checkout/ == "$root/"* ]]; then
    echo 'The proof directory must be outside both checkouts.' >&2
    exit 2
  fi
done
mkdir -p "$root"
if [[ -n $(find "$root" -mindepth 1 -maxdepth 1 -print -quit) ]]; then
  echo 'The proof directory must be empty.' >&2
  exit 2
fi
test "$(docker image inspect --format '{{.Id}}' "$image")" = "$image"
cache="$root/cache"
mkdir "$cache"

# Fetch the reviewed registry tarballs before starting the offline containers.
node --input-type=module - "$cache" <<'JS'
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { PACKED_PROFILES } from "./scripts/verify_packed_consumer.mjs";

const locks = Object.entries(PACKED_PROFILES).map(([name, fixture]) =>
  name === "default" ? "apps/consumer" : "tests/fixtures/" + fixture
);
locks.push("tests/fixtures/astro-starter");
const urls = new Map();
for (const fixture of locks) {
  const { packages } = JSON.parse(readFileSync(fixture + "/package-lock.json"));
  for (const [path, entry] of Object.entries(packages)) {
    if (!path) continue;
    if (path === "node_modules/@wpmoo/astro" || path === "node_modules/@wpmoo-test/astro-content") {
      assert.match(entry.resolved, /^file:\.\.\/wpmoo-[\w.-]+\.tgz$/);
      continue;
    }
    const url = new URL(entry.resolved);
    assert.equal(url.origin, "https://registry.npmjs.org");
    assert.ok(!url.username && !url.password && !url.search && !url.hash && url.pathname.endsWith(".tgz"));
    assert.match(entry.integrity, /^sha512-[A-Za-z0-9+/]+={0,2}$/);
    if (urls.has(url.href)) assert.equal(urls.get(url.href), entry.integrity);
    urls.set(url.href, entry.integrity);
  }
}
const tarballs = [...urls.keys()];
for (let index = 0; index < tarballs.length; index += 12) {
  execFileSync("npm", ["cache", "add", "--ignore-scripts", "--cache", process.argv[2],
    ...tarballs.slice(index, index + 12)], { stdio: "inherit" });
}
JS

node scripts/verify_packed_consumer.mjs --fixture all \
  --image "$image" --cache "$cache" --output "$root/consumer"
python3 tests/test_packed_matrix.py "$root/consumer" -v

version=$(node -p "require('./packages/astro/package.json').version")
archive="$root/consumer/wpmoo-astro-$version.tgz"
lock="$root/starter-lock.json"
node --input-type=module - "$archive" "$lock" <<'JS'
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("packages/astro/package.json"));
const seed = JSON.parse(readFileSync("tests/fixtures/astro-starter/package-lock.json"));
const sdk = seed.packages["node_modules/@wpmoo/astro"];
for (const field of ["version", "dependencies", "peerDependencies", "peerDependenciesMeta"]) {
  assert.deepEqual(sdk[field], manifest[field], "Starter lock differs on " + field);
}
sdk.integrity = "sha512-" + createHash("sha512").update(readFileSync(process.argv[2])).digest("base64");
writeFileSync(process.argv[3], JSON.stringify(seed, null, 2) + "\n");
JS
node scripts/verify_astro_starter.mjs --starter "$starter" --sdk "$archive" --lock "$lock" \
  --image "$image" --cache "$cache" --output "$root/starter"
python3 tests/test_astro_starter.py "$root/starter" -v
cmp "$archive" "$root/starter/wpmoo-astro-$version.tgz"
