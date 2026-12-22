import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'

export const VALID_MODES = ['work', 'personal', 'all']
export const VALID_ASSIGNMENTS = ['work', 'personal', 'shared']

export const DEFAULT_RULES = {
  work: {
    workspacePaths: ['work', 'odoo', 'erp', 'kingdee', 'majorbird'],
    presets: ['work-mode', 'work'],
    titleKeywords: ['[工作]', '【工作】', '工单', '客户', 'Odoo', '金蝶', 'ERP'],
  },
  personal: {
    workspacePaths: ['personal', 'blog', 'shirone', 'pardofelis', 'dsh-txy-monitor', 'home'],
    presets: ['personal-mode', 'personal'],
    titleKeywords: ['[个人]', '【个人】', '账本', '日记', '博客', '手办', '轻量监控'],
  },
}

export function resolveDshHome(config) {
  return config?.dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
}

export function resolveStatePath(config) {
  if (config?.storagePath) return config.storagePath
  return path.join(resolveDshHome(config), 'storages', 'dsh-mode-switcher.json')
}

function normalizeStringList(arr) {
  if (!Array.isArray(arr)) return []
  return [...new Set(arr.map((s) => String(s).trim()).filter(Boolean))]
}

function normalizePath(p) {
  return String(p || '')
    .replace(/\\/g, '/')
    .toLowerCase()
}

export function createDefaultState(config = {}) {
  const defaultMode = VALID_MODES.includes(config.defaultMode) ? config.defaultMode : 'work'
  const defaultUnmatchedMode = VALID_ASSIGNMENTS.includes(config.defaultUnmatchedMode)
    ? config.defaultUnmatchedMode
    : 'shared'

  return {
    version: 1,
    activeMode: defaultMode,
    hideInNativeSidebar: config.hideInNativeSidebar !== false,
    showQuickPill: config.showQuickPill !== false,
    defaultUnmatchedMode,
    rules: {
      work: {
        workspacePaths: normalizeStringList(
          config.workWorkspacePaths ?? DEFAULT_RULES.work.workspacePaths,
        ),
        presets: normalizeStringList(config.workPresets ?? DEFAULT_RULES.work.presets),
        titleKeywords: normalizeStringList(
          config.workTitleKeywords ?? DEFAULT_RULES.work.titleKeywords,
        ),
      },
      personal: {
        workspacePaths: normalizeStringList(
          config.personalWorkspacePaths ?? DEFAULT_RULES.personal.workspacePaths,
        ),
        presets: normalizeStringList(config.personalPresets ?? DEFAULT_RULES.personal.presets),
        titleKeywords: normalizeStringList(
          config.personalTitleKeywords ?? DEFAULT_RULES.personal.titleKeywords,
        ),
      },
    },
    workspaceOverrides: {},
    sessionOverrides: {},
    updatedAt: new Date().toISOString(),
  }
}

export async function loadModeState(config = {}) {
  const statePath = resolveStatePath(config)
  const fallback = createDefaultState(config)
  try {
    const raw = await fs.readFile(statePath, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      ...fallback,
      ...parsed,
      activeMode: VALID_MODES.includes(parsed?.activeMode)
        ? parsed.activeMode
        : fallback.activeMode,
      defaultUnmatchedMode: VALID_ASSIGNMENTS.includes(parsed?.defaultUnmatchedMode)
        ? parsed.defaultUnmatchedMode
        : fallback.defaultUnmatchedMode,
      hideInNativeSidebar:
        typeof parsed?.hideInNativeSidebar === 'boolean'
          ? parsed.hideInNativeSidebar
          : fallback.hideInNativeSidebar,
      showQuickPill:
        typeof parsed?.showQuickPill === 'boolean'
          ? parsed.showQuickPill
          : fallback.showQuickPill,
      rules: {
        work: {
          workspacePaths: normalizeStringList(
            parsed?.rules?.work?.workspacePaths ?? fallback.rules.work.workspacePaths,
          ),
          presets: normalizeStringList(
            parsed?.rules?.work?.presets ?? fallback.rules.work.presets,
          ),
          titleKeywords: normalizeStringList(
            parsed?.rules?.work?.titleKeywords ?? fallback.rules.work.titleKeywords,
          ),
        },
        personal: {
          workspacePaths: normalizeStringList(
            parsed?.rules?.personal?.workspacePaths ?? fallback.rules.personal.workspacePaths,
          ),
          presets: normalizeStringList(
            parsed?.rules?.personal?.presets ?? fallback.rules.personal.presets,
          ),
          titleKeywords: normalizeStringList(
            parsed?.rules?.personal?.titleKeywords ?? fallback.rules.personal.titleKeywords,
          ),
        },
      },
      workspaceOverrides:
        parsed?.workspaceOverrides && typeof parsed.workspaceOverrides === 'object'
          ? parsed.workspaceOverrides
          : {},
      sessionOverrides:
        parsed?.sessionOverrides && typeof parsed.sessionOverrides === 'object'
          ? parsed.sessionOverrides
          : {},
    }
  } catch {
    return fallback
  }
}

export async function saveModeState(config, nextState) {
  const statePath = resolveStatePath(config)
  const dir = path.dirname(statePath)
  await fs.mkdir(dir, { recursive: true })
  const payload = {
    ...nextState,
    updatedAt: new Date().toISOString(),
  }
  const tmpPath = `${statePath}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf8')
  await fs.rename(tmpPath, statePath)
  return payload
}

async function readJsonIfExists(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/**
 * 读取 JSONL 会话文件的头部和尾部片段，避免读取超大对话记录造成阻塞
 */
async function readSessionJsonlSummary(filePath) {
  let handle
  try {
    const stat = await fs.stat(filePath)
    let lines
    let headSize = stat.size
    let canScanMiddle = false
    if (/\.zstd$/i.test(filePath)) {
      // DSH 0.3 stores the session header in the first Zstandard frame.
      const decompress = zlib.zstdDecompressSync
      if (typeof decompress !== 'function') return null
      const text = decompress(await fs.readFile(filePath)).toString('utf8')
      lines = text.split(/\r?\n/).filter((l) => l.trim().startsWith('{'))
    } else {
      handle = await fs.open(filePath, 'r')
      headSize = Math.min(stat.size, 64 * 1024)
      const headBuf = Buffer.alloc(headSize)
      if (headSize > 0) {
        await handle.read(headBuf, 0, headSize, 0)
      }

      let tailText = ''
      if (stat.size > headSize) {
        const tailSize = Math.min(stat.size - headSize, 32 * 1024)
        const tailBuf = Buffer.alloc(tailSize)
        await handle.read(tailBuf, 0, tailSize, stat.size - tailSize)
        tailText = tailBuf.toString('utf8')
      }

      lines = [
        ...headBuf.toString('utf8').split(/\r?\n/),
        ...tailText.split(/\r?\n/),
      ].filter((l) => l.trim().startsWith('{'))
      canScanMiddle = true
    }

    const meta = {
      id: path.basename(filePath).replace(/\.jsonl(?:\.zstd)?$/i, ''),
      title: '',
      cwd: '',
      preset: '',
      origin: '',
      archived: false,
      createdAt: stat.birthtimeMs || stat.mtimeMs,
      updatedAt: stat.mtimeMs,
      filePath,
    }

    let firstUserSnippet = ''

    const parseJsonLine = (line) => {
      let obj
      try {
        obj = JSON.parse(line)
      } catch {
        return
      }
      if (!obj || typeof obj !== 'object') return

      if (typeof obj.sessionId === 'string' && obj.sessionId) meta.id = obj.sessionId
      if (typeof obj.id === 'string' && obj.type === 'session' && obj.id) meta.id = obj.id

      const titleCandidate =
        obj.title ||
        obj.sessionTitle ||
        obj.summary ||
        obj.meta?.title ||
        obj.meta?.sessionTitle ||
        obj.payload?.title ||
        obj.data?.title ||
        obj.value?.title ||
        (obj.type && String(obj.type).toLowerCase().includes('title') ? obj.value || obj.text || obj.name : '')
      if (typeof titleCandidate === 'string' && titleCandidate.trim()) {
        meta.title = titleCandidate.trim()
      }

      const cwdCandidate =
        obj.cwd ||
        obj.workspace ||
        obj.workspacePath ||
        obj.meta?.cwd ||
        obj.meta?.workspace ||
        obj.payload?.cwd ||
        obj.data?.cwd
      if (typeof cwdCandidate === 'string' && cwdCandidate.trim()) {
        meta.cwd = cwdCandidate.trim()
      }

      const presetCandidate =
        obj.preset ||
        obj.agentPreset ||
        obj.agent ||
        obj.agentId ||
        obj.profile ||
        obj.meta?.preset ||
        obj.meta?.agent ||
        obj.payload?.preset
      if (typeof presetCandidate === 'string' && presetCandidate.trim()) {
        meta.preset = presetCandidate.trim()
      }

      const originCandidate = obj.origin || obj.meta?.origin || obj.payload?.origin
      if (typeof originCandidate === 'string' && originCandidate.trim()) {
        meta.origin = originCandidate.trim()
      }

      if (typeof obj.archived === 'boolean') meta.archived = obj.archived
      if (typeof obj.meta?.archived === 'boolean') meta.archived = obj.meta.archived

      const ts = obj.timestamp || obj.createdAt || obj.updatedAt
      if (ts) {
        const parsedTs = typeof ts === 'number' ? ts : Date.parse(ts)
        if (Number.isFinite(parsedTs)) {
          if (parsedTs < meta.createdAt) meta.createdAt = parsedTs
          if (parsedTs > meta.updatedAt) meta.updatedAt = parsedTs
        }
      }

      if (!firstUserSnippet && (obj.role === 'user' || obj.message?.role === 'user')) {
        const content = obj.content ?? obj.message?.content
        if (typeof content === 'string' && content.trim()) {
          firstUserSnippet = content.trim().replace(/\s+/g, ' ').slice(0, 60)
        } else if (Array.isArray(content)) {
          const textPart = content.find((c) => c?.type === 'text' && typeof c.text === 'string')
          if (textPart?.text?.trim()) {
            firstUserSnippet = textPart.text.trim().replace(/\s+/g, ' ').slice(0, 60)
          }
        }
      }
    }

    for (const line of lines) {
      parseJsonLine(line)
    }

    // 如果首尾片段未找到标题且文件不大，扫描中间部分寻找 title 事件
    if (canScanMiddle && !meta.title && stat.size > headSize + 32 * 1024 && stat.size <= 1024 * 1024) {
      const midSize = stat.size - headSize - 32 * 1024
      const midBuf = Buffer.alloc(midSize)
      await handle.read(midBuf, 0, midSize, headSize)
      const midLines = midBuf.toString('utf8').split(/\r?\n/)
      for (const line of midLines) {
        if (line.includes('title') || line.includes('Title') || line.includes('summary')) {
          parseJsonLine(line)
        }
      }
    }

    if (!meta.title && firstUserSnippet) {
      meta.title = firstUserSnippet
    }

    return meta
  } catch {
    return null
  } finally {
    if (handle) await handle.close().catch(() => {})
  }
}

async function walkSessionFiles(rootDir, maxDepth = 3) {
  const found = []
  async function visit(dir, depth) {
    if (depth > maxDepth) return
    let entries
    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        await visit(fullPath, depth + 1)
      } else if (entry.isFile() && /\.jsonl(?:\.zstd)?$/i.test(entry.name)) {
        found.push(fullPath)
      }
    }
  }
  await visit(rootDir, 0)
  return found
}

/**
 * 解析 $DSH_HOME/storages/workspace.json（兼容数组/对象等常见版本结构）
 */
function parseWorkspaceStorage(wsJson) {
  const workspaces = new Map() // key -> { id, name, path }
  const sessionMeta = new Map() // sessionId -> { workspaceId, workspaceName, workspacePath, title, archived, preset, updatedAt }

  if (!wsJson || typeof wsJson !== 'object') {
    return { workspaces, sessionMeta }
  }

  const archivedSet = new Set()
  const globalState = wsJson.global && typeof wsJson.global === 'object' ? wsJson.global : {}
  const archivedList =
    wsJson.archivedSessions || wsJson.archived || globalState.archivedSessionIds || []
  if (Array.isArray(archivedList)) {
    for (const id of archivedList) {
      if (typeof id === 'string') archivedSet.add(id)
    }
  } else if (archivedList && typeof archivedList === 'object') {
    for (const [id, val] of Object.entries(archivedList)) {
      if (val) archivedSet.add(id)
    }
  }

  const workspaceSource =
    wsJson.workspaces ??
    (wsJson.tables && typeof wsJson.tables === 'object' ? wsJson.tables.workspaces : undefined)
  const wsEntries = Array.isArray(workspaceSource)
    ? workspaceSource
    : workspaceSource && typeof workspaceSource === 'object'
      ? Object.entries(workspaceSource).map(([k, v]) =>
          typeof v === 'object' && v ? { id: k, ...v } : { id: k, path: String(v || '') },
        )
      : []

  for (const ws of wsEntries) {
    if (!ws || typeof ws !== 'object') continue
    const wsPath = ws.path || ws.cwd || ws.root || ws.dir || ''
    const wsId = ws.id || wsPath || ws.name
    if (!wsId) continue
    const wsName = ws.name || ws.label || ws.title || (wsPath ? path.basename(wsPath) : wsId)
    workspaces.set(wsId, { id: wsId, name: wsName, path: wsPath })

    const sessionList = ws.sessions || ws.sessionIds || []
    if (Array.isArray(sessionList)) {
      for (const item of sessionList) {
        const sid = typeof item === 'string' ? item : item?.id || item?.sessionId
        if (!sid) continue
        const prev = sessionMeta.get(sid) || {}
        sessionMeta.set(sid, {
          ...prev,
          workspaceId: wsId,
          workspaceName: wsName,
          workspacePath: wsPath || prev.workspacePath || '',
          title: (typeof item === 'object' ? item.title || item.name : '') || prev.title || '',
          archived:
            Boolean(typeof item === 'object' ? item.archived : false) ||
            archivedSet.has(sid) ||
            Boolean(prev.archived),
        })
      }
    }
  }

  const sessionMap = wsJson.sessions || wsJson.sessionWorkspaces || wsJson.sessionMap
  if (Array.isArray(sessionMap)) {
    for (const item of sessionMap) {
      const sid = item?.id || item?.sessionId
      if (!sid) continue
      const wsId = item.workspaceId || item.workspace || ''
      const wsInfo = workspaces.get(wsId)
      const prev = sessionMeta.get(sid) || {}
      sessionMeta.set(sid, {
        ...prev,
        workspaceId: wsId || prev.workspaceId || '',
        workspaceName: wsInfo?.name || item.workspaceName || prev.workspaceName || '',
        workspacePath: wsInfo?.path || item.cwd || item.workspacePath || prev.workspacePath || '',
        title: item.title || item.name || prev.title || '',
        preset: item.preset || item.agent || prev.preset || '',
        archived:
          typeof item.archived === 'boolean'
            ? item.archived
            : archivedSet.has(sid) || Boolean(prev.archived),
      })
    }
  } else if (sessionMap && typeof sessionMap === 'object') {
    for (const [sid, val] of Object.entries(sessionMap)) {
      const prev = sessionMeta.get(sid) || {}
      if (typeof val === 'string') {
        const wsInfo = workspaces.get(val)
        sessionMeta.set(sid, {
          ...prev,
          workspaceId: val,
          workspaceName: wsInfo?.name || path.basename(val) || val,
          workspacePath: wsInfo?.path || val,
          archived: archivedSet.has(sid) || Boolean(prev.archived),
        })
      } else if (val && typeof val === 'object') {
        const wsId = val.workspaceId || val.workspace || prev.workspaceId || ''
        const wsInfo = workspaces.get(wsId)
        sessionMeta.set(sid, {
          ...prev,
          workspaceId: wsId,
          workspaceName: wsInfo?.name || val.workspaceName || prev.workspaceName || '',
          workspacePath: wsInfo?.path || val.cwd || val.workspacePath || prev.workspacePath || '',
          title: val.title || val.name || prev.title || '',
          preset: val.preset || val.agent || prev.preset || '',
          archived:
            typeof val.archived === 'boolean'
              ? val.archived
              : archivedSet.has(sid) || Boolean(prev.archived),
        })
      }
    }
  }

  for (const sid of archivedSet) {
    const prev = sessionMeta.get(sid) || {}
    sessionMeta.set(sid, { ...prev, archived: true })
  }

  return { workspaces, sessionMeta }
}

async function readSessionProjectionMeta(dshHome, id) {
  const filePath = path.join(dshHome, 'storages', 'session_projcache', 'sessions', `${id}.json`)
  const json = await readJsonIfExists(filePath)
  const rows = json?.record?.rows
  if (!rows || typeof rows !== 'object') return null
  const title = typeof rows.title?.val === 'string' ? rows.title.val : ''
  const preset = typeof rows.agentPreset?.val === 'string' ? rows.agentPreset.val : ''
  const workingDirectory = rows.workingDirectory?.val
  const cwd =
    typeof workingDirectory === 'string'
      ? workingDirectory
      : workingDirectory?.cwd || workingDirectory?.path || ''
  const lastPromptAt = rows.sessionListMetadata?.val?.lastPromptAt
  return {
    title,
    preset,
    cwd: typeof cwd === 'string' ? cwd : '',
    updatedAt: Number.isFinite(lastPromptAt) ? lastPromptAt : 0,
  }
}

function matchRuleSet(session, ruleSet) {
  if (!ruleSet) return null

  const presetLower = String(session.preset || '').toLowerCase()
  if (presetLower && Array.isArray(ruleSet.presets)) {
    for (const p of ruleSet.presets) {
      const needle = p.toLowerCase()
      if (needle && (presetLower === needle || presetLower.includes(needle))) {
        return `preset:${p}`
      }
    }
  }

  const wsNorm = normalizePath(`${session.workspacePath || ''} ${session.workspaceName || ''}`)
  if (wsNorm.trim() && Array.isArray(ruleSet.workspacePaths)) {
    for (const wp of ruleSet.workspacePaths) {
      const needle = normalizePath(wp)
      if (needle && wsNorm.includes(needle)) {
        return `path:${wp}`
      }
    }
  }

  const titleLower = String(session.title || '').toLowerCase()
  if (titleLower && Array.isArray(ruleSet.titleKeywords)) {
    for (const kw of ruleSet.titleKeywords) {
      const needle = kw.toLowerCase()
      if (needle && titleLower.includes(needle)) {
        return `title:${kw}`
      }
    }
  }

  return null
}

export function classifySession(session, state) {
  const manualSession = state.sessionOverrides?.[session.id]
  if (VALID_ASSIGNMENTS.includes(manualSession)) {
    return { mode: manualSession, source: 'manual-session', matchedBy: '会话手动指定' }
  }

  const wsKey = session.workspaceKey
  const manualWs = wsKey ? state.workspaceOverrides?.[wsKey] : undefined
  if (VALID_ASSIGNMENTS.includes(manualWs)) {
    return { mode: manualWs, source: 'manual-workspace', matchedBy: '工作区手动指定' }
  }

  return {
    mode: state.defaultUnmatchedMode || 'shared',
    source: 'default',
    matchedBy: '未手动指定（新会话按创建时模式归属）',
  }
}

export function isSessionVisibleInMode(assignedMode, activeMode) {
  if (activeMode === 'all') return true
  if (assignedMode === 'shared') return true
  return assignedMode === activeMode
}

/**
 * 扫描 DSH_HOME 下的全部工作区和会话，并应用当前模式分类
 */
export async function scanWorkspaceAndSessions(config, state) {
  const dshHome = resolveDshHome(config)
  const wsStoragePath = path.join(dshHome, 'storages', 'workspace.json')
  const sessionsRoot = path.join(dshHome, 'sessions')

  const [wsJson, sessionFiles] = await Promise.all([
    readJsonIfExists(wsStoragePath),
    walkSessionFiles(sessionsRoot, 3),
  ])

  const { workspaces: wsMap, sessionMeta } = parseWorkspaceStorage(wsJson)

  const fileSummaries = await Promise.all(
    sessionFiles.map((fp) => readSessionJsonlSummary(fp)),
  )
  const projectionPromises = new Map()
  const projectionFor = (id) => {
    if (!projectionPromises.has(id)) {
      projectionPromises.set(id, readSessionProjectionMeta(dshHome, id))
    }
    return projectionPromises.get(id)
  }

  const mergedMap = new Map()

  for (const s of fileSummaries) {
    if (!s) continue
    if (s.origin === 'subagent') continue
    const projection = await projectionFor(s.id)
    const wsInfo = sessionMeta.get(s.id) || {}
    const workspacePath = wsInfo.workspacePath || projection?.cwd || s.cwd || ''
    const workspaceId = wsInfo.workspaceId || ''
    const workspaceName =
      wsInfo.workspaceName || (workspacePath ? path.basename(workspacePath) : 'Ungrouped')
    const workspaceKey = workspaceId || workspacePath || 'ungrouped'

    mergedMap.set(s.id, {
      id: s.id,
      title: wsInfo.title || projection?.title || s.title || s.id,
      workspaceId,
      workspaceKey,
      workspaceName,
      workspacePath,
      preset: wsInfo.preset || projection?.preset || s.preset || '',
      archived: Boolean(wsInfo.archived || s.archived),
      createdAt: s.createdAt,
      updatedAt: Math.max(s.updatedAt || 0, projection?.updatedAt || 0),
    })
  }

  // 补齐仅存在于 workspace.json 中但未扫描到 jsonl 的会话
  for (const [sid, wsInfo] of sessionMeta.entries()) {
    if (mergedMap.has(sid)) continue
    const projection = await projectionFor(sid)
    const workspacePath = wsInfo.workspacePath || projection?.cwd || ''
    const workspaceId = wsInfo.workspaceId || ''
    const workspaceName =
      wsInfo.workspaceName || (workspacePath ? path.basename(workspacePath) : 'Ungrouped')
    const workspaceKey = workspaceId || workspacePath || 'ungrouped'

    mergedMap.set(sid, {
      id: sid,
      title: wsInfo.title || projection?.title || sid,
      workspaceId,
      workspaceKey,
      workspaceName,
      workspacePath,
      preset: wsInfo.preset || projection?.preset || '',
      archived: Boolean(wsInfo.archived),
      createdAt: 0,
      updatedAt: projection?.updatedAt || 0,
    })
  }

  const sessions = [...mergedMap.values()]
    .map((s) => {
      const classification = classifySession(s, state)
      return {
        ...s,
        mode: classification.mode,
        classificationSource: classification.source,
        matchedBy: classification.matchedBy,
        visibleInCurrentMode: isSessionVisibleInMode(classification.mode, state.activeMode),
      }
    })
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))

  // 汇总工作区列表
  const workspaceSummaryMap = new Map()
  for (const ws of wsMap.values()) {
    const key = ws.id || ws.path || 'ungrouped'
    workspaceSummaryMap.set(key, {
      key,
      id: ws.id,
      name: ws.name,
      path: ws.path,
      override: state.workspaceOverrides?.[key] || null,
      sessionCount: 0,
      counts: { work: 0, personal: 0, shared: 0 },
    })
  }

  for (const s of sessions) {
    if (!workspaceSummaryMap.has(s.workspaceKey)) {
      workspaceSummaryMap.set(s.workspaceKey, {
        key: s.workspaceKey,
        id: s.workspaceId || s.workspaceKey,
        name: s.workspaceName,
        path: s.workspacePath,
        override: state.workspaceOverrides?.[s.workspaceKey] || null,
        sessionCount: 0,
        counts: { work: 0, personal: 0, shared: 0 },
      })
    }
    const entry = workspaceSummaryMap.get(s.workspaceKey)
    entry.sessionCount += 1
    if (entry.counts[s.mode] != null) entry.counts[s.mode] += 1
  }

  const workspaces = [...workspaceSummaryMap.values()].sort(
    (a, b) => b.sessionCount - a.sessionCount,
  )

  const stats = {
    total: sessions.length,
    work: sessions.filter((s) => s.mode === 'work').length,
    personal: sessions.filter((s) => s.mode === 'personal').length,
    shared: sessions.filter((s) => s.mode === 'shared').length,
    archived: sessions.filter((s) => s.archived).length,
    visible: sessions.filter((s) => s.visibleInCurrentMode).length,
    hidden: sessions.filter((s) => !s.visibleInCurrentMode).length,
  }

  return {
    dshHome,
    sessions,
    workspaces,
    stats,
  }
}
