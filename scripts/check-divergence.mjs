#!/usr/bin/env node
// Keep every intentional difference from the upstream baseline declared.
//
// `tools/forks.json` names each fork-only change and says why. The generated
// `tools/upstream-baseline.json` records the git blob id of each upstream file,
// so the check works in CI, where the local `refs/upstream/pstack` ref does not
// exist. The current side is the working tree (staged, unstaged, and untracked),
// so the check is useful before a commit as well as in CI.
//
// Usage:
//   node scripts/check-divergence.mjs           # check (default)
//   node scripts/check-divergence.mjs --check   # check
//   node scripts/check-divergence.mjs --write   # regenerate the manifest
//
// Run --write after an upstream sync moves refs/upstream/pstack, then reconcile
// tools/forks.json: add an entry for each new divergence, and drop any entry
// whose file now matches the new baseline.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REGISTRY_PATH = join(ROOT, "tools/forks.json");
const KINDS = new Set(["different", "added", "removed"]);

function git(args, encoding = "utf8") {
  return execFileSync("git", args, { cwd: ROOT, encoding, maxBuffer: 64 * 1024 * 1024 });
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function applyRenames(path, renames) {
  const entries = Object.entries(renames).sort((a, b) => b[0].length - a[0].length);
  for (const [from, to] of entries) {
    if (path === from) return to;
    if (path.startsWith(`${from}/`)) return to + path.slice(from.length);
  }
  return path;
}

// `git ls-tree` prints "<mode> <type> <oid>\t<path>". Keep the oid and path.
function treeOids(ref, scope) {
  const args = ["ls-tree", "-r", ref];
  if (scope.length > 0) args.push("--", ...scope);
  const oids = new Map();
  for (const line of git(args).split("\n")) {
    if (!line) continue;
    const [meta, path] = line.split("\t");
    oids.set(path, meta.split(" ")[2]);
  }
  return oids;
}

function lines(args) {
  return git(args)
    .split("\n")
    .filter((line) => line.length > 0);
}

function refExists(ref) {
  try {
    git(["rev-parse", "--verify", "--quiet", ref]);
    return true;
  } catch {
    return false;
  }
}

function hashWorkingFile(path) {
  // --path applies the same clean filters as `git add`, so a CRLF checkout
  // hashes to the stored blob id.
  return git(["hash-object", `--path=${path}`, "--", path]).trim();
}

function workingTreeOids(ref, scope) {
  const oids = new Map(treeOids(ref, scope));
  const pathspec = scope.length > 0 ? ["--", ...scope] : [];
  const changed = lines(["diff", "--name-only", "--no-renames", ref, ...pathspec]);
  for (const path of changed) {
    if (existsSync(join(ROOT, path))) oids.set(path, hashWorkingFile(path));
    else oids.delete(path);
  }
  for (const path of lines(["ls-files", "--others", "--exclude-standard", ...pathspec])) {
    oids.set(path, hashWorkingFile(path));
  }
  return oids;
}

function loadRegistry() {
  const registry = readJson(REGISTRY_PATH);
  const problems = [];
  if (!registry.baseline || typeof registry.baseline !== "object") {
    problems.push("missing baseline object");
  }
  if (!Array.isArray(registry.scope) || registry.scope.length === 0) {
    problems.push("missing scope array");
  }
  if (!registry.files || typeof registry.files !== "object") {
    problems.push("missing files object");
  }
  if (problems.length > 0) {
    throw new Error(`tools/forks.json is malformed: ${problems.join(", ")}`);
  }
  const baseline = registry.baseline;
  if (typeof baseline.ref !== "string" || baseline.ref.length === 0) {
    problems.push("baseline.ref must be a non-empty string");
  }
  if (typeof baseline.manifest !== "string" || baseline.manifest.length === 0) {
    problems.push("baseline.manifest must be a non-empty string");
  }
  if (!baseline.renames || typeof baseline.renames !== "object") {
    problems.push("baseline.renames must be an object");
  }
  for (const [path, entry] of Object.entries(registry.files)) {
    if (!KINDS.has(entry.kind)) {
      problems.push(`${path}: kind must be one of ${[...KINDS].join(", ")}`);
    }
    if (typeof entry.why !== "string" || entry.why.trim().length === 0) {
      problems.push(`${path}: why must be a non-empty string`);
    }
    if (typeof entry.since !== "string" || !/^[0-9a-f]{7,40}$/.test(entry.since)) {
      problems.push(`${path}: since must be a commit hash`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`tools/forks.json is malformed:\n  ${problems.join("\n  ")}`);
  }
  return registry;
}

function write(registry) {
  const { ref, manifest } = registry.baseline;
  if (!refExists(ref)) {
    throw new Error(
      `baseline ref ${ref} is missing. Recover it with the AGENTS.md sync section, then rerun.`,
    );
  }
  const commit = git(["rev-parse", ref]).trim();
  const tree = git(["rev-parse", `${ref}^{tree}`]).trim();
  const files = {};
  for (const [upstreamPath, oid] of treeOids(ref, registry.scope)) {
    const path = applyRenames(upstreamPath, registry.baseline.renames);
    if (path in files) {
      throw new Error(`rename maps two baseline files to ${path}`);
    }
    files[path] = oid;
  }
  const sorted = Object.fromEntries(Object.keys(files).sort().map((key) => [key, files[key]]));
  writeFileSync(join(ROOT, manifest), `${JSON.stringify({ commit, tree, files: sorted }, null, 2)}\n`);
  console.log(`wrote ${manifest}: ${Object.keys(sorted).length} files @ ${commit.slice(0, 7)}`);
}

function check(registry) {
  const manifest = readJson(join(ROOT, registry.baseline.manifest));
  const declared = registry.files;
  const problems = [];

  if (refExists(registry.baseline.ref)) {
    const localCommit = git(["rev-parse", registry.baseline.ref]).trim();
    if (localCommit !== manifest.commit) {
      problems.push(
        `${registry.baseline.manifest} is stale: it records ${manifest.commit.slice(0, 7)} ` +
          `but ${registry.baseline.ref} is ${localCommit.slice(0, 7)}. Run ` +
          `\`node scripts/check-divergence.mjs --write\`, then reconcile tools/forks.json.`,
      );
    }
  }

  const baseline = manifest.files ?? {};
  const current = workingTreeOids("HEAD", registry.scope);

  for (const [path, entry] of Object.entries(declared)) {
    if (entry.kind === "added") {
      if (path in baseline) {
        problems.push(`${path}: declared added, but the upstream baseline has this path`);
      }
    } else if (!(path in baseline)) {
      problems.push(`${path}: declared ${entry.kind}, but the upstream baseline has no such path`);
    }
  }

  for (const [path, expected] of Object.entries(baseline)) {
    if (!current.has(path)) {
      if (declared[path]?.kind !== "removed") {
        problems.push(`${path}: present upstream but missing here; declare it removed with a why`);
      }
      continue;
    }
    const actual = current.get(path);
    if (actual === expected) {
      if (declared[path]?.kind === "different") {
        problems.push(
          `${path}: declared different but now matches the baseline. Upstream may have ` +
            `adopted the fork change; drop the entry or re-diverge it.`,
        );
      }
    } else if (!declared[path]) {
      problems.push(
        `${path}: differs from the upstream baseline with no entry in tools/forks.json. ` +
          `Add { kind, since, why }, or revert the change.`,
      );
    } else if (declared[path].kind === "added") {
      problems.push(`${path}: declared added, but it is also in the upstream baseline`);
    } else if (declared[path].kind === "removed") {
      problems.push(`${path}: declared removed, but it is still present`);
    }
  }

  for (const path of current.keys()) {
    if (path in baseline) continue;
    const entry = declared[path];
    if (!entry) {
      problems.push(
        `${path}: not in the upstream baseline and not declared. Add it to tools/forks.json ` +
          `with kind added, or it is an undeclared fork.`,
      );
    } else if (entry.kind !== "added") {
      problems.push(`${path}: declared ${entry.kind}, but the upstream baseline has no such path`);
    }
  }

  if (problems.length > 0) {
    console.error(`divergence registry found ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  console.log(
    `divergence registry matches: ${Object.keys(declared).length} declared, ` +
      `${Object.keys(baseline).length} baseline files (${manifest.commit.slice(0, 7)})`,
  );
}

try {
  const registry = loadRegistry();
  if (process.argv.includes("--write")) write(registry);
  else check(registry);
} catch (error) {
  console.error(`check-divergence: ${error.message}`);
  process.exit(1);
}
