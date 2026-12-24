import { defineTool } from '@deepseek-ai/dsh-tools'
import Schema from '@deepseek-ai/schemastery'
import {
  VALID_ASSIGNMENTS,
  VALID_MODES,
  loadModeState,
  saveModeState,
  scanWorkspaceAndSessions,
} from './store.js'

export const name = 'dsh-mode-switcher'
export const inject = ['tools']

export const Config = Schema.object({
  dshHome: Schema.string().description('可选，显式指定 DSH_HOME 目录（留空自动读取环境变量 DSH_HOME 或 ~/.dsh）'),
  storagePath: Schema.string().description('可选，会话视图配置持久化 JSON 文件路径'),
  defaultMode: Schema.union(['work', 'personal', 'all'])
    .default('work')
    .description('默认启动视图：work（办公视图）、personal（生活视图）或 all（全部视图）'),
  hideInNativeSidebar: Schema.boolean()
    .default(true)
    .description('是否在 DSH 原生左侧边栏中自动隐藏非当前视图的会话'),
  showQuickPill: Schema.boolean()
    .default(true)
    .description('是否在页面右下角显示视图快捷切换悬浮胶囊'),
  defaultUnmatchedMode: Schema.union(['shared', 'work', 'personal'])
    .default('shared')
    .description('未命中任何规则的会话默认归属：shared（双视图可见）、work（办公视图）或 personal（生活视图）'),
})

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

async function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > maxBytes) {
        reject(new Error('Request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new Error('Invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

const MODE_LABELS = {
  work: '办公视图',
  personal: '生活视图',
  all: '全部视图',
  shared: '公共（双视图可见）',
}

export function apply(ctx, config = {}) {
  // 新会话继承创建瞬间的视图：办公→办公、生活→生活、全部/公共→公共（双视图可见）。
  // 不再根据工作区、预设或标题进行自动分类；已有会话保持手动归属，未指定的旧会话按默认公共处理。
  ctx.on('session/created', (session) => {
    const origin = session?.header?.origin
    if (origin === 'subagent') return
    const id = String(session?.id || '').trim()
    if (!id) return
    void (async () => {
      const state = await loadModeState(config)
      const sessionOverrides = { ...(state.sessionOverrides || {}) }
      if (sessionOverrides[id]) return
      sessionOverrides[id] = state.activeMode === 'all' ? 'shared' : state.activeMode
      await saveModeState(config, { ...state, sessionOverrides })
    })().catch(() => {})
  })

  // 1. 查看当前侧边栏会话视图与统计
  ctx.tools.register(
    defineTool({
      name: 'sidebar_view_status',
      description:
        '查看当前 DSH 左侧边栏会话视图（办公视图/生活视图/全部视图）、原生侧边栏隐藏开关与各视图会话统计。注意：本工具仅管理左侧边栏会话列表的过滤显示，与「个人与工作空间」（笔记、日程、邮件、办公台等）的 work/personal 数据分区无关，切勿用本工具判断应调用哪个空间工具。',
      parameters: {
        includeSessions: {
          type: 'boolean',
          description: '是否附带当前视图下可见会话列表，默认 false。',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args) {
        const state = await loadModeState(config)
        const snapshot = await scanWorkspaceAndSessions(config, state)
        const lines = [
          `### DSH 侧边栏会话视图：${MODE_LABELS[state.activeMode] || state.activeMode}`,
          '',
          `- **原生侧边栏联动隐藏**：${state.hideInNativeSidebar ? '已开启' : '已关闭'}`,
          `- **未匹配会话默认归属**：${MODE_LABELS[state.defaultUnmatchedMode] || state.defaultUnmatchedMode}`,
          `- **会话分布**：共 ${snapshot.stats.total} 条（办公 ${snapshot.stats.work} / 生活 ${snapshot.stats.personal} / 公共 ${snapshot.stats.shared}）`,
          `- **当前视图可见 / 已隐藏**：${snapshot.stats.visible} 条可见，${snapshot.stats.hidden} 条隐藏`,
        ]
        if (args.includeSessions) {
          const visible = snapshot.sessions.filter((s) => s.visibleInCurrentMode).slice(0, 30)
          lines.push('', '#### 当前视图可见会话（最多显示 30 条）', '')
          if (visible.length === 0) {
            lines.push('暂无会话。')
          } else {
            lines.push('| 会话标题 | 归属 | 工作区 | 会话 ID |', '| --- | --- | --- | --- |')
            for (const s of visible) {
              lines.push(
                `| ${s.title.replace(/\|/g, '\\|')} | ${MODE_LABELS[s.mode] || s.mode} | ${s.workspaceName} | \`${s.id}\` |`,
              )
            }
          }
        }
        return lines.join('\n')
      },
    }),
  )

  // 2. 切换办公 / 生活 / 全部视图
  ctx.tools.register(
    defineTool({
      name: 'sidebar_view_switch',
      description:
        '切换 DSH 左侧边栏的会话视图（办公视图/生活视图/全部视图），或调整原生侧边栏联动隐藏开关。仅影响会话列表显示，不影响个人/工作空间的数据分区。',
      parameters: {
        view: {
          type: 'string',
          description: '目标视图："work"（办公视图）、"personal"（生活视图）或 "all"（全部视图）。',
        },
        hideInNativeSidebar: {
          type: 'boolean',
          description: '可选，是否开启原生左侧边栏联动隐藏。',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args) {
        const state = await loadModeState(config)
        const next = { ...state }
        const targetView = args.view ?? args.mode
        if (targetView != null) {
          if (!VALID_MODES.includes(targetView)) {
            throw new Error(`无效视图 "${targetView}"，可选值：work（办公视图）、personal（生活视图）、all（全部视图）`)
          }
          next.activeMode = targetView
        }
        if (typeof args.hideInNativeSidebar === 'boolean') {
          next.hideInNativeSidebar = args.hideInNativeSidebar
        }
        const saved = await saveModeState(config, next)
        return `已切换至 **${MODE_LABELS[saved.activeMode]}**（原生侧边栏隐藏联动：${saved.hideInNativeSidebar ? '开启' : '关闭'}）。Web 页面将在几秒内自动同步，或点击左侧「会话视图」立即生效。`
      },
    }),
  )

  // 3. 手动指定会话或工作区的视图归属
  ctx.tools.register(
    defineTool({
      name: 'sidebar_session_assign',
      description:
        '手动将指定会话或工作区归类到办公视图、生活视图、公共（双视图可见）或恢复自动识别。仅影响左侧边栏会话列表过滤显示。',
      parameters: {
        targetType: {
          type: 'string',
          description: '"session"（按会话 ID）或 "workspace"（按工作区 Key/路径）。默认 "session"。',
        },
        targetId: {
          type: 'string',
          description: '会话 ID 或工作区 Key/路径。',
        },
        view: {
          type: 'string',
          description: '目标归属："work"（办公视图）、"personal"（生活视图）、"shared"（公共，双视图可见）或 "auto"（清除手动指定，恢复自动规则）。',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args) {
        const targetType = args.targetType === 'workspace' ? 'workspace' : 'session'
        const targetId = String(args.targetId || '').trim()
        if (!targetId) {
          throw new Error('必须提供 targetId（会话 ID 或工作区 Key）')
        }
        const targetView = args.view ?? args.mode
        if (targetView !== 'auto' && !VALID_ASSIGNMENTS.includes(targetView)) {
          throw new Error(`无效归属 "${targetView}"，可选值：work、personal、shared、auto`)
        }

        const state = await loadModeState(config)
        const bucketKey = targetType === 'workspace' ? 'workspaceOverrides' : 'sessionOverrides'
        const nextBucket = { ...(state[bucketKey] || {}) }
        if (targetView === 'auto') {
          delete nextBucket[targetId]
        } else {
          nextBucket[targetId] = targetView
        }

        await saveModeState(config, {
          ...state,
          [bucketKey]: nextBucket,
        })

        return targetView === 'auto'
          ? `已恢复 ${targetType} \`${targetId}\` 为自动规则识别。`
          : `已将 ${targetType} \`${targetId}\` 归类为 **${MODE_LABELS[targetView]}**。`
      },
    }),
  )

  // 4. 注册 Web 前端所需的 HTTP API
  ctx.inject(['webServer'], (webCtx) => {
    const dispose = webCtx.webServer.register({
      kind: 'prefix',
      path: '/api/dsh-mode-switcher',
      // DSH 0.3 requires an explicit authentication policy on named WebRoutes.
      auth: 'required',
      handler: async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://127.0.0.1')
          const pathname = url.pathname

          if (req.method === 'GET' && pathname === '/api/dsh-mode-switcher/state') {
            const state = await loadModeState(config)
            const snapshot = await scanWorkspaceAndSessions(config, state)
            sendJson(res, 200, {
              ok: true,
              data: {
                state,
                ...snapshot,
              },
            })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mode-switcher/mode') {
            const body = await readJsonBody(req)
            const state = await loadModeState(config)
            const next = { ...state }

            if (body.activeMode != null) {
              if (!VALID_MODES.includes(body.activeMode)) {
                sendJson(res, 400, { ok: false, error: '无效的 activeMode' })
                return
              }
              next.activeMode = body.activeMode
            }
            if (typeof body.hideInNativeSidebar === 'boolean') {
              next.hideInNativeSidebar = body.hideInNativeSidebar
            }
            if (typeof body.showQuickPill === 'boolean') {
              next.showQuickPill = body.showQuickPill
            }
            if (body.defaultUnmatchedMode != null) {
              if (!VALID_ASSIGNMENTS.includes(body.defaultUnmatchedMode)) {
                sendJson(res, 400, { ok: false, error: '无效的 defaultUnmatchedMode' })
                return
              }
              next.defaultUnmatchedMode = body.defaultUnmatchedMode
            }

            const saved = await saveModeState(config, next)
            const snapshot = await scanWorkspaceAndSessions(config, saved)
            sendJson(res, 200, { ok: true, data: { state: saved, ...snapshot } })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mode-switcher/override') {
            const body = await readJsonBody(req)
            const targetType = body.targetType === 'workspace' ? 'workspace' : 'session'
            const targetId = String(body.targetId || '').trim()
            const assignment = body.mode

            if (!targetId) {
              sendJson(res, 400, { ok: false, error: '缺少 targetId' })
              return
            }
            if (assignment !== 'auto' && !VALID_ASSIGNMENTS.includes(assignment)) {
              sendJson(res, 400, { ok: false, error: '无效的归属模式' })
              return
            }

            const state = await loadModeState(config)
            const bucketKey = targetType === 'workspace' ? 'workspaceOverrides' : 'sessionOverrides'
            const nextBucket = { ...(state[bucketKey] || {}) }
            if (assignment === 'auto') {
              delete nextBucket[targetId]
            } else {
              nextBucket[targetId] = assignment
            }

            const saved = await saveModeState(config, {
              ...state,
              [bucketKey]: nextBucket,
            })
            const snapshot = await scanWorkspaceAndSessions(config, saved)
            sendJson(res, 200, { ok: true, data: { state: saved, ...snapshot } })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mode-switcher/rules') {
            const body = await readJsonBody(req)
            const state = await loadModeState(config)
            const cleanList = (v) =>
              Array.isArray(v)
                ? [...new Set(v.map((s) => String(s).trim()).filter(Boolean))]
                : []

            const nextRules = {
              work: {
                workspacePaths: cleanList(body?.rules?.work?.workspacePaths ?? state.rules.work.workspacePaths),
                presets: cleanList(body?.rules?.work?.presets ?? state.rules.work.presets),
                titleKeywords: cleanList(body?.rules?.work?.titleKeywords ?? state.rules.work.titleKeywords),
              },
              personal: {
                workspacePaths: cleanList(
                  body?.rules?.personal?.workspacePaths ?? state.rules.personal.workspacePaths,
                ),
                presets: cleanList(body?.rules?.personal?.presets ?? state.rules.personal.presets),
                titleKeywords: cleanList(
                  body?.rules?.personal?.titleKeywords ?? state.rules.personal.titleKeywords,
                ),
              },
            }

            const saved = await saveModeState(config, {
              ...state,
              rules: nextRules,
            })
            const snapshot = await scanWorkspaceAndSessions(config, saved)
            sendJson(res, 200, { ok: true, data: { state: saved, ...snapshot } })
            return
          }

          sendJson(res, 404, { ok: false, error: 'Not Found' })
        } catch (err) {
          sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          })
        }
      },
    })

    if (typeof dispose === 'function') {
      webCtx.effect(() => dispose)
    }
  })
}
