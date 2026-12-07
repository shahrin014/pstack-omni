# Set up pstack

In this page you install the plugin, pick which models pstack uses, and run your first task. Setup is one command plus a short conversation.

## Install the plugin

In OpenCode, install the [pstack-omni-opencode](https://github.com/shahrin014/pstack-omni-opencode) adapter. It is an OpenCode git plugin that syncs the `skills/` and `agents/` here, installs the `pstack-omni` subagent, and keeps both updated. Project-local and global installs are both supported.

```bash
opencode plugin add github:shahrin014/pstack-omni-opencode#main
```

If you would rather not use the adapter, the [skills cli](https://skills.sh/docs/cli) (Node 22.20 or later) installs the skills on their own. `-g` makes them available to every project; drop it to install into the current project's skills root instead. You then install the subagent by copying it into place; the file is ready for OpenCode and needs no edits:

```bash
npx skills add shahrin014/pstack-omni -a opencode -g --skill '*' -y
mkdir -p ~/.config/opencode/agents
curl -fsSL https://raw.githubusercontent.com/shahrin014/pstack-omni/main/agents/pstack-omni.md \
  > ~/.config/opencode/agents/pstack-omni.md
```

OpenCode loads a skill by id rather than a slash command, so ask for `@pstack-mode` where Cursor takes `/pstack-mode`. Later, `npx skills update` moves the installed skills to newer commits.

In Claude Code:

```bash
npx skills add shahrin014/pstack-omni -a claude-code -g --skill '*' -y
```

`pstack-mode` delegates to the `pstack-omni` subagent, so install that too. The [Claude Code adapter](../harness/claude-code.md) covers installing it under `~/.claude/agents/` and the other differences. Claude Code loads a skill by name, so ask for `/pstack-mode`; `/setup-pstack` writes `~/.config/pstack/models.json` and renders it to `~/.claude/rules/pstack-models.md`.

Do not install pstack-claude alongside this fork. Both projects register `pstack-` skill and agent ids, so one harness must pick one project; a second `pstack-` registration is an installation collision, not a shared namespace.

## Pick your models

Run:

```text
/setup-pstack
```

[`/setup-pstack`](../../skills/setup-pstack/SKILL.md) detects the models you have access to, asks for a reasoning budget, shows you each role (code delegates, judgment, the review panels), and asks what you want. Answer the questions. It writes `~/.config/pstack/models.json`, the one place pstack's per-role models live, then renders it into what your harness reads: `~/.cursor/rules/pstack-models.mdc` in Cursor, `~/.claude/rules/pstack-models.md` in Claude Code, and the agent `model:` lines in OpenCode.

The defaults are the same as the `large` budget. Code, prose, and judgment run on Opus 5.5 at `xhigh` reasoning, and the review panels and swarm workers run at `high`. No role runs above `xhigh`. Outside a review panel, Fable 5.2 runs only when you name it for a task or after two Opus 5.5 runs of the same brief fail their check. `medium` lowers each role one level and `small` lowers it two, and both spend fewer tokens.

You only override what you care about. A role missing from the config runs on the session model. To change one, rerun `/setup-pstack`. A rerun keeps any role whose model differs from the default, so a config written before a default changed still pins the old one until you rerun.

You might be wondering what happens if you use Auto. Set a role to `inherit-parent` and pstack omits the subagent `model` field, so the subagent inherits your parent chat model. It is not a model slug. For a panel role the value is a list, and one subagent runs per entry, so the list length sets the panel size. Setup also configures `swarm workers`, the default model for every `/swarm` worker unless a race names a model for each arm.

On OpenCode, `/setup-pstack` writes the same config, then has no rule file to render. It ensures the `pstack-omni` subagent you installed above exists, creating it from the repo's `agents/pstack-omni.md` if it is missing, and puts the `feature, refactoring` role on its `model:` line. It sets no `default_agent`, because `pstack-omni` is a `mode: subagent` delegate: ask for `@pstack-mode` to get the pstack-mode style. The other roles have no agent to hold them, so they stay in the config. Leave the `model:` line off, or set it to `inherit-parent`, so the subagent inherits the session model. Steps that need Cursor-only tooling, such as bugbot, automations, cloud agents, and `/loop`, have no OpenCode equivalent.

## Accept the verification offers, or don't

At the end of setup, `/setup-pstack` looks for a way to prove app behavior in your project, either a `verify-*` skill or an existing harness. If it finds neither, it offers once to generate one with [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md).

Say yes and it writes `verify-<app>/` under the project skills root, a project-local skill that teaches agents to drive your app the way a user does. The [lookups](../harness/lookups.md#skills-roots) page names that root per harness. It proves the skill works once before handing it over. Say no and setup moves on. You can run `/create-verification-skill` yourself any time. [Verify and ship](./06-verify-and-ship.md#create-a-project-verification-skill) covers it in depth.

If you're new to pstack, say yes. An agent that can check its own work keeps going until the check passes. An agent that can't hands every result back to you to check by hand. Of everything in this guide, the verification skill pays off the most.

Then setup offers once to generate a formal verification skill with [`/create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md), unless the project already has one. Tests check the cases someone thought to write. A formal verification skill checks one key property of your code, such as "a job never runs twice at once", in every case within a stated scope. Say yes when your code has concurrency, retries, a state machine, or a parser, where a bug is costly and tests rarely reach the case that breaks. Otherwise say no, and run it later if that changes. [Verify and ship](./06-verify-and-ship.md#prove-a-property-with-a-formal-verification-skill) covers it.

After setup, start a new chat. The rendered rule or agents apply to new sessions.

## Keep the cost in check

pstack spends extra tokens on subagents and review panels. That's the price of the rigor. To spend fewer:

- Rerun `/setup-pstack` and pick a smaller reasoning budget or cheaper models. A strong model in the main chat with cheaper, faster models in the code roles is a good split.
- Set a role to `inherit-parent` so it runs on the chat's own model.
- Shorten a panel list. Each entry runs one subagent.
- Save `/pstack-mode` for work that needs rigor. A small, obvious edit doesn't.

## Run your first task

Pick something real but small, and describe it the way you'd describe it to a colleague:

```text
/pstack-mode add a --json flag to this command. text output stays byte-identical. verify both.
```

Watch the todo list. Its first items are the matched playbook's steps copied in, the Feature playbook for this prompt.

From here you can type normal follow-ups. To keep `/pstack-mode` on for the whole chat, pick it from the `/` menu with Option+Enter (Mac) or Alt+Enter (Windows) instead of Enter. That makes it a [Custom Mode](https://cursor.com/docs/skills#using-a-skill-as-a-custom-mode), which stays in context on every turn until you exit it. Custom Modes are available in the Agents Window and the CLI. Plain Enter attaches the skill to one message, and it fades as the chat moves on.

Next: [Route work through `/pstack-mode`](./02-pstack-mode.md).
