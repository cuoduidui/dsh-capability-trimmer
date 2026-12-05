# Capability Trimmer (dsh-capability-trimmer)

Adds a "Capability Trimmer" panel to the DSH conversation view: everything the model can "see" — skills and MCP tools — becomes an **auditable, trimmable, reversible** list.

## The Problem It Solves

Every capability sitting in the model's view (skills, MCP tools) costs you two taxes:

1. **Token tax** — each capability's description lands in the system prompt. As more get mounted, your context budget is quietly eaten away;
2. **Mistake tax** — once capabilities overlap or descriptions turn vague, the model picks the wrong tool: wrong calls, retries, wasted turns, sometimes silently going off track.

And that "model's view" is normally a black box: how much the current preset actually mounts, which features overlap, which ones nobody uses — you can't see it, and there's been no place to act on it.

## What It Can Do

- **See everything at once**: all MCP tools, skills, and plugins mounted in the current preset, with counts and search;
- **Overlap detection**: reuses the capability-audit algorithm (description TF-IDF cosine + trigger words + name + shared terms), and for each pair recommends which one to keep, with reasons;
- **Registry-level actions**: keep one, disable the other — skills are shadowed by a same-name entry at the registry layer (the directory stays untouched, so the syncer restoring it is harmless); MCP tools are removed from the model's view entirely with a "use instead" note recorded. Takes effect immediately, reversible anytime;
- **False positives have an exit**: mark a pair as "not overlapping · ignore" (restorable anytime); if a skill's description is what's unclear, edit the SKILL.md right in the details dialog — overlap scores recompute after saving;
- **Impact check before disabling**: the upstream/downstream graph shows which skills mention it in their bodies and how strongly (must / often / optional), so the blast radius is obvious at a glance;
- **Bilingual UI**: Chinese and English copy follow the "Interface language" setting.

## One Sentence

> A manager for the model's capability view: you can see it, you can trim it, and you can undo your trims.

## Boundaries

- Plugin rows are read-only: preset plugin compositions have no per-row runtime toggle, so the panel only displays them;
- MCP tool descriptions are served by the MCP server and cannot be edited locally — only disable + "use instead";
- Upstream/downstream references come from scanning skill bodies for mentions, not from runtime call graphs.

## Security

- The panel routes accept same-origin requests only: `Host` must be loopback (or the listener's own address), an `Origin` must match, and `sec-fetch-site: cross-site` is refused;
- When the host provides `connection`, DSH's own `connection.admit()` (browser login) runs on top, so an unauthenticated request is answered 401;
- State stays local (`~/.dsh/capability-trimmer.json` plus skill shadows), nothing is uploaded, and the plugin makes no external network requests.
