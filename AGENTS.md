# AGENTS.md

This file is read by AI coding agents (Claude Code, OpenAI Codex, Cursor, Gemini CLI, Aider, Devin, Copilot Coding Agent, opencode, and others) and by human contributors working in this repository. **Read this before making changes.**

The contents of `AGENTS.md`, `CLAUDE.md`, and `GEMINI.md` are intentionally identical. Edit one → mirror to the other two.

---

## License (non-negotiable)

Ungate UI is licensed under the **Apache License 2.0**. The license is what allows people to use, modify, and redistribute this project — including in proprietary or differently-licensed forks. **Do not undermine it.**

### Hard rules

1. **Do not modify, rename, move, or delete `LICENSE` or `NOTICE`.** Both files are required for downstream redistribution under Apache 2.0 §4.
2. **Do not remove or alter the copyright line** in `LICENSE` (Appendix) or `NOTICE`. Copyright holder: **Nguyen Tran** (`nguyen.tran.2002.work@gmail.com`). If you are forking under your own copyright, *add* your line — do not replace the existing one.
3. **Do not change the `license` or `author` fields** in `package.json` without a separate, deliberate decision by the project maintainer. Silently relicensing the project is a license violation.
4. **Do not introduce GPL, LGPL, AGPL, SSPL, or other copyleft dependencies.** They are incompatible with Apache-licensed downstream redistribution as proprietary or differently-licensed software. Prefer MIT, BSD, ISC, Apache-2.0, or other permissive licenses. If you genuinely need a copyleft dep, stop and ask the maintainer first.
5. **When copying code, prompts, or assets from another project**, verify its license is Apache-2.0-compatible. Add an entry to `NOTICE` attributing the source and preserving its original copyright line, per Apache 2.0 §4(c)–(d). Verbatim file imports must retain their original headers.
6. **Do not commit `.env`, API keys, tokens, credentials, or anything that looks like a secret.** `.env` is gitignored — keep it that way. Use `.env.example` for documenting the *shape* of required variables, never their values.

### Files to leave alone unless you know what you're doing

Any change to the files below is a license/policy matter, not a code matter. Ask the maintainer first:

- `LICENSE`
- `NOTICE`
- `package.json` (the `license`, `author`, `repository`, `homepage`, and `bugs` fields specifically)

---

## Project info

Open-source React frontend for a multi-model LLM chat app. The backend is not included in this repo. See [`README.md`](./README.md) for stack details, quick-start, and the backend API contract.

Maintainer: **Nguyen Tran** — `nguyen.tran.2002.work@gmail.com`
