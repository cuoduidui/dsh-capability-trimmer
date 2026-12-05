/**
 * capability-trimmer, Host half.
 *
 * Serves one JSON endpoint under the local web origin. The Client half is the
 * settings page; it only renders and calls this endpoint.
 *
 * Two levers, both at the registry layer (v2 — the model never sees a
 * disabled capability, and no filesystem move can be undone by sync):
 *
 *  - Tools: this plugin's own state file is the persisted truth for disables,
 *    and enforcement is `agent.ctx.tools.restrict({deny})` per agent scope. A
 *    restricted-away global reads as absent — no schema in the model view, no
 *    call to deny in the first place. agent/created mounts it for every new
 *    agent, agents.list() is swept for live ones, and tools/change retries
 *    names whose MCP server registered late. A sibling `~/.dsh/tool-gate.json`
 *    (written by the separate tool-gate plugin, if installed) is merged
 *    read-only so its denies still show up — read, never written.
 *
 *  - Skills: `ctx.skills.register()` plants a runtime shadow (rank 250,
 *    above the disk user layers 400/500) with invocation
 *    {modelInvocable:false, userInvocable:false}. The catalog filter and the
 *    skill loader both refuse it, so neither the model nor the user sees the
 *    skill, while the directory can be re-synced back freely — the shadow
 *    outranks it in the registry, not on disk.
 */

import { existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync, renameSync, symlinkSync, unlinkSync, writeFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const name = 'capability-trimmer'
export const inject = ['webServer', 'tools', 'skills', 'agents', 'workingDirectory']

/** The browser module id: DSH requires it to equal the package name. */
const PACKAGE_NAME = 'dsh-capability-trimmer'

const GATE_FILE = join(homedir(), '.dsh', 'tool-gate.json')
const STATE_FILE = join(homedir(), '.dsh', 'capability-trimmer.json')
const DISABLED_SKILLS = join(homedir(), '.dsh', 'skills-disabled')
const DIAG_FILE = join(homedir(), '.dsh', 'capability-trimmer.diag.json')

/** Same user-level roots DSH's filesystem skill provider reads: ~/.agents/skills
 * and ~/.dsh/skills. Project-level, custom, and bundled roots depend on the
 * session cwd and stay out of this global view; other harnesses' directories
 * (~/.claude, ~/.cursor, …) are not part of the model's view at all. */
const SKILL_ROOTS = [
  join(homedir(), '.agents', 'skills'),
  join(homedir(), '.dsh', 'skills'),
]

const MAX_BODY = 64 * 1024

function readJSON(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

function writeJSON(file, value) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

/** One-line description from SKILL.md frontmatter, or its first prose line. */
function describeSkill(dir) {
  try {
    const text = readFileSync(join(dir, 'SKILL.md'), 'utf8')
    const front = text.match(/^---\n([\s\S]*?)\n---/)
    if (front) {
      const line = front[1].match(/^description:\s*(.+)$/m)
      if (line) return line[1].replace(/^["']|["']$/g, '').slice(0, 240)
    }
    const prose = text.split('\n').find((row) => row.trim() && !row.startsWith('#') && !row.startsWith('---'))
    return (prose ?? '').trim().slice(0, 240)
  } catch {
    return ''
  }
}

/** 把新描述写回 SKILL.md frontmatter 的 description（单行双引号），返回写入的文件路径。 */
export function setSkillDescription(name, description) {
  const record = skillInventory().find((row) => row.name === name)
  if (!record || !record.dir) throw new Error(`找不到技能 ${name} 的本地目录`)
  const safe = String(description).replace(/\s+/g, ' ').trim().slice(0, 240)
  if (!safe) throw new Error('描述不能为空')
  const file = join(record.dir, 'SKILL.md')
  const text = readFileSync(file, 'utf8')
  const line = `description: ${JSON.stringify(safe)}`
  let out
  const front = text.match(/^---\n([\s\S]*?)\n---/)
  if (front) {
    const lines = front[1].split('\n')
    const at = lines.findIndex((row) => /^description:/.test(row))
    if (at === -1) {
      lines.unshift(line)
    } else {
      let end = at + 1
      // 块标量（description: | / >）：连同后续缩进行一起替换
      if (/^description:\s*[|>]/.test(lines[at])) {
        while (end < lines.length) {
          if (lines[end].trim() === '' || /^\s/.test(lines[end])) { end += 1; continue }
          break
        }
      }
      lines.splice(at, end - at, line)
    }
    out = `---\n${lines.join('\n')}\n---` + text.slice(front[0].length)
  } else {
    out = `---\n${line}\n---\n\n${text}`
  }
  writeFileSync(file, out)
  return file
}


export function skillInventory() {
  const byName = new Map()
  for (const root of SKILL_ROOTS) {
    let entries
    try {
      entries = readdirSync(root, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      const dir = join(root, entry.name)
      if (!existsSync(join(dir, 'SKILL.md'))) continue
      if (!byName.has(entry.name)) byName.set(entry.name, { name: entry.name, copies: [], description: '', dir: '' })
      const record = byName.get(entry.name)
      if (!record.dir) record.dir = dir
      const link = lstatSync(dir).isSymbolicLink()
      record.copies.push({ root: root.replace(homedir(), '~'), link })
      if (!record.description) record.description = describeSkill(dir)
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
}

const escapeRe = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 一个技能的全部说明文本：SKILL.md 正文 + references/ 下的 markdown。 */
function readCorpus(dir) {
  const parts = []
  try {
    parts.push(readFileSync(join(dir, 'SKILL.md'), 'utf8'))
  } catch {}
  try {
    for (const file of readdirSync(join(dir, 'references'))) {
      if (!file.endsWith('.md')) continue
      try {
        parts.push(readFileSync(join(dir, 'references', file), 'utf8'))
      } catch {}
    }
  } catch {}
  return parts.join('\n')
}

/**
 * 上下游关系是文本层面的：扫描每个已启用技能的正文，统计它点名了哪些工具与技能。
 * 这只能证明“文档里写了”，不能证明运行时一定调用；但对“禁用后哪个技能会退化”，
 * 这是唯一可靠的信号。全名总是算数；短名至少 6 字符，避免 read/edit 之类的误报。
 *
 * 三张表：
 *  toolUse / skillUse —— 谁引用了它（上游），Map<目标, Map<引用者, 命中次数>>
 *  refsBy             —— 它引用了谁（下游），Map<技能, Map<目标, 命中次数>>
 */
export function crossReference(skills, mcps) {
  const corpora = []
  for (const skill of skills) {
    if (!skill.enabled || !skill.dir) continue
    const text = readCorpus(skill.dir)
    if (text) corpora.push({ name: skill.name, text })
  }

  const toolKeys = new Map()
  const kindOf = new Map()
  for (const mcp of mcps) {
    for (const tool of mcp.tools) {
      toolKeys.set(tool.name, [...(toolKeys.get(tool.name) ?? []), tool.name])
      kindOf.set(tool.name, 'tool')
      if (tool.tool.length >= 6) toolKeys.set(tool.tool, [...(toolKeys.get(tool.tool) ?? []), tool.name])
    }
  }
  for (const skill of skills) kindOf.set(skill.name, 'skill')
  const skillNames = skills.filter((skill) => skill.enabled).map((skill) => skill.name)

  // 长名在前：否则 db_get 会吃掉 db_get_enum 的匹配
  const byLength = (a, b) => b.length - a.length
  const toolRe = toolKeys.size
    ? new RegExp(`\\b(${[...toolKeys.keys()].sort(byLength).map(escapeRe).join('|')})\\b`, 'g')
    : null
  const skillRe = skillNames.length
    ? new RegExp(`\\b(${skillNames.slice().sort(byLength).map(escapeRe).join('|')})\\b`, 'g')
    : null

  const bump = (map, outer, inner) => {
    if (!map.has(outer)) map.set(outer, new Map())
    const row = map.get(outer)
    row.set(inner, (row.get(inner) ?? 0) + 1)
  }
  const toolUse = new Map()
  const skillUse = new Map()
  const refsBy = new Map()
  for (const { name, text } of corpora) {
    if (toolRe) {
      for (const match of text.matchAll(toolRe)) {
        for (const full of toolKeys.get(match[1]) ?? []) {
          bump(toolUse, full, name)
          bump(refsBy, name, full)
        }
      }
    }
    if (skillRe) {
      for (const match of text.matchAll(skillRe)) {
        if (match[1] === name) continue
        bump(skillUse, match[1], name)
        bump(refsBy, name, match[1])
      }
    }
  }
  return { toolUse, skillUse, refsBy, kindOf }
}

/** 命中次数 → 强度档。阈值是经验值，页面上要明示口径。 */
export const strengthOf = (hits) => (hits >= 3 ? 'must' : hits >= 2 ? 'often' : 'optional')

/** 引用明细：名字 + 命中次数 + 强度档，按次数降序。确认框用它分档警示。 */
const detailOf = (map) => [...(map ?? new Map()).entries()]
  .map(([name, hits]) => ({ name, hits, strength: strengthOf(hits) }))
  .sort((a, b) => b.hits - a.hits || a.name.localeCompare(b.name))


/**
 * v2: 禁用不再动文件系统。持久层只记名字，运行时由注册表影子压制；
 * 旧的 move/unlink undo log 保留，enable 时仍可重放（目录可能真被移走过）。
 */
function disableSkill(name, state) {
  state.disabledSkills[name] = state.disabledSkills[name] ?? []
  return 0
}

function disableSkillLegacy(name, state) {
  const actions = []
  for (const root of SKILL_ROOTS) {
    const dir = join(root, name)
    let stat
    try {
      stat = lstatSync(dir)
    } catch {
      continue
    }
    if (stat.isSymbolicLink()) {
      const target = readlinkSync(dir)
      unlinkSync(dir)
      actions.push({ type: 'unlink', path: dir, target })
      continue
    }
    mkdirSync(DISABLED_SKILLS, { recursive: true })
    let target = join(DISABLED_SKILLS, name)
    for (let i = 2; existsSync(target); i += 1) target = join(DISABLED_SKILLS, `${name}__${i}`)
    renameSync(dir, target)
    actions.push({ type: 'move', from: dir, to: target })
  }
  state.disabledSkills[name] = actions
  return actions.length
}

/** Replay a disable's actions backwards. A root that already came back is skipped. */
function enableSkill(name, state) {
  const actions = state.disabledSkills[name] ?? []
  for (const action of [...actions].reverse()) {
    try {
      if (action.type === 'unlink') {
        if (!existsSync(action.path)) symlinkSync(action.target, action.path, 'dir')
      } else if (existsSync(action.to)) {
        mkdirSync(dirname(action.from), { recursive: true })
        renameSync(action.to, action.from)
      }
    } catch {
      // Left in place; the inventory read reports the true state next time.
    }
  }
  delete state.disabledSkills[name]
  return actions.length
}

let runtimeState

/**
 * ── 注册表层禁用（root fix）───────────────────────────────────────────
 * 旧机制：移技能目录 + 执行时 guard 拦截。两个缺陷：同步器会把目录铺回来；
 * 被拦工具对模型仍可见（白白占上下文，模型还会尝试调用）。
 * 新机制：技能在 skills 注册表挂 runtime 影子（rank 250 压过磁盘 user 层
 * 400/500，invocation 双 false → 目录与 skill 工具双双拒绝）；工具在每个
 * agent 的 scope 上 restrict（reads as absent，模型视野直接没有）。
 * 目录爱被谁同步回来都无所谓——影子在注册表层压着。
 */

const RESTRICT_LOG = new Set()

/** 对一个 agent scope 挂工具 restriction。未知名（如 MCP 尚未连上）跳过并留待 tools/change 重试。 */
function restrictAgentTools(ctx, agent, disposers) {
  const deny = deniedTools()
  if (deny.length === 0 || !agent?.ctx?.tools) return
  const known = new Set(ctx.tools.schemas().map((schema) => schema.name))
  const applicable = deny.filter((name) => known.has(name))
  const pending = deny.filter((name) => !known.has(name))
  for (const name of pending) {
    if (!RESTRICT_LOG.has(name)) {
      RESTRICT_LOG.add(name)
      ctx.logger?.warn?.(`capability-trimmer: tool "${name}" not yet in global registry; will retry on tools/change`)
    }
  }
  if (applicable.length === 0) return
  try {
    const dispose = agent.ctx.tools.restrict({ deny: applicable })
    disposers.set(agent.id, dispose)
  } catch (error) {
    ctx.logger?.warn?.(`capability-trimmer: restrict failed for agent ${agent.id}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** 重建所有存活 agent 的 restriction。restrictions 只会相交，所以整组 dispose 再重挂。 */
function rebuildToolRestrictions(ctx) {
  const deny = deniedTools()
  for (const [id, dispose] of runtimeState.toolDisposers) {
    try {
      dispose()
    } catch {
      // Agent may already be gone; the next agent/disposed sweep clears it.
    }
    runtimeState.toolDisposers.delete(id)
  }
  if (deny.length === 0) return
  for (const agent of ctx.agents.list()) {
    restrictAgentTools(ctx, agent, runtimeState.toolDisposers)
  }
}

/**
 * 给一个被禁技能挂 runtime 影子，注册进 agent 自己的 scope 层。
 * 注册表是"nearest layer wins outright"：agent 层比全局层/用户层/任何外层都近，
 * 所以这里的同名影子无条件压过磁盘条目和其他运行时注册，修复了全局层影子
 * 被更近 scope 层（或更晚注册的同名条目）穿透的泄漏。
 * agent.ctx 拿不到 skills 时回退注册到全局层（旧行为，聊胜于无）。
 */
function registerSkillShadowForAgent(ctx, agent, name, disposers) {
  const key = agent ? agent.id + ':g:' + name : 'global:g:' + name
  if (disposers.has(key)) return
  const register = (target) => target.skills.register({
    name,
    description: SHADOW_DESC,
    whenToUse: '此技能已被禁用：影子条目占住名字，模型目录与 skill 工具都不会加载它。',
    invocation: { modelInvocable: false, userInvocable: false },
  })
  try {
    if (agent?.ctx?.skills) {
      runtimeState.shadowPaths.set(key, 'agent-layer')
      disposers.set(key, register(agent.ctx))
    } else {
      runtimeState.shadowPaths.set(key, 'global-fallback')
      disposers.set(key, register(ctx))
      if (!RESTRICT_LOG.has('shadow-global:' + name)) {
        RESTRICT_LOG.add('shadow-global:' + name)
        ctx.logger?.warn?.(`capability-trimmer: agent ctx lacks skills; shadow "${name}" fell back to global layer`)
      }
    }
  } catch (error) {
    runtimeState.shadowPaths.set(key, 'register-failed')
    ctx.logger?.warn?.(`capability-trimmer: skill shadow "${name}" failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** 按持久层事实源重建：全卸再重挂，每个存活 agent 一份 agent 层影子。 */
function rebuildSkillShadows(ctx) {
  const disabled = Object.keys(readJSON(STATE_FILE, { disabledSkills: {} }).disabledSkills ?? {})
  const disposers = runtimeState.skillShadowDisposers
  for (const [key, dispose] of [...disposers.entries()]) {
    try {
      dispose()
    } catch {
      // Fiber teardown may already have disposed it.
    }
    disposers.delete(key)
  }
  if (disabled.length === 0) return
  for (const agent of ctx.agents.list()) {
    for (const name of disabled) registerSkillShadowForAgent(ctx, agent, name, disposers)
  }
}

/** 一次性把运行时态（影子 + restriction）对齐到持久层，并触发影子压制审计。 */
function applyRuntime(ctx) {
  rebuildSkillShadows(ctx)
  rebuildToolRestrictions(ctx)
  void auditSkillShadows(ctx)
}

/**
 * 影子压制审计：按每个存活 agent 的视角查一遍禁用技能是否真的被压住
 * （skills.list({scope: agent}) 与 skill 工具/目录快照同口径），
 * 结果落盘到 shadow-audit 文件，供诊断“禁了还能加载”的泄漏到底漏在哪一层。
 */
const SHADOW_AUDIT_FILE = join(homedir(), '.dsh', 'capability-trimmer.shadow-audit.json')
const SHADOW_DESC = '已由能力裁剪禁用（注册表层影子覆盖）'
let shadowAuditSeq = 0
async function auditSkillShadows(ctx) {
  const seq = ++shadowAuditSeq
  const disabled = Object.keys(readJSON(STATE_FILE, { disabledSkills: {} }).disabledSkills ?? {})
  if (disabled.length === 0) return
  const agents = ctx.agents.list()
  const cwdOf = async (agent) => {
    try {
      return await ctx.workingDirectory?.ensure?.(agent)
    } catch {
      return undefined
    }
  }
  // 与 skill 工具同口径：scope=agent + cwd。缺 cwd 会让 fs provider 被跳过，视图不可信。
  const checkView = async (agent, cwd) => {
    const lookup = agent === undefined ? (cwd === undefined ? {} : { cwd }) : { scope: agent, ...(cwd === undefined ? {} : { cwd }) }
    const view = await ctx.skills.list(lookup)
    const result = {}
    for (const name of disabled) {
      const row = view.find((row) => row.name === name)
      result[name] = !row || row.invocation?.modelInvocable === false || row.description === SHADOW_DESC
    }
    return result
  }
  const perAgent = []
  for (const agent of agents) {
    const entry = { id: agent?.id ?? 'unknown' }
    try {
      entry.suppressed = await checkView(agent, await cwdOf(agent))
    } catch (cause) {
      entry.error = cause instanceof Error ? cause.message : String(cause)
    }
    perAgent.push(entry)
  }
  let globalView = null
  if (agents.length > 0) {
    try {
      globalView = await checkView(undefined, await cwdOf(agents[0]))
    } catch {
      globalView = null
    }
  }
  if (seq !== shadowAuditSeq) return
  const shadowPaths = {}
  for (const [key, path] of runtimeState.shadowPaths.entries()) shadowPaths[key] = path
  try {
    writeFileSync(SHADOW_AUDIT_FILE, JSON.stringify({ at: new Date().toISOString(), agentCount: agents.length, shadowPaths, globalView, agents: perAgent }, null, 2))
  } catch {
    // 审计写盘失败不影响主流程。
  }
}
/**
 * Deny entries as a Map(tool → use). Own state file is the source of truth;
 * the sibling tool-gate plugin's file is merged read-only for interop.
 * Accepts both the string and object entry forms in either file.
 */
function denyEntries() {
  const out = new Map()
  const collect = (entries) => {
    for (const entry of entries ?? []) {
      const tool = typeof entry === 'string' ? entry : entry?.tool
      if (typeof tool !== 'string' || !tool || out.has(tool)) continue
      out.set(tool, typeof entry === 'object' && entry?.use ? String(entry.use) : '')
    }
  }
  collect(readJSON(STATE_FILE, {}).deniedTools)
  collect(readJSON(GATE_FILE, { deny: [] }).deny)
  return out
}

function deniedTools() {
  return [...denyEntries().keys()]
}

export function setToolEnabled(tool, enabled, use = '') {
  const state = readJSON(STATE_FILE, {})
  const deny = (state.deniedTools ?? []).filter((entry) => entry?.tool !== tool)
  if (!enabled) {
    deny.push({
      tool,
      reason: use ? `与 ${use} 职责重合，保留后者` : '在能力裁剪页关闭',
      use,
    })
  }
  state.deniedTools = deny
  writeJSON(STATE_FILE, state)
}

/**
 * One mode's skill view.
 *
 * The mode is a preset composition, and compositionInventory() is the only
 * honest source for it: it lists that preset's plugin rows with each row's
 * enablement. The skill list itself comes from the skill roots on disk, because
 * no registry exposes a per-mode skill set without an Agent context.
 */
/** /mode 时算好的交叉引用缓存在这里；/graph 只读，不重扫语料。 */
export const xrefCache = { at: 0, toolUse: null, skillUse: null, refsBy: null, kindOf: null, labels: null }

/**
 * 一个能力的上下游图。上游=谁在正文里点名它，下游=它的正文点名了谁。
 * 强度按命中次数分档：≥3 必须 / 2 常用 / 1 可有可无——阈值是经验值，
 * 页面上明示口径，不冒充客观真理。
 */
export function buildGraph(kind, name) {
  const { toolUse, skillUse, refsBy, kindOf, labels } = xrefCache
  const meta = (target) => ({
    name: target,
    kind: kindOf?.get(target) ?? 'skill',
    label: labels?.get(target)?.label ?? target,
    server: labels?.get(target)?.server ?? null,
    hits: 0,
    strength: 'optional',
  })
  const upstreamMap = kind === 'skill' ? skillUse?.get(name) : toolUse?.get(name)
  const upstream = [...(upstreamMap ?? new Map()).entries()]
    .map(([who, hits]) => ({ ...meta(who), hits, strength: strengthOf(hits) }))
    .sort((a, b) => b.hits - a.hits || a.label.localeCompare(b.label))
  const downstream = kind === 'skill'
    ? [...(refsBy?.get(name) ?? new Map()).entries()]
      .map(([target, hits]) => ({ ...meta(target), hits, strength: strengthOf(hits) }))
      .sort((a, b) => b.hits - a.hits || a.label.localeCompare(b.label))
    : []
  return {
    kind,
    name,
    label: labels?.get(name)?.label ?? name,
    description: xrefCache.descOf?.get(name) ?? '',
    upstream,
    downstream,
    at: xrefCache.at || null,
  }
}

async function buildMode(ctx, presetId) {
  const state = readJSON(STATE_FILE, { disabledSkills: {} })
  state.disabledSkills ??= {}
  const skills = skillInventory().map((skill) => ({
    ...skill,
    enabled: !(skill.name in state.disabledSkills),
  }))

  let preset = null
  let skillRows = []
  let plugins = []
  let error = null
  try {
    const service = ctx.get?.('agentPresets')
    const inventory = (await service?.compositionInventory?.()) ?? []
    const roster = (await service?.list?.()) ?? []
    const picked = inventory.find((row) => row.id === presetId)
      ?? inventory.find((row) => row.isDefault)
      ?? inventory[0]
      ?? null
    if (picked) {
      const meta = roster.find((row) => row.id === picked.id)
      preset = { id: picked.id, name: meta?.name ?? picked.name ?? picked.id, isDefault: Boolean(picked.isDefault) }
      plugins = (picked.rows ?? []).map((row) => ({
        module: row.moduleName,
        enabled: row.enabled === true,
        condition: row.condition ?? null,
      }))
      skillRows = plugins.filter((row) => /skill/i.test(row.module))
    }
  } catch (cause) {
    error = cause instanceof Error ? cause.message : String(cause)
  }

  const skillProviderOn = skillRows.length === 0 ? true : skillRows.some((row) => row.enabled)

  // MCP tools live in the tool registry under mcp__<server>__<tool>; the registry
  // has no per-server object, so the name is the only grouping key there is.
  const useOf = denyEntries()
  const denied = new Set(useOf.keys())
  const byServer = new Map()
  try {
    for (const schema of ctx.tools.schemas()) {
      if (!schema.name.startsWith('mcp__')) continue
      const rest = schema.name.slice('mcp__'.length)
      const cut = rest.indexOf('__')
      const server = cut < 0 ? rest : rest.slice(0, cut)
      if (!byServer.has(server)) byServer.set(server, [])
      byServer.get(server).push({
        name: schema.name,
        tool: cut < 0 ? rest : rest.slice(cut + 2),
        description: (schema.description ?? '').slice(0, 200),
        enabled: !denied.has(schema.name),
        use: useOf.get(schema.name) ?? '',
      })
    }
  } catch (cause) {
    error ??= cause instanceof Error ? cause.message : String(cause)
  }
  const mcps = [...byServer.entries()]
    .map(([server, tools]) => ({
      server,
      tools: tools.sort((a, b) => a.tool.localeCompare(b.tool)),
      on: tools.filter((tool) => tool.enabled).length,
    }))
    .sort((a, b) => b.tools.length - a.tools.length)

  const { toolUse, skillUse, refsBy, kindOf } = crossReference(skills, mcps)
  const labels = new Map()
  const descOf = new Map()
  for (const skill of skills) {
    labels.set(skill.name, { label: skill.name, kind: 'skill' })
    descOf.set(skill.name, skill.description ?? '')
  }
  for (const mcp of mcps) {
    for (const tool of mcp.tools) {
      labels.set(tool.name, { label: tool.tool, kind: 'tool', server: mcp.server })
      descOf.set(tool.name, tool.description ?? '')
      tool.usedBy = [...(toolUse.get(tool.name) ?? new Map()).keys()]
      tool.usedByDetail = detailOf(toolUse.get(tool.name))
    }
  }
  for (const skill of skills) {
    skill.usedBy = [...(skillUse.get(skill.name) ?? new Map()).keys()]
    skill.usedByDetail = detailOf(skillUse.get(skill.name))
  }
  Object.assign(xrefCache, { at: Date.now(), toolUse, skillUse, refsBy, kindOf, labels, descOf })

  // 重合检测复用 capability-audit 的算法，只把语料换成当前模式里启用的能力。
  // 插件行不参与：它们的模块名没有描述，算出来的相似度只是噪音。
  state.ignoredPairs ??= []
  const ignored = new Set(state.ignoredPairs)
  let overlaps = []
  try {
    const module = await import(new URL('./core.mjs', import.meta.url).href)
    const lookup = new Map()
    const records = []
    for (const skill of skills) {
      if (!skill.enabled) continue
      lookup.set(skill.name, { kind: 'skill', name: skill.name, description: skill.description ?? '' })
      records.push({ kind: 'skill', label: skill.name, description: skill.description ?? '', source: 'skills' })
    }
    for (const mcp of mcps) {
      for (const tool of mcp.tools) {
        if (!tool.enabled) continue
        lookup.set(tool.tool, { kind: 'tool', name: tool.name, description: tool.description ?? '' })
        records.push({ kind: 'tool', label: tool.tool, description: tool.description ?? '', source: mcp.server })
      }
    }
    const result = module.audit(records, { minScore: 0.25, top: 20 })
    const dependentsMapOf = (side) => (side.kind === 'skill'
      ? skillUse.get(side.name)
      : toolUse.get(side.name))
    overlaps = result.pairs.filter((pair) => !ignored.has(`${pair.left}\u0000${pair.right}`)).map((pair) => {
      const left = { label: pair.left, ...(lookup.get(pair.left) ?? { kind: pair.leftKind, name: pair.left }) }
      const right = { label: pair.right, ...(lookup.get(pair.right) ?? { kind: pair.rightKind, name: pair.right }) }
      const leftMap = dependentsMapOf(left)
      const rightMap = dependentsMapOf(right)
      const leftDeps = [...(leftMap ?? new Map()).keys()]
      const rightDeps = [...(rightMap ?? new Map()).keys()]
      return {
        key: `${pair.left}\u0000${pair.right}`,
        left: { ...left, usedBy: leftDeps, usedByDetail: detailOf(leftMap) },
        right: { ...right, usedBy: rightDeps, usedByDetail: detailOf(rightMap) },
        bothMention: leftDeps.filter((name) => rightDeps.includes(name)),
        score: pair.score,
        reasons: pair.reasons,
      }
    })
  } catch (cause) {
    // 缺少旁路的 core.mjs 时降级为“没有重合”，不影响其余功能
    overlaps = []
  }

  return {
    preset,
    plugins,
    mcps,
    overlaps,
    ignoredOverlaps: (state.ignoredPairs ?? []).map((key) => {
      const [left, right] = key.split('\u0000')
      return { key, left, right }
    }),
    overlapFloor: 0.25,
    skillProviderOn,
    error,
    skills: skills.map(({ dir, ...rest }) => rest),
    counts: {
      plugins: plugins.length,
      pluginsOn: plugins.filter((row) => row.enabled).length,
      skills: skills.length,
      skillsOff: skills.filter((skill) => !skill.enabled).length,
      mcpServers: mcps.length,
      mcpTools: byServer.size ? mcps.reduce((total, mcp) => total + mcp.tools.length, 0) : 0,
      mcpOff: mcps.reduce((total, mcp) => total + (mcp.tools.length - mcp.on), 0),
    },
  }
}

async function buildState(ctx) {
  const denied = new Set(deniedTools())
  const state = readJSON(STATE_FILE, { disabledSkills: {} })
  state.disabledSkills ??= {}

  let tools = []
  try {
    tools = ctx.tools.schemas().map((schema) => ({
      name: schema.name,
      description: (schema.description ?? '').slice(0, 240),
      group: schema.name.startsWith('mcp__') ? (schema.name.split('__')[1] ?? 'mcp') : '内置',
      enabled: !denied.has(schema.name),
    }))
  } catch {
    tools = []
  }

  const skills = skillInventory().map((skill) => ({
    ...skill,
    enabled: !(skill.name in state.disabledSkills),
  }))

  let presets = []
  try {
    const service = ctx.get?.('agentPresets')
    const list = (await service?.list?.()) ?? []
    presets = list.map((preset) => ({ id: preset.id, title: preset.title ?? preset.id }))
  } catch {
    presets = []
  }

  return {
    tools,
    skills,
    presets,
    counts: {
      tools: tools.length,
      disabledTools: tools.filter((tool) => !tool.enabled).length,
      skills: skills.length,
      disabledSkills: skills.filter((skill) => !skill.enabled).length,
    },
  }
}

function send(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) throw new Error('request body too large')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

/**
 * Browser-request trust for the panel routes.
 *
 * A `webServer` prefix route is matched before DSH's own `/api` fence, so this
 * plugin has to run the same checks the fence runs: the Host must be loopback
 * (or the listener's own bind address), an `Origin` must name the same
 * authority, and `sec-fetch-site: cross-site` is refused. On top of that the
 * host's `connection.admit()` adds the browser login, which is what keeps a
 * script on another site from driving this panel through the user's browser.
 * Without those checks any page the user had open could call these routes,
 * which is what the market listing warned about.
 */

const LOOPBACK_HOSTNAME = /^(?:127(?:\.\d{1,3}){3}|::1|\[::1\]|localhost)$/i

function bareHostname(value) {
  if (typeof value !== 'string' || !value) return ''
  try {
    return new URL('http://' + value).hostname.toLowerCase()
  } catch {
    return ''
  }
}

function requestFacts(req) {
  const host = req.headers.host ?? 'localhost'
  const scheme = req.socket?.encrypted === true ? 'https' : 'http'
  let url
  try {
    url = new URL(req.url ?? '/', `${scheme}://${host}`).href
  } catch {
    url = `${scheme}://localhost/`
  }
  return { method: req.method ?? 'GET', headers: req.headers, socket: req.socket, url }
}

/** 0 when the request passes the Host/Origin rules, otherwise the status to answer. */
function trustRejection(ctx, req) {
  const host = req.headers.host
  const hostname = bareHostname(host)
  if (!hostname) return 403
  const bind = bareHostname(ctx.webServer?.host)
  if (!LOOPBACK_HOSTNAME.test(hostname) && !(bind && hostname === bind)) return 403

  const site = req.headers['sec-fetch-site']
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return 403

  const origin = req.headers.origin
  if (typeof origin === 'string' && origin) {
    if (origin === 'null') return 403
    try {
      if (new URL(origin).host.toLowerCase() !== String(host).toLowerCase()) return 403
    } catch {
      return 403
    }
  }
  return 0
}

/** The host's own admission check (browser login), when the composition provides it. */
async function admissionRejection(connectionOf, req) {
  const connection = connectionOf()
  if (!connection) return 0
  const facts = requestFacts(req)
  try {
    if (typeof connection.admit === 'function') {
      const answer = await connection.admit(facts)
      if (answer && typeof answer.rejection === 'number') return answer.rejection
      if (answer && answer.peer) return 0
      return 403
    }
    if (typeof connection.requestRejection === 'function') {
      const status = connection.requestRejection(facts)
      return typeof status === 'number' ? status : 0
    }
  } catch {
    return 403
  }
  return 0
}

/** Answer an untrusted request here. Returns true when it was refused. */
async function refuse(ctx, req, res, connectionOf) {
  let status = trustRejection(ctx, req)
  if (!status) status = await admissionRejection(connectionOf, req)
  if (!status) return false
  send(res, status, {
    error: status === 401
      ? '需要先登录 DSH：请重新打开启动时打印的那个网址。/ DSH login required: reopen the URL printed at startup.'
      : '请求来自不受信任的地址，已拒绝。/ Refused: untrusted request origin.',
  })
  return true
}

async function handle(ctx, req, res, connectionOf) {
  if (await refuse(ctx, req, res, connectionOf)) return
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const route = url.pathname.replace(/^\/capability-trimmer/, '')

  try {
    if (req.method === 'GET' && (route === '' || route === '/state')) {
      applyRuntime(ctx)
      send(res, 200, await buildState(ctx))
      return
    }

    if (req.method === 'POST' && route === '/ignore') {
      const { key, ignored: ignore } = await readBody(req)
      if (typeof key !== 'string' || !key) {
        send(res, 400, { error: 'key is required' })
        return
      }
      const state = readJSON(STATE_FILE, { disabledSkills: {}, ignoredPairs: [] })
      const set = new Set(state.ignoredPairs ?? [])
      if (ignore === false) set.delete(key)
      else set.add(key)
      state.ignoredPairs = [...set]
      writeJSON(STATE_FILE, state)
      send(res, 200, await buildMode(ctx, url.searchParams.get('preset') ?? undefined))
      return
    }

    if (req.method === 'POST' && route === '/toggle') {
      const body = await readBody(req)
      const { kind, name: target, enabled, use } = body
      if (typeof target !== 'string' || !target) {
        send(res, 400, { error: 'name is required' })
        return
      }
      if (kind === 'tool') {
        setToolEnabled(target, Boolean(enabled), typeof use === 'string' && use && !enabled ? use : '')
      } else if (kind === 'skill') {
        const state = readJSON(STATE_FILE, { disabledSkills: {} })
        state.disabledSkills ??= {}
        if (enabled) enableSkill(target, state)
        else disableSkill(target, state)
        writeJSON(STATE_FILE, state)
      } else {
        send(res, 400, { error: `unknown kind: ${String(kind)}` })
        return
      }
      send(res, 200, await buildState(ctx))
      return
    }

    if (req.method === 'POST' && route === '/skill-desc') {
      const { name, description } = await readBody(req)
      if (typeof name !== 'string' || !name) {
        send(res, 400, { error: 'name-required' })
        return
      }
      if (typeof description !== 'string' || !description.trim()) {
        send(res, 400, { error: 'empty-description' })
        return
      }
      try {
        const file = setSkillDescription(name, description)
        send(res, 200, { ok: true, file: file.replace(homedir(), '~'), description: String(description).replace(/\s+/g, ' ').trim().slice(0, 240) })
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause)
        send(res, 400, { error: message.startsWith('找不到技能') ? `skill-not-found:${name}` : message })
      }
      return
    }

    if (req.method === 'GET' && route === '/graph') {
      const kind = url.searchParams.get('kind')
      const name = url.searchParams.get('name')
      if (kind !== 'skill' && kind !== 'tool') {
        send(res, 400, { error: 'kind 必须是 skill 或 tool' })
        return
      }
      if (!name) {
        send(res, 400, { error: 'name is required' })
        return
      }
      if (!xrefCache.skillUse) {
        send(res, 409, { error: '关联数据尚未生成：先打开能力页做一次扫描' })
        return
      }
      send(res, 200, buildGraph(kind, name))
      return
    }

    if (req.method === 'GET' && route === '/mode') {
      send(res, 200, await buildMode(ctx, url.searchParams.get('preset') ?? undefined))
      return
    }

    send(res, 404, { error: 'not found' })
  } catch (error) {
    send(res, 500, { error: error instanceof Error ? error.message : String(error) })
  }
}

/**
 * Write one startup record next to the plugin's own state.
 *
 * The web listener answers 403 to anything without the browser's session
 * cookie, so neither curl nor a log line can tell whether the Client half
 * reached the browser. This record answers that from the Host side: whether the
 * row is advertised in the boot graph, and where its bundle file resolved.
 */
function writeDiagnostics(ctx, extra) {
  const record = { at: new Date().toISOString(), ...extra }
  try {
    const clientModules = ctx.get?.('clientModules')
    record.clientModules = Boolean(clientModules)
    const graph = clientModules?.graph?.()
    record.entries = graph?.entries?.map((entry) => entry.id) ?? null
    record.advertised = graph?.entries?.some((entry) => entry.id === PACKAGE_NAME) ?? null
    record.clientPath = clientModules?.clientPath?.(PACKAGE_NAME) ?? null
  } catch (error) {
    record.graphError = error instanceof Error ? error.message : String(error)
  }
  try {
    writeJSON(DIAG_FILE, record)
  } catch {
    // Diagnostics must never stop the plugin from activating.
  }
}

/**
 * Snapshot after the boot flush, not during activation: read synchronously in
 * apply(), the graph may not yet contain this very row, which reads as a false
 * negative. Re-snapshot whenever the graph recomposes.
 */
function watchDiagnostics(ctx, route) {
  const snapshot = () => writeDiagnostics(ctx, { route, phase: 'settled', v: 2 })
  try {
    ctx.get?.('clientModules')?.onGraphChanged?.(snapshot)
  } catch {
    // Optional hook; the timers below still capture a settled graph.
  }
  for (const delay of [1000, 4000]) setTimeout(snapshot, delay).unref?.()
}

export function apply(ctx) {
  let route = 'registered'
  // `connection.admit` is the host's own browser-login fence. Reading that
  // service needs a context that declares it, so resolve one lazily; a
  // composition without `connection` keeps the Host/Origin checks only.
  let connectionCtx
  let connectionScope
  try {
    connectionScope = ctx.inject?.(['connection'], (scoped) => {
      connectionCtx = scoped
      return () => {
        if (connectionCtx === scoped) connectionCtx = undefined
      }
    })
  } catch {
    // Host without ctx.inject: the direct read below still finds the service.
  }
  const connectionOf = () => (connectionCtx ?? ctx).get?.('connection')

  try {
    // The route is a resource like any other: without this effect a reload or a
    // bundle removal leaves the old handler answering on the live server, which
    // is exactly how the pre-1.0.1 path kept serving unauthenticated after the
    // rename.
    ctx.effect(() => ctx.webServer.register({
      kind: 'prefix',
      path: '/capability-trimmer',
      handler: (req, res) => handle(ctx, req, res, connectionOf),
    }))
    ctx.effect(() => () => {
      void connectionScope?.dispose?.()
    })
  } catch (error) {
    route = error instanceof Error ? error.message : String(error)
  }
  runtimeState ??= { toolDisposers: new Map(), skillShadowDisposers: new Map(), shadowPaths: new Map() }
  runtimeState.shadowPaths ??= new Map()

  // 注册表层禁用：新 agent 挂 restriction，已存活的立即对齐；agent 到齐后再审计一轮。
  ctx.on('agent/created', ({ agent }) => {
    restrictAgentTools(ctx, agent, runtimeState.toolDisposers)
    const disabled = Object.keys(readJSON(STATE_FILE, { disabledSkills: {} }).disabledSkills ?? {})
    for (const name of disabled) registerSkillShadowForAgent(ctx, agent, name, runtimeState.skillShadowDisposers)
    setTimeout(() => { void auditSkillShadows(ctx) }, 2000)
  })
  ctx.on('agent/disposed', ({ agent }) => {
    runtimeState.toolDisposers.delete(agent.id)
    for (const key of [...runtimeState.skillShadowDisposers.keys()]) {
      if (key.startsWith(agent.id + ':')) runtimeState.skillShadowDisposers.delete(key)
    }
  })
  ctx.on('tools/change', () => {
    // MCP server 后到注册的工具有了名字，补挂一次。
    for (const agent of ctx.agents.list()) {
      if (!runtimeState.toolDisposers.has(agent.id)) {
        restrictAgentTools(ctx, agent, runtimeState.toolDisposers)
      }
    }
  })
  try {
    applyRuntime(ctx)
  } catch (error) {
    ctx.logger?.warn?.('capability-trimmer: initial applyRuntime failed: ' + (error instanceof Error ? error.message : String(error)))
  }

  writeDiagnostics(ctx, { route, phase: 'activation', v: 2 })
  watchDiagnostics(ctx, route)
}
