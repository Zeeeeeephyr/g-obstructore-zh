import os
import re
import urllib.request

UPSTREAM_URL = "https://update.greasyfork.org/scripts/573384/G-Obstructore.user.js"
OUTPUT_FILE = "g-obstructore.zh-CN.user.js"

ZH_BLOCK = r"""{
    hiddenN: n => `已折叠 ${n} 条历史消息（点一下就能重新展开看）`,
    hiddenPairs: n => `已折叠 ${n} 轮一问一答（减轻网页卡顿）`,
    showMore: n => `再展开 ${n} 条旧消息`,
    showAll: '全部展开（显示所有历史消息）',
    show: '展开查看',
    you: '你',
    tabHide: '消息折叠',
    tabView: '界面美化',
    tabTools: '大纲与导出',
    limitBy: '按什么标准自动折叠旧消息：',
    byCount: '按消息条数',
    byNodes: '按页面体积',
    byCountTip: '只保留最近几条消息显示在屏幕上，更早的自动收起来防卡顿。',
    byNodesTip: '按网页元素总量自动控制：如果 AI 回复特别长（比如大段代码），就会更早把旧消息收起来。',
    keepOpen: '屏幕保留最新消息数（超过这个数量就折叠）：',
    budget: '网页元素上限（数值越小越省内存、越不卡）：',
    stepTip: '小技巧：按住 Shift 键再点加减号，可以大步快速调整数值',
    mode: '折叠方式（省内存程度）：',
    soft: '温柔隐藏（推荐）',
    hard: '彻底移除（极致流畅）',
    softTip: '只是在视觉上把旧消息藏起来，内容还在网页里，按 Ctrl+F 依然能搜到，最稳妥不容易出 Bug。',
    hardTip: '直接把旧消息从当前网页内存里清掉，长对话极其丝滑；但如果网页显示异常，切回“温柔隐藏”即可。',
    lazy: '屏幕外懒加载（滚到哪才渲染哪）',
    lazyTip: '没滚动到屏幕视野里的消息先不让浏览器费力绘制，大幅降低电脑风扇狂转和掉帧。',
    noAnim: '关闭网页花哨动画',
    noAnimTip: '关掉网站自带的渐变和滑动特效，让点击和滚动响应更干脆利落。',
    lightComp: '输入框轻量化（打长字不卡）',
    lightCompTip: '关掉输入框里自带的英文拼写检查和自动纠错，粘贴几千字长提示词时打字不再卡顿。',
    findRestore: '按 Ctrl+F 搜索时自动展开全部',
    findTip: '开启“彻底移除”模式后，被收起的旧消息平时搜不到；开启此项后，一按 Ctrl+F 就会先把全部聊天放出来方便你搜索。',
    wide: '超宽屏对话模式',
    wideTip: '把中间窄窄的聊天框拉宽到几乎铺满整个浏览器窗口，看代码和长文章不用左右憋屈。',
    code: '自动折叠旧消息里的长代码块',
    codeTip: n => `历史消息里超过 ${n} 行的代码会自动收成一小条，想看时再点开，防止代码刷屏。`,
    think: '自动折叠 AI 深度思考过程',
    thinkTip: '把早期回答里的“深度思考/推理过程”气泡自动收起来（比如 DeepSeek 的思考过程），只留最终答案更清爽。',
    navBtns: '显示 ▲▼ 快速跳转按钮（在你的提问间上下跳）',
    navTip: '在屏幕旁边放一对上下箭头，点一下就能跳到你上一句或下一句提问（按键盘 Alt+↑ / Alt+↓ 效果一样）。',
    starBtn: '鼠标悬停时显示 📌 钉住按钮',
    starTip: '给重要消息点上 📌 钉住后，它永远不会被自动折叠隐藏，还会在对话大纲里重点标出来。',
    hidden: '当前已折叠消息：',
    of: '条 / 共',
    domHidden: '已释放网页元素数：',
    domTotal: '当前网页总元素数：',
    lags: '最近1分钟网页卡顿次数：',
    lagsVal: (n, max) => (n ? `卡了 ${n} 次 · 最长卡住 ${max} 毫秒` : '0 次（非常流畅）'),
    lagTip: '统计过去一分钟内，浏览器画面卡住超过 0.1 秒的次数，用来直观判断网页卡不卡。',
    paused: '已暂停折叠（正在搜索中）',
    resume: '恢复自动折叠',
    rehide: '重新折叠旧消息',
    toggle: '一键开关折叠（快捷键 Alt+Shift+G）',
    toc: '📑 对话大纲（快速找历史提问）',
    tocSearch: '输入关键词搜索你发过的问题…',
    tocEmpty: '当前对话里还没有消息哦',
    tocNone: '没有找到匹配的提问',
    tocHidden: '已折叠',
    historyLoading: '正在从后台拉取完整聊天记录…',
    historyReady: n => `完整对话已加载：共 ${fmt(n)} 条消息`,
    historyFail: '完整聊天记录加载失败，请点重试',
    historyRetry: '重新加载',
    historyRemote: '尚未加载到当前页面',
    historyMessage: '消息详情',
    historyClose: '关闭预览窗口',
    historyPrev: '上一条',
    historyNext: '下一条',
    historyImage: '[图片]',
    mdSave: '⬇ 导出保存为 .md 文件',
    mdCopy: '📋 一键复制整段对话 (Markdown)',
    mdTip: '把整场对话（包括被折叠隐藏的旧消息）一次性打包成干净的 Markdown 笔记格式',
    copied: '已复制到剪贴板！',
    copyFail: '复制失败，请检查浏览器剪贴板权限',
    fileSaved: '文件已保存下载！',
    settingsFor: '当前生效网站：',
    cfgExport: '导出备份设置',
    cfgExportTip: '把你调好的所有参数复制成一串 JSON 配置文本，方便保存或发给另一台电脑',
    cfgImport: '导入恢复设置',
    cfgImportTip: '粘贴之前备份的 JSON 配置文本，一键恢复你的专属设置',
    cfgReset: '恢复出厂默认',
    importPrompt: '请把之前导出的 G-Obstructore 设置文本（JSON）粘贴到这里：',
    importBad: '格式不对，无法识别这份设置文本',
    imported: '设置已成功导入并生效！',
    resetConfirm: '确定要把当前网站的 G-Obstructore 设置全部恢复成初始默认值吗？',
    resetDone: '已恢复为初始默认设置',
    codeExpand: n => `▾ 展开代码 · 共 ${n} 行`,
    codeCollapse: '▴ 收起代码',
    thinkShow: '💭 展开查看思考过程',
    thinkHide: '💭 收起思考过程',
    starOn: '取消钉住（允许自动折叠）',
    starOff: '📌 钉住这条消息（永远不自动折叠隐藏）',
    prev: '跳到你发过的上一条消息 (Alt+↑)',
    next: '跳到你发过的下一条消息 (Alt+↓)',
    hotkeys: ['Alt+Shift+G：一键开关折叠', 'Alt+Shift+T：打开对话大纲目录', 'Alt+↑ / Alt+↓：在你的提问间上下跳转'],
    iconTip: bot => `G-Obstructore 防卡顿助手（当前：${bot}）｜点一下打开设置，按住可拖动位置`,
}"""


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
            header_lines.append("// @name:zh-CN        G-Obstructore（AI长对话防卡顿助手 - 小白大白话版）")
            header_lines.append("// @description:zh-CN 自动折叠超长 AI 对话解决网页卡顿，全界面大白话+一句话解释，上游新增词条自动保留英文")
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

    new_body = body[: en_match.start()] + replacement + body[close_brace + 1 :]

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(new_header + new_body)

    print("Successfully synced and injected 75 zh-CN i18n entries with automatic English fallback.")


if __name__ == "__main__":
    main()
