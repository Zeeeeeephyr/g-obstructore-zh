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

  const HOST = location.hostname;
  const IS_GEMINI = HOST.includes('gemini.google.com');
  const IS_DEEPSEEK = HOST.includes('deepseek.com');
  const IS_CHATGPT = HOST.includes('chatgpt.com') || HOST.includes('openai.com');
  const IS_CLAUDE = HOST.includes('claude.ai');

  // 1. Protect core navigation, search, sidebar toggle, and bottom message action bars
  const guardStyle = document.createElement('style');
  guardStyle.id = 'gob-ui-guard-style';
  guardStyle.textContent = `
    /* Keep top-left sidebar toggle & search icons always visible even when animations are off */
    button[data-test-id="side-nav-menu-button"],
    button[aria-label*="Main menu"],
    button[aria-label*="menu" i],
    button[aria-label*="sidebar" i],
    button[aria-label*="Search" i],
    button[aria-label*="搜索"],
    button[aria-label*="折叠"],
    button[aria-label*="展开"],
    nav button,
    header button,
    [data-testid="sidebar-toggle-button"],
    [data-testid="close-sidebar-button"],
    [data-testid="open-sidebar-button"] {
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }

    /* Keep bottom message action bars (like, dislike, redo, copy, more/fork) intact */
    message-actions,
    .response-footer,
    [data-testid="message-actions"],
    .model-response-text + div,
    .ds-markdown + div,
    div:has(> button[aria-label*="Copy" i]),
    div:has(> button[aria-label*="复制"]),
    div:has(> button[aria-label*="Good response" i]),
    div:has(> button[aria-label*="Bad response" i]),
    div:has(> button[aria-label*="Redo" i]),
    div:has(> button[aria-label*="Regenerate" i]) {
      opacity: 1 !important;
      visibility: visible !important;
      display: flex !important;
      pointer-events: auto !important;
    }
  `;
  (document.head || document.documentElement).appendChild(guardStyle);

  // 2. Multi-site true widescreen CSS (Gemini, DeepSeek, ChatGPT, Claude)
  const wideStyle = document.createElement('style');
  wideStyle.id = 'gob-true-widescreen-style';
  (document.head || document.documentElement).appendChild(wideStyle);

  const WIDE_CSS = `
    /* Gemini */
    .conversation-container,
    .input-area-container,
    .bottom-container,
    user-query,
    .user-query-container,
    .user-query-bubble-with-background,
    response-container,
    .response-container,
    .table-block {
      max-width: 94% !important;
      width: 94% !important;
    }
    user-query, .user-query-container, .table-block {
      width: 100% !important;
      max-width: 100% !important;
    }

    /* ChatGPT */
    :root {
      --thread-content-max-width: 94% !important;
    }
    main .max-w-3xl,
    main .max-w-4xl,
    main [class*="max-w-[40rem]"],
    main [class*="max-w-[48rem]"],
    main [class*="thread-content"] {
      max-width: 94% !important;
      width: 94% !important;
    }

    /* Claude */
    main [class*="max-w-"],
    [class*="thread-content"] {
      max-width: 94% !important;
    }

    /* DeepSeek */
    main [class*="max-w-"],
    [data-gob-uncap="1"] {
      max-width: 94% !important;
      width: 94% !important;
    }

    /* Prevent horizontal overflow on tables & code */
    main pre, main table, .conversation-container pre, .conversation-container table {
      max-width: 100% !important;
      overflow-x: auto !important;
      box-sizing: border-box !important;
    }
  `;

  function isWideEnabled() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.toLowerCase().includes('obstructor')) {
          const val = JSON.parse(localStorage.getItem(k) || '{}');
          if (typeof val.wide === 'boolean') return val.wide;
        }
      }
    } catch (_) {}
    return true;
  }

  function uncapDeepSeekContainers() {
    if (!IS_DEEPSEEK) return;
    const root = document.querySelector('main') || document.body;
    if (!root) return;
    root.querySelectorAll('div').forEach(el => {
      if (el.dataset.gobUncap) return;
      const cs = getComputedStyle(el);
      const mw = parseFloat(cs.maxWidth);
      if (mw >= 600 && mw <= 1150 && el.clientWidth > 400) {
        el.dataset.gobUncap = '1';
      }
    });
  }

  function syncWidescreen() {
    const enabled = isWideEnabled();
    if (enabled) {
      if (wideStyle.textContent !== WIDE_CSS) wideStyle.textContent = WIDE_CSS;
      uncapDeepSeekContainers();
    } else if (wideStyle.textContent) {
      wideStyle.textContent = '';
    }
  }

  setInterval(syncWidescreen, 1000);
  syncWidescreen();

  // 3. Gemini-only: Hide live typewriter streaming, show progress bar (with spinner fallback),
  //    render in one shot at 100%, style code blocks in pure black, and auto-collapse code blocks.
  if (!IS_GEMINI) return;

  const geminiStyle = document.createElement('style');
  geminiStyle.id = 'gob-gemini-stream-curtain-style';
  geminiStyle.textContent = `
    .gob-streaming-hidden {
      content-visibility: hidden !important;
      visibility: hidden !important;
      height: 0 !important;
      max-height: 0 !important;
      overflow: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    .gob-progress-card {
      margin: 12px 0;
      padding: 14px 18px;
      border-radius: 10px;
      background: #14161a;
      border: 1px solid #2b303b;
      color: #e6edf3;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.22);
    }

    .gob-progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 500;
    }

    .gob-progress-track {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: #262b36;
      overflow: hidden;
    }

    .gob-progress-fill {
      height: 100%;
      width: 6%;
      border-radius: 999px;
      background: linear-gradient(90deg, #3b82f6, #10b981);
      transition: width 0.2s ease-out;
    }

    .gob-spinner-fallback {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      margin: 10px 0;
      border-radius: 8px;
      background: #14161a;
      border: 1px solid #2b303b;
      color: #e6edf3;
      font-size: 13px;
    }

    .gob-spinner-ring {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255,255,255,0.2);
      border-top-color: #3b82f6;
      border-radius: 50%;
      animation: gobSpin 0.8s linear infinite !important;
    }

    @keyframes gobSpin {
      to { transform: rotate(360deg); }
    }

    /* Pure black code block styling & auto-collapse */
    model-response pre,
    model-response code-block,
    .code-block {
      background-color: #09090b !important;
      color: #f4f4f5 !important;
      border: 1px solid #27272a !important;
      border-radius: 8px !important;
    }

    model-response pre code,
    code-block pre {
      background-color: #09090b !important;
      color: #f4f4f5 !important;
    }

    .gob-code-collapsed {
      max-height: 44px !important;
      overflow: hidden !important;
      position: relative !important;
      cursor: pointer !important;
    }

    .gob-code-collapsed::after {
      content: "⬛ 代码已自动折叠（点击展开完整黑框代码）";
      position: absolute;
      inset: 0;
      background: #09090b;
      color: #a1a1aa;
      display: flex;
      align-items: center;
      padding: 0 14px;
      font-size: 12px;
      font-family: system-ui, sans-serif;
      border-radius: 8px;
    }
  `;
  (document.head || document.documentElement).appendChild(geminiStyle);

  let activeCurtain = null;

  function isGeminiGenerating() {
    return Boolean(
      document.querySelector(
        'button[aria-label*="Stop" i], button[aria-label*="停止"], .stop-icon, mat-icon[fonticon="stop"]'
      )
    );
  }

  function styleAndCollapseCodeBlocks(rootEl) {
    if (!rootEl) return;
    const blocks = rootEl.querySelectorAll('code-block, pre');
    blocks.forEach(block => {
      if (block.closest('code-block') && block.tagName === 'PRE') return;
      if (block.dataset.gobCodeProcessed) return;
      block.dataset.gobCodeProcessed = '1';
      block.classList.add('gob-code-collapsed');
      block.addEventListener('click', function onExpand() {
        block.classList.remove('gob-code-collapsed');
        block.removeEventListener('click', onExpand);
      });
    });
  }

  function finishCurtain() {
    if (!activeCurtain) return;
    const { target, card, timer } = activeCurtain;
    clearInterval(timer);
    if (card) {
      const fill = card.querySelector('.gob-progress-fill');
      const pct = card.querySelector('.gob-progress-pct');
      if (fill) fill.style.width = '100%';
      if (pct) pct.textContent = '100%';
    }
    setTimeout(() => {
      if (target) {
        target.classList.remove('gob-streaming-hidden');
        styleAndCollapseCodeBlocks(target);
      }
      if (card && card.parentNode) card.remove();
      activeCurtain = null;
    }, 120);
  }

  function createCurtainFor(responseEl) {
    if (!responseEl || responseEl.dataset.gobCurtainDone) return;
    responseEl.dataset.gobCurtainDone = '1';

    const contentTarget =
      responseEl.querySelector('.response-container-content, message-content, .model-response-text') ||
      responseEl;
    contentTarget.classList.add('gob-streaming-hidden');

    const card = document.createElement('div');
    card.className = 'gob-progress-card';
    card.innerHTML = `
      <div class="gob-progress-header">
        <span>⏳ Gemini 正在后台生成完整回答（完成后一次性渲染）</span>
        <span class="gob-progress-pct">5%</span>
      </div>
      <div class="gob-progress-track">
        <div class="gob-progress-fill"></div>
      </div>
    `;

    try {
      responseEl.insertBefore(card, responseEl.firstChild);
    } catch (_) {
      contentTarget.classList.remove('gob-streaming-hidden');
      return;
    }

    // Fallback check: if progress bar fails to render or stalls with 0 growth, switch to spinner
    let lastLen = (contentTarget.textContent || '').length;
    let stallTicks = 0;
    let progress = 5;

    const timer = setInterval(() => {
      const barVisible = card.isConnected && card.offsetHeight > 0 && card.querySelector('.gob-progress-fill');
      const curLen = (contentTarget.textContent || '').length;

      if (curLen > lastLen) {
        lastLen = curLen;
        stallTicks = 0;
        progress = Math.min(92, progress + Math.max(1.5, (92 - progress) * 0.12));
      } else {
        stallTicks += 1;
        progress = Math.min(92, progress + 0.6);
      }

      if (!barVisible || stallTicks >= 10) {
        // Fallback to spinner if progress bar isn't showing or stalled
        if (!card.dataset.fallbackMode) {
          card.dataset.fallbackMode = '1';
          card.className = 'gob-spinner-fallback';
          card.innerHTML = `<span class="gob-spinner-ring"></span><span>正在生成回答（进度条不可用，已切换转圈等待）…</span>`;
        }
      } else if (!card.dataset.fallbackMode) {
        const fill = card.querySelector('.gob-progress-fill');
        const pct = card.querySelector('.gob-progress-pct');
        if (fill) fill.style.width = `${Math.round(progress)}%`;
        if (pct) pct.textContent = `${Math.round(progress)}%`;
      }

      if (!isGeminiGenerating() && curLen > 0) {
        finishCurtain();
      }
    }, 250);

    activeCurtain = { target: contentTarget, card, timer };
  }

  // Observe new Gemini responses and existing code blocks
  const observer = new MutationObserver(() => {
    const responses = document.querySelectorAll('model-response');
    if (responses.length > 0) {
      const latest = responses[responses.length - 1];
      if (isGeminiGenerating() && !activeCurtain) {
        createCurtainFor(latest);
      } else if (!isGeminiGenerating() && activeCurtain) {
        finishCurtain();
      }
    }
    // Style & auto-collapse code blocks on already-rendered messages
    document.querySelectorAll('model-response').forEach(r => {
      if (!r.querySelector('.gob-streaming-hidden')) {
        styleAndCollapseCodeBlocks(r);
      }
    });
  });

  observer.observe(document.documentElement, {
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
