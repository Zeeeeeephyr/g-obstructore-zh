import os
import re
import urllib.request

UPSTREAM_URL = "https://update.greasyfork.org/scripts/573384/G-Obstructore.user.js"
OUTPUT_FILE = "g-obstructore.zh-CN.user.js"

ZH_BLOCK = r"""{
    hiddenN: n => `已折叠 ${n} 条旧消息`,
    hiddenPairs: n => `已折叠 ${n} 轮对话`,
    showMore: n => `再展开 ${n} 条`,
    showAll: '展开全部',
    show: '展开',
    you: '你',
    tabHide: '消息折叠',
    tabView: '界面美化',
    tabTools: '大纲导出',
    limitBy: '折叠方式：',
    byCount: '按条数',
    byNodes: '按体积',
    byCountTip: '只保留最近几条消息显示在屏幕上，更早的自动收起来防卡顿。',
    byNodesTip: '按网页元素总量自动控制：如果 AI 回复特别长，就会更早把旧消息收起来。',
    keepOpen: '保留最新消息：',
    budget: '网页元素上限：',
    stepTip: '按住 Shift 键再点加减号，可以大步快速调整数值',
    mode: '隐藏模式：',
    soft: '柔和隐藏',
    hard: '彻底移除',
    softTip: '只在视觉上把旧消息藏起来，按 Ctrl+F 依然能搜到，最稳妥。',
    hardTip: '直接把旧消息从当前网页内存里清掉，长对话最流畅。',
    lazy: '屏幕外懒加载',
    lazyTip: '没滚动到屏幕视野里的消息先不渲染，大幅降低浏览器卡顿。',
    noAnim: '关闭网页动画',
    noAnimTip: '关掉网站自带的渐变和滑动特效，让操作响应更干脆。',
    lightComp: '输入框轻量化',
    lightCompTip: '关掉输入框里的拼写检查和自动纠错，粘贴几千字长文打字不卡。',
    findRestore: 'Ctrl+F 展开全部',
    findTip: '开启彻底移除模式后，按 Ctrl+F 搜索时自动先把隐藏消息放出来。',
    wide: '超宽屏模式',
    wideTip: '适配 Gemini、DeepSeek、ChatGPT、Claude，把对话区域拉宽到 94% 屏幕宽度。',
    code: '折叠长代码块',
    codeTip: n => `历史消息里超过 ${n} 行的代码会自动收成一小条，防止刷屏。`,
    think: '折叠深度思考',
    thinkTip: '把早期回答里的深度思考/推理过程气泡自动收起来。',
    navBtns: '显示 ▲▼ 跳转钮',
    navTip: '在屏幕旁边放一对上下箭头，点一下就能跳到你上一句或下一句提问。',
    starBtn: '悬停显示 📌 钉住',
    starTip: '给重要消息点上 📌 钉住后，永远不会被自动折叠隐藏。',
    hidden: '已折叠消息：',
    of: '/',
    domHidden: '已释放元素：',
    domTotal: '网页总元素：',
    lags: '近1分钟卡顿：',
    lagsVal: (n, max) => (n ? `${n} 次 · 最长 ${max}ms` : '0 次'),
    lagTip: '统计过去一分钟内浏览器画面卡住超过 0.1 秒的次数。',
    paused: '已暂停折叠',
    resume: '恢复折叠',
    rehide: '重新折叠',
    toggle: '开关折叠 (Alt+Shift+G)',
    toc: '📑 对话大纲',
    tocSearch: '搜索你的提问…',
    tocEmpty: '暂无消息',
    tocNone: '未找到匹配提问',
    tocHidden: '已折叠',
    historyLoading: '正在加载完整记录…',
    historyReady: n => `共 ${fmt(n)} 条消息`,
    historyFail: '加载失败，请重试',
    historyRetry: '重新加载',
    historyRemote: '未在当前页',
    historyMessage: '消息详情',
    historyClose: '关闭',
    historyPrev: '上一条',
    historyNext: '下一条',
    historyImage: '[图片]',
    mdSave: '⬇ 保存 .md',
    mdCopy: '📋 复制 .md',
    mdTip: '把整场对话（含已折叠消息）导出为干净的 Markdown 格式',
    copied: '已复制',
    copyFail: '复制失败',
    fileSaved: '已保存',
    settingsFor: '当前站点：',
    cfgExport: '导出设置',
    cfgExportTip: '把当前调好的设置复制成 JSON 文本备份',
    cfgImport: '导入设置',
    cfgImportTip: '粘贴之前备份的 JSON 配置文本恢复设置',
    cfgReset: '恢复默认',
    importPrompt: '请粘贴 G-Obstructore 设置 JSON：',
    importBad: '无法识别该设置格式',
    imported: '设置已生效',
    resetConfirm: '确定恢复当前站点的默认设置吗？',
    resetDone: '已恢复默认',
    codeExpand: n => `▾ 展开代码 · ${n} 行`,
    codeCollapse: '▴ 收起代码',
    thinkShow: '💭 展开思考',
    thinkHide: '💭 收起思考',
    starOn: '取消钉住',
    starOff: '📌 钉住此消息',
    prev: '上一条提问 (Alt+↑)',
    next: '下一条提问 (Alt+↓)',
    hotkeys: ['Alt+Shift+G：开关折叠', 'Alt+Shift+T：对话大纲', 'Alt+↑ / Alt+↓：提问跳转'],
    iconTip: bot => `G-Obstructore (${bot})｜点击设置，拖动位置`,
}"""

ENHANCER_JS = r"""
;(function () {
  'use strict';

  const LOG = (...args) => console.log('[G-Obstructore-Enhancer]', ...args);

  const HOST = location.hostname;
  const IS_GEMINI = HOST.includes('gemini.google.com');
  const IS_DEEPSEEK = HOST.includes('deepseek.com');
  const IS_CHATGPT = HOST.includes('chatgpt.com') || HOST.includes('openai.com');
  const IS_CLAUDE = HOST.includes('claude.ai');

  LOG('Init enhancer on host:', HOST, { IS_GEMINI, IS_DEEPSEEK, IS_CHATGPT, IS_CLAUDE });

  function upsertStyle(id, cssText) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      (document.head || document.documentElement).appendChild(el);
    }
    if (el.textContent !== cssText) {
      el.textContent = cssText;
    }
    return el;
  }

  // =========================================================================
  // 1. UI Guard CSS: Protect Navigation, Sidebar, Search & Message Action Bars
  // =========================================================================
  const GUARD_CSS = `
    /* Keep top-left sidebar toggles, search icons, and top navigation buttons always visible */
    html body button[data-test-id="side-nav-menu-button"],
    html body button[data-test-id="search-button"],
    html body [data-test-id*="nav"] button,
    html body [data-test-id*="menu"] button,
    html body button[aria-label*="Main menu" i],
    html body button[aria-label*="menu" i],
    html body button[aria-label*="sidebar" i],
    html body button[aria-label*="navigation" i],
    html body button[aria-label*="Search" i],
    html body button[aria-label*="菜单"],
    html body button[aria-label*="侧边栏"],
    html body button[aria-label*="搜索"],
    html body button[aria-label*="折叠"],
    html body button[aria-label*="展开"],
    html body button[aria-label*="收起"],
    html body nav button,
    html body header button,
    html body top-bar-actions button,
    html body .top-bar button,
    html body [data-testid="sidebar-toggle-button"],
    html body [data-testid="close-sidebar-button"],
    html body [data-testid="open-sidebar-button"],
    html body [data-testid="create-new-chat-button"],
    html body [data-testid="search-chats-button"] {
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }

    /* Keep bottom message action bars & all response action buttons always visible */
    html body message-actions,
    html body message-actions button,
    html body .response-footer,
    html body .response-footer button,
    html body .buttons-container-v2,
    html body .buttons-container-v2 button,
    html body thumb-up-button button,
    html body thumb-down-button button,
    html body regenerate-button button,
    html body more-menu-button button,
    html body copy-button button,
    html body tts-control button,
    html body [data-testid="message-actions"],
    html body [data-testid="message-actions"] button,
    html body [data-testid="copy-turn-action-button"],
    html body [data-testid="good-response-turn-action-button"],
    html body [data-testid="bad-response-turn-action-button"],
    html body [data-testid="regenerate-turn-action-button"],
    html body .ds-icon-button,
    html body .model-response-text + div,
    html body .ds-markdown + div,
    html body div:has(> button[aria-label*="Copy" i]),
    html body div:has(> button[aria-label*="复制"]),
    html body div:has(> button[aria-label*="Good response" i]),
    html body div:has(> button[aria-label*="Bad response" i]),
    html body div:has(> button[aria-label*="Redo" i]),
    html body div:has(> button[aria-label*="Regenerate" i]),
    html body div:has(> button[aria-label*="重新生成"]),
    html body div:has(> button[aria-label*="More" i]),
    html body div:has(> button[aria-label*="更多"]),
    html body div:has(> button[aria-label*="Branch" i]),
    html body div:has(> button[aria-label*="分支"]),
    html body div:has(> button[aria-label*="赞"]),
    html body div:has(> button[aria-label*="踩"]) {
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }

    html body message-actions > div,
    html body .buttons-container-v2,
    html body [data-testid="message-actions"] {
      display: flex !important;
    }
  `;
  upsertStyle('gob-ui-guard-style', GUARD_CSS);
  LOG('UI guard CSS injected');

  // =========================================================================
  // 2. Multi-Site True Widescreen + Dynamic Ancestor Container Unlocker
  // =========================================================================
  const BASE_WIDE_CSS = `
    /* Dynamically unlocked ancestor wrappers: outermost caps at 94%, nested stay 100% */
    [data-gob-wide-unlocked="1"] {
      max-width: 94% !important;
      width: 100% !important;
      box-sizing: border-box !important;
    }
    [data-gob-wide-unlocked="1"] [data-gob-wide-unlocked="1"] {
      max-width: 100% !important;
      width: 100% !important;
    }

    /* Prevent horizontal overflow on tables & code blocks across all sites */
    main pre,
    main table,
    .conversation-container pre,
    .conversation-container table,
    model-response pre,
    model-response table,
    .table-block {
      max-width: 100% !important;
      overflow-x: auto !important;
      box-sizing: border-box !important;
    }
  `;

  const SITE_WIDE_CSS = IS_GEMINI
    ? `
      .conversation-container,
      .input-area-container,
      .bottom-container,
      chat-window-content .conversation-container {
        max-width: 94% !important;
        width: 94% !important;
        box-sizing: border-box !important;
      }
      user-query,
      .user-query-container,
      .user-query-bubble-with-background,
      model-response,
      response-container,
      .response-container,
      .response-container-content,
      message-content,
      .markdown,
      .markdown-main-panel,
      .table-block {
        max-width: 100% !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
    `
    : IS_CHATGPT
    ? `
      :root {
        --thread-content-max-width: 94% !important;
      }
      main .max-w-3xl,
      main .max-w-4xl,
      main [class*="max-w-["],
      main [class*="thread-content"],
      [data-testid^="conversation-turn"] > div {
        max-width: 94% !important;
        width: 100% !important;
      }
    `
    : IS_CLAUDE
    ? `
      main [class*="max-w-"],
      [class*="thread-content"],
      .font-claude-message,
      .font-claude-response,
      [data-testid="user-message"] {
        max-width: 94% !important;
        width: 100% !important;
      }
    `
    : IS_DEEPSEEK
    ? `
      main [class*="max-w-"],
      .ds-markdown,
      .ds-markdown--block {
        max-width: 94% !important;
        width: 100% !important;
      }
    `
    : '';

  const FULL_WIDE_CSS = BASE_WIDE_CSS + '\n' + SITE_WIDE_CSS;

  const MESSAGE_ROOT_SELECTOR = [
    'model-response',
    'user-query',
    '.markdown',
    '.markdown-main-panel',
    '.ds-markdown',
    '[data-message-author-role]',
    '[data-testid="user-message"]',
    '[data-testid^="conversation-turn"]',
    '.font-claude-message',
    '.font-claude-response',
    '.input-area-container'
  ].join(', ');

  const EXCLUDED_ANCESTOR_RE = /sidebar|sidenav|drawer|modal|dialog|tooltip|popover|overlay|gob-/i;

  function findWideFlagInObject(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (typeof obj.wide === 'boolean') return obj.wide;
    for (const key of Object.keys(obj)) {
      const child = obj[key];
      if (!child || typeof child !== 'object') continue;
      if (key === HOST || HOST.includes(key) || key.includes(HOST)) {
        if (typeof child.wide === 'boolean') return child.wide;
      }
    }
    return null;
  }

  function isWideEnabled() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !/obstructor|gob/i.test(k)) continue;
        const raw = localStorage.getItem(k);
        if (!raw || raw[0] !== '{') continue;
        const val = JSON.parse(raw);
        const flag = findWideFlagInObject(val);
        if (typeof flag === 'boolean') return flag;
      }
    } catch (err) {
      LOG('Read wide setting error:', err);
    }
    return true;
  }

  function isExcludedAncestor(el) {
    if (!el || el.nodeType !== 1) return true;
    const tag = el.tagName;
    if (
      tag === 'HTML' ||
      tag === 'BODY' ||
      tag === 'NAV' ||
      tag === 'ASIDE' ||
      tag === 'MAT-SIDENAV' ||
      tag === 'BARD-SIDENAV'
    ) {
      return true;
    }
    const role = (el.getAttribute('role') || '').toLowerCase();
    if (role === 'navigation' || role === 'dialog' || role === 'menu' || role === 'listbox') {
      return true;
    }
    if (el.closest('nav, aside, [role="navigation"], [role="dialog"], .cdk-overlay-container')) {
      return true;
    }
    const idAndClass = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`;
    if (EXCLUDED_ANCESTOR_RE.test(idAndClass)) {
      return true;
    }
    return false;
  }

  function unlockWidescreenAncestors() {
    const roots = document.querySelectorAll(MESSAGE_ROOT_SELECTOR);
    if (!roots.length) return 0;
    const visited = new Set();
    let unlockedNow = 0;

    roots.forEach(node => {
      let el = node;
      while (el && el !== document.body && el !== document.documentElement) {
        if (visited.has(el)) break;
        visited.add(el);

        if (!isExcludedAncestor(el) && el.dataset.gobWideUnlocked !== '1') {
          const cs = getComputedStyle(el);
          const maxW = cs.maxWidth;
          if (maxW && maxW.endsWith('px')) {
            const mw = parseFloat(maxW);
            if (mw >= 500 && mw <= 1200) {
              el.dataset.gobWideUnlocked = '1';
              unlockedNow += 1;
            }
          }
        }
        el = el.parentElement;
      }
    });

    if (unlockedNow > 0) {
      LOG('Unlocked narrow ancestor containers:', unlockedNow);
    }
    return unlockedNow;
  }

  function clearWidescreenUnlocks() {
    const unlocked = document.querySelectorAll('[data-gob-wide-unlocked="1"]');
    unlocked.forEach(el => {
      delete el.dataset.gobWideUnlocked;
    });
  }

  let lastWideState = null;

  function syncWidescreen() {
    const enabled = isWideEnabled();
    if (enabled !== lastWideState) {
      lastWideState = enabled;
      LOG('Widescreen state changed ->', enabled);
    }

    if (enabled) {
      upsertStyle('gob-true-widescreen-style', FULL_WIDE_CSS);
      unlockWidescreenAncestors();
    } else {
      const styleEl = document.getElementById('gob-true-widescreen-style');
      if (styleEl && styleEl.textContent) {
        styleEl.textContent = '';
      }
      clearWidescreenUnlocks();
    }
  }

  let wideDebounceTimer = null;
  function scheduleWidescreenSync() {
    if (wideDebounceTimer) return;
    wideDebounceTimer = setTimeout(() => {
      wideDebounceTimer = null;
      syncWidescreen();
    }, 180);
  }

  const wideObserver = new MutationObserver(scheduleWidescreenSync);
  wideObserver.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', scheduleWidescreenSync, true);
  setInterval(syncWidescreen, 1500);
  syncWidescreen();

  // =========================================================================
  // 3. Gemini-Only: Pure-Black Full-Width Auto-Collapsed Code Blocks &
  //    Instant One-Shot Render Curtain (Progress Bar + Spinner Fallback)
  // =========================================================================
  if (!IS_GEMINI) {
    LOG('Non-Gemini host detected; skipping Gemini-only curtain & code styling');
    return;
  }

  const GEMINI_ENHANCER_CSS = `
    /* Streaming hidden state: prevents continuous Markdown/syntax layout thrashing */
    .gob-streaming-hidden {
      content-visibility: hidden !important;
      contain: strict !important;
      height: 0 !important;
      max-height: 0 !important;
      min-height: 0 !important;
      overflow: hidden !important;
      margin: 0 !important;
      padding: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    /* Progress bar card */
    .gob-progress-card {
      margin: 12px 0 !important;
      padding: 14px 18px !important;
      border-radius: 10px !important;
      background: #14161a !important;
      border: 1px solid #2b303b !important;
      color: #e6edf3 !important;
      font-family: system-ui, -apple-system, sans-serif !important;
      font-size: 13px !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 8px !important;
      width: 100% !important;
      box-sizing: border-box !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25) !important;
    }

    .gob-progress-header {
      display: flex !important;
      justify-content: space-between !important;
      align-items: center !important;
      font-weight: 500 !important;
      gap: 12px !important;
    }

    .gob-progress-track {
      width: 100% !important;
      height: 8px !important;
      border-radius: 999px !important;
      background: #262b36 !important;
      overflow: hidden !important;
    }

    .gob-progress-fill {
      height: 100% !important;
      width: 0%;
      border-radius: 999px !important;
      background: linear-gradient(90deg, #3b82f6, #10b981) !important;
      transition: width 0.2s ease-out !important;
    }

    /* Mandatory pure-CSS Spinner fallback */
    .gob-spinner-fallback {
      display: flex !important;
      align-items: center !important;
      gap: 10px !important;
      padding: 12px 16px !important;
      margin: 12px 0 !important;
      border-radius: 10px !important;
      background: #14161a !important;
      border: 1px solid #2b303b !important;
      color: #e6edf3 !important;
      font-family: system-ui, -apple-system, sans-serif !important;
      font-size: 13px !important;
      width: 100% !important;
      box-sizing: border-box !important;
    }

    .gob-spinner-ring {
      width: 16px !important;
      height: 16px !important;
      flex: 0 0 16px !important;
      border: 2px solid rgba(255, 255, 255, 0.22) !important;
      border-top-color: #3b82f6 !important;
      border-radius: 50% !important;
      animation: gobSpin 0.8s linear infinite !important;
    }

    @keyframes gobSpin {
      to { transform: rotate(360deg); }
    }

    /* Force all Gemini code block containers to full-width block elements in pure black */
    model-response code-block,
    model-response .code-block,
    model-response pre {
      display: block !important;
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      background-color: #09090b !important;
      color: #f4f4f5 !important;
      border-radius: 8px !important;
    }

    model-response code-block,
    model-response > pre,
    model-response .markdown > pre {
      border: 1px solid #27272a !important;
      margin: 10px 0 !important;
      overflow: hidden !important;
    }

    model-response code-block pre,
    model-response code-block code,
    model-response pre code {
      background-color: #09090b !important;
      color: #f4f4f5 !important;
      border: none !important;
    }

    /* Keep native Gemini top-right language header, copy & download buttons intact and clear */
    model-response code-block .code-block-decoration {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      width: 100% !important;
      box-sizing: border-box !important;
      background-color: #111115 !important;
      color: #e4e4e7 !important;
      border-bottom: 1px solid #27272a !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }

    model-response code-block .code-block-decoration button {
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }

    /* Collapsed code body strictly hidden without breaking native copy functionality */
    .gob-code-body-collapsed {
      height: 0 !important;
      max-height: 0 !important;
      min-height: 0 !important;
      overflow: hidden !important;
      padding-top: 0 !important;
      padding-bottom: 0 !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
      border: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    /* Full-width 42px horizontal black banner when collapsed */
    .gob-code-toggle-bar {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      width: 100% !important;
      box-sizing: border-box !important;
      background-color: #09090b !important;
      color: #e4e4e7 !important;
      font-family: system-ui, -apple-system, sans-serif !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      padding: 0 14px !important;
      cursor: pointer !important;
      user-select: none !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }

    .gob-code-toggle-bar.gob-is-collapsed {
      height: 42px !important;
      max-height: 42px !important;
      min-height: 42px !important;
      line-height: 42px !important;
    }

    .gob-code-toggle-bar.gob-is-expanded {
      height: 34px !important;
      max-height: 34px !important;
      min-height: 34px !important;
      line-height: 34px !important;
      background-color: #141418 !important;
      color: #a1a1aa !important;
      border-bottom: 1px solid #27272a !important;
    }

    .gob-code-toggle-bar:hover {
      background-color: #18181b !important;
      color: #ffffff !important;
    }
  `;
  upsertStyle('gob-gemini-enhancer-style', GEMINI_ENHANCER_CSS);
  LOG('Gemini enhancer CSS injected');

  const COLLAPSED_LABEL = '⬛ 代码已自动折叠（点击展开完整代码）';
  const EXPANDED_LABEL = '▴ 收起代码';

  function styleAndCollapseCodeBlocks(rootEl) {
    if (!rootEl) return 0;
    const blocks = rootEl.querySelectorAll('code-block, pre');
    let processedCount = 0;

    blocks.forEach(block => {
      // Skip <pre> nested inside <code-block>; handle the outer <code-block> as a unit
      if (block.tagName === 'PRE' && block.closest('code-block')) return;

      const bodyEl =
        block.tagName === 'CODE-BLOCK'
          ? block.querySelector('.formatted-code-block-internal-container') || block.querySelector('pre')
          : block;

      if (!bodyEl || !bodyEl.parentNode) return;

      // Avoid duplicating toggle bar on repeated mutation passes
      if (
        block.dataset.gobCodeProcessed === '1' &&
        bodyEl.previousElementSibling &&
        bodyEl.previousElementSibling.classList.contains('gob-code-toggle-bar')
      ) {
        return;
      }

      block.dataset.gobCodeProcessed = '1';

      const bar = document.createElement('div');
      bar.className = 'gob-code-toggle-bar gob-is-collapsed';
      bar.setAttribute('role', 'button');
      bar.setAttribute('tabindex', '0');
      bar.textContent = COLLAPSED_LABEL;

      bodyEl.classList.add('gob-code-body-collapsed');
      bodyEl.parentNode.insertBefore(bar, bodyEl);

      const toggleState = evt => {
        if (evt) {
          evt.preventDefault();
          evt.stopPropagation();
        }
        const isCurrentlyCollapsed = bodyEl.classList.contains('gob-code-body-collapsed');
        if (isCurrentlyCollapsed) {
          bodyEl.classList.remove('gob-code-body-collapsed');
          bar.classList.remove('gob-is-collapsed');
          bar.classList.add('gob-is-expanded');
          bar.textContent = EXPANDED_LABEL;
          LOG('Code block expanded');
        } else {
          bodyEl.classList.add('gob-code-body-collapsed');
          bar.classList.remove('gob-is-expanded');
          bar.classList.add('gob-is-collapsed');
          bar.textContent = COLLAPSED_LABEL;
          LOG('Code block collapsed');
        }
      };

      bar.addEventListener('click', toggleState);
      bar.addEventListener('keydown', evt => {
        if (evt.key === 'Enter' || evt.key === ' ') {
          toggleState(evt);
        }
      });

      processedCount += 1;
    });

    if (processedCount > 0) {
      LOG('Styled & auto-collapsed code blocks:', processedCount);
    }
    return processedCount;
  }

  function isGeminiGenerating() {
    return Boolean(
      document.querySelector(
        'button[aria-label*="Stop" i], button[aria-label*="停止"], button.stop, .stop-icon, mat-icon[fonticon="stop"], mat-icon[data-mat-icon-name="stop"]'
      )
    );
  }

  function hasFinishedActions(responseEl) {
    if (!responseEl) return false;
    return Boolean(
      responseEl.querySelector(
        'message-actions button, .response-footer button, .buttons-container-v2 button'
      )
    );
  }

  // Mark pre-existing history responses on initial page load so we never falsely curtain them
  function markExistingResponses() {
    const generating = isGeminiGenerating();
    const responses = document.querySelectorAll('model-response');
    responses.forEach((resp, idx) => {
      const isLatestWhileStreaming = generating && idx === responses.length - 1 && !hasFinishedActions(resp);
      if (!isLatestWhileStreaming) {
        resp.dataset.gobInitialHistory = '1';
        styleAndCollapseCodeBlocks(resp);
      }
    });
    if (responses.length > 0) {
      LOG('Marked initial history responses:', responses.length);
    }
  }
  markExistingResponses();

  let activeCurtain = null;

  function finishCurtain(reason) {
    if (!activeCurtain) return;
    const { responseEl, target, card, timer } = activeCurtain;
    clearInterval(timer);
    LOG('Finishing Gemini curtain, reason:', reason);

    if (card && !card.dataset.fallbackMode) {
      const fill = card.querySelector('.gob-progress-fill');
      const pct = card.querySelector('.gob-progress-pct');
      if (fill) fill.style.width = '100%';
      if (pct) pct.textContent = '100%';
    }

    // Clear reference immediately to prevent duplicate finish calls
    activeCurtain = null;

    setTimeout(() => {
      if (target && target.isConnected) {
        target.classList.remove('gob-streaming-hidden');
      }
      if (card && card.parentNode) {
        card.remove();
      }
      if (responseEl && responseEl.isConnected) {
        styleAndCollapseCodeBlocks(responseEl);
        requestAnimationFrame(() => styleAndCollapseCodeBlocks(responseEl));
        setTimeout(() => styleAndCollapseCodeBlocks(responseEl), 250);
      }
      LOG('One-shot render completed and code blocks styled');
    }, 120);
  }

  function switchCurtainToSpinner(card, reason) {
    if (!card || card.dataset.fallbackMode === '1') return;
    card.dataset.fallbackMode = '1';
    card.className = 'gob-spinner-fallback';
    card.innerHTML =
      '<span class="gob-spinner-ring"></span>' +
      '<span>Gemini 正在后台生成完整回答（已自动切换转圈等待）…</span>';
    LOG('Switched progress bar to Spinner fallback, reason:', reason);
  }

  function createCurtainFor(responseEl) {
    if (!responseEl || responseEl.dataset.gobCurtainDone === '1') return;
    responseEl.dataset.gobCurtainDone = '1';

    const contentTarget =
      responseEl.querySelector('.response-container-content, message-content, .model-response-text') ||
      responseEl;

    const card = document.createElement('div');
    card.className = 'gob-progress-card';
    card.innerHTML = `
      <div class="gob-progress-header">
        <span>⏳ Gemini 正在后台生成完整回答（完成后一次性渲染）</span>
        <span class="gob-progress-pct">0%</span>
      </div>
      <div class="gob-progress-track">
        <div class="gob-progress-fill"></div>
      </div>
    `;

    try {
      if (contentTarget !== responseEl && contentTarget.parentNode) {
        contentTarget.parentNode.insertBefore(card, contentTarget);
      } else if (responseEl.parentNode) {
        responseEl.parentNode.insertBefore(card, responseEl);
      } else {
        LOG('Curtain abort: no valid parent node for insertion');
        return;
      }
      contentTarget.classList.add('gob-streaming-hidden');
    } catch (err) {
      LOG('Curtain insertion failed:', err);
      contentTarget.classList.remove('gob-streaming-hidden');
      if (card.parentNode) card.remove();
      return;
    }

    LOG('Gemini streaming curtain activated');

    const startedAt = Date.now();
    let lastLen = (contentTarget.textContent || '').length;
    let lastGrowthTime = startedAt;
    let progress = 0;

    const timer = setInterval(() => {
      if (!responseEl.isConnected) {
        LOG('Target response disconnected (chat switched); cleaning up curtain');
        clearInterval(timer);
        if (card.parentNode) card.remove();
        activeCurtain = null;
        return;
      }

      const now = Date.now();
      const curLen = (contentTarget.textContent || '').length;

      if (curLen > lastLen) {
        lastLen = curLen;
        lastGrowthTime = now;
        progress = Math.min(95, progress + Math.max(1.8, (95 - progress) * 0.14));
      } else {
        progress = Math.min(95, progress + 0.4);
      }

      // Mandatory fallback: switch to Spinner if progress bar is not visibly rendered or stalls > 2.5s
      if (!card.dataset.fallbackMode) {
        const track = card.querySelector('.gob-progress-track');
        const barVisible =
          card.isConnected && card.offsetHeight > 0 && (!track || track.offsetHeight > 0);
        const stalledMs = now - lastGrowthTime;

        if (!barVisible) {
          switchCurtainToSpinner(card, 'progress bar offsetHeight === 0');
        } else if (stalledMs > 2500) {
          switchCurtainToSpinner(card, `text stalled for ${stalledMs}ms`);
        } else {
          const fill = card.querySelector('.gob-progress-fill');
          const pct = card.querySelector('.gob-progress-pct');
          const displayPct = Math.round(progress);
          if (fill) fill.style.width = `${displayPct}%`;
          if (pct) pct.textContent = `${displayPct}%`;
        }
      }

      const generating = isGeminiGenerating();
      const actionsReady = hasFinishedActions(responseEl);

      if (!generating && (curLen > 0 || actionsReady || now - startedAt > 2500)) {
        finishCurtain(actionsReady ? 'action-bar-visible' : 'stop-button-disappeared');
      }
    }, 200);

    activeCurtain = { responseEl, target: contentTarget, card, timer };
  }

  function scanGeminiResponses() {
    const generating = isGeminiGenerating();
    const responses = document.querySelectorAll('model-response');

    if (responses.length > 0) {
      const latest = responses[responses.length - 1];
      const isNewStreamingTarget =
        generating &&
        !activeCurtain &&
        latest.dataset.gobInitialHistory !== '1' &&
        latest.dataset.gobCurtainDone !== '1' &&
        !hasFinishedActions(latest);

      if (isNewStreamingTarget) {
        createCurtainFor(latest);
      } else if (!generating && activeCurtain) {
        finishCurtain('mutation-stop-detected');
      }
    }

    responses.forEach(resp => {
      if (activeCurtain && activeCurtain.responseEl === resp) return;
      if (resp.classList.contains('gob-streaming-hidden')) return;
      if (resp.querySelector('.gob-streaming-hidden')) return;
      styleAndCollapseCodeBlocks(resp);
    });
  }

  let geminiScanScheduled = false;
  const geminiObserver = new MutationObserver(() => {
    if (geminiScanScheduled) return;
    geminiScanScheduled = true;
    requestAnimationFrame(() => {
      geminiScanScheduled = false;
      scanGeminiResponses();
    });
  });

  geminiObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();
"""


def find_matching_brace(code: str, open_idx: int) -> int:
    depth = 0
    i = open_idx
    n = len(code)
    in_str = None
    while i < n:
        ch = code[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == in_str:
                in_str = None
        else:
            if ch in ("'", '"', "`"):
                in_str = ch
            elif ch == "/" and i + 1 < n:
                nxt = code[i + 1]
                if nxt == "/":
                    nl = code.find("\n", i + 2)
                    i = n if nl == -1 else nl + 1
                    continue
                if nxt == "*":
                    end_c = code.find("*/", i + 2)
                    i = n if end_c == -1 else end_c + 2
                    continue
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return i
        i += 1
    raise RuntimeError("Unbalanced braces while parsing en i18n block")


def main():
    repo = os.environ.get("GITHUB_REPOSITORY", "YOUR_USERNAME/g-obstructore-zh")
    raw_url = f"https://raw.githubusercontent.com/{repo}/main/{OUTPUT_FILE}"

    req = urllib.request.Request(UPSTREAM_URL, headers={"User-Agent": "Mozilla/5.0"})
    code = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")

    header_match = re.search(r"(// ==UserScript==[\s\S]*?// ==/UserScript==)", code)
    if not header_match:
        raise RuntimeError("UserScript metadata header not found")

    header = header_match.group(1)
    body = code[header_match.end():]

    header_lines = []
    for line in header.splitlines():
        if line.startswith(("// @updateURL", "// @downloadURL", "// @name:zh-CN", "// @description:zh-CN")):
            continue
        if line.startswith("// ==/UserScript=="):
            header_lines.append("// @name:zh-CN        G-Obstructore（AI长对话防卡顿+真宽屏+Gemini一次性渲染）")
            header_lines.append("// @description:zh-CN 大白话中文界面，保留侧边栏与底部按钮，支持全平台真宽屏及Gemini进度条一次性渲染黑框折叠代码")
            header_lines.append(f"// @updateURL         {raw_url}")
            header_lines.append(f"// @downloadURL       {raw_url}")
        header_lines.append(line)
    new_header = "\n".join(header_lines)

    en_match = re.search(r"\ben\s*:\s*\{", body)
    if not en_match:
        raise RuntimeError("Could not locate 'en: {' i18n object in upstream script")

    open_brace = en_match.end() - 1
    close_brace = find_matching_brace(body, open_brace)
    original_en_obj = body[open_brace : close_brace + 1]

    merged_expr = f"Object.assign({{}}, {original_en_obj}, {ZH_BLOCK})"
    replacement = f"zh: {merged_expr},\n        'zh-CN': {merged_expr},\n        en: {merged_expr}"

    new_body = body[: en_match.start()] + replacement + body[close_brace + 1 :] + "\n" + ENHANCER_JS

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(new_header + new_body)

    print("Synced successfully with compact zh-CN labels, button guards, multi-site widescreen, and Gemini instant render.")


if __name__ == "__main__":
    main()