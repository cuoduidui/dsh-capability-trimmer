/**
 * 渲染分支回归器：不依赖浏览器，用极简 React 走完组件树的每个分支，
 * 抓渲染期异常和非法 props（如字符串 style）。
 * 用法：node test-render.mjs   —— 全绿退出码 0，有问题退出码 1。
 */
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

let hookIndex = 0
const hookStates = []
const React = {
  createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.length === 1 ? children[0] : children } }),
  Fragment: Symbol('Fragment'),
  useCallback: (fn) => fn,
  useEffect: () => {},
  useMemo: (fn) => fn(),
  useState: (init) => {
    const i = hookIndex++
    if (!(i in hookStates)) hookStates[i] = typeof init === 'function' ? init() : init
    return [hookStates[i], () => {}]
  },
}
let registered = null
const sandbox = {
  window: { __ModuleLoader__: { load: (def) => { sandbox.__r = def.factory((n) => (n === 'react' ? React : (() => { throw new Error('unknown require ' + n) }))) } } },
  __r: null,
  console: { error: () => {}, log: console.log },
}
vm.createContext(sandbox)
vm.runInContext(readFileSync(new URL('./client.js', import.meta.url), 'utf8'), sandbox)
sandbox.__r.apply({ slots: { inject: (slot, fn) => fn(), register: (o, c) => { registered = { o, c } } } })
if (!registered) { console.error('组件未注册'); process.exit(1) }

const sample = {
  preset: { id: 'p1', name: '默认' }, overlapFloor: 0.25, skillProviderOn: true,
  skills: [
    { name: 'doc-writer', description: 'PRD', enabled: true, copies: [{ root: '~', link: false }], usedBy: [], usedByDetail: [] },
    { name: 'joy-test', description: '测试', enabled: true, copies: [{ root: '~', link: true }], usedBy: ['doc-writer'], usedByDetail: [{ name: 'doc-writer', hits: 4, strength: 'must' }] },
  ],
  mcps: [{ server: 'inventory', on: 1, tools: [
    { name: 'mcp__inventory__order_lookup', tool: 'order_lookup', description: '搜', enabled: true, usedBy: ['spec-writer'], usedByDetail: [{ name: 'spec-writer', hits: 3, strength: 'must' }] },
  ]}],
  plugins: [{ module: '@deepseek-ai/dsh-x', enabled: true, condition: null }],

  overlaps: [{ key: 'a\u0000b', score: 0.42, reasons: ['x'],
    left: { label: 'order_lookup', kind: 'tool', name: 'mcp__inventory__order_lookup', description: '按单号实时拉取单个需求详情', usedBy: ['spec-writer'], usedByDetail: [{ name: 'spec-writer', hits: 3, strength: 'must' }] },
    right: { label: 'doc-writer', kind: 'skill', name: 'doc-writer', description: 'BRD → PRD 双模式专家', usedBy: [], usedByDetail: [] }, bothMention: [] }],
  counts: { plugins: 1, pluginsOn: 1, skills: 2, skillsOff: 0, mcpServers: 1, mcpTools: 1, mcpOff: 0 },
  ignoredOverlaps: [{ key: 'c\u0000d', left: 'knowledge_search', right: 'code_scan' }],
}
// hook 顺序：state,error,query,tab,resolved,confirming,graph,graphData,graphError,busy,pending
const S = (o = {}) => [sample, null, o.query ?? '', o.tab ?? null, new Set(o.resolved ?? []), o.confirming ?? null, o.graph ?? null, o.graphData ?? null, o.graphError ?? null, o.skipConfirm ?? false, o.confirmGraph ?? null, false, new Set()]
const scenarios = [
  ['初始加载', S()],
  ['MCP 页', S({ tab: 'mcp' })],
  ['技能页', S({ tab: 'skill' })],
  ['插件页', S({ tab: 'plugin' })],
  ['重合页', S({ tab: 'overlap' })],
  ['重合-描述挪弹框-列表态', S({ tab: 'overlap' })],
  ['重合-描述挪弹框-弹框态', S({ confirming: { pair: sample.overlaps[0], which: 'left', drop: sample.overlaps[0].right, label: 'doc-writer', kind: 'skill', name: 'doc-writer', usedBy: [], usedByDetail: [], bothMention: [] } })],
  ['重合页(已忽略)', S({ tab: 'overlap', resolved: ['a\u0000b'] })],
  ['确认框-普通开关', S({ confirming: { kind: 'tool', name: 'mcp__inventory__order_lookup', label: 'order_lookup', usedBy: ['spec-writer'], usedByDetail: [{ name: 'spec-writer', hits: 3, strength: 'must' }], bothMention: [] } })],
  ['确认框-重合保留', S({ confirming: { pair: sample.overlaps[0], which: 'left', drop: sample.overlaps[0].right, label: 'doc-writer', kind: 'skill', name: 'doc-writer', usedBy: [], usedByDetail: [], bothMention: [] } })],
  ['关联图-有数据', S({ graph: { kind: 'tool', name: 'x', label: 'order_lookup' }, graphData: { kind: 'tool', label: 'order_lookup', description: '按单号实时拉取单个需求详情', at: Date.now(), upstream: [{ name: 'spec-writer', kind: 'skill', label: 'spec-writer', hits: 3, strength: 'must' }], downstream: [{ name: 'mcp__inventory__knowledge_probe', kind: 'tool', label: 'knowledge_probe', hits: 2, strength: 'often' }] } })],
  ['关联图-空态', S({ graph: { kind: 'skill', name: 'x', label: 'office-render' }, graphData: { kind: 'skill', label: 'office-render', at: Date.now(), upstream: [], downstream: [] } })],
  ['关联图-加载失败', S({ graph: { kind: 'skill', name: 'x', label: 'x' }, graphError: 'HTTP 404' })],
  ['确认框-带上下游图', S({ confirming: { kind: 'tool', name: 'mcp__inventory__order_lookup', label: 'order_lookup', usedBy: ['spec-writer'], usedByDetail: [{ name: 'spec-writer', hits: 3, strength: 'must' }], bothMention: [] }, confirmGraph: { for: 'tool:mcp__inventory__order_lookup', data: { kind: 'tool', name: 'mcp__inventory__order_lookup', label: 'order_lookup', at: Date.now(), upstream: [{ name: 'spec-writer', kind: 'skill', label: 'spec-writer', hits: 3, strength: 'must' }, { name: 'doc-writer', kind: 'skill', label: 'doc-writer', hits: 1, strength: 'optional' }], downstream: [] } } })],
  ['确认框-图未就绪', S({ confirming: { kind: 'tool', name: 'mcp__inventory__order_lookup', label: 'order_lookup', usedBy: ['spec-writer'], usedByDetail: [{ name: 'spec-writer', hits: 3, strength: 'must' }], bothMention: [] }, confirmGraph: null })],
  ['确认框-重合保留(工具侧带替代)', S({ confirming: { pair: { key: 't1\u0000t2', left: { label: 'toolA', kind: 'tool', name: 'mcp__inventory__toolA', usedBy: ['spec-writer'], usedByDetail: [{ name: 'spec-writer', hits: 3, strength: 'must' }] }, right: { label: 'toolB', kind: 'tool', name: 'mcp__inventory__toolB', usedBy: [], usedByDetail: [] }, bothMention: [] }, which: 'left', drop: { label: 'toolB', kind: 'tool', name: 'mcp__inventory__toolB', usedBy: [], usedByDetail: [] }, label: 'toolB', kind: 'tool', name: 'mcp__inventory__toolB', usedBy: [], usedByDetail: [], bothMention: [] } })],
  ['忽略确认开启(无弹框渲染)', S({ skipConfirm: true, tab: 'skill' })],
  ['旧载荷(无明细字段)', [{ ...sample, skills: sample.skills.map(({ usedByDetail, ...s }) => s), mcps: sample.mcps.map((m) => ({ ...m, tools: m.tools.map(({ usedByDetail, ...t }) => t) })) }, null, '', 'skill', new Set(), { kind: 'skill', name: 'joy-test', label: 'joy-test', usedBy: ['doc-writer'] }, null, null, null, false, null, false, new Set()]],
]
const walk = (el, d, path, issues) => {
  if (d > 25) return
  if (Array.isArray(el)) { el.forEach((e) => walk(e, d + 1, path, issues)); return }
  if (el === null || el === undefined || ['string', 'number', 'boolean'].includes(typeof el)) return
  const { type, props } = el
  if (typeof type === 'function') { walk(type(props), d + 1, path, issues); return }
  if (typeof props?.style === 'string') issues.push(`style 字符串 @ ${path}<${String(type)}>`)
  if (props?.children != null) walk(props.children, d + 1, path + '<' + String(type) + '>', issues)
}
let failed = false
for (const [name, seed] of scenarios) {
  hookIndex = 0; hookStates.length = 0; hookStates.push(...seed)
  try {
    const issues = []
    walk(registered.c({ useSession: undefined }), 0, 'root', issues)
    if (issues.length) { console.log('✗', name, '|', issues.join('; ')); failed = true } else console.log('✓', name)
  } catch (e) { console.log('✗', name, '| 抛异常:', e.message); failed = true }
}

// ── 重合描述对照：列表紧凑不铺描述；保留弹框内两栏对照（保留 vs 关闭） ──
{
  const texts = []
  const grab = (el) => {
    if (typeof el === 'string') { texts.push(el); return }
    if (Array.isArray(el)) { el.forEach(grab); return }
    if (el === null || el === undefined || typeof el !== 'object') return
    const { type, props } = el
    if (typeof type === 'function') { grab(type(props)); return }
    if (props?.children != null) grab(props.children)
  }
  // a) 重合列表：不该出现描述正文
  hookIndex = 0; hookStates.length = 0; hookStates.push(...S({ tab: 'overlap' }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const listText = texts.join('|')
  const leaked = ['按单号实时拉取单个需求详情', 'BRD → PRD 双模式专家'].filter((x) => listText.includes(x))
  // b) 保留弹框：保留/关闭两栏 + 两段描述
  hookIndex = 0; hookStates.length = 0
  hookStates.push(...S({ confirming: { pair: sample.overlaps[0], which: 'left', drop: sample.overlaps[0].right, label: 'doc-writer', kind: 'skill', name: 'doc-writer', usedBy: [], usedByDetail: [], bothMention: [] } }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const dlgText = texts.join('|')
  const need = ['保留 · order_lookup', '关闭 · doc-writer', '按单号实时拉取单个需求详情', 'BRD → PRD 双模式专家']
  const missing = need.filter((x) => !dlgText.includes(x))
  if (leaked.length === 0 && missing.length === 0) console.log('✓ 重合-描述挪弹框(内容断言)')
  else { console.log('✗ 重合-描述挪弹框 | 列表泄漏:', leaked.join(', '), '| 弹框缺:', missing.join(', ')); failed = true }
}

// ── 详情弹框：描述区块 + 上下游小标题；列表按钮文案为「详情」 ──
{
  const texts = []
  const grab = (el) => {
    if (typeof el === 'string') { texts.push(el); return }
    if (Array.isArray(el)) { el.forEach(grab); return }
    if (el === null || el === undefined || typeof el !== 'object') return
    const { type, props } = el
    if (typeof type === 'function') { grab(type(props)); return }
    if (props?.children != null) grab(props.children)
  }
  // a) MCP 列表：按钮文案「详情」在场、「关联」退场
  hookIndex = 0; hookStates.length = 0; hookStates.push(...S({ tab: 'mcp' }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const listText = texts.join('|')
  // b) 详情弹框：标题、描述区块、上下游小标题
  hookIndex = 0; hookStates.length = 0
  hookStates.push(...S({ graph: { kind: 'tool', name: 'x', label: 'order_lookup' }, graphData: { kind: 'tool', label: 'order_lookup', description: '按单号实时拉取单个需求详情', at: Date.now(), upstream: [], downstream: [] } }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const dlgText = texts.join('|')
  const need = ['详情：order_lookup', '描述', '按单号实时拉取单个需求详情', '上下游']
  const missing = need.filter((x) => !dlgText.includes(x))
  const btnOk = listText.includes('详情')
  if (missing.length === 0 && btnOk) console.log('✓ 详情弹框-描述(内容断言)')
  else { console.log('✗ 详情弹框-描述 | 缺:', missing.join(', '), btnOk ? '' : '| 列表缺「详情」按钮'); failed = true }
}

// ── 非重合/描述编辑：忽略按钮文案、已忽略恢复、技能详情可编辑、MCP 详情只读提示 ──
{
  const texts = []
  const grab = (el) => {
    if (typeof el === 'string') { texts.push(el); return }
    if (Array.isArray(el)) { el.forEach(grab); return }
    if (el === null || el === undefined || typeof el !== 'object') return
    const { type, props } = el
    if (typeof type === 'function') { grab(type(props)); return }
    if (props?.children != null) grab(props.children)
  }
  // a) 重合页：新按钮文案 + 已忽略分组 + 恢复按钮 + 成员名
  hookIndex = 0; hookStates.length = 0
  hookStates.push(...S({ tab: 'overlap' }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const ovText = texts.join('|')
  const ovNeed = ['不是重合 · 忽略', '已忽略', '恢复检查', 'knowledge_search', 'code_scan']
  const ovMissing = ovNeed.filter((c) => !ovText.includes(c))
  // b) 技能详情：编辑按钮 + 写回说明在场
  hookIndex = 0; hookStates.length = 0
  hookStates.push(...S({ graph: { kind: 'skill', name: 'doc-writer', label: 'doc-writer' }, graphData: { kind: 'skill', label: 'doc-writer', description: 'BRD → PRD 双模式专家', at: Date.now(), upstream: [], downstream: [] } }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const skillDlg = texts.join('|')
  const skillNeed = ['编辑描述', '写回该技能 SKILL.md']
  const skillMissing = skillNeed.filter((c) => !skillDlg.includes(c))
  // c) MCP 工具详情：服务端提示在场，且没有编辑按钮
  hookIndex = 0; hookStates.length = 0
  hookStates.push(...S({ graph: { kind: 'tool', name: 'x', label: 'order_lookup' }, graphData: { kind: 'tool', label: 'order_lookup', description: '按单号实时拉取单个需求详情', at: Date.now(), upstream: [], downstream: [] } }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const toolDlg = texts.join('|')
  const toolNeed = 'MCP 工具描述由服务端下发'
  const toolOk = toolDlg.includes(toolNeed) && !toolDlg.includes('编辑描述')
  if (ovMissing.length === 0 && skillMissing.length === 0 && toolOk) console.log('✓ 非重合/描述编辑(内容断言)')
  else {
    console.log('✗ 非重合/描述编辑 | 重合页缺:', ovMissing.join(', '), '| 技能详情缺:', skillMissing.join(', '), toolOk ? '' : '| MCP 详情提示异常')
    failed = true
  }
}

// ── i18n：英文词典渲染、中文退场、zh/en 键集一致 ──
{
  const zh = registered.o.strings.zh
  const en = registered.o.strings.en
  const onlyZh = Object.keys(zh).filter((k) => !(k in en))
  const onlyEn = Object.keys(en).filter((k) => !(k in zh))
  const notString = Object.entries(en).filter(([, v]) => typeof v !== 'string').map(([k]) => k)
  const texts = []
  const grab = (el) => {
    if (typeof el === 'string') { texts.push(el); return }
    if (Array.isArray(el)) { el.forEach(grab); return }
    if (el === null || el === undefined || typeof el !== 'object') return
    const { type, props } = el
    if (typeof type === 'function') { grab(type(props)); return }
    if (props?.children != null) grab(props.children)
  }
  const enT = (k) => en[k] ?? zh[k] ?? k
  hookIndex = 0; hookStates.length = 0
  hookStates.push(...S({ tab: 'overlap' }))
  texts.length = 0
  grab(registered.c({ useSession: undefined, t: enT }))
  const enText = texts.join('|')
  const enNeed = ['Capability Scan', 'Not overlapping · Ignore', 'Ignored (not overlapping)', 'Restore check', 'Keep order_lookup', 'Keep doc-writer', 'knowledge_search', 'code_scan', '1 to decide', 'Found 1 overlapping capability groups']
  const enMissing = enNeed.filter((c) => !enText.includes(c))
  const zhLeak = ['不是重合 · 忽略', '恢复检查', '保留 order_lookup', '已忽略', '能力扫描'].filter((x) => enText.includes(x))
  // 环境还原：t 恢复 null 后再渲染一轮，中文应回归
  hookIndex = 0; hookStates.length = 0
  hookStates.push(...S({ tab: 'overlap' }))
  texts.length = 0
  grab(registered.c({ useSession: undefined }))
  const zhBack = texts.join('|')
  const zhOk = zhBack.includes('不是重合 · 忽略') && zhBack.includes('恢复检查')
  if (enMissing.length === 0 && zhLeak.length === 0 && zhOk && onlyZh.length === 0 && onlyEn.length === 0 && notString.length === 0) console.log('✓ i18n-双语渲染(内容断言)')
  else {
    console.log('✗ i18n | EN缺:', enMissing.join(', '), '| 中文泄漏:', zhLeak.join(', '), zhOk ? '' : '| 中文未回归', '| 仅zh键:', onlyZh.join(','), '| 仅en键:', onlyEn.join(','), '| en非字符串值:', notString.join(','))
    failed = true
  }
}

// ── 几何回归：多节点连线端点 ──
const collect = (el, out = []) => {
  if (Array.isArray(el)) { el.forEach((e) => collect(e, out)); return out }
  if (el === null || el === undefined || typeof el !== 'object') return out
  const { type, props } = el
  if (typeof type === 'function') { collect(type(props), out); return out }
  if (type === 'line') out.push(props)
  if (props?.children != null) collect(props.children, out)
  return out
}
{
  // rows=3：top=56 rowH=48 → centerY=111(中点128)；节点行中点 73/121/169
  hookIndex = 0; hookStates.length = 0
  hookStates.push(sample, null, '', 'mcp', new Set(), null,
    { kind: 'skill', name: 'x', label: 'center' },
    { kind: 'skill', name: 'x', label: 'center', at: Date.now(),
      upstream: [1, 2, 3].map((i) => ({ name: 'up' + i, kind: 'skill', label: 'up' + i, hits: i, strength: i >= 3 ? 'must' : 'optional' })),
      downstream: [1, 2, 3].map((i) => ({ name: 'down' + i, kind: 'tool', label: 'down' + i, hits: i, strength: i >= 3 ? 'must' : 'optional' })) },
    null, false, null, false, new Set())
  const lines = collect(registered.c({ useSession: undefined }))
  const ups = lines.filter((l) => l.x2 === 320)
  const downs = lines.filter((l) => l.x2 === 630)
  const mids = '73,121,169'
  const okUp = ups.length === 3 && ups.every((l) => l.x1 === 250 && l.y2 === 128) && ups.map((l) => l.y1).join() === mids
  const okDown = downs.length === 3 && downs.every((l) => l.x1 === 560 && l.y1 === 128) && downs.map((l) => l.y2).join() === mids
  if (okUp && okDown) console.log('✓ 几何回归-多节点连线(上3/下3)')
  else {
    console.log('✗ 几何回归: 上游', JSON.stringify(ups.map((l) => [l.x1, l.y1, l.x2, l.y2])), '下游', JSON.stringify(downs.map((l) => [l.x1, l.y1, l.x2, l.y2])))
    failed = true
  }
}
console.log(failed ? '== FAIL ==' : '== 全部分支通过 ==')
process.exit(failed ? 1 : 0)
