window.__ModuleLoader__.load({
  id: 'dsh-capability-trimmer',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useState } = React

    const API = '/capability-trimmer'

    const STYLE = `
.cm{display:flex;flex-direction:column;gap:14px;padding:18px 22px 40px;overflow:auto;height:100%;color:var(--dsw-alias-label-primary);font-size:13px;box-sizing:border-box}
.cm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.cm-title{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;letter-spacing:-.01em}
.cm-mode{font-size:12px;font-weight:500;padding:2px 9px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.cm-mode[data-state="off"]{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.cm-sub{margin:5px 0 0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);max-width:70ch}
.cm-actions{display:flex;gap:8px;align-items:center}
.cm-progress{position:relative;height:4px;margin:1px 0 2px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.cm-progressfill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width .12s linear}
.cm-lastcheck{margin:0 0 2px;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.cm-btn{padding:6px 13px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit;font-size:12px;cursor:pointer}
.cm-btn:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.cm-btn:disabled{opacity:.55;cursor:progress}
.cm-banner{display:flex;gap:10px;align-items:flex-start;padding:11px 14px;border-radius:12px;border:1px solid var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-bg-layer-2)}
.cm-banner b{color:var(--dsw-alias-state-warn-primary);font-weight:600}
.cm-banner p{margin:3px 0 0;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.cm-tabs{display:flex;gap:6px;flex-wrap:wrap}
.cm-tab{padding:5px 12px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
.cm-tab[aria-selected="true"]{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:inset 0 -2px 0 var(--dsw-alias-brand-primary)}
.cm-tab b{font-weight:600;font-variant-numeric:tabular-nums}
.cm-tab[data-hot="true"]:not([aria-selected="true"]){border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.cm-search{width:100%;box-sizing:border-box;padding:7px 11px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit;font-size:12.5px;outline:none}
.cm-search:focus{border-color:var(--dsw-alias-brand-primary)}
.cm-group{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;overflow:hidden;background:var(--dsw-alias-bg-layer-1)}
.cm-grouphead{display:flex;justify-content:space-between;align-items:baseline;padding:9px 14px;background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1)}
.cm-grouphead strong{font-size:12.5px;font-weight:600}
.cm-grouphead span{font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.cm-item{display:flex;gap:14px;align-items:flex-start;padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.cm-item:last-child{border-bottom:none}
.cm-item:hover{background:var(--dsw-alias-bg-layer-2)}
.cm-main{flex:1;min-width:0}
.cm-name{font-weight:600;font-size:12.5px;word-break:break-word}
.cm-name em{font-style:normal;font-weight:400;color:var(--dsw-alias-label-secondary);margin-left:6px;font-size:11px}
.cm-desc{margin-top:3px;font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cm-off .cm-name,.cm-off .cm-desc{opacity:.5}
.cm-dot{flex:0 0 auto;width:7px;height:7px;border-radius:50%;margin-top:7px;background:var(--dsw-alias-state-success-primary)}
.cm-dot[data-off="true"]{background:var(--dsw-alias-state-idle-primary)}
.cm-switch{flex:0 0 auto;position:relative;width:36px;height:20px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);cursor:pointer;transition:background .15s,border-color .15s;padding:0;margin-top:2px}
.cm-switch::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-label-secondary);transition:transform .15s,background .15s}
.cm-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.cm-switch[aria-checked="true"]::after{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground)}
.cm-switch:disabled{opacity:.5;cursor:progress}
.cm-pair{padding:12px 14px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.cm-pair:last-child{border-bottom:none}
.cm-pairtop{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px}
.cm-descs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 2px}
.cm-desccard{padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;font-size:11.5px;line-height:1.55}
.cm-desccard b{display:block;font-size:11px;margin-bottom:3px}
.cm-desccard--keep b{color:var(--dsw-alias-brand-primary)}
.cm-desccard--drop b{color:var(--dsw-alias-state-warn-primary)}
.cm-desccard p{margin:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
@media (max-width:720px){.cm-descs{grid-template-columns:1fr}}
.cm-pairname{font-weight:600}
.cm-pairkind{font-size:10.5px;padding:1px 6px;border-radius:5px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.cm-score{margin-left:auto;font-variant-numeric:tabular-nums;font-size:11.5px;font-weight:600;color:var(--dsw-alias-state-warn-primary)}
.cm-why{margin:5px 0 0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.cm-paira{display:flex;gap:7px;margin-top:9px;flex-wrap:wrap}
.cm-paira .cm-btn{font-size:11.5px;padding:5px 11px}
.cm-paira .cm-btn[data-primary="true"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.cm-mask{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;overflow-y:auto;z-index:9999}
.cm-dialog{margin:auto;width:min(440px,88vw);max-height:88vh;overflow-y:auto;overscroll-behavior:contain;border-radius:14px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-overlay);padding:18px 20px;box-shadow:0 18px 48px rgba(0,0,0,.28)}
.cm-dialog h3{margin:0;font-size:14px;font-weight:600}
.cm-dialog p{margin:9px 0 0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.cm-dialog code{font-size:11.5px;padding:1px 5px;border-radius:4px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.cm-dialogfoot{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:16px;position:sticky;bottom:-18px;padding:10px 0 0;background:var(--dsw-alias-bg-overlay);border-top:1px solid var(--dsw-alias-border-l1)}
.cm-used{margin-top:3px;font-size:11px;line-height:1.5;color:var(--dsw-alias-state-warn-primary)}
.cm-dephead{margin:2px 0}
.cm-check{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--dsw-alias-label-secondary);cursor:pointer;margin-right:auto}
.cm-graphwrap--dialog{max-height:32vh}
.cm-graphload{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}
.cm-skiptag{font-size:11px;color:var(--dsw-alias-state-warn-primary)}
.cm-deplist{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0 4px}
.cm-dep{font-size:11px;padding:2px 8px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.cm-dep[data-strength="must"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);font-weight:600}
.cm-dep[data-strength="often"]{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.cm-depwarn{color:var(--dsw-alias-state-error-primary)}
.cm-detaildesc{margin:4px 0 10px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;font-size:12px;line-height:1.6}
.cm-descedit{width:100%;min-height:88px;box-sizing:border-box;margin-top:6px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:8px 10px;font:inherit;font-size:12px;line-height:1.6;background:var(--dsw-alias-bg-overlay);color:inherit;resize:vertical}
.cm-desceditbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
.cm-descmsg{font-size:12px;color:var(--dsw-alias-state-success-primary)}
.cm-descmsg--err{color:var(--dsw-alias-state-error-primary)}
.cm-descnote{margin:8px 0 0;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.cm-detaildesc b{display:block;font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:3px}
.cm-detaildesc p{margin:0;white-space:pre-wrap;word-break:break-word}
.cm-detailsub{font-size:11px;color:var(--dsw-alias-label-secondary);margin:0 0 4px}
.cm-graphbtn{flex:0 0 auto;padding:4px 10px;margin-top:2px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;cursor:pointer}
.cm-graphbtn:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.cm-graphdlg{width:min(940px,94vw)}
.cm-graphwrap{margin-top:12px;max-height:62vh;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.cm-graphfoot{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-top:12px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.cm-note{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:11px 14px;background:var(--dsw-alias-bg-layer-2);font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.cm-note b{color:var(--dsw-alias-label-primary);font-weight:600}
.cm-error{color:var(--dsw-alias-state-error-primary);font-size:12px}
.cm-empty{padding:26px 14px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary)}
`

    /** 双语文案：zh 为完整基准（测试断言依赖），en 为英文版。键名即身份，不许改。 */
    const LOCALE_NS = 'capability-trimmer'
    const STRINGS = {
      zh: {
        tab: '能力',
        title: '能力扫描',
        sub: '当前模式下挂载的 MCP、技能与插件。开关即时生效；插件状态来自该模式的组合，只读。',
        subProviderOff: '当前模式下技能提供者未启用，模型看不到任何技能。',
        presetDefault: '默认模式',
        recheck: '重新检查', checking: '检查中…',
        lastCheck: '最近检查 ',
        skipTag: '已忽略关闭确认', skipTagTitle: '刷新页面后恢复',
        readFail: '读取失败：',
        firstOpen: '首次打开，正在扫描…',
        tabOverlap: '重合', tabSkill: '技能', tabPlugin: '插件',
        toolsUnit: ' 工具', enabledUnit: ' 启用',
        searchMcp: '按服务器或工具名筛选…',
        searchSkill: '按名称或描述筛选技能…',
        searchPlugin: '按插件名筛选…',
        bannerFound: '发现 ', bannerFoundSuffix: ' 组能力重合',
        bannerHint: '每组里挑一个保留即可，另一个会被关掉；不是重合就点「不是重合 · 忽略」；描述不清可到技能页「详情」里改描述。',
        overlapTitle: '重合的能力', overlapSummary: ' 组待决定',
        overlapEmpty: '没有检测到重合，或已全部处理',
        kindSkill: '技能', kindMcp: 'MCP',
        leftUsedBy: '左项被 ', rightUsedBy: '右项被 ', usedByRef: ' 引用',
        keep: '保留 ', notOverlap: '不是重合 · 忽略',
        notOverlapTitle: '判定为非重合/误报：不再出现在重合列表，可随时在下方恢复',
        ignoredTitle: '已忽略（判定非重合）', ignoredSummary: ' 组', restore: '恢复检查',
        mcpNone: '未挂载', mcpEmpty: '当前模式下没有 MCP 工具',
        blockedUse: '已拦 · 改用 ',
        skillTitle: '技能', skillEmptyQ: '没有匹配的技能', skillEmpty: '没有技能',
        copiesUnit: ' 份', copiesLink: ' · 含软链',
        pluginTitle: '插件', pluginSummarySuffix: ' 启用 · 只读',
        pluginEmptyQ: '没有匹配的插件', pluginEmpty: '没有插件行', pluginCond: '条件 ',
        usedByLabel: '被引用：', usedByMore: ' 等 ', usedByCount: ' 个',
        graphBtn: '详情', graphBtnTitle: '能力详情与上下游',
        readonlyOn: '已启用', readonlyOff: '未启用', disable: '停用', enable: '启用',
        detail: '详情：', desc: '描述', noDesc: '（无描述）',
        editDesc: '编辑描述', save: '保存', saving: '保存中…', cancel: '取消',
        savedMsg: '已写回 SKILL.md ✓ 重新检查后重合分重算',
        editDescNote: '写回该技能 SKILL.md 的 frontmatter；同步目录可能被下次同步覆盖，模型读到新描述的时机由 DSH 决定。',
        toolDescNote: 'MCP 工具描述由服务端下发，本地改不了：可在列表里禁用并登记「改用」，或把该对标记为非重合。',
        upstreamTitle: '上下游', graphLoading: '关联数据加载中…',
        emptyGraph1: '没有任何文本引用关系。上游为空：没有技能在正文里点名它；',
        emptyGraph2: '工具没有正文，所以工具永远没有下游；技能的下游为空说明它的文档没有点名任何工具或技能。',
        methodFoot: '口径：扫描已启用技能的正文（SKILL.md + references/），按点名次数分档；这是文本引用，不是运行时调用链。',
        methodFootAt: ' 数据生成于 ', close: '关闭',
        svgUp: '上游 · 谁引用它', svgCenter: '本能力', svgDown: '下游 · 它引用谁',
        svgTool: 'MCP 工具', svgSkill: '技能', svgHits: ' · 点名 ', svgHitsSuffix: ' 次',
        strengthMust: '必须', strengthOften: '常用', strengthOptional: '可有可无',
        legendMust: '必须 · 点名 ≥3 次', legendOften: '常用 · 2 次', legendOptional: '可有可无 · 1 次',
        svgHidden: '另有 ', svgHiddenSuffix: ' 个未展示（按点名次数截断）',
        confirmTitle: '确认关闭这个能力？',
        confirmKeep: '保留 ', confirmClosePrefix: '关闭 ', confirmComma: '，关闭 ', confirmEnd: '。',
        keepCard: '保留 · ', dropCard: '关闭 · ',
        affectHead: '关闭会影响这些关联技能的使用：',
        depHits: '正文点名 ', depHitsSuffix: ' 次',
        depMore: '等 ', depMoreSuffix: ' 个',
        mustWarn: '存在必须级引用（点名 ≥3 次）：这些技能的对应流程大概率直接跑不通，建议保留或先确认不用。',
        degradeWarn: '禁用后它们的相应步骤会退化。',
        noDep: '没有技能点名引用它，禁用影响面只有这一个能力。',
        bothMention1: '其中 ', bothMention2: ' 同时提到了保留项，替代可行。',
        noAlt: '注意：引用它的技能都没有提到保留项，没有现成替代。',
        altReg1: '替代已自动登记：之后任何对 ', altReg2: ' 从模型视野移除，替代关系已登记：能力页记录改用 ', altReg3: '。',
        keepSkill1: '保留项是技能：对 ', keepSkill2: ' 从模型视野移除；技能靠场景触发，无法硬性改道，保留项会在相同场景被选中。',
        dropSkillShadow: '技能在注册表层被压制：模型目录和 skill 工具都不再加载它；保留项覆盖相同的触发场景，会被模型在相同上下文选中。',
        graphLoadDialog: '上下游结构图加载中…',
        skillHow: '技能会在注册表层被影子压制（目录原样保留，同步器恢复也无妨）：模型目录和 skill 工具都不再加载它，随时可以在「技能」页打开恢复。',
        toolHow: 'MCP 工具会从模型视野整体移除（restrict 生效后模型看不到它的定义，也不会尝试调用）；随时可以在「MCP」页打开恢复。',
        noConfirmAgain: '本次会话内不再确认', confirmCloseBtn: '确认关闭',
        howTitle: '重合是怎么算的：',
        howBody1: ' 复用 capability 审计的算法（描述 TF-IDF 余弦为主，叠加触发词、名称、共享术语），',
        howBody2: ' 语料只取当前模式里**已启用**的能力，阈值 ',
        howBody3: '。分数是这份语料内部的相对值，不同模式之间不可比。插件行不参与——它们没有描述。',
        whyPluginTitle: '为什么插件行没有开关：',
        whyPluginBody1: ' 预设的插件行在挂载时进入 agent 的隔离分组，agentPresets 只提供 list / read / select / recompose 这类读取与会话级接口，没有“改某一行”的运行时入口；',
        whyPluginBody2: ' 本插件是 profile 级插件，拿不到某个会话的 agent 上下文。',
        whyPluginBody3: ' 真要关掉某一行，等于改该模式的定义文件再重启——需要的话我可以生成那段 patch，但不会替你写进配置。',
        errEmptyDesc: '描述不能为空', errNameReq: '缺少技能名',
        errNotFound: '找不到该技能的本地目录：',
      },
      en: {
        tab: 'Capabilities',
        title: 'Capability Scan',
        sub: 'MCP tools, skills, and plugins mounted in the current preset. Toggles take effect immediately; plugin rows are read-only composition facts.',
        subProviderOff: 'The skill provider is off in this preset — the model sees no skills.',
        presetDefault: 'Default preset',
        recheck: 'Re-scan', checking: 'Scanning…',
        lastCheck: 'Last checked ',
        skipTag: 'Confirmations skipped', skipTagTitle: 'Restored after page refresh',
        readFail: 'Failed to load: ',
        firstOpen: 'First open, scanning…',
        tabOverlap: 'Overlaps', tabSkill: 'Skills', tabPlugin: 'Plugins',
        toolsUnit: ' tools', enabledUnit: ' on',
        searchMcp: 'Filter by server or tool name…',
        searchSkill: 'Filter skills by name or description…',
        searchPlugin: 'Filter plugins by name…',
        bannerFound: 'Found ', bannerFoundSuffix: ' overlapping capability groups',
        bannerHint: 'Keep one per group and the other gets disabled; if it is not a real overlap, click "Not overlapping · Ignore"; if a description is unclear, fix it via Details on the Skills tab.',
        overlapTitle: 'Overlapping capabilities', overlapSummary: ' to decide',
        overlapEmpty: 'No overlaps detected, or all handled',
        kindSkill: 'skill', kindMcp: 'MCP',
        leftUsedBy: 'Left is used by ', rightUsedBy: 'Right is used by ', usedByRef: '',
        keep: 'Keep ', notOverlap: 'Not overlapping · Ignore',
        notOverlapTitle: 'Mark as not-a-real-overlap / false positive: it leaves the list and can be restored below anytime',
        ignoredTitle: 'Ignored (not overlapping)', ignoredSummary: ' groups', restore: 'Restore check',
        mcpNone: 'none mounted', mcpEmpty: 'No MCP tools in the current preset',
        blockedUse: 'gated · use ',
        skillTitle: 'Skills', skillEmptyQ: 'No matching skills', skillEmpty: 'No skills',
        copiesUnit: ' copies', copiesLink: ' · symlinked',
        pluginTitle: 'Plugins', pluginSummarySuffix: ' on · read-only',
        pluginEmptyQ: 'No matching plugins', pluginEmpty: 'No plugin rows', pluginCond: 'cond ',
        usedByLabel: 'Used by: ', usedByMore: ' +', usedByCount: ' more',
        graphBtn: 'Details', graphBtnTitle: 'Capability details and graph',
        readonlyOn: 'enabled', readonlyOff: 'disabled', disable: 'disable', enable: 'enable',
        detail: 'Details: ', desc: 'Description', noDesc: '(no description)',
        editDesc: 'Edit description', save: 'Save', saving: 'Saving…', cancel: 'Cancel',
        savedMsg: 'Written back to SKILL.md ✓ overlap scores recompute on next re-scan',
        editDescNote: 'Writes back to the frontmatter of this skill\'s SKILL.md; sync-managed roots may be overwritten by the next sync, and when the model sees the new wording is up to DSH.',
        toolDescNote: 'MCP tool descriptions are served by the MCP server and cannot be edited locally: disable it in the list with a "use instead" note, or mark the pair as not overlapping.',
        upstreamTitle: 'Upstream / Downstream', graphLoading: 'Loading graph…',
        emptyGraph1: 'No textual references at all. Empty upstream: no skill mentions it in its body; ',
        emptyGraph2: 'tools have no body, so a tool never has downstream; an empty skill downstream means its docs name no tool or skill.',
        methodFoot: 'Method: scans enabled skills\' bodies (SKILL.md + references/), graded by mention counts; this is textual reference, not a runtime call graph.',
        methodFootAt: ' Generated at ', close: 'Close',
        svgUp: 'Upstream · who references it', svgCenter: 'This capability', svgDown: 'Downstream · what it references',
        svgTool: 'MCP tool', svgSkill: 'skill', svgHits: ' · mentioned ', svgHitsSuffix: '×',
        strengthMust: 'must', strengthOften: 'often', strengthOptional: 'optional',
        legendMust: 'must · ≥3 mentions', legendOften: 'often · 2', legendOptional: 'optional · 1',
        svgHidden: '', svgHiddenSuffix: ' more hidden (truncated by mention count)',
        confirmTitle: 'Disable this capability?',
        confirmKeep: 'Keep ', confirmClosePrefix: 'Disable ', confirmComma: ', disable ', confirmEnd: '.',
        keepCard: 'Keep · ', dropCard: 'Disable · ',
        affectHead: 'Disabling affects these dependent skills:',
        depHits: 'mentioned ', depHitsSuffix: '× in body',
        depMore: 'plus ', depMoreSuffix: ' more',
        mustWarn: 'Must-level references exist (≥3 mentions): their flows will most likely break outright. Prefer keeping it, or confirm it is unused first.',
        degradeWarn: 'Their corresponding steps degrade after disabling.',
        noDep: 'No skill references it; the impact is this capability alone.',
        bothMention1: 'Some dependents (', bothMention2: ') also mention the kept one, so the replacement is viable.',
        noAlt: 'Note: none of its dependents mention the kept one — no drop-in replacement.',
        altReg1: 'Replacement registered: ', altReg2: ' is removed from the model\'s view and the redirect is recorded — the panel notes "use ', altReg3: '".',
        keepSkill1: 'The kept one is a skill: ', keepSkill2: ' is removed from the model\'s view; skills trigger by scenario and cannot be hard-rerouted, the kept one gets picked in the same scenarios.',
        dropSkillShadow: 'The disabled skill is shadowed at the registry layer: neither the catalog nor the skill tool loads it; the kept one covers the same trigger scenarios.',
        graphLoadDialog: 'Loading graph…',
        skillHow: 'Skills are shadowed at the registry layer (the directory stays, so the syncer restoring it is harmless): neither the catalog nor the skill tool loads it; re-enable anytime on the Skills tab.',
        toolHow: 'MCP tools are removed from the model\'s view entirely (once the restriction applies, the model cannot see its definition or attempt it); re-enable anytime on the MCP tab.',
        noConfirmAgain: 'Skip confirmations this session', confirmCloseBtn: 'Disable it',
        howTitle: 'How overlaps are computed:',
        howBody1: ' reuses the capability-audit algorithm (description TF-IDF cosine plus trigger-word, name, and shared-term signals),',
        howBody2: ' over the corpus of **enabled** capabilities in this preset only, threshold ',
        howBody3: '. Scores are relative within this corpus and not comparable across presets. Plugin rows are excluded — they have no description.',
        whyPluginTitle: 'Why plugin rows have no toggle:',
        whyPluginBody1: ' Preset plugin rows enter the agent\'s isolated group at mount time, and agentPresets only offers read and session-level APIs (list / read / select / recompose) — no per-row runtime entry;',
        whyPluginBody2: ' this plugin is profile-level and cannot reach a session\'s agent context.',
        whyPluginBody3: ' Turning a row off means editing that preset\'s definition and restarting — I can generate the patch on request, but will not write it into your config.',
        errEmptyDesc: 'Description cannot be empty', errNameReq: 'Skill name is required',
        errNotFound: 'Cannot find a local directory for this skill: ',
      },
    }

    /**
     * 翻译入口：优先用 DSH 官方 ctx.locale.bind（跟随「界面语言」设置），
     * 没有时（测试沙箱 / 旧版宿主）回退 zh 词典；键缺失再回退键名，永不返回 undefined。
     */
    let activeT = null
    const baseTr = (key) => {
      const viaActive = activeT ? activeT(key) : undefined
      return viaActive ?? STRINGS.zh[key] ?? key
    }

    function Switch({ checked, disabled, onToggle, label }) {
      return h('button', {
        className: 'cm-switch',
        type: 'button',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        disabled,
        onClick: onToggle,
      })
    }

    function Item({ name, suffix, description, enabled, onToggle, pending, readonly, usedBy, usedByDetail, onGraph }) {
      return h('div', { className: `cm-item${enabled ? '' : ' cm-off'}` },
        h('div', { className: 'cm-main' },
          h('div', { className: 'cm-name' }, name, suffix ? h('em', null, suffix) : null),
          description ? h('div', { className: 'cm-desc' }, description) : null,
          usedBy?.length
            ? h('div', { className: 'cm-used' },
                baseTr('usedByLabel') + (usedByDetail ?? usedBy.map((name) => ({ name, strength: 'optional' }))).slice(0, 3)
                  .map((dep) => (dep.strength === 'must' ? '★' : '') + dep.name).join('、')
                  + (usedBy.length > 3 ? baseTr('usedByMore') + usedBy.length + baseTr('usedByCount') : ''))
            : null,
        ),
        onGraph
          ? h('button', { className: 'cm-graphbtn', type: 'button', title: baseTr('graphBtnTitle'), onClick: onGraph }, baseTr('graphBtn'))
          : null,
        readonly
          ? h('span', { className: 'cm-dot', 'data-off': enabled ? 'false' : 'true', title: baseTr(enabled ? 'readonlyOn' : 'readonlyOff') })
          : h(Switch, { checked: enabled, disabled: pending, label: `${name} ${baseTr(enabled ? 'disable' : 'enable')}`, onToggle }),
      )
    }

    const STRENGTH = {
      must: { color: 'var(--dsw-alias-brand-primary)', width: 2.4, tag: baseTr('strengthMust') },
      often: { color: 'var(--dsw-alias-state-warn-primary)', width: 1.7, tag: baseTr('strengthOften') },
      optional: { color: 'var(--dsw-alias-state-idle-primary)', width: 1.1, tag: baseTr('strengthOptional') },
    }

    const shortText = (value, max) => (value.length > max ? value.slice(0, max - 1) + '…' : value)

    /** 共享的上下游 SVG 图：「关联」弹框和关闭确认框都用它。中心=本能力，左=上游，右=下游。 */
    function GraphSvg({ data }) {
      const cap = 12
      const upstream = (data?.upstream ?? []).slice(0, cap)
      const downstream = (data?.downstream ?? []).slice(0, cap)
      const hidden = Math.max((data?.upstream?.length ?? 0) - upstream.length, (data?.downstream?.length ?? 0) - downstream.length, 0)
      const rowH = 48
      const top = 56
      const rows = Math.max(upstream.length, downstream.length, 1)
      const height = top + rows * rowH + 52
      const width = 880
      const centerY = top + (rows * rowH) / 2 - 17

      const node = (item, x, y, w, center) => {
        const style = STRENGTH[item.strength] ?? STRENGTH.optional
        return h('g', { key: item.name },
          center
            ? null
            : h('line', {
                x1: x < 440 ? x + w : 320 + 240,
                y1: x < 440 ? y + 17 : centerY + 17,
                x2: x < 440 ? 320 : x,
                y2: x < 440 ? centerY + 17 : y + 17,
                stroke: style.color, strokeWidth: style.width,
              }),
          h('rect', {
            x, y, width: w, height: 34, rx: 9,
            fill: center ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-bg-layer-1)',
            stroke: center ? 'none' : style.color,
            strokeWidth: center ? 0 : style.width,
          }),
          h('text', {
            x: x + 12, y: y + 14, fontSize: center ? 13 : 11.5,
            fill: center ? 'var(--dsw-alias-label-primary-foreground)' : (item.strength === 'must' ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-label-secondary)'),
          }, shortText(item.label, center ? 28 : 21)),
          h('text', {
            x: x + 12, y: y + 27, fontSize: 9.5,
            fill: center ? 'var(--dsw-alias-label-primary-foreground)' : 'var(--dsw-alias-label-tertiary)',
            fillOpacity: center ? 0.8 : 1,
          }, (item.kind === 'tool' ? baseTr('svgTool') : baseTr('svgSkill')) + (item.hits > 0 ? baseTr('svgHits') + item.hits + baseTr('svgHitsSuffix') : '')),
        )
      }

      const legend = [
        ['must', baseTr('legendMust')],
        ['often', baseTr('legendOften')],
        ['optional', baseTr('legendOptional')],
      ]

      return h('svg', { viewBox: `0 0 ${width} ${height}`, width: '100%', role: 'img' },
        h('text', { x: 20, y: 30, fontSize: 11, fill: 'var(--dsw-alias-label-secondary)' }, baseTr('svgUp')),
        h('text', { x: 440, y: 30, fontSize: 11, textAnchor: 'middle', fill: 'var(--dsw-alias-label-secondary)' }, baseTr('svgCenter')),
        h('text', { x: 860, y: 30, fontSize: 11, textAnchor: 'end', fill: 'var(--dsw-alias-label-secondary)' }, baseTr('svgDown')),
        upstream.map((item, index) => node(item, 20, top + index * rowH, 230, false)),
        downstream.map((item, index) => node(item, 630, top + index * rowH, 230, false)),
        node({ name: data?.name, label: data?.label ?? '?', kind: data?.kind, hits: 0 }, 320, centerY, 240, true),
        legend.map(([key, text], index) => h('g', { key },
          h('rect', { x: 20 + index * 170, y: height - 34, width: 10, height: 10, rx: 3, fill: STRENGTH[key].color }),
          h('text', { x: 36 + index * 170, y: height - 25, fontSize: 10, fill: 'var(--dsw-alias-label-secondary)' }, text),
        )),
        hidden > 0
          ? h('text', { x: 860, y: height - 25, fontSize: 10, textAnchor: 'end', fill: 'var(--dsw-alias-label-tertiary)' }, baseTr('svgHidden') + hidden + baseTr('svgHiddenSuffix'))
          : null,
      )
    }

    /**
     * 「详情」按钮的弹框：描述（技能可就地编辑）+ 图 + 加载/空态/口径。图本体在 GraphSvg。
     */
    function GraphModal({ target, data, error, onClose, onSaveDesc }) {
      const [editing, setEditing] = useState(null)
      const [saving, setSaving] = useState(false)
      const [msg, setMsg] = useState(null)
      const empty = data && (data.upstream?.length ?? 0) === 0 && (data.downstream?.length ?? 0) === 0
      const editable = target.kind === 'skill' && typeof onSaveDesc === 'function'
      return h('div', { className: 'cm-mask', role: 'dialog', 'aria-modal': 'true', onClick: (e) => { if (e.target === e.currentTarget) onClose() } },
        h('div', { className: 'cm-dialog cm-graphdlg' },
          h('h3', null, baseTr('detail') + target.label),
          data
            ? h('div', { className: 'cm-detaildesc' },
                h('b', null, baseTr('desc')),
                editing === null
                  ? h('p', null, data.description || baseTr('noDesc'))
                  : h('textarea', {
                      className: 'cm-descedit',
                      value: editing,
                      rows: 4,
                      onChange: (event) => setEditing(event.target.value),
                    }),
                editable
                  ? h('div', { className: 'cm-desceditbar' },
                      editing === null
                        ? h('button', { className: 'cm-btn', type: 'button', onClick: () => { setEditing(data.description || ''); setMsg(null) } }, baseTr('editDesc'))
                        : h(React.Fragment, null,
                            h('button', {
                              className: 'cm-btn', type: 'button', 'data-primary': 'true', disabled: saving,
                              onClick: async () => {
                                setSaving(true)
                                setMsg(null)
                                try {
                                  await onSaveDesc(editing)
                                  setEditing(null)
                                  setMsg({ text: baseTr('savedMsg'), err: false })
                                } catch (cause) {
                                  setMsg({ text: cause instanceof Error ? cause.message : String(cause), err: true })
                                } finally {
                                  setSaving(false)
                                }
                              },
                            }, saving ? baseTr('saving') : baseTr('save')),
                            h('button', { className: 'cm-btn', type: 'button', disabled: saving, onClick: () => { setEditing(null); setMsg(null) } }, baseTr('cancel'))),
                      msg ? h('span', { className: msg.err ? 'cm-descmsg cm-descmsg--err' : 'cm-descmsg' }, msg.text) : null,
                      h('p', { className: 'cm-descnote' }, baseTr('editDescNote')))
                  : (target.kind === 'tool'
                      ? h('p', { className: 'cm-descnote' }, baseTr('toolDescNote'))
                      : null),
              )
            : null,
          h('p', { className: 'cm-detailsub' }, baseTr('upstreamTitle')),
          error
            ? h('p', { className: 'cm-error' }, baseTr('readFail') + error)
            : !data
              ? h('p', null, baseTr('graphLoading'))
              : (empty
                  ? h('p', null,
                      baseTr('emptyGraph1'),
                      baseTr('emptyGraph2'))
                  : h('div', { className: 'cm-graphwrap' }, h(GraphSvg, { data }))),
          h('div', { className: 'cm-graphfoot' },
            h('span', null, baseTr('methodFoot'),
              data?.at ? baseTr('methodFootAt') + new Date(data.at).toLocaleTimeString() : ''),
            h('button', { className: 'cm-btn', type: 'button', onClick: onClose }, baseTr('close')),
          ),
        ))
    }

    function Group({ title, summary, children }) {
      return h('div', { className: 'cm-group' },
        h('div', { className: 'cm-grouphead' }, h('strong', null, title), h('span', null, summary)),
        children,
      )
    }

    /** Process-wide cache: leaving the view and coming back must not refetch. */
    const cache = { preset: null, data: null }
    const LAST_CHECK_KEY = 'capability-trimmer:last-check'
    const formatLastCheck = (iso) => {
      const at = new Date(iso)
      if (Number.isNaN(at.getTime())) return ''
      const sameDay = at.toDateString() === new Date().toDateString()
      return sameDay ? at.toLocaleTimeString() : at.toLocaleString()
    }

    function presetOf(snapshot) {
      if (!snapshot) return null
      const candidate = snapshot.agentPreset ?? snapshot.preset ?? snapshot.presetId
      if (typeof candidate === 'string') return candidate
      if (candidate && typeof candidate === 'object') return candidate.id ?? null
      return null
    }

    function CapabilityManager(props) {
      const useSession = props?.useSession
      // i18n：prop 传入的 t（测试）或 apply() 里绑的 ctx.locale（跟随界面语言）。
      const prevT = activeT
      activeT = props?.t ?? activeT
      try {
        return renderCapabilityManager(useSession)
      } finally {
        activeT = prevT
      }
    }

    function renderCapabilityManager(useSession) {
      let presetId = null
      try {
        const snapshot = typeof useSession === 'function' ? useSession((value) => value) : null
        presetId = presetOf(snapshot)
      } catch {
        presetId = null
      }

      const [state, setState] = useState(() => (cache.preset === presetId ? cache.data : null))
      const [error, setError] = useState(null)
      const [query, setQuery] = useState('')
      const [tab, setTab] = useState(null)
      const [resolved, setResolved] = useState(() => new Set())
      const [confirming, setConfirming] = useState(null)
      const [graph, setGraph] = useState(null)
      const [graphData, setGraphData] = useState(null)
      const [graphError, setGraphError] = useState(null)
      const [skipConfirm, setSkipConfirm] = useState(false)
      const [confirmGraph, setConfirmGraph] = useState(null)
      const [busy, setBusy] = useState(false)
      const [pending, setPending] = useState(() => new Set())
      const [progress, setProgress] = useState(null)
      const [lastCheck, setLastCheck] = useState(() => {
        try {
          return localStorage.getItem(LAST_CHECK_KEY)
        } catch {
          return null
        }
      })

      const load = useCallback(async (force) => {
        if (!force && cache.data && cache.preset === presetId) {
          setState(cache.data)
          return
        }
        setBusy(true)
        try {
          const suffix = presetId ? `?preset=${encodeURIComponent(presetId)}` : ''
          const response = await fetch(`${API}/mode${suffix}`, { credentials: 'same-origin' })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const payload = await response.json()
          cache.preset = presetId
          cache.data = payload
          setState(payload)
          setError(null)
          if (force) {
            const stamp = new Date().toISOString()
            setLastCheck(stamp)
            try {
              localStorage.setItem(LAST_CHECK_KEY, stamp)
            } catch {
              // Storage may be unavailable; the timestamp still shows for this session.
            }
          }
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
        } finally {
          setBusy(false)
        }
      }, [presetId])

      // First mount only; every later visit reuses the cache.
      useEffect(() => { load(false) }, [load])

      // 手动重扫：进度条走完停 1 秒再消失，随后显示最近检查时间。
      const recheck = useCallback(async () => {
        if (busy || progress !== null) return
        const startedAt = Date.now()
        setProgress(4)
        const ramp = setInterval(() => {
          setProgress((value) => (value === null ? value : Math.min(88, value + 6)))
        }, 90)
        try {
          await load(true)
        } finally {
          clearInterval(ramp)
          const elapsed = Date.now() - startedAt
          if (elapsed < 500) await new Promise((resolve) => setTimeout(resolve, 500 - elapsed))
          setProgress(100)
          setTimeout(() => setProgress(null), 1000)
        }
      }, [busy, load, progress])

      const doToggle = useCallback(async (kind, name, enabled, use = '') => {
        const key = `${kind}:${name}`
        setPending((current) => new Set(current).add(key))
        try {
          const response = await fetch(`${API}/toggle`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ kind, name, enabled, use }),
          })
          const payload = await response.json()
          if (!response.ok) throw new Error(payload?.error ?? `HTTP ${response.status}`)
          // Patch locally instead of refetching the whole payload.
          setState((current) => {
            if (!current) return current
            if (kind === 'skill') {
              const skills = current.skills.map((row) => (row.name === name ? { ...row, enabled } : row))
              return {
                ...current,
                skills,
                counts: { ...current.counts, skillsOff: skills.filter((row) => !row.enabled).length },
              }
            }
            const mcps = current.mcps.map((mcp) => {
              const tools = mcp.tools.map((tool) => (tool.name === name ? { ...tool, enabled } : tool))
              return { ...mcp, tools, on: tools.filter((tool) => tool.enabled).length }
            })
            return {
              ...current,
              mcps,
              counts: { ...current.counts, mcpOff: mcps.reduce((total, mcp) => total + (mcp.tools.length - mcp.on), 0) },
            }
          })
          setError(null)
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
          load(true)
        } finally {
          setPending((current) => {
            const next = new Set(current)
            next.delete(key)
            return next
          })
        }
      }, [load])

      const metaBy = useMemo(() => {
        const map = new Map()
        for (const skill of state?.skills ?? []) map.set('skill:' + skill.name, skill)
        for (const mcp of state?.mcps ?? []) for (const tool of mcp.tools) map.set('tool:' + tool.name, tool)
        return map
      }, [state])
      const counts = state?.counts
      const preset = state?.preset
      const needle = query.trim().toLowerCase()
      const match = (value) => !needle || (value ?? '').toLowerCase().includes(needle)

      const overlaps = useMemo(
        () => (state?.overlaps ?? []).filter((pair) => !resolved.has(pair.key)),
        [state, resolved],
      )
      const ignoredOverlaps = state?.ignoredOverlaps ?? []
      const skills = useMemo(
        () => (state?.skills ?? []).filter((row) => match(row.name) || match(row.description)),
        [state, needle],
      )
      const mcps = useMemo(() => (state?.mcps ?? [])
        .map((mcp) => ({ ...mcp, tools: mcp.tools.filter((tool) => match(tool.tool) || match(tool.description)) }))
        .filter((mcp) => mcp.tools.length > 0 || match(mcp.server)), [state, needle])
      const plugins = useMemo(
        () => (state?.plugins ?? []).filter((row) => match(row.module)),
        [state, needle],
      )

      const fetchGraph = useCallback(async (kind, name) => {
        try {
          const response = await fetch(API + '/graph?kind=' + kind + '&name=' + encodeURIComponent(name), { credentials: 'same-origin' })
          const payload = await response.json()
          if (!response.ok) throw new Error(payload?.error ?? 'HTTP ' + response.status)
          return payload
        } catch (cause) {
          return { error: cause instanceof Error ? cause.message : String(cause) }
        }
      }, [])

      const openGraph = useCallback(async (kind, name, label) => {
        setGraph({ kind, name, label })
        setGraphData(null)
        setGraphError(null)
        const payload = await fetchGraph(kind, name)
        if (payload?.error) setGraphError(payload.error)
        else setGraphData(payload)
      }, [fetchGraph])

      const applyConfirm = useCallback(async (target) => {
        setConfirming(null)
        setConfirmGraph(null)
        if (target.pair) {
          setResolved((current) => new Set(current).add(target.pair.key))
          const kept = target.which === 'left' ? target.pair.right : target.pair.left
          const use = target.drop.kind === 'tool' && kept?.kind === 'tool' ? kept.name : ''
          await doToggle(target.drop.kind, target.drop.name, false, use)
        } else {
          await doToggle(target.kind, target.name, false)
        }
      }, [doToggle])

      /** 弹确认框，并顺带拉取关闭目标的上下游图。 */
      const askConfirm = useCallback((target) => {
        setConfirming(target)
        setConfirmGraph(null)
        fetchGraph(target.kind, target.name).then((payload) => {
          if (payload?.error) return
          setConfirmGraph({ for: target.kind + ':' + target.name, data: payload })
        })
      }, [fetchGraph])

      /** 一次选择会真的关掉一个能力，所以先弹确认（含上下游图）；勾选过忽略则直接执行。 */
      const keep = useCallback((pair, which) => {
        const drop = which === 'left' ? pair.right : pair.left
        const target = {
          pair,
          which,
          drop,
          label: drop.label,
          kind: drop.kind,
          name: drop.name,
          usedBy: drop.usedBy ?? [],
          usedByDetail: drop.usedByDetail ?? [],
          bothMention: pair.bothMention ?? [],
        }
        if (skipConfirm) {
          applyConfirm(target)
          return
        }
        askConfirm(target)
      }, [skipConfirm, applyConfirm, askConfirm])

      /** 关一个被引用的能力，先过确认框；没有引用的、或已忽略确认的，直接执行。 */
      const onToggle = (kind, name, enabled) => {
        if (!enabled && !skipConfirm) {
          const item = metaBy.get(`${kind}:${name}`)
          if (item?.usedBy?.length) {
            askConfirm({ kind, name, label: item.tool ?? item.name, usedBy: item.usedBy, usedByDetail: item.usedByDetail, bothMention: [] })
            return
          }
        }
        doToggle(kind, name, enabled)
      }

      /** 忽略（判定非重合）：写进 Host 状态文件；回包就是新的 mode 数据，顺带刷新本地缓存。 */
      const dismiss = useCallback(async (pair) => {
        setResolved((current) => new Set(current).add(pair.key))
        try {
          const response = await fetch(`${API}/ignore`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ key: pair.key, ignored: true }),
          })
          const payload = await response.json().catch(() => null)
          if (payload && !payload.error) {
            cache.preset = presetId
            cache.data = payload
            setState(payload)
          }
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
        }
      }, [presetId])

      /** 恢复一组被忽略的重合检查。 */
      const restorePair = useCallback(async (row) => {
        try {
          const response = await fetch(`${API}/ignore`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ key: row.key, ignored: false }),
          })
          const payload = await response.json().catch(() => null)
          if (payload && !payload.error) {
            cache.preset = presetId
            cache.data = payload
            setState(payload)
            setResolved((current) => {
              const next = new Set(current)
              next.delete(row.key)
              return next
            })
          }
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
        }
      }, [presetId])

      /** 技能描述就地编辑：写回 SKILL.md 后全量刷新（技能行、详情、重合语料都会重算）。 */
      const saveSkillDesc = useCallback(async (name, description) => {
        const response = await fetch(`${API}/skill-desc`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ name, description }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(mapHostError(payload?.error, name) ?? `HTTP ${response.status}`)
        if (cache.data) cache.data = null
        await load(true)
        setGraphData((current) => (current ? { ...current, description: payload.description } : current))
      }, [load])

      /** 宿主错误码 → 本地化消息；未知错误返回 null 由调用方兜底。 */
      const mapHostError = (code, name) => {
        if (code === 'empty-description') return baseTr('errEmptyDesc')
        if (code === 'name-required') return baseTr('errNameReq')
        if (typeof code === 'string' && code.startsWith('skill-not-found:')) return baseTr('errNotFound') + (code.slice('skill-not-found:'.length) || name)
        return null
      }

      const providerOff = Boolean(state && state.skillProviderOn === false)
      const active = tab ?? (overlaps.length > 0 ? 'overlap' : 'mcp')

      const tabs = [
        ['overlap', baseTr('tabOverlap'), overlaps.length ? String(overlaps.length) : '0'],
        ['mcp', 'MCP', counts ? `${counts.mcpTools}` + baseTr('toolsUnit') : ''],
        ['skill', baseTr('tabSkill'), counts ? `${counts.skills - counts.skillsOff}/${counts.skills}` + baseTr('enabledUnit') : ''],
        ['plugin', baseTr('tabPlugin'), counts ? `${counts.pluginsOn}/${counts.plugins}` + baseTr('enabledUnit') : ''],
      ]

      return h('div', { className: 'cm' },
        h('style', null, STYLE),
        h('div', { className: 'cm-head' },
          h('div', null,
            h('div', { className: 'cm-title' },
              baseTr('title'),
              h('span', { className: 'cm-mode', 'data-state': providerOff ? 'off' : 'on' },
                preset ? (preset.name ?? preset.id) : baseTr('presetDefault')),
            ),
            h('p', { className: 'cm-sub' },
              providerOff ? baseTr('subProviderOff') : baseTr('sub')),
          ),
          h('div', { className: 'cm-actions' },
            h('button', { className: 'cm-btn', type: 'button', disabled: busy || progress !== null, onClick: recheck },
              busy ? baseTr('checking') : baseTr('recheck')),
            skipConfirm ? h('span', { className: 'cm-skiptag', title: baseTr('skipTagTitle') }, baseTr('skipTag')) : null,
          ),
        ),

        progress !== null
          ? h('div', {
              className: 'cm-progress',
              role: 'progressbar',
              'aria-valuemin': 0,
              'aria-valuemax': 100,
              'aria-valuenow': Math.round(progress),
            }, h('div', { className: 'cm-progressfill', style: { width: `${progress}%` } }))
          : (lastCheck ? h('p', { className: 'cm-lastcheck' }, baseTr('lastCheck') + formatLastCheck(lastCheck)) : null),

        error ? h('div', { className: 'cm-error' }, baseTr('readFail') + `${error}`) : null,
        !state && !error ? h('div', { className: 'cm-empty' }, baseTr('firstOpen')) : null,

        state && overlaps.length > 0
          ? h('div', { className: 'cm-banner' },
              h('div', null,
                h('b', null, baseTr('bannerFound') + overlaps.length + baseTr('bannerFoundSuffix')),
                h('p', null, baseTr('bannerHint')),
              ),
            )
          : null,

        state
          ? h(React.Fragment, null,
              h('div', { className: 'cm-tabs' },
                tabs.map(([key, label, hint]) => h('button', {
                  key,
                  className: 'cm-tab',
                  type: 'button',
                  role: 'tab',
                  'data-hot': key === 'overlap' && overlaps.length > 0 ? 'true' : 'false',
                  'aria-selected': active === key ? 'true' : 'false',
                  onClick: () => setTab(key),
                }, label, hint ? h('b', null, ` ${hint}`) : null)),
              ),

              active !== 'overlap'
                ? h('input', {
                    className: 'cm-search',
                    type: 'search',
                    value: query,
                    placeholder: active === 'mcp'
                      ? baseTr('searchMcp')
                      : active === 'skill' ? baseTr('searchSkill') : baseTr('searchPlugin'),
                    onChange: (event) => setQuery(event.target.value),
                  })
                : null,

              active === 'overlap'
                ? h(Group, { title: baseTr('overlapTitle'), summary: `${overlaps.length}` + baseTr('overlapSummary') },
                    overlaps.length === 0
                      ? h('div', { className: 'cm-empty' }, baseTr('overlapEmpty'))
                      : overlaps.map((pair) => h('div', { key: pair.key, className: 'cm-pair' },
                          h('div', { className: 'cm-pairtop' },
                            h('span', { className: 'cm-pairname' }, pair.left.label),
                            h('span', { className: 'cm-pairkind' }, pair.left.kind === 'skill' ? baseTr('kindSkill') : baseTr('kindMcp')),
                            h('span', { className: 'cm-pairkind' }, '×'),
                            h('span', { className: 'cm-pairname' }, pair.right.label),
                            h('span', { className: 'cm-pairkind' }, pair.right.kind === 'skill' ? baseTr('kindSkill') : baseTr('kindMcp')),
                            h('span', { className: 'cm-score' }, pair.score.toFixed(2)),
                          ),
                          pair.reasons?.length
                            ? h('p', { className: 'cm-why' }, pair.reasons.join(' · '))
                            : null,
                          pair.left?.usedBy?.length || pair.right?.usedBy?.length
                            ? h('p', { className: 'cm-why' },
                                pair.left?.usedBy?.length ? baseTr('leftUsedBy') + pair.left.usedBy.join('、') + baseTr('usedByRef') : '',
                                pair.left?.usedBy?.length && pair.right?.usedBy?.length ? '；' : '',
                                pair.right?.usedBy?.length ? baseTr('rightUsedBy') + pair.right.usedBy.join('、') + baseTr('usedByRef') : '')
                            : null,
                          h('div', { className: 'cm-paira' },
                            h('button', {
                              className: 'cm-btn',
                              type: 'button',
                              'data-primary': 'true',
                              disabled: pending.has(`${pair.left.kind}:${pair.left.name}`) || pending.has(`${pair.right.kind}:${pair.right.name}`),
                              onClick: () => keep(pair, 'left'),
                            }, baseTr('keep') + pair.left.label),
                            h('button', {
                              className: 'cm-btn',
                              type: 'button',
                              'data-primary': 'true',
                              disabled: pending.has(`${pair.left.kind}:${pair.left.name}`) || pending.has(`${pair.right.kind}:${pair.right.name}`),
                              onClick: () => keep(pair, 'right'),
                            }, baseTr('keep') + pair.right.label),
                            h('button', {
                              className: 'cm-btn',
                              type: 'button',
                              title: baseTr('notOverlapTitle'),
                              onClick: () => dismiss(pair),
                            }, baseTr('notOverlap')),
                          ),
                        )))
                : null,

              active === 'overlap' && ignoredOverlaps.length > 0
                ? h(Group, { title: baseTr('ignoredTitle'), summary: `${ignoredOverlaps.length}` + baseTr('ignoredSummary') },
                    ignoredOverlaps.map((row) => h('div', { key: row.key, className: 'cm-pair' },
                      h('div', { className: 'cm-pairtop' },
                        h('span', { className: 'cm-pairname' }, row.left),
                        h('span', { className: 'cm-pairkind' }, '×'),
                        h('span', { className: 'cm-pairname' }, row.right)),
                      h('div', { className: 'cm-paira' },
                        h('button', { className: 'cm-btn', type: 'button', onClick: () => restorePair(row) }, baseTr('restore'))))))
                : null,

              active === 'mcp'
                ? (mcps.length === 0
                    ? h(Group, { title: 'MCP', summary: baseTr('mcpNone') },
                        h('div', { className: 'cm-empty' }, baseTr('mcpEmpty')))
                    : mcps.map((mcp) => h(Group, {
                        key: mcp.server,
                        title: `MCP · ${mcp.server}`,
                        summary: `${mcp.on}/${mcp.tools.length}` + baseTr('toolsUnit'),
                      }, mcp.tools.map((tool) => h(Item, {
                        key: tool.name,
                        name: tool.tool,
                        suffix: !tool.enabled && tool.use ? baseTr('blockedUse') + tool.use.split('__').pop() : undefined,
                        usedBy: tool.usedBy,
                        usedByDetail: tool.usedByDetail,
                        onGraph: () => openGraph('tool', tool.name, tool.tool),
                        description: tool.description,
                        enabled: tool.enabled,
                        pending: pending.has(`tool:${tool.name}`),
                        onToggle: () => onToggle('tool', tool.name, !tool.enabled),
                      })))))
                : null,

              active === 'skill'
                ? h(Group, { title: baseTr('skillTitle'), summary: `${counts.skills - counts.skillsOff}/${counts.skills}` + baseTr('enabledUnit') },
                    skills.length === 0
                      ? h('div', { className: 'cm-empty' }, query ? baseTr('skillEmptyQ') : baseTr('skillEmpty'))
                      : skills.map((skill) => h(Item, {
                          key: skill.name,
                          name: skill.name,
                          usedBy: skill.usedBy,
                          usedByDetail: skill.usedByDetail,
                          onGraph: () => openGraph('skill', skill.name, skill.name),
                          suffix: `${skill.copies.length}` + baseTr('copiesUnit') + (skill.copies.some((copy) => copy.link) ? baseTr('copiesLink') : ''),
                          description: skill.description,
                          enabled: skill.enabled,
                          pending: pending.has(`skill:${skill.name}`),
                          onToggle: () => onToggle('skill', skill.name, !skill.enabled),
                        })))
                : null,

              active === 'plugin'
                ? h(Group, { title: baseTr('pluginTitle'), summary: `${counts.pluginsOn}/${counts.plugins}` + baseTr('pluginSummarySuffix') },
                    plugins.length === 0
                      ? h('div', { className: 'cm-empty' }, query ? baseTr('pluginEmptyQ') : baseTr('pluginEmpty'))
                      : plugins.map((plugin) => h(Item, {
                          key: plugin.module,
                          name: plugin.module.replace(/^@deepseek-ai\//, ''),
                          suffix: plugin.condition ? baseTr('pluginCond') + plugin.condition : undefined,
                          description: plugin.module,
                          enabled: plugin.enabled,
                          readonly: true,
                        })))
                : null,


              confirming
                ? h('div', { className: 'cm-mask', role: 'dialog', 'aria-modal': 'true' },
                    h('div', { className: 'cm-dialog cm-graphdlg' },
                      h('h3', null, baseTr('confirmTitle')),
                      h('p', null,
                        confirming.pair ? baseTr('confirmKeep') : baseTr('confirmClosePrefix'),
                        confirming.pair
                          ? h('code', null, confirming.which === 'left' ? confirming.pair.left.label : confirming.pair.right.label)
                          : null,
                        confirming.pair ? baseTr('confirmComma') : null,
                        h('code', null, confirming.label),
                        baseTr('confirmEnd'),
                      ),
                      confirming.pair
                        ? h('div', { className: 'cm-descs' },
                            h('div', { className: 'cm-desccard cm-desccard--keep' },
                              h('b', null, baseTr('keepCard') + (confirming.which === 'left' ? confirming.pair.left.label : confirming.pair.right.label)),
                              h('p', null, (confirming.which === 'left' ? confirming.pair.left.description : confirming.pair.right.description) || baseTr('noDesc'))),
                            h('div', { className: 'cm-desccard cm-desccard--drop' },
                              h('b', null, baseTr('dropCard') + confirming.drop.label),
                              h('p', null, confirming.drop.description || baseTr('noDesc'))))
                        : null,
                                            confirming.usedBy?.length
                        ? h('div', null,
                            h('p', { className: 'cm-dephead' },
                              baseTr('affectHead')),
                            h('div', { className: 'cm-deplist' },
                              (confirming.usedByDetail ?? confirming.usedBy.map((name) => ({ name, hits: 0, strength: 'optional' })))
                                .slice(0, 6)
                                .map((dep) => h('span', {
                                  key: dep.name,
                                  className: 'cm-dep',
                                  'data-strength': dep.strength,
                                  title: baseTr('depHits') + dep.hits + baseTr('depHitsSuffix'),
                                }, dep.name + (dep.hits ? ' ×' + dep.hits : ''))),
                              confirming.usedBy.length > 6 ? h('span', { className: 'cm-dep' }, baseTr('depMore') + confirming.usedBy.length + baseTr('depMoreSuffix')) : null),
                            (confirming.usedByDetail ?? []).some((dep) => dep.strength === 'must')
                              ? h('p', { className: 'cm-depwarn' },
                                  baseTr('mustWarn'))
                              : h('p', null, baseTr('degradeWarn')),
                          )
                        : h('p', null, baseTr('noDep')),
                      confirming.pair
                        ? (confirming.bothMention?.length
                            ? h('p', null, baseTr('bothMention1') + confirming.bothMention.join('、') + baseTr('bothMention2'))
                            : h('p', null, baseTr('noAlt')))
                        : null,
                      confirming.pair
                        ? (confirming.drop.kind === 'tool'
                            ? ((confirming.which === 'left' ? confirming.pair.right : confirming.pair.left).kind === 'tool'
                                ? h('p', null,
                                    baseTr('altReg1'),
                                    h('code', null, confirming.drop.label),
                                    baseTr('altReg2'),
                                    h('code', null, (confirming.which === 'left' ? confirming.pair.right : confirming.pair.left).label),
                                    baseTr('altReg3'))
                                : h('p', null,
                                    baseTr('keepSkill1'),
                                    h('code', null, confirming.drop.label),
                                    baseTr('keepSkill2')))
                            : h('p', null, baseTr('dropSkillShadow')))
                        : null,
                      confirmGraph && confirmGraph.for === confirming.kind + ':' + confirming.name && confirmGraph.data
                        ? h('div', { className: 'cm-graphwrap cm-graphwrap--dialog' }, h(GraphSvg, { data: confirmGraph.data }))
                        : h('p', { className: 'cm-graphload' }, baseTr('graphLoadDialog')),
                      h('p', null,
                        confirming.kind === 'skill' ? baseTr('skillHow') : baseTr('toolHow'),
                      ),
                      h('div', { className: 'cm-dialogfoot' },
                        h('label', { className: 'cm-check' },
                          h('input', {
                            type: 'checkbox',
                            checked: skipConfirm,
                            onChange: (event) => setSkipConfirm(event.target.checked),
                          }),
                          baseTr('noConfirmAgain')),
                        h('button', { className: 'cm-btn', type: 'button', onClick: () => { setConfirming(null); setConfirmGraph(null) } }, baseTr('cancel')),
                        h('button', { className: 'cm-btn', type: 'button', onClick: () => applyConfirm(confirming) }, baseTr('confirmCloseBtn')),
                      ),
                    ))
                : null,

              graph
                ? h(GraphModal, {
                    target: graph,
                    data: graphData,
                    error: graphError,
                    onClose: () => { setGraph(null); setGraphData(null) },
                    onSaveDesc: graph.kind === 'skill' ? (text) => saveSkillDesc(graph.name, text) : undefined,
                  })
                : null,

              h('div', { className: 'cm-note' },
                h('b', null, baseTr('howTitle')),
                baseTr('howBody1'),
                baseTr('howBody2'),
                String(state.overlapFloor ?? 0.25),
                baseTr('howBody3'),
              ),

              h('div', { className: 'cm-note' },
                h('b', null, baseTr('whyPluginTitle')),
                baseTr('whyPluginBody1'),
                baseTr('whyPluginBody2'),
                baseTr('whyPluginBody3'),
              ),
            )
          : null,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        // i18n：向 DSH 的「界面语言」注册双语词典，绑定后 tab 标签与面板文案跟随语言切换。
        try {
          if (ctx.locale?.bind) activeT = ctx.locale.bind(LOCALE_NS)
          if (ctx.locale?.register && ctx.effect) {
            ctx.effect(() => ctx.locale.register(LOCALE_NS, STRINGS), 'capability-trimmer: locale dictionaries')
          }
        } catch (cause) {
          console.error('[capability-trimmer] locale wiring failed', cause)
        }
        // conversation.view 是「对话」「轨迹」所在的那一排（chat=0 / trajectory=10）。
        const options = {
          name: 'conversation.view',
          id: 'capability',
          order: 20,
          label: () => baseTr('tab'),
          strings: STRINGS,
        }
        try {
          ctx.slots.inject('conversation.view', () => ctx.slots.register(options, CapabilityManager))
        } catch (cause) {
          console.error('[capability-trimmer] slot registration failed', cause)
          ctx.slots.register(options, CapabilityManager)
        }
      },
    }
  },
})
