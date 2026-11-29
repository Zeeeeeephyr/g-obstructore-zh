import os
import re
import urllib.request

UPSTREAM_URL = "https://update.greasyfork.org/scripts/573384/G-Obstructore.user.js"
OUTPUT_FILE = "g-obstructore.zh-CN.user.js"
BUILD_REV = "14"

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
    wideTip: '建议使用独立宽屏脚本，此处保持关闭避免样式冲突。',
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
    cfgExportTip: '把你调好的所有参数复制成 JSON 文本备份',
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

  // 1. Hard-force display & visibility for all sidebar, settings, and bottom action buttons (bypassing noAnim)
  const guardStyle = document.createElement('style');
  guardStyle.id = 'gob-ui-guard-style';
  guardStyle.textContent = `
    button[data-test-id="side-nav-menu-button"],
    button[data-test-id="settings-and-help-button"],
    button[aria-label*="Main menu" i],
    button[aria-label*="Settings" i],
    button[aria-label*="设置"],
    button[aria-label*="menu" i],
    button[aria-label*="sidebar" i],
    button[aria-label*="Search" i],
    button[aria-label*="搜索"],
    button[aria-label*="折叠"],
    button[aria-label*="展开"],
    side-nav-action-button,
    side-nav-action-button button,
    .bottom-bar-actions button,
    nav button,
    header button,
    [data-testid="sidebar-toggle-button"],
    [data-testid="close-sidebar-button"],
    [data-testid="open-sidebar-button"] {
      display: inline-flex !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      transform: none !important;
    }

    message-actions,
    message-actions > div,
    .actions-container-v2,
    .response-footer,
    [data-testid="message-actions"],
    .model-response-text + div,
    .ds-markdown + div,
    div:has(> button[aria-label*="Copy" i]),
    div:has(> button[aria-label*="复制"]),
    div:has(> button[aria-label*="Good response" i]),
    div:has(> button[aria-label*="Bad response" i]),
    div:has(> button[aria-label*="Redo" i]),
    div:has(> button[aria-label*="Regenerate" i]),
    div:has(> button[aria-label*="More" i]),
    div:has(> button[aria-label*="更多"]) {
      display: flex !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }
  `;
  (document.head || document.documentElement).appendChild(guardStyle);

  // Runtime JS enforcement to unhide elements instantly
  function forceShowButtons() {
    const selectors = [
      'button[data-test-id="side-nav-menu-button"]',
      'button[data-test-id="settings-and-help-button"]',
      'side-nav-action-button',
      'message-actions',
      '.response-footer',
      '[data-testid="message-actions"]'
    ];
    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        el.style.setProperty('display', 'flex', 'important');
        el.style.setProperty('opacity', '1', 'important');
        el.style.setProperty('visibility', 'visible', 'important');
      });
    });
  }

  const btnObserver = new MutationObserver(forceShowButtons);
  btnObserver.observe(document.documentElement, { childList: true, subtree: true });
  setInterval(forceShowButtons, 500);

  // 2. Gemini-only: Pure-black code blocks with external one-click Copy button on collapsed bar
  const IS_GEMINI = location.hostname.includes('gemini.google.com');
  if (!IS_GEMINI) return;

  const codeStyle = document.createElement('style');
  codeStyle.id = 'gob-gemini-black-code-style';
  codeStyle.textContent = `
    model-response code-block,
    model-response pre,
    .code-block {
      display: block !important;
      width: 100% !important;
      box-sizing: border-box !important;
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
      height: 44px !important;
      max-height: 44px !important;
      overflow: hidden !important;
      position: relative !important;
      cursor: pointer !important;
    }

    .gob-collapsed-bar {
      display: none !important;
    }

    .gob-code-collapsed > .gob-collapsed-bar {
      position: absolute !important;
      inset: 0 !important;
      width: 100% !important;
      height: 44px !important;
      background: #09090b !important;
      color: #d4d4d8 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      padding: 0 12px 0 14px !important;
      font-size: 12px !important;
      font-family: system-ui, -apple-system, sans-serif !important;
      white-space: nowrap !important;
      box-sizing: border-box !important;
      z-index: 10 !important;
      cursor: pointer !important;
    }

    .gob-collapsed-title {
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      user-select: none !important;
    }

    .gob-expanded-bar {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 8px !important;
      padding: 6px 12px !important;
      background: #121215 !important;
      border-bottom: 1px solid #27272a !important;
      color: #a1a1aa !important;
      font-size: 12px !important;
      font-family: system-ui, -apple-system, sans-serif !important;
      user-select: none !important;
    }

    .gob-code-collapsed > .gob-expanded-bar {
      display: none !important;
    }

    .gob-action-btn {
      display: inline-flex !important;
      align-items: center !important;
      gap: 4px !important;
      padding: 4px 10px !important;
      border-radius: 6px !important;
      background: #27272a !important;
      border: 1px solid #3f3f46 !important;
      color: #f4f4f5 !important;
      font-size: 12px !important;
      line-height: 1.2 !important;
      cursor: pointer !important;
      white-space: nowrap !important;
      flex-shrink: 0 !important;
      transition: background 0.15s, border-color 0.15s !important;
    }

    .gob-action-btn:hover {
      background: #3f3f46 !important;
      border-color: #52525b !important;
      color: #ffffff !important;
    }

    .gob-action-btn.is-copied {
      background: #064e3b !important;
      border-color: #10b981 !important;
      color: #6ee7b7 !important;
    }
  `;
  (document.head || document.documentElement).appendChild(codeStyle);

  function extractPureCode(block) {
    const codeNode = block.querySelector('pre code') || block.querySelector('pre');
    if (codeNode) {
      return codeNode.textContent || '';
    }
    const clone = block.cloneNode(true);
    clone.querySelectorAll('.gob-collapsed-bar, .gob-expanded-bar').forEach(el => el.remove());
    return clone.textContent || '';
  }

  function detectLangLabel(block) {
    const langEl = block.querySelector('.code-block-decoration span, [class*="language-"]');
    if (langEl) {
      if (langEl.tagName === 'SPAN') {
        const txt = (langEl.textContent || '').trim();
        if (txt && txt.length <= 20) return txt.toUpperCase();
      }
      const cls = Array.from(langEl.classList || []).find(c => c.startsWith('language-'));
      if (cls) return cls.replace('language-', '').toUpperCase();
    }
    return '';
  }

  async function copyCodeWithFeedback(block, btn) {
    const text = extractPureCode(block);
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (_) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (__) {}
    }

    if (!ok) {
      const nativeCopy = block.querySelector('button[aria-label*="Copy" i], button[aria-label*="复制"]');
      if (nativeCopy) {
        nativeCopy.click();
        ok = true;
      }
    }

    if (ok) {
      btn.classList.add('is-copied');
      btn.textContent = '✅ 已复制';
      setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.textContent = '📋 复制代码';
      }, 1500);
    }
  }

  function createCopyButton(block) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gob-action-btn';
    btn.textContent = '📋 复制代码';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      copyCodeWithFeedback(block, btn);
    });
    return btn;
  }

  function styleAndCollapseCodeBlocks() {
    const blocks = document.querySelectorAll('model-response code-block, model-response pre');
    blocks.forEach(block => {
      if (block.closest('code-block') && block.tagName === 'PRE') return;

      if (!block.dataset.gobCodeProcessed) {
        block.dataset.gobCodeProcessed = '1';
        block.classList.add('gob-code-collapsed');
      }

      if (!block.querySelector('.gob-collapsed-bar')) {
        const collapsedBar = document.createElement('div');
        collapsedBar.className = 'gob-collapsed-bar';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'gob-collapsed-title';
        const lang = detectLangLabel(block);
        titleSpan.textContent = lang
          ? `⬛ [${lang}] 代码已自动折叠（点击此处展开）`
          : '⬛ 代码已自动折叠（点击此处展开）';

        const copyBtn = createCopyButton(block);

        collapsedBar.appendChild(titleSpan);
        collapsedBar.appendChild(copyBtn);
        collapsedBar.addEventListener('click', (e) => {
          e.stopPropagation();
          block.classList.remove('gob-code-collapsed');
        });

        block.insertBefore(collapsedBar, block.firstChild);
      } else {
        const titleSpan = block.querySelector('.gob-collapsed-title');
        const lang = detectLangLabel(block);
        if (titleSpan && lang && !titleSpan.textContent.includes(`[${lang}]`)) {
          titleSpan.textContent = `⬛ [${lang}] 代码已自动折叠（点击此处展开）`;
        }
      }

      if (!block.querySelector('.gob-expanded-bar')) {
        const expandedBar = document.createElement('div');
        expandedBar.className = 'gob-expanded-bar';

        const copyBtnExpanded = createCopyButton(block);
        const collapseBtn = document.createElement('button');
        collapseBtn.type = 'button';
        collapseBtn.className = 'gob-action-btn';
        collapseBtn.textContent = '▴ 收起代码';
        collapseBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          block.classList.add('gob-code-collapsed');
        });

        expandedBar.appendChild(copyBtnExpanded);
        expandedBar.appendChild(collapseBtn);
        block.insertBefore(expandedBar, block.firstChild);
      }
    });
  }

  const codeObserver = new MutationObserver(styleAndCollapseCodeBlocks);
  codeObserver.observe(document.documentElement, { childList: true, subtree: true });
  styleAndCollapseCodeBlocks();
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
    repo = os.environ.get("GITHUB_REPOSITORY", "Zeeeeeephyr/g-obstructore-zh")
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
        if line.startswith("// @version"):
            m = re.match(r"(// @version\s+)(\S+)", line)
            if m:
                header_lines.append(f"{m.group(1)}{m.group(2)}.{BUILD_REV}")
                continue
        if line.startswith("// ==/UserScript=="):
            header_lines.append("// @name:zh-CN        G-Obstructore（AI长对话防卡顿+按钮强制显形版）")
            header_lines.append("// @description:zh-CN 精简大白话界面，强制修复关闭动画时底部与左下角按钮不显示问题")
            header_lines.append(f"// @updateURL         {raw_url}")
            header_lines.append(f"// @downloadURL       {raw_url}")
        header_lines.append(line)
    new_header = "\n".join(header_lines)

    en_match = re.search(r"\ben\s*:\s*\{", body)
    if en_match:
        open_brace = en_match.end() - 1
        close_brace = find_matching_brace(body, open_brace)
        original_en_obj = body[open_brace : close_brace + 1]
        merged_expr = f"Object.assign({{}}, {original_en_obj}, {ZH_BLOCK})"
        replacement = f"zh: {merged_expr},\n        'zh-CN': {merged_expr},\n        en: {merged_expr}"
        new_body = body[: en_match.start()] + replacement + body[close_brace + 1 :] + "\n" + ENHANCER_JS
    else:
        new_body = body + "\n" + ENHANCER_JS

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(new_header + new_body)

    print("Synced successfully (v6.1.14): added robust JS + CSS button unhide enforcement.")


if __name__ == "__main__":
    main()
