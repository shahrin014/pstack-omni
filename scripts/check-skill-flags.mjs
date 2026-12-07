#!/usr/bin/env node
// The skill flag set is deliberate (issue #10): every pstack skill is
// explicit-load only on OpenCode, except setup-pstack, which stays discoverable
// so a new user can find it. skills/pstack-mode/references/opencode.md explains
// the behavior. This check fails when a skill is added or edited without
// revisiting that decision.
import { readdirSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const skillsDir = join(root, "skills")
const EXEMPT = new Set(["setup-pstack"])
const FLAG = /^disable-model-invocation:[ \t]*true[ \t]*$/m
const OPT_IN = /^[ \t]*opencode\/autoinvoke:[ \t]*true[ \t]*$/m

const problems = []
let flagged = 0
let discoverable = 0
let total = 0

for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const id = entry.name
  let body
  try {
    body = readFileSync(join(skillsDir, id, "SKILL.md"), "utf8")
  } catch {
    continue
  }
  total++

  const frontmatter = body.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ""
  const hasFlag = FLAG.test(frontmatter)
  const hasOptIn = OPT_IN.test(frontmatter)

  if (hasFlag && hasOptIn) {
    problems.push(`${id}: sets both disable-model-invocation and opencode/autoinvoke; keep one`)
  } else if (EXEMPT.has(id)) {
    if (hasFlag) problems.push(`${id}: must not set disable-model-invocation; it is the discoverable setup entry`)
    else discoverable++
  } else if (hasFlag) {
    flagged++
  } else if (hasOptIn) {
    discoverable++
  } else {
    problems.push(`${id}: add disable-model-invocation: true, or opencode/autoinvoke: true to opt in`)
  }
}

if (problems.length) {
  console.error("skill flag drift:")
  for (const problem of problems) console.error(`  ${problem}`)
  console.error("")
  console.error("The flag set is deliberate. Read skills/pstack-mode/references/opencode.md,")
  console.error("then update this check and the map together if the decision changes.")
  process.exit(1)
}

console.log(`skill flags match: ${flagged} explicit-load, ${discoverable} discoverable (${total} skills)`)
