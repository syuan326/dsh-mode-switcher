window.__ModuleLoader__.load({
  id: 'dsh-mode-switcher',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports

    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useMemo, useRef } = React

    const PANEL_ID = 'mode-switcher'
    const STYLE_ID = 'dsh-mode-switcher-styles'
    const PILL_HOST_ID = 'dsh-mode-switcher-pill-host'
    const API_BASE = '/api/dsh-mode-switcher'

    const MODE_META = {
      work: { label: '办公视图', short: '办公', color: '#3b82f6', soft: 'rgba(59, 130, 246, 0.14)' },
      personal: { label: '生活视图', short: '生活', color: '#8b5cf6', soft: 'rgba(139, 92, 246, 0.14)' },
      all: { label: '全部视图', short: '全部', color: '#64748b', soft: 'rgba(100, 116, 139, 0.14)' },
      shared: { label: '公共会话', short: '公共', color: '#10b981', soft: 'rgba(16, 185, 129, 0.14)' },
    }

    const CSS_TEXT = `
.dsh-ms-hidden {
  display: none !important;
}

.dsh-ms-root {
  --ms-surface: var(--dsw-alias-bg-layer, var(--dsw-alias-bg-elevated, rgba(127, 127, 127, 0.06)));
  --ms-surface-2: var(--dsw-alias-bg-subtle, rgba(127, 127, 127, 0.1));
  --ms-border: var(--dsw-alias-border-subtle, var(--dsw-alias-border-default, rgba(127, 127, 127, 0.2)));
  --ms-text: var(--dsw-alias-text-primary, inherit);
  --ms-text-2: var(--dsw-alias-text-secondary, rgba(127, 127, 127, 0.85));
  --ms-muted: var(--dsw-alias-text-tertiary, rgba(127, 127, 127, 0.62));
  --ms-work: #3b82f6;
  --ms-work-soft: rgba(59, 130, 246, 0.14);
  --ms-personal: #8b5cf6;
  --ms-personal-soft: rgba(139, 92, 246, 0.14);
  --ms-shared: #10b981;
  --ms-shared-soft: rgba(16, 185, 129, 0.14);
  --ms-warn: #f59e0b;
  --ms-warn-soft: rgba(245, 158, 11, 0.14);
  --ms-radius: var(--dsw-radius-lg, 14px);

  height: 100%;
  width: 100%;
  overflow-y: auto;
  box-sizing: border-box;
  padding: 24px 28px 48px;
  color: var(--ms-text);
  font-family: inherit;
}

.dsh-ms-inner {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.dsh-ms-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.dsh-ms-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dsh-ms-title {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.dsh-ms-subtitle {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--ms-text-2);
}

.dsh-ms-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.dsh-ms-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 10px;
  border: 1px solid var(--ms-border);
  background: var(--ms-surface);
  color: var(--ms-text);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.dsh-ms-btn:hover:not(:disabled) {
  border-color: var(--ms-work);
  background: var(--ms-work-soft);
}

.dsh-ms-btn.active {
  border-color: var(--ms-work);
  background: var(--ms-work-soft);
  color: var(--ms-work);
}

.dsh-ms-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.dsh-ms-mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 720px) {
  .dsh-ms-mode-grid { grid-template-columns: 1fr; }
}

.dsh-ms-mode-card {
  position: relative;
  text-align: left;
  border-radius: var(--ms-radius);
  border: 1.5px solid var(--ms-border);
  background: var(--ms-surface);
  color: var(--ms-text);
  padding: 15px 17px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: all 0.16s ease;
}

.dsh-ms-mode-card:hover {
  transform: translateY(-1px);
  border-color: rgba(127, 127, 127, 0.45);
}

.dsh-ms-mode-card.active-work {
  border-color: var(--ms-work);
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.14), rgba(59, 130, 246, 0.03));
}

.dsh-ms-mode-card.active-personal {
  border-color: var(--ms-personal);
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.14), rgba(139, 92, 246, 0.03));
}

.dsh-ms-mode-card.active-all {
  border-color: #64748b;
  background: linear-gradient(135deg, rgba(100, 116, 139, 0.16), rgba(100, 116, 139, 0.04));
}

.dsh-ms-mode-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dsh-ms-mode-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 650;
}

.dsh-ms-mode-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
}

.dsh-ms-mode-desc {
  font-size: 12px;
  color: var(--ms-text-2);
}

.dsh-ms-tabs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  border-bottom: 1px solid var(--ms-border);
  padding-bottom: 10px;
}

.dsh-ms-tab-group {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  background: var(--ms-surface);
  border: 1px solid var(--ms-border);
  gap: 3px;
}

.dsh-ms-tab {
  border: none;
  background: transparent;
  color: var(--ms-text-2);
  font-size: 12.5px;
  font-weight: 500;
  padding: 6px 12px;
  border-radius: 7px;
  cursor: pointer;
}

.dsh-ms-tab.active {
  background: var(--ms-work);
  color: #ffffff;
}

.dsh-ms-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.dsh-ms-input {
  min-width: 220px;
  flex: 1;
  padding: 7px 12px;
  border-radius: 10px;
  border: 1px solid var(--ms-border);
  background: var(--ms-surface);
  color: var(--ms-text);
  font-size: 12.5px;
  outline: none;
}

.dsh-ms-input:focus {
  border-color: var(--ms-work);
}

.dsh-ms-chip {
  border: 1px solid var(--ms-border);
  background: var(--ms-surface);
  color: var(--ms-text-2);
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 12px;
  cursor: pointer;
}

.dsh-ms-chip.active {
  border-color: var(--ms-work);
  background: var(--ms-work-soft);
  color: var(--ms-work);
  font-weight: 600;
}

.dsh-ms-group {
  border: 1px solid var(--ms-border);
  border-radius: var(--ms-radius);
  background: var(--ms-surface);
  overflow: hidden;
}

.dsh-ms-group-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  background: var(--ms-surface-2);
  border-bottom: 1px solid var(--ms-border);
}

.dsh-ms-group-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  font-weight: 650;
}

.dsh-ms-group-path {
  font-size: 11.5px;
  color: var(--ms-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.dsh-ms-session-list {
  display: flex;
  flex-direction: column;
}

.dsh-ms-session-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--ms-border);
  transition: background 0.14s ease;
}

.dsh-ms-session-row:last-child {
  border-bottom: none;
}

.dsh-ms-session-row:hover {
  background: var(--ms-surface-2);
}

.dsh-ms-session-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 240px;
  flex: 1;
}

.dsh-ms-session-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.dsh-ms-session-title {
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  color: var(--ms-text);
  text-align: left;
}

.dsh-ms-session-title:hover {
  color: var(--ms-work);
  text-decoration: underline;
}

.dsh-ms-session-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--ms-muted);
}

.dsh-ms-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}

.dsh-ms-mini-group {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px;
  border-radius: 8px;
  border: 1px solid var(--ms-border);
  background: var(--ms-surface);
}

.dsh-ms-mini-btn {
  border: none;
  background: transparent;
  color: var(--ms-text-2);
  font-size: 11px;
  font-weight: 500;
  padding: 4px 7px;
  border-radius: 6px;
  cursor: pointer;
}

.dsh-ms-mini-btn:hover {
  background: var(--ms-surface-2);
  color: var(--ms-text);
}

.dsh-ms-mini-btn.active-work {
  background: var(--ms-work);
  color: #fff;
}

.dsh-ms-mini-btn.active-personal {
  background: var(--ms-personal);
  color: #fff;
}

.dsh-ms-mini-btn.active-shared {
  background: var(--ms-shared);
  color: #fff;
}

.dsh-ms-rules-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

@media (max-width: 800px) {
  .dsh-ms-rules-grid { grid-template-columns: 1fr; }
}

.dsh-ms-rule-card {
  border: 1px solid var(--ms-border);
  border-radius: var(--ms-radius);
  background: var(--ms-surface);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dsh-ms-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.dsh-ms-field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--ms-text-2);
}

.dsh-ms-textarea {
  width: 100%;
  min-height: 62px;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--ms-border);
  background: var(--ms-surface-2);
  color: var(--ms-text);
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  resize: vertical;
  outline: none;
}

.dsh-ms-textarea:focus {
  border-color: var(--ms-work);
}

.dsh-ms-notice {
  border: 1px solid rgba(245, 158, 11, 0.32);
  background: var(--ms-warn-soft);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--ms-text);
}

.dsh-ms-toast {
  position: fixed;
  top: 18px;
  right: 22px;
  z-index: 9999;
  padding: 9px 14px;
  border-radius: 10px;
  background: rgba(20, 24, 33, 0.92);
  color: #f8fafc;
  font-size: 12.5px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.dsh-ms-pill-host {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 8800;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-elevated, rgba(24, 24, 27, 0.9));
  border: 1px solid var(--dsw-alias-border-default, rgba(127, 127, 127, 0.28));
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(10px);
  font-family: inherit;
}

.dsh-ms-pill-btn {
  border: none;
  background: transparent;
  color: var(--dsw-alias-text-secondary, #9ca3af);
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.dsh-ms-pill-btn:hover {
  color: var(--dsw-alias-text-primary, #ffffff);
}

.dsh-ms-pill-btn.active-work {
  background: #3b82f6;
  color: #ffffff;
}

.dsh-ms-pill-btn.active-personal {
  background: #8b5cf6;
  color: #ffffff;
}

.dsh-ms-pill-btn.active-all {
  background: #64748b;
  color: #ffffff;
}

.dsh-ms-empty {
  border: 1px dashed var(--ms-border);
  border-radius: var(--ms-radius);
  padding: 36px 20px;
  text-align: center;
  color: var(--ms-text-2);
  font-size: 13px;
}
`

    function ensureStyles() {
      if (typeof document === 'undefined') return () => {}
      let el = document.getElementById(STYLE_ID)
      if (!el) {
        el = document.createElement('style')
        el.id = STYLE_ID
        el.textContent = CSS_TEXT
        document.head.appendChild(el)
      }
      return () => {
        const node = document.getElementById(STYLE_ID)
        if (node) node.remove()
      }
    }

    function formatRelativeTime(ms) {
      if (!ms || !Number.isFinite(ms)) return '-'
      const diff = Math.max(0, Date.now() - ms)
      const mins = Math.floor(diff / 60000)
      if (mins < 1) return '刚刚'
      if (mins < 60) return `${mins} 分钟前`
      const hours = Math.floor(mins / 60)
      if (hours < 24) return `${hours} 小时前`
      const days = Math.floor(hours / 24)
      if (days < 30) return `${days} 天前`
      return new Date(ms).toISOString().slice(0, 10)
    }

    function parseListText(text) {
      return [...new Set(String(text || '').split(/[\n,，]+/).map((s) => s.trim()).filter(Boolean))]
    }

    /**
     * 共享状态总线：确保主面板、原生侧边栏过滤器和右下角悬浮胶囊始终同步
     */
    const listeners = new Set()
    const domStatListeners = new Set()
    let sharedSnapshot = null
    let fetchPromise = null
    let lastDomHiddenCount = 0

    function emitDomHiddenCount(count) {
      if (lastDomHiddenCount === count) return
      lastDomHiddenCount = count
      for (const fn of domStatListeners) {
        try {
          fn(count)
        } catch {}
      }
    }

    function subscribeDomHiddenCount(fn) {
      domStatListeners.add(fn)
      fn(lastDomHiddenCount)
      return () => domStatListeners.delete(fn)
    }

    function emitSnapshot(data) {
      sharedSnapshot = data
      for (const fn of listeners) {
        try {
          fn(data)
        } catch {}
      }
    }

    function subscribeSnapshot(fn) {
      listeners.add(fn)
      if (sharedSnapshot) fn(sharedSnapshot)
      return () => listeners.delete(fn)
    }

    async function refreshSharedSnapshot() {
      if (fetchPromise) return fetchPromise
      fetchPromise = fetch(`${API_BASE}/state`, { credentials: 'same-origin' })
        .then(async (resp) => {
          const json = await resp.json().catch(() => null)
          if (!resp.ok || !json?.ok) {
            throw new Error(json?.error || `HTTP ${resp.status}`)
          }
          emitSnapshot(json.data)
          return json.data
        })
        .finally(() => {
          fetchPromise = null
        })
      return fetchPromise
    }

    async function postApi(endpoint, payload) {
      const resp = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await resp.json().catch(() => null)
      if (!resp.ok || !json?.ok) {
        throw new Error(json?.error || `HTTP ${resp.status}`)
      }
      emitSnapshot(json.data)
      return json.data
    }

    /**
     * 从 React Fiber / Props 中提取节点对应的 sessionId（兼容无 data-session-id 属性的组件）
     */
    function extractSessionIdFromFiber(el, idSet) {
      if (!el || typeof el !== 'object') return null
      const keys = Object.keys(el)
      const fiberKey = keys.find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'))
      if (!fiberKey) return null

      let fiber = el[fiberKey]
      for (let step = 0; step < 8 && fiber; step++) {
        if (typeof fiber.key === 'string' && idSet.has(fiber.key)) {
          return fiber.key
        }
        const props = fiber.memoizedProps || fiber.pendingProps
        if (props && typeof props === 'object') {
          const candidates = [
            props.sessionId,
            props.id,
            props.session?.id,
            props.session?.sessionId,
            props.item?.id,
            props.item?.sessionId,
            props.data?.id,
            props.data?.sessionId,
            props['data-session-id'],
          ]
          for (const c of candidates) {
            if (typeof c === 'string' && idSet.has(c)) {
              return c
            }
          }
        }
        fiber = fiber.return
      }
      return null
    }

    /**
     * 从命中的内部节点向上寻找单条会话行容器（确保包含右侧"45分钟"等时间戳，但不误伤父级列表）
     */
    function findSessionRowElement(startEl) {
      if (!startEl || !(startEl instanceof Element)) return null
      let best = startEl
      let cur = startEl
      for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++) {
        if (
          cur.tagName === 'ASIDE' ||
          cur.tagName === 'NAV' ||
          cur.tagName === 'MAIN' ||
          cur.tagName === 'UL' ||
          cur.tagName === 'OL' ||
          cur.classList.contains('dsh-ms-root') ||
          cur.id === PILL_HOST_ID
        ) {
          break
        }
        const rect = cur.getBoundingClientRect()
        if (rect.height > 64 || rect.width > 420) {
          break
        }
        best = cur
        if (
          cur.tagName === 'LI' ||
          cur.tagName === 'BUTTON' ||
          cur.tagName === 'A' ||
          cur.getAttribute('role') === 'listitem' ||
          cur.getAttribute('role') === 'treeitem'
        ) {
          // 如果外层 li/listitem 仍是单行高度，再往上取一层作为整行容器
          const parent = cur.parentElement
          if (parent && (parent.tagName === 'LI' || parent.getAttribute('role') === 'listitem')) {
            const pRect = parent.getBoundingClientRect()
            if (pRect.height > 0 && pRect.height <= 64 && pRect.width <= 420) {
              best = parent
            }
          }
          break
        }
        cur = cur.parentElement
      }
      return best
    }

    /**
     * 判断节点是否位于页面左侧原生导航/会话栏区域
     */
    function isInLeftSidebarZone(el) {
      if (!el || !(el instanceof Element)) return false
      if (el.closest('.dsh-ms-root') || el.closest(`#${PILL_HOST_ID}`)) return false
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) return false
      return rect.left < 320 && rect.right <= 440
    }

    /**
     * 原生侧边栏联动隐藏器（非破坏性 DOM 过滤，关闭或切换回全部时立即还原）
     */
    function createSidebarFilterGuard() {
      if (typeof document === 'undefined') return () => {}

      let observer = null
      let rafId = null
      let pillEl = null
      let pollTimer = null

      function clearAllHidden() {
        const nodes = document.querySelectorAll('[data-dsh-ms-hidden="1"]')
        for (const el of nodes) {
          el.classList.remove('dsh-ms-hidden')
          el.removeAttribute('data-dsh-ms-hidden')
        }
      }

      function markHidden(target, hiddenSet) {
        if (!target || target.closest('.dsh-ms-root') || target.closest(`#${PILL_HOST_ID}`)) return
        if (target.getAttribute('data-dsh-ms-hidden') === '1') return
        target.classList.add('dsh-ms-hidden')
        target.setAttribute('data-dsh-ms-hidden', '1')
        hiddenSet.add(target)
      }

      function applyFilterNow(snapshot) {
        clearAllHidden()
        if (!snapshot?.state) {
          emitDomHiddenCount(0)
          return
        }

        const { activeMode, hideInNativeSidebar } = snapshot.state
        if (!hideInNativeSidebar || activeMode === 'all') {
          emitDomHiddenCount(0)
          return
        }

        const sessions = snapshot.sessions || []
        const hiddenSessions = sessions.filter((s) => !s.visibleInCurrentMode)
        if (hiddenSessions.length === 0) {
          emitDomHiddenCount(0)
          return
        }

        const hiddenIds = new Set(hiddenSessions.map((s) => s.id))

        // 仅对不与可见会话重名的标题做文本匹配，避免误伤
        const visibleTitles = new Set(
          sessions.filter((s) => s.visibleInCurrentMode).map((s) => String(s.title || '').trim()),
        )
        const hiddenTitles = new Set(
          hiddenSessions
            .map((s) => String(s.title || '').trim())
            .filter((t) => t.length >= 2 && !visibleTitles.has(t)),
        )

        const hiddenDomNodes = new Set()

        // 策略 1：基于左栏区域内的 React Fiber / data 属性 / href 精准匹配 sessionId（不受"45分钟"或标题截断影响）
        const interactiveCandidates = document.querySelectorAll(
          'button, a, li, [role="listitem"], [role="treeitem"], [data-session-id], [data-id], div',
        )
        for (const el of interactiveCandidates) {
          if (el.getAttribute('data-dsh-ms-hidden') === '1') continue
          if (!isInLeftSidebarZone(el)) continue

          const rect = el.getBoundingClientRect()
          if (rect.height < 16 || rect.height > 64) continue

          // 1a. 显式属性 / href
          const sidAttr = el.getAttribute('data-session-id') || el.getAttribute('data-id')
          const href = el.getAttribute('href') || ''
          let matchedId = sidAttr && hiddenIds.has(sidAttr) ? sidAttr : null
          if (!matchedId && href) {
            for (const hid of hiddenIds) {
              if (href.includes(hid)) {
                matchedId = hid
                break
              }
            }
          }

          // 1b. React Fiber key / props 中的 sessionId
          if (!matchedId) {
            matchedId = extractSessionIdFromFiber(el, hiddenIds)
          }

          if (matchedId) {
            const row = findSessionRowElement(el)
            markHidden(row, hiddenDomNodes)
          }
        }

        // 策略 2：叶子文本节点精准匹配会话标题（彻底解决行内附带"45分钟"等时间戳导致 textContent 拼在一起的问题）
        if (hiddenTitles.size > 0 && document.body) {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
          let node
          while ((node = walker.nextNode())) {
            const raw = (node.nodeValue || '').trim()
            if (!raw || raw.length < 2 || raw.length > 160) continue
            const parent = node.parentElement
            if (!parent || parent.closest('[data-dsh-ms-hidden="1"]')) continue
            if (!isInLeftSidebarZone(parent)) continue

            let titleMatched = hiddenTitles.has(raw)
            if (!titleMatched) {
              const titleAttr = (parent.getAttribute('title') || '').trim()
              if (titleAttr && hiddenTitles.has(titleAttr)) {
                titleMatched = true
              }
            }

            if (titleMatched) {
              const row = findSessionRowElement(parent)
              markHidden(row, hiddenDomNodes)
            }
          }
        }

        emitDomHiddenCount(hiddenDomNodes.size)
      }

      function renderQuickPill(snapshot) {
        const shouldShow = snapshot?.state?.showQuickPill !== false
        if (!shouldShow || !snapshot?.state) {
          if (pillEl) {
            pillEl.remove()
            pillEl = null
          }
          return
        }

        if (!pillEl) {
          pillEl = document.createElement('div')
          pillEl.id = PILL_HOST_ID
          pillEl.className = 'dsh-ms-pill-host'
          document.body.appendChild(pillEl)
        }

        const activeMode = snapshot.state.activeMode || 'work'
        const hiddenCount = snapshot.stats?.hidden || 0
        pillEl.innerHTML = ''

        for (const modeKey of ['work', 'personal', 'all']) {
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.className = `dsh-ms-pill-btn${activeMode === modeKey ? ` active-${modeKey}` : ''}`
          btn.textContent =
            activeMode === modeKey && hiddenCount > 0 && modeKey !== 'all'
              ? `${MODE_META[modeKey].short} · 隐${hiddenCount}`
              : MODE_META[modeKey].short
          btn.title = `切换到${MODE_META[modeKey].label}`
          btn.addEventListener('click', () => {
            postApi('/mode', { activeMode: modeKey }).catch(() => {})
          })
          pillEl.appendChild(btn)
        }
      }

      function scheduleApply() {
        if (rafId != null) return
        rafId = requestAnimationFrame(() => {
          rafId = null
          applyFilterNow(sharedSnapshot)
        })
      }

      const unsubscribe = subscribeSnapshot((snap) => {
        applyFilterNow(snap)
        renderQuickPill(snap)
      })

      observer = new MutationObserver(() => {
        if (sharedSnapshot?.state?.hideInNativeSidebar && sharedSnapshot?.state?.activeMode !== 'all') {
          scheduleApply()
        }
      })

      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true })
      }

      // 启动拉取 + 每 20 秒轻量同步（确保对话里调用 sidebar_view_switch 工具后 UI 也能自动更新）
      refreshSharedSnapshot().catch(() => {})
      pollTimer = setInterval(() => {
        refreshSharedSnapshot().catch(() => {})
      }, 20000)

      return () => {
        unsubscribe()
        if (observer) observer.disconnect()
        if (rafId != null) cancelAnimationFrame(rafId)
        if (pollTimer) clearInterval(pollTimer)
        if (pillEl) pillEl.remove()
        clearAllHidden()
      }
    }

    /**
     * 尝试通过原生侧边栏打开指定会话（支持 React Fiber sessionId 与叶子文本节点）
     */
    function openSessionInDsh(session) {
      const targetIds = new Set([session.id])
      const candidates = document.querySelectorAll('button, a, li, [role="listitem"], [role="treeitem"], div')
      for (const el of candidates) {
        if (!isInLeftSidebarZone(el)) continue
        const rect = el.getBoundingClientRect()
        if (rect.height < 16 || rect.height > 64) continue
        if (extractSessionIdFromFiber(el, targetIds)) {
          el.click()
          return true
        }
      }
      const wantedTitle = String(session.title || '').trim()
      if (wantedTitle && document.body) {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        let node
        while ((node = walker.nextNode())) {
          if ((node.nodeValue || '').trim() !== wantedTitle) continue
          const parent = node.parentElement
          if (!parent || !isInLeftSidebarZone(parent)) continue
          const row = findSessionRowElement(parent)
          if (row && typeof row.click === 'function') {
            row.click()
            return true
          }
        }
      }
      return false
    }

    function ModeSidebarIcon(props) {
      const size = (props && props.size) || 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 2, y: 7, width: 20, height: 14, rx: 2.5 }),
        h('path', { d: 'M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2' }),
        h('path', { d: 'M2 13h20' }),
        h('circle', { cx: 12, cy: 13, r: 1.5, fill: 'currentColor' }),
      )
    }

    function ModeBadge({ mode, source }) {
      const meta = MODE_META[mode] || MODE_META.shared
      return h(
        'span',
        {
          className: 'dsh-ms-tag',
          style: { background: meta.soft, color: meta.color },
          title: source ? `分类来源：${source}` : undefined,
        },
        meta.short,
      )
    }

    function AssignControl({ currentMode, isManual, onSelect }) {
      return h(
        'div',
        { className: 'dsh-ms-mini-group', role: 'group', 'aria-label': '归属视图' },
        [
          { key: 'work', label: '办公' },
          { key: 'personal', label: '生活' },
          { key: 'shared', label: '公共' },
        ].map((item) =>
          h(
            'button',
            {
              key: item.key,
              type: 'button',
              className: `dsh-ms-mini-btn${currentMode === item.key ? ` active-${item.key}` : ''}`,
              onClick: () => onSelect(item.key),
            },
            item.label,
          ),
        ),
        isManual &&
          h(
            'button',
            {
              type: 'button',
              className: 'dsh-ms-mini-btn',
              title: '清除手动指定，恢复自动规则',
              onClick: () => onSelect('auto'),
            },
            '自动',
          ),
      )
    }

    function ModeSwitcherPanel() {
      const [snapshot, setSnapshot] = useState(sharedSnapshot)
      const [domHiddenCount, setDomHiddenCount] = useState(lastDomHiddenCount)
      const [loading, setLoading] = useState(!sharedSnapshot)
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState(null)
      const [toast, setToast] = useState(null)

      const [activeTab, setActiveTab] = useState('sessions')
      const [searchText, setSearchText] = useState('')
      const [subFilter, setSubFilter] = useState('visible')
      const [groupByWs, setGroupByWs] = useState(true)
      const [showArchived, setShowArchived] = useState(false)

      // 规则表单本地状态
      const [workPathsText, setWorkPathsText] = useState('')
      const [workPresetsText, setWorkPresetsText] = useState('')
      const [workKeywordsText, setWorkKeywordsText] = useState('')
      const [personalPathsText, setPersonalPathsText] = useState('')
      const [personalPresetsText, setPersonalPresetsText] = useState('')
      const [personalKeywordsText, setPersonalKeywordsText] = useState('')
      const rulesInitializedRef = useRef(false)

      const showToast = useCallback((msg) => {
        setToast(msg)
        setTimeout(() => {
          setToast((prev) => (prev === msg ? null : prev))
        }, 2200)
      }, [])

      const syncRuleInputs = useCallback((state) => {
        if (!state?.rules) return
        setWorkPathsText((state.rules.work?.workspacePaths || []).join(', '))
        setWorkPresetsText((state.rules.work?.presets || []).join(', '))
        setWorkKeywordsText((state.rules.work?.titleKeywords || []).join(', '))
        setPersonalPathsText((state.rules.personal?.workspacePaths || []).join(', '))
        setPersonalPresetsText((state.rules.personal?.presets || []).join(', '))
        setPersonalKeywordsText((state.rules.personal?.titleKeywords || []).join(', '))
      }, [])

      useEffect(() => {
        const unsubDom = subscribeDomHiddenCount(setDomHiddenCount)
        const unsub = subscribeSnapshot((data) => {
          setSnapshot(data)
          if (!rulesInitializedRef.current && data?.state) {
            syncRuleInputs(data.state)
            rulesInitializedRef.current = true
          }
        })

        setLoading(true)
        refreshSharedSnapshot()
          .then((data) => {
            if (!rulesInitializedRef.current && data?.state) {
              syncRuleInputs(data.state)
              rulesInitializedRef.current = true
            }
          })
          .catch((err) => setError(err instanceof Error ? err.message : String(err)))
          .finally(() => setLoading(false))

        return () => {
          unsub()
          unsubDom()
        }
      }, [syncRuleInputs])

      const handleRefresh = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
          const data = await refreshSharedSnapshot()
          syncRuleInputs(data.state)
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
        } finally {
          setLoading(false)
        }
      }, [syncRuleInputs])

      const handleModeUpdate = useCallback(
        async (patch, msg) => {
          setSaving(true)
          setError(null)
          try {
            await postApi('/mode', patch)
            if (msg) showToast(msg)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setSaving(false)
          }
        },
        [showToast],
      )

      const handleOverride = useCallback(
        async (targetType, targetId, mode) => {
          setSaving(true)
          setError(null)
          try {
            await postApi('/override', { targetType, targetId, mode })
            showToast(mode === 'auto' ? '已恢复自动规则识别' : `已归类为${MODE_META[mode]?.short || mode}`)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setSaving(false)
          }
        },
        [showToast],
      )

      const handleSaveRules = useCallback(async () => {
        setSaving(true)
        setError(null)
        try {
          const data = await postApi('/rules', {
            rules: {
              work: {
                workspacePaths: parseListText(workPathsText),
                presets: parseListText(workPresetsText),
                titleKeywords: parseListText(workKeywordsText),
              },
              personal: {
                workspacePaths: parseListText(personalPathsText),
                presets: parseListText(personalPresetsText),
                titleKeywords: parseListText(personalKeywordsText),
              },
            },
          })
          syncRuleInputs(data.state)
          showToast('分类规则已保存并重新归类所有会话')
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
        } finally {
          setSaving(false)
        }
      }, [
        workPathsText,
        workPresetsText,
        workKeywordsText,
        personalPathsText,
        personalPresetsText,
        personalKeywordsText,
        syncRuleInputs,
        showToast,
      ])

      const handleOpenSession = useCallback(
        (session) => {
          const clicked = openSessionInDsh(session)
          if (clicked) {
            showToast(`正在打开：${session.title}`)
            return
          }
          if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(session.id).catch(() => {})
          }
          showToast(`已复制会话 ID (${session.id})，可在左侧会话栏直接打开`)
        },
        [showToast],
      )

      const state = snapshot?.state
      const activeMode = state?.activeMode || 'work'
      const stats = snapshot?.stats || {
        total: 0,
        work: 0,
        personal: 0,
        shared: 0,
        visible: 0,
        hidden: 0,
      }

      const filteredSessions = useMemo(() => {
        const list = snapshot?.sessions || []
        const q = searchText.trim().toLowerCase()
        return list.filter((s) => {
          if (!showArchived && s.archived) return false
          if (subFilter === 'visible' && !s.visibleInCurrentMode) return false
          if (subFilter === 'work' && s.mode !== 'work') return false
          if (subFilter === 'personal' && s.mode !== 'personal') return false
          if (subFilter === 'shared' && s.mode !== 'shared') return false
          if (q) {
            const hay = `${s.title} ${s.workspaceName} ${s.workspacePath} ${s.id} ${s.preset}`.toLowerCase()
            if (!hay.includes(q)) return false
          }
          return true
        })
      }, [snapshot, searchText, subFilter, showArchived])

      const groupedSessions = useMemo(() => {
        const map = new Map()
        for (const s of filteredSessions) {
          if (!map.has(s.workspaceKey)) {
            map.set(s.workspaceKey, {
              key: s.workspaceKey,
              name: s.workspaceName,
              path: s.workspacePath,
              override: state?.workspaceOverrides?.[s.workspaceKey] || null,
              items: [],
            })
          }
          map.get(s.workspaceKey).items.push(s)
        }
        return [...map.values()]
      }, [filteredSessions, state])

      return h(
        'div',
        { className: 'dsh-ms-root' },
        toast && h('div', { className: 'dsh-ms-toast' }, toast),
        h(
          'div',
          { className: 'dsh-ms-inner' },
          // 顶部栏
          h(
            'div',
            { className: 'dsh-ms-header' },
            h(
              'div',
              null,
              h(
                'div',
                { className: 'dsh-ms-title-row' },
                h('h1', { className: 'dsh-ms-title' }, '侧边栏会话视图'),
                h(ModeBadge, { mode: activeMode }),
              ),
              h(
                'div',
                { className: 'dsh-ms-subtitle' },
                snapshot
                  ? `共扫描 ${stats.total} 条会话 · 当前可见 ${stats.visible} 条，已隐藏 ${stats.hidden} 条`
                  : '正在加载本地会话清单…',
              ),
            ),
            h(
              'div',
              { className: 'dsh-ms-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: `dsh-ms-btn${state?.hideInNativeSidebar ? ' active' : ''}`,
                  disabled: saving || !state,
                  onClick: () =>
                    handleModeUpdate(
                      { hideInNativeSidebar: !state?.hideInNativeSidebar },
                      !state?.hideInNativeSidebar
                        ? '已开启原生侧边栏联动隐藏'
                        : '已关闭原生侧边栏隐藏（全部恢复显示）',
                    ),
                },
                state?.hideInNativeSidebar
                  ? `侧边栏联动隐藏：开${domHiddenCount > 0 ? ` (已隐 ${domHiddenCount} 行)` : ''}`
                  : '侧边栏联动隐藏：关',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: `dsh-ms-btn${state?.showQuickPill ? ' active' : ''}`,
                  disabled: saving || !state,
                  onClick: () =>
                    handleModeUpdate(
                      { showQuickPill: !state?.showQuickPill },
                      !state?.showQuickPill ? '已显示右下角快捷切换胶囊' : '已隐藏悬浮胶囊',
                    ),
                },
                state?.showQuickPill ? '悬浮胶囊：开' : '悬浮胶囊：关',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-ms-btn',
                  disabled: loading,
                  onClick: handleRefresh,
                },
                loading ? '同步中…' : '刷新会话',
              ),
            ),
          ),

          error &&
            h(
              'div',
              { className: 'dsh-ms-notice', style: { borderColor: 'rgba(239,68,68,0.4)' } },
              `操作失败：${error}`,
            ),

          // 三张视图切换大卡片
          h(
            'div',
            { className: 'dsh-ms-mode-grid' },
            [
              {
                key: 'work',
                title: '办公视图',
                badge: `${stats.work + stats.shared} 可见`,
                desc: `仅展示办公与公共会话，隐藏 ${stats.personal} 条生活会话`,
              },
              {
                key: 'personal',
                title: '生活视图',
                badge: `${stats.personal + stats.shared} 可见`,
                desc: `仅展示生活与公共会话，隐藏 ${stats.work} 条办公会话`,
              },
              {
                key: 'all',
                title: '全部视图',
                badge: `${stats.total} 全部`,
                desc: '完整展示所有会话，适合集中整理分类与审计',
              },
            ].map((card) => {
              const meta = MODE_META[card.key]
              const isActive = activeMode === card.key
              return h(
                'button',
                {
                  key: card.key,
                  type: 'button',
                  className: `dsh-ms-mode-card${isActive ? ` active-${card.key}` : ''}`,
                  disabled: saving,
                  onClick: () => {
                    handleModeUpdate({ activeMode: card.key }, `已切换至${card.title}`)
                    setSubFilter('visible')
                  },
                },
                h(
                  'div',
                  { className: 'dsh-ms-mode-top' },
                  h(
                    'span',
                    { className: 'dsh-ms-mode-name' },
                    h('span', {
                      style: {
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        background: meta.color,
                      },
                    }),
                    card.title,
                  ),
                  h(
                    'span',
                    {
                      className: 'dsh-ms-mode-badge',
                      style: { background: meta.soft, color: meta.color },
                    },
                    card.badge,
                  ),
                ),
                h('div', { className: 'dsh-ms-mode-desc' }, card.desc),
              )
            }),
          ),

          // 主标签切换
          h(
            'div',
            { className: 'dsh-ms-tabs' },
            h(
              'div',
              { className: 'dsh-ms-tab-group' },
              h(
                'button',
                {
                  type: 'button',
                  className: `dsh-ms-tab${activeTab === 'sessions' ? ' active' : ''}`,
                  onClick: () => setActiveTab('sessions'),
                },
                `会话清单 (${filteredSessions.length})`,
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: `dsh-ms-tab${activeTab === 'rules' ? ' active' : ''}`,
                  onClick: () => setActiveTab('rules'),
                },
                '自动分类规则与边界说明',
              ),
            ),
            activeTab === 'sessions' &&
              h(
                'div',
                { style: { display: 'inline-flex', gap: '8px', alignItems: 'center' } },
                h(
                  'button',
                  {
                    type: 'button',
                    className: `dsh-ms-chip${groupByWs ? ' active' : ''}`,
                    onClick: () => setGroupByWs((v) => !v),
                  },
                  groupByWs ? '按工作区分组' : '平铺列表',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: `dsh-ms-chip${showArchived ? ' active' : ''}`,
                    onClick: () => setShowArchived((v) => !v),
                  },
                  showArchived ? '含已归档' : '隐藏已归档',
                ),
              ),
          ),

          // TAB 1: 会话清单
          activeTab === 'sessions' &&
            h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'dsh-ms-toolbar' },
                h('input', {
                  type: 'search',
                  className: 'dsh-ms-input',
                  placeholder: '搜索会话标题、工作区目录、Preset 或 Session ID…',
                  value: searchText,
                  onChange: (e) => setSearchText(e.target.value),
                }),
                [
                  { id: 'visible', label: '当前视图可见' },
                  { id: 'work', label: `办公 (${stats.work})` },
                  { id: 'personal', label: `生活 (${stats.personal})` },
                  { id: 'shared', label: `公共 (${stats.shared})` },
                ]
                  .filter((f) => {
                    // 在办公视图下不直接暴露生活筛选按钮，避免误点；切到「全部视图」即可查看全部
                    if (activeMode === 'work' && f.id === 'personal') return false
                    if (activeMode === 'personal' && f.id === 'work') return false
                    return true
                  })
                  .map((f) =>
                    h(
                      'button',
                      {
                        key: f.id,
                        type: 'button',
                        className: `dsh-ms-chip${subFilter === f.id ? ' active' : ''}`,
                        onClick: () => setSubFilter(f.id),
                      },
                      f.label,
                    ),
                  ),
              ),

              filteredSessions.length === 0
                ? h(
                    'div',
                    { className: 'dsh-ms-empty' },
                    loading
                      ? '正在扫描 DSH 会话…'
                      : '当前筛选条件下没有会话。你可以切换到「全部视图」或调整自动分类规则。',
                  )
                : groupByWs
                  ? groupedSessions.map((grp) =>
                      h(
                        'div',
                        { key: grp.key, className: 'dsh-ms-group' },
                        h(
                          'div',
                          { className: 'dsh-ms-group-head' },
                          h(
                            'div',
                            null,
                            h(
                              'div',
                              { className: 'dsh-ms-group-title' },
                              h('span', null, grp.name),
                              h(
                                'span',
                                { style: { fontSize: '11.5px', color: 'var(--ms-muted)' } },
                                `${grp.items.length} 条`,
                              ),
                              grp.override && h(ModeBadge, { mode: grp.override, source: '整组指定' }),
                            ),
                            grp.path && h('div', { className: 'dsh-ms-group-path' }, grp.path),
                          ),
                          h(
                            'div',
                            { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
                            h(
                              'span',
                              { style: { fontSize: '11px', color: 'var(--ms-muted)' } },
                              '整组归类：',
                            ),
                            h(AssignControl, {
                              currentMode: grp.override,
                              isManual: Boolean(grp.override),
                              onSelect: (mode) => handleOverride('workspace', grp.key, mode),
                            }),
                          ),
                        ),
                        h(
                          'div',
                          { className: 'dsh-ms-session-list' },
                          grp.items.map((s) =>
                            h(
                              'div',
                              { key: s.id, className: 'dsh-ms-session-row' },
                              h(
                                'div',
                                { className: 'dsh-ms-session-main' },
                                h(
                                  'div',
                                  { className: 'dsh-ms-session-title-row' },
                                  h(
                                    'button',
                                    {
                                      type: 'button',
                                      className: 'dsh-ms-session-title',
                                      onClick: () => handleOpenSession(s),
                                    },
                                    s.title,
                                  ),
                                  h(ModeBadge, { mode: s.mode, source: s.matchedBy }),
                                  s.preset &&
                                    h(
                                      'span',
                                      {
                                        className: 'dsh-ms-tag',
                                        style: {
                                          background: 'var(--ms-surface-2)',
                                          color: 'var(--ms-text-2)',
                                        },
                                      },
                                      s.preset,
                                    ),
                                  s.archived &&
                                    h(
                                      'span',
                                      {
                                        className: 'dsh-ms-tag',
                                        style: {
                                          background: 'var(--ms-surface-2)',
                                          color: 'var(--ms-muted)',
                                        },
                                      },
                                      '已归档',
                                    ),
                                ),
                                h(
                                  'div',
                                  { className: 'dsh-ms-session-meta' },
                                  h('span', null, `ID: ${s.id.slice(0, 14)}`),
                                  h('span', null, `更新：${formatRelativeTime(s.updatedAt)}`),
                                  h('span', null, `命中：${s.matchedBy}`),
                                ),
                              ),
                              h(AssignControl, {
                                currentMode: s.mode,
                                isManual: s.classificationSource === 'manual-session',
                                onSelect: (mode) => handleOverride('session', s.id, mode),
                              }),
                            ),
                          ),
                        ),
                      ),
                    )
                  : h(
                      'div',
                      { className: 'dsh-ms-group' },
                      h(
                        'div',
                        { className: 'dsh-ms-session-list' },
                        filteredSessions.map((s) =>
                          h(
                            'div',
                            { key: s.id, className: 'dsh-ms-session-row' },
                            h(
                              'div',
                              { className: 'dsh-ms-session-main' },
                              h(
                                'div',
                                { className: 'dsh-ms-session-title-row' },
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'dsh-ms-session-title',
                                    onClick: () => handleOpenSession(s),
                                  },
                                  s.title,
                                ),
                                h(ModeBadge, { mode: s.mode, source: s.matchedBy }),
                              ),
                              h(
                                'div',
                                { className: 'dsh-ms-session-meta' },
                                h('span', null, `工作区：${s.workspaceName}`),
                                h('span', null, `更新：${formatRelativeTime(s.updatedAt)}`),
                                h('span', null, `命中：${s.matchedBy}`),
                              ),
                            ),
                            h(AssignControl, {
                              currentMode: s.mode,
                              isManual: s.classificationSource === 'manual-session',
                              onSelect: (mode) => handleOverride('session', s.id, mode),
                            }),
                          ),
                        ),
                      ),
                    ),
            ),

          // TAB 2: 自动分类规则
          activeTab === 'rules' &&
            h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'dsh-ms-notice' },
                h('strong', null, 'UI 层隔离说明：'),
                '本插件通过独立会话视图 + 原生侧边栏 DOM 联动隐藏实现单实例会话筛选，与个人/工作空间数据分区无关。未命中的会话可按下方默认策略处理；如需物理防止 Agent 或全局搜索读取另一分组的会话文件，仍建议采用双 DSH_HOME 容器隔离。',
              ),
              h(
                'div',
                { className: 'dsh-ms-rule-card' },
                h(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    },
                  },
                  h(
                    'div',
                    null,
                    h('strong', { style: { fontSize: '13.5px' } }, '未匹配任何规则的会话默认归属'),
                    h(
                      'div',
                      { style: { fontSize: '12px', color: 'var(--ms-text-2)', marginTop: '2px' } },
                      '优先级：单会话手动指定 > 工作区整组指定 > 自动规则 > 此默认策略',
                    ),
                  ),
                  h(AssignControl, {
                    currentMode: state?.defaultUnmatchedMode || 'shared',
                    isManual: false,
                    onSelect: (mode) =>
                      handleModeUpdate(
                        { defaultUnmatchedMode: mode },
                        `未匹配会话默认归属已设为：${MODE_META[mode]?.label || mode}`,
                      ),
                  }),
                ),
              ),
              h(
                'div',
                { className: 'dsh-ms-rules-grid' },
                h(
                  'div',
                  { className: 'dsh-ms-rule-card' },
                  h(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                    h(ModeBadge, { mode: 'work' }),
                    h('strong', { style: { fontSize: '14px' } }, '办公视图自动匹配规则'),
                  ),
                  h(
                    'div',
                    { className: 'dsh-ms-field' },
                    h('label', null, '工作区目录关键词（逗号或换行分隔）'),
                    h('textarea', {
                      className: 'dsh-ms-textarea',
                      value: workPathsText,
                      onChange: (e) => setWorkPathsText(e.target.value),
                    }),
                  ),
                  h(
                    'div',
                    { className: 'dsh-ms-field' },
                    h('label', null, 'Agent Preset 名称'),
                    h('textarea', {
                      className: 'dsh-ms-textarea',
                      value: workPresetsText,
                      onChange: (e) => setWorkPresetsText(e.target.value),
                    }),
                  ),
                  h(
                    'div',
                    { className: 'dsh-ms-field' },
                    h('label', null, '会话标题关键词'),
                    h('textarea', {
                      className: 'dsh-ms-textarea',
                      value: workKeywordsText,
                      onChange: (e) => setWorkKeywordsText(e.target.value),
                    }),
                  ),
                ),
                h(
                  'div',
                  { className: 'dsh-ms-rule-card' },
                  h(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                    h(ModeBadge, { mode: 'personal' }),
                    h('strong', { style: { fontSize: '14px' } }, '生活视图自动匹配规则'),
                  ),
                  h(
                    'div',
                    { className: 'dsh-ms-field' },
                    h('label', null, '工作区目录关键词（逗号或换行分隔）'),
                    h('textarea', {
                      className: 'dsh-ms-textarea',
                      value: personalPathsText,
                      onChange: (e) => setPersonalPathsText(e.target.value),
                    }),
                  ),
                  h(
                    'div',
                    { className: 'dsh-ms-field' },
                    h('label', null, 'Agent Preset 名称'),
                    h('textarea', {
                      className: 'dsh-ms-textarea',
                      value: personalPresetsText,
                      onChange: (e) => setPersonalPresetsText(e.target.value),
                    }),
                  ),
                  h(
                    'div',
                    { className: 'dsh-ms-field' },
                    h('label', null, '会话标题关键词'),
                    h('textarea', {
                      className: 'dsh-ms-textarea',
                      value: personalKeywordsText,
                      onChange: (e) => setPersonalKeywordsText(e.target.value),
                    }),
                  ),
                ),
              ),
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'flex-end', gap: '10px' } },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-ms-btn active',
                    disabled: saving,
                    onClick: handleSaveRules,
                  },
                  saving ? '保存中…' : '保存规则并立即重新分类',
                ),
              ),
            ),
        ),
      )
    }

    exports.name = 'dsh-mode-switcher'
    exports.inject = ['slots']
    exports.apply = function apply(ctx) {
      const disposeStyles = ensureStyles()
      const disposeGuard = createSidebarFilterGuard()
      ctx.effect(() => () => {
        disposeGuard()
        disposeStyles()
      })

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 15,
            label: '会话视图',
          },
          ModeSidebarIcon,
        ),
      )

      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
          },
          ModeSwitcherPanel,
        ),
      )
    }

    return module.exports
  },
})
