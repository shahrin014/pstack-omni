#!/usr/bin/env node
// docs/harness/ is the browsable copy of the harness maps that ship inside
// skills/pstack-mode/references/. The skill copies are canonical: `npx skills
// add` ships skill folders only, so an installed skill must not read these
// pages from GitHub. Edit the canonical file, then run this script.
//
//   node scripts/sync-harness-docs.mjs          rewrite docs/harness/
//   node scripts/sync-harness-docs.mjs --check  fail when the copies drift
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const canonical = join(root, "skills/pstack-mode/references")
const docs = join(root, "docs/harness")
const files = ["lookups.md", "opencode.md", "claude-code.md"]

// Links in a shipped map resolve from the skill folder. The docs copy sits two
// levels deeper, so rewrite the ones that leave the references folder.
function forDocs(file, body) {
  const header = `<!-- Generated from skills/pstack-mode/references/${file}. Do not edit. Run \`node scripts/sync-harness-docs.mjs\`. -->\n\n`
  return header + body.replaceAll("](../playbooks/", "](../../skills/pstack-mode/playbooks/")
}

const check = process.argv.includes("--check")
const drifted = []

for (const file of files) {
  const want = forDocs(file, readFileSync(join(canonical, file), "utf8"))
  const target = join(docs, file)

  if (check) {
    let have = ""
    try {
      have = readFileSync(target, "utf8")
    } catch {}
    if (have !== want) drifted.push(file)
  } else {
    mkdirSync(docs, { recursive: true })
    writeFileSync(target, want)
  }
}

if (check) {
  if (drifted.length) {
    console.error(`docs/harness is out of date: ${drifted.join(", ")}`)
    console.error("run `node scripts/sync-harness-docs.mjs` and commit the result")
    process.exit(1)
  }
  console.log(`docs/harness matches skills/pstack-mode/references (${files.length} files)`)
} else {
  console.log(`wrote docs/harness from skills/pstack-mode/references (${files.length} files)`)
}
