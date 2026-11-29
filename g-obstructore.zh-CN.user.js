// ==UserScript==
// @name         G-Obstructore
// @namespace    https://chatgpt.com/
// @version      6.3.1
// @description  Speeds up and tidies long ChatGPT, DeepSeek, Claude & Gemini chats
// @author       lucz
// @match        https://chatgpt.com/*
// @match        https://chat.deepseek.com/*
// @match        https://claude.ai/*
// @match        https://gemini.google.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNTYgMjU2Ij48dGl0bGU+Ry1PYnN0cnVjdG9yZTwvdGl0bGU+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTIxNiA2NCAxMjggMzIgNDAgNjRWMTMyUTQwIDE4OCAxMjggMjI0UTIxNiAxODggMjE2IDEzMlYxMTJIMTIwVjE0NEgxODBRMTY4IDE3MSAxMjggMTg4UTc2IDE2MCA3NiAxMzBWODhMMTI4IDY5IDE5MiA4OFoiLz48L3N2Zz4=
// @license      MIT
// @name:zh-CN        G-Obstructore（AI长对话防卡顿+真宽屏+Gemini一次性渲染）
// @description:zh-CN 大白话中文界面，保留侧边栏与底部按钮，支持全平台真宽屏及Gemini进度条一次性渲染黑框折叠代码
// @updateURL         https://raw.githubusercontent.com/YOUR_USERNAME/g-obstructore-zh/main/g-obstructore.zh-CN.user.js
// @downloadURL       https://raw.githubusercontent.com/YOUR_USERNAME/g-obstructore-zh/main/g-obstructore.zh-CN.user.js
// ==/UserScript==

(() => {
    'use strict';

    if (window.__gObstructoreLoaded) return;
    window.__gObstructoreLoaded = true;

    const VERSION = '6.3';
    const CFG_KEY = 'gocfg';
    const STAR_PREFIX = 'gostars:';
    const NEAR_BOTTOM_PX = 400;
    const TICK_MS = 1500;
    const NAV_OFFSET = 80;
    const ANCHOR_TEXT = 'g-obstructore';

    const DEFAULTS = Object.freeze({
        ENABLED: true,
        LIMIT_BY: 'count',
        KEEP_OPEN: 6,
        NODE_BUDGET: 15000,
        SHOW_STEP: 10,
        MODE: 'soft',
        LAZY_RENDER: true,
        NO_ANIM: false,
        LIGHT_COMPOSER: true,
        FIND_RESTORE: true,
        WIDE: false,
        CODE_COLLAPSE: true,
        CODE_LINES: 30,
        THINK_COLLAPSE: true,
        NAV_BUTTONS: true,
        STAR_BUTTON: true,
        PANEL_OPEN: false,
        TAB: 'hide',
        FAB_RIGHT: 14,
        FAB_BOTTOM: 18,
    });

    function detectLang() {
        const langs = [
            ...(Array.isArray(navigator.languages) ? navigator.languages : []),
            navigator.language,
            document.documentElement.lang,
            Intl.DateTimeFormat?.().resolvedOptions?.().locale,
        ].filter(Boolean).map(v => String(v).toLowerCase());
        return langs.some(v => v === 'ru' || v.startsWith('ru-')) ? 'ru' : 'en';
    }

    const LANG = detectLang();
    const PR = new Intl.PluralRules(LANG);
    const plural = (n, f) => {
        const c = PR.select(n);
        return LANG === 'ru'
            ? (c === 'one' ? f[0] : c === 'few' ? f[1] : f[2])
            : (c === 'one' ? f[0] : f[1]);
    };

    const I18N = {
        ru: {
            hiddenN: n => `Скрыто ${n} ${plural(n, ['сообщение', 'сообщения', 'сообщений'])}`,
            hiddenPairs: n => `Скрыто пар вопрос–ответ: ${n}`,
            showMore: n => `Показать ещё ${n}`,
            showAll: 'Показать все',
            show: 'Показать',
            you: 'Вы',
            tabHide: 'Скрытие',
            tabView: 'Вид',
            tabTools: 'Инструменты',
            limitBy: 'Скрывать по:',
            byCount: 'числу',
            byNodes: 'весу',
            byCountTip: 'Оставлять открытыми N последних сообщений.',
            byNodesTip: 'Оставлять открытыми последние сообщения, пока их общий размер не превысит лимит узлов DOM. Тяжёлые ответы скрываются раньше.',
            keepOpen: 'Оставлять открытыми:',
            budget: 'Лимит узлов DOM:',
            stepTip: 'Shift+клик меняет шаг',
            mode: 'Режим:',
            soft: 'Мягкий',
            hard: 'Жёсткий',
            softTip: 'Старые сообщения скрываются, но остаются на странице. Безопасно для сайта, Ctrl+F их находит.',
            hardTip: 'Старые сообщения убираются из DOM целиком. Страница легче, но вмешательство глубже. При сбоях вернитесь в мягкий режим.',
            lazy: 'Ленивый рендер',
            lazyTip: 'Браузер не отрисовывает открытые сообщения, пока они за пределами экрана.',
            noAnim: 'Отключить анимации',
            noAnimTip: 'Убирает анимации и переходы на сайте.',
            lightComp: 'Лёгкое поле ввода',
            lightCompTip: 'Отключает проверку орфографии и автозамену в поле ввода: меньше лагов на длинных промптах.',
            findRestore: 'Ctrl+F раскрывает всё',
            findTip: 'В жёстком режиме скрытое не ищется, поэтому Ctrl+F сначала всё раскрывает. Скрытие продолжится с новым сообщением.',
            wide: 'Широкий режим',
            wideTip: 'Растягивает колонку чата почти на всю ширину окна.',
            code: 'Сворачивать длинный код',
            codeTip: n => `Блоки кода длиннее ${n} строк в старых сообщениях сворачиваются.`,
            think: 'Сворачивать размышления',
            thinkTip: 'Блоки размышлений модели в старых ответах сворачиваются (DeepSeek).',
            navBtns: 'Кнопки ▲▼ к вашим сообщениям',
            navTip: 'То же самое делают Alt+↑ и Alt+↓.',
            starBtn: 'Кнопка 📌 при наведении',
            starTip: 'Закреплённые сообщения никогда не скрываются и отмечены в оглавлении.',
            hidden: 'Скрыто сообщений:',
            of: 'из',
            domHidden: 'Узлов скрыто:',
            domTotal: 'Узлов в DOM:',
            lags: 'Лаги за минуту:',
            lagsVal: (n, max) => (n ? `${n} · до ${max} мс` : 'нет'),
            lagTip: 'Сколько раз за последнюю минуту страница подвисала дольше 100 мс.',
            paused: 'Пауза (поиск)',
            resume: 'Продолжить',
            rehide: 'Скрыть снова',
            toggle: 'Вкл/выкл (Alt+Shift+G)',
            toc: '📑 Оглавление',
            tocSearch: 'Поиск по вопросам…',
            tocEmpty: 'Пока нет сообщений',
            tocNone: 'Ничего не найдено',
            tocHidden: 'скрыто',
            historyLoading: 'Загружаем весь диалог…',
            historyReady: n => `Весь диалог: ${fmt(n)} сообщений`,
            historyFail: 'Не удалось загрузить весь диалог. Повторите попытку.',
            historyRetry: 'Повторить загрузку',
            historyRemote: 'не на странице',
            historyMessage: 'Сообщение',
            historyClose: 'Закрыть просмотр',
            historyPrev: 'Предыдущее',
            historyNext: 'Следующее',
            historyImage: '[Изображение]',
            mdSave: '⬇ Скачать .md',
            mdCopy: '📋 Копировать .md',
            mdTip: 'Весь чат в Markdown, включая скрытые сообщения',
            copied: 'Скопировано',
            copyFail: 'Не удалось скопировать',
            fileSaved: 'Файл сохранён',
            settingsFor: 'Настройки для',
            cfgExport: 'Экспорт',
            cfgExportTip: 'Скопировать настройки в буфер обмена (JSON)',
            cfgImport: 'Импорт',
            cfgImportTip: 'Вставить настройки из JSON',
            cfgReset: 'Сброс',
            importPrompt: 'Вставьте JSON с настройками G-Obstructore:',
            importBad: 'Не удалось прочитать настройки',
            imported: 'Настройки применены',
            resetConfirm: 'Сбросить все настройки G-Obstructore для этого сайта?',
            resetDone: 'Настройки сброшены',
            codeExpand: n => `▾ Развернуть код · ${n} ${plural(n, ['строка', 'строки', 'строк'])}`,
            codeCollapse: '▴ Свернуть код',
            thinkShow: '💭 Показать размышления',
            thinkHide: '💭 Скрыть размышления',
            starOn: 'Открепить',
            starOff: 'Закрепить: не скрывать это сообщение',
            prev: 'Предыдущее ваше сообщение (Alt+↑)',
            next: 'Следующее ваше сообщение (Alt+↓)',
            hotkeys: ['Alt+Shift+G: вкл/выкл', 'Alt+Shift+T: оглавление', 'Alt+↑ / Alt+↓: ваши сообщения'],
            iconTip: bot => `G-Obstructore для ${bot}. Клик: настройки, перетаскивание: переместить`,
        },
        zh: Object.assign({}, {
            hiddenN: n => `${n} ${plural(n, ['message', 'messages'])} hidden`,
            hiddenPairs: n => `${n} ${plural(n, ['exchange', 'exchanges'])} hidden`,
            showMore: n => `Show ${n} more`,
            showAll: 'Show all',
            show: 'Show',
            you: 'You',
            tabHide: 'Hiding',
            tabView: 'View',
            tabTools: 'Tools',
            limitBy: 'Hide by:',
            byCount: 'count',
            byNodes: 'weight',
            byCountTip: 'Keep the last N messages open.',
            byNodesTip: 'Keep the latest messages open until their total size exceeds the DOM node budget. Heavy answers get hidden sooner.',
            keepOpen: 'Keep open:',
            budget: 'DOM node budget:',
            stepTip: 'Shift+click changes the step',
            mode: 'Mode:',
            soft: 'Soft',
            hard: 'Hard',
            softTip: 'Old messages are hidden but stay in the page. Safe for the site; Ctrl+F still finds them.',
            hardTip: 'Old messages are removed from the DOM. Lighter page, but more invasive. Switch back to soft if anything breaks.',
            lazy: 'Lazy rendering',
            lazyTip: 'The browser skips rendering open messages while they are off-screen.',
            noAnim: 'Disable animations',
            noAnimTip: 'Removes animations and transitions on the site.',
            lightComp: 'Lightweight composer',
            lightCompTip: 'Turns off spellcheck and autocorrect in the input box: less lag on long prompts.',
            findRestore: 'Ctrl+F reveals all',
            findTip: 'In hard mode hidden text is not searchable, so Ctrl+F reveals everything first. Hiding resumes with the next message.',
            wide: 'Wide mode',
            wideTip: 'Stretches the chat column to almost the full window width.',
            code: 'Collapse long code',
            codeTip: n => `Code blocks longer than ${n} lines in older messages get collapsed.`,
            think: 'Collapse reasoning',
            thinkTip: 'Model reasoning blocks in older answers get collapsed (DeepSeek).',
            navBtns: '▲▼ buttons for your messages',
            navTip: 'Alt+↑ and Alt+↓ do the same.',
            starBtn: '📌 button on hover',
            starTip: 'Pinned messages are never hidden and are marked in the outline.',
            hidden: 'Hidden messages:',
            of: 'of',
            domHidden: 'Nodes hidden:',
            domTotal: 'DOM nodes:',
            lags: 'Lags per minute:',
            lagsVal: (n, max) => (n ? `${n} · up to ${max} ms` : 'none'),
            lagTip: 'How many times the page froze for more than 100 ms during the last minute.',
            paused: 'Paused (search)',
            resume: 'Resume',
            rehide: 'Hide again',
            toggle: 'Toggle (Alt+Shift+G)',
            toc: '📑 Outline',
            tocSearch: 'Search your questions…',
            tocEmpty: 'No messages yet',
            tocNone: 'Nothing found',
            tocHidden: 'hidden',
            historyLoading: 'Loading the whole conversation…',
            historyReady: n => `Whole conversation: ${fmt(n)} messages`,
            historyFail: 'Could not load the whole conversation. Please retry.',
            historyRetry: 'Retry loading',
            historyRemote: 'not on page',
            historyMessage: 'Message',
            historyClose: 'Close preview',
            historyPrev: 'Previous',
            historyNext: 'Next',
            historyImage: '[Image]',
            mdSave: '⬇ Save .md',
            mdCopy: '📋 Copy .md',
            mdTip: 'The whole chat as Markdown, hidden messages included',
            copied: 'Copied',
            copyFail: 'Could not copy',
            fileSaved: 'File saved',
            settingsFor: 'Settings for',
            cfgExport: 'Export',
            cfgExportTip: 'Copy settings to the clipboard (JSON)',
            cfgImport: 'Import',
            cfgImportTip: 'Paste settings as JSON',
            cfgReset: 'Reset',
            importPrompt: 'Paste G-Obstructore settings JSON:',
            importBad: 'Could not read the settings',
            imported: 'Settings applied',
            resetConfirm: 'Reset all G-Obstructore settings for this site?',
            resetDone: 'Settings reset',
            codeExpand: n => `▾ Expand code · ${n} ${plural(n, ['line', 'lines'])}`,
            codeCollapse: '▴ Collapse code',
            thinkShow: '💭 Show reasoning',
            thinkHide: '💭 Hide reasoning',
            starOn: 'Unpin',
            starOff: 'Pin: never hide this message',
            prev: 'Previous message of yours (Alt+↑)',
            next: 'Next message of yours (Alt+↓)',
            hotkeys: ['Alt+Shift+G: toggle', 'Alt+Shift+T: outline', 'Alt+↑ / Alt+↓: your messages'],
            iconTip: bot => `G-Obstructore for ${bot}. Click: settings, drag: move`,
        }, {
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
}),
        'zh-CN': Object.assign({}, {
            hiddenN: n => `${n} ${plural(n, ['message', 'messages'])} hidden`,
            hiddenPairs: n => `${n} ${plural(n, ['exchange', 'exchanges'])} hidden`,
            showMore: n => `Show ${n} more`,
            showAll: 'Show all',
            show: 'Show',
            you: 'You',
            tabHide: 'Hiding',
            tabView: 'View',
            tabTools: 'Tools',
            limitBy: 'Hide by:',
            byCount: 'count',
            byNodes: 'weight',
            byCountTip: 'Keep the last N messages open.',
            byNodesTip: 'Keep the latest messages open until their total size exceeds the DOM node budget. Heavy answers get hidden sooner.',
            keepOpen: 'Keep open:',
            budget: 'DOM node budget:',
            stepTip: 'Shift+click changes the step',
            mode: 'Mode:',
            soft: 'Soft',
            hard: 'Hard',
            softTip: 'Old messages are hidden but stay in the page. Safe for the site; Ctrl+F still finds them.',
            hardTip: 'Old messages are removed from the DOM. Lighter page, but more invasive. Switch back to soft if anything breaks.',
            lazy: 'Lazy rendering',
            lazyTip: 'The browser skips rendering open messages while they are off-screen.',
            noAnim: 'Disable animations',
            noAnimTip: 'Removes animations and transitions on the site.',
            lightComp: 'Lightweight composer',
            lightCompTip: 'Turns off spellcheck and autocorrect in the input box: less lag on long prompts.',
            findRestore: 'Ctrl+F reveals all',
            findTip: 'In hard mode hidden text is not searchable, so Ctrl+F reveals everything first. Hiding resumes with the next message.',
            wide: 'Wide mode',
            wideTip: 'Stretches the chat column to almost the full window width.',
            code: 'Collapse long code',
            codeTip: n => `Code blocks longer than ${n} lines in older messages get collapsed.`,
            think: 'Collapse reasoning',
            thinkTip: 'Model reasoning blocks in older answers get collapsed (DeepSeek).',
            navBtns: '▲▼ buttons for your messages',
            navTip: 'Alt+↑ and Alt+↓ do the same.',
            starBtn: '📌 button on hover',
            starTip: 'Pinned messages are never hidden and are marked in the outline.',
            hidden: 'Hidden messages:',
            of: 'of',
            domHidden: 'Nodes hidden:',
            domTotal: 'DOM nodes:',
            lags: 'Lags per minute:',
            lagsVal: (n, max) => (n ? `${n} · up to ${max} ms` : 'none'),
            lagTip: 'How many times the page froze for more than 100 ms during the last minute.',
            paused: 'Paused (search)',
            resume: 'Resume',
            rehide: 'Hide again',
            toggle: 'Toggle (Alt+Shift+G)',
            toc: '📑 Outline',
            tocSearch: 'Search your questions…',
            tocEmpty: 'No messages yet',
            tocNone: 'Nothing found',
            tocHidden: 'hidden',
            historyLoading: 'Loading the whole conversation…',
            historyReady: n => `Whole conversation: ${fmt(n)} messages`,
            historyFail: 'Could not load the whole conversation. Please retry.',
            historyRetry: 'Retry loading',
            historyRemote: 'not on page',
            historyMessage: 'Message',
            historyClose: 'Close preview',
            historyPrev: 'Previous',
            historyNext: 'Next',
            historyImage: '[Image]',
            mdSave: '⬇ Save .md',
            mdCopy: '📋 Copy .md',
            mdTip: 'The whole chat as Markdown, hidden messages included',
            copied: 'Copied',
            copyFail: 'Could not copy',
            fileSaved: 'File saved',
            settingsFor: 'Settings for',
            cfgExport: 'Export',
            cfgExportTip: 'Copy settings to the clipboard (JSON)',
            cfgImport: 'Import',
            cfgImportTip: 'Paste settings as JSON',
            cfgReset: 'Reset',
            importPrompt: 'Paste G-Obstructore settings JSON:',
            importBad: 'Could not read the settings',
            imported: 'Settings applied',
            resetConfirm: 'Reset all G-Obstructore settings for this site?',
            resetDone: 'Settings reset',
            codeExpand: n => `▾ Expand code · ${n} ${plural(n, ['line', 'lines'])}`,
            codeCollapse: '▴ Collapse code',
            thinkShow: '💭 Show reasoning',
            thinkHide: '💭 Hide reasoning',
            starOn: 'Unpin',
            starOff: 'Pin: never hide this message',
            prev: 'Previous message of yours (Alt+↑)',
            next: 'Next message of yours (Alt+↓)',
            hotkeys: ['Alt+Shift+G: toggle', 'Alt+Shift+T: outline', 'Alt+↑ / Alt+↓: your messages'],
            iconTip: bot => `G-Obstructore for ${bot}. Click: settings, drag: move`,
        }, {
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
}),
        en: Object.assign({}, {
            hiddenN: n => `${n} ${plural(n, ['message', 'messages'])} hidden`,
            hiddenPairs: n => `${n} ${plural(n, ['exchange', 'exchanges'])} hidden`,
            showMore: n => `Show ${n} more`,
            showAll: 'Show all',
            show: 'Show',
            you: 'You',
            tabHide: 'Hiding',
            tabView: 'View',
            tabTools: 'Tools',
            limitBy: 'Hide by:',
            byCount: 'count',
            byNodes: 'weight',
            byCountTip: 'Keep the last N messages open.',
            byNodesTip: 'Keep the latest messages open until their total size exceeds the DOM node budget. Heavy answers get hidden sooner.',
            keepOpen: 'Keep open:',
            budget: 'DOM node budget:',
            stepTip: 'Shift+click changes the step',
            mode: 'Mode:',
            soft: 'Soft',
            hard: 'Hard',
            softTip: 'Old messages are hidden but stay in the page. Safe for the site; Ctrl+F still finds them.',
            hardTip: 'Old messages are removed from the DOM. Lighter page, but more invasive. Switch back to soft if anything breaks.',
            lazy: 'Lazy rendering',
            lazyTip: 'The browser skips rendering open messages while they are off-screen.',
            noAnim: 'Disable animations',
            noAnimTip: 'Removes animations and transitions on the site.',
            lightComp: 'Lightweight composer',
            lightCompTip: 'Turns off spellcheck and autocorrect in the input box: less lag on long prompts.',
            findRestore: 'Ctrl+F reveals all',
            findTip: 'In hard mode hidden text is not searchable, so Ctrl+F reveals everything first. Hiding resumes with the next message.',
            wide: 'Wide mode',
            wideTip: 'Stretches the chat column to almost the full window width.',
            code: 'Collapse long code',
            codeTip: n => `Code blocks longer than ${n} lines in older messages get collapsed.`,
            think: 'Collapse reasoning',
            thinkTip: 'Model reasoning blocks in older answers get collapsed (DeepSeek).',
            navBtns: '▲▼ buttons for your messages',
            navTip: 'Alt+↑ and Alt+↓ do the same.',
            starBtn: '📌 button on hover',
            starTip: 'Pinned messages are never hidden and are marked in the outline.',
            hidden: 'Hidden messages:',
            of: 'of',
            domHidden: 'Nodes hidden:',
            domTotal: 'DOM nodes:',
            lags: 'Lags per minute:',
            lagsVal: (n, max) => (n ? `${n} · up to ${max} ms` : 'none'),
            lagTip: 'How many times the page froze for more than 100 ms during the last minute.',
            paused: 'Paused (search)',
            resume: 'Resume',
            rehide: 'Hide again',
            toggle: 'Toggle (Alt+Shift+G)',
            toc: '📑 Outline',
            tocSearch: 'Search your questions…',
            tocEmpty: 'No messages yet',
            tocNone: 'Nothing found',
            tocHidden: 'hidden',
            historyLoading: 'Loading the whole conversation…',
            historyReady: n => `Whole conversation: ${fmt(n)} messages`,
            historyFail: 'Could not load the whole conversation. Please retry.',
            historyRetry: 'Retry loading',
            historyRemote: 'not on page',
            historyMessage: 'Message',
            historyClose: 'Close preview',
            historyPrev: 'Previous',
            historyNext: 'Next',
            historyImage: '[Image]',
            mdSave: '⬇ Save .md',
            mdCopy: '📋 Copy .md',
            mdTip: 'The whole chat as Markdown, hidden messages included',
            copied: 'Copied',
            copyFail: 'Could not copy',
            fileSaved: 'File saved',
            settingsFor: 'Settings for',
            cfgExport: 'Export',
            cfgExportTip: 'Copy settings to the clipboard (JSON)',
            cfgImport: 'Import',
            cfgImportTip: 'Paste settings as JSON',
            cfgReset: 'Reset',
            importPrompt: 'Paste G-Obstructore settings JSON:',
            importBad: 'Could not read the settings',
            imported: 'Settings applied',
            resetConfirm: 'Reset all G-Obstructore settings for this site?',
            resetDone: 'Settings reset',
            codeExpand: n => `▾ Expand code · ${n} ${plural(n, ['line', 'lines'])}`,
            codeCollapse: '▴ Collapse code',
            thinkShow: '💭 Show reasoning',
            thinkHide: '💭 Hide reasoning',
            starOn: 'Unpin',
            starOff: 'Pin: never hide this message',
            prev: 'Previous message of yours (Alt+↑)',
            next: 'Next message of yours (Alt+↓)',
            hotkeys: ['Alt+Shift+G: toggle', 'Alt+Shift+T: outline', 'Alt+↑ / Alt+↓: your messages'],
            iconTip: bot => `G-Obstructore for ${bot}. Click: settings, drag: move`,
        }, {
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
}),
    };

    const L = I18N[LANG] || I18N.en;

    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
    const fmt = n => Number(n || 0).toLocaleString(LANG);
    const qs = (sel, root = document) => { try { return root.querySelector(sel); } catch { return null; } };
    const qsa = (sel, root = document) => { try { return Array.from(root.querySelectorAll(sel)); } catch { return []; } };
    const idle = fn => (typeof requestIdleCallback === 'function'
        ? requestIdleCallback(fn, { timeout: 800 })
        : setTimeout(fn, 0));

    function h(tag, props = {}, ...kids) {
        const e = tag === 'svg' || tag === 'path'
            ? document.createElementNS('http://www.w3.org/2000/svg', tag)
            : document.createElement(tag);
        for (const [k, v] of Object.entries(props)) {
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else e.setAttribute(k, v);
        }
        for (const k of kids) e.append(k);
        return e;
    }

    function uniq(list) {
        const seen = new Set();
        return list.filter(n => n && !seen.has(n) && seen.add(n));
    }

    function byDocOrder(a, b) {
        if (a === b) return 0;
        return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    }

    function topLevelOnly(sorted) {
        const out = [];
        let last = null;
        for (const n of sorted) {
            if (last && last.contains(n)) continue;
            out.push(n);
            last = n;
        }
        return out;
    }

    function commonAncestor(a, b) {
        const r = document.createRange();
        r.setStartBefore(a);
        r.setEndAfter(b);
        const c = r.commonAncestorContainer;
        return c.nodeType === 1 ? c : c.parentElement;
    }

    function findScrollParent(el) {
        for (let p = el?.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
            if (p.scrollHeight - p.clientHeight <= 20) continue;
            let oy = '';
            try { oy = getComputedStyle(p).overflowY; } catch { }
            if (/auto|scroll|overlay/.test(oy)) return p;
        }
        return document.scrollingElement || document.documentElement;
    }

    function hash(str) {
        let x = 0x811c9dc5;
        for (let i = 0; i < str.length; i++) {
            x ^= str.charCodeAt(i);
            x = Math.imul(x, 0x01000193);
        }
        return (x >>> 0).toString(36);
    }

    const OWN_CLASSES = ['cg-bar', 'cg-code-control', 'cg-code-btn', 'cg-think-btn'];
    const HIDDEN_CLASSES = ['sr-only', 'cdk-visually-hidden', 'visually-hidden'];
    const isOwnUi = n => n.nodeType === 1 && !!n.classList && OWN_CLASSES.some(c => n.classList.contains(c));
    const isEditable = t => !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''));

    function cleanText(root, limit = 400) {
        if (!root) return '';
        let s = '';
        const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
            acceptNode: n => {
                if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
                if (isOwnUi(n) || hasSiteHiddenFlag(n) || /^(BUTTON|STYLE|SCRIPT|svg)$/i.test(n.tagName) || HIDDEN_CLASSES.some(c => n.classList?.contains(c))) {
                    return NodeFilter.FILTER_REJECT;
                }
                return NodeFilter.FILTER_SKIP;
            },
        });
        while (w.nextNode()) {
            s += w.currentNode.nodeValue + ' ';
            if (s.length > limit * 2) break;
        }
        return s.replace(/\s+/g, ' ').trim().slice(0, limit);
    }

    const native = {
        insertBefore: Node.prototype.insertBefore,
        removeChild: Node.prototype.removeChild,
        appendChild: Node.prototype.appendChild,
        replaceChild: Node.prototype.replaceChild,
    };

    const UNTIL_FOUND = 'onbeforematch' in HTMLElement.prototype;

    function hasSiteHiddenFlag(node) {
        const hidden = node.getAttribute('hidden');
        return node.getAttribute('aria-hidden') === 'true' ||
            (hidden != null && !(hidden === 'until-found' && node.getAttribute('data-cg-arc') === 'f'));
    }

    function isSiteHidden(node) {
        for (let p = node.nodeType === 1 ? node : node.parentElement; p; p = p.parentElement) {
            if (hasSiteHiddenFlag(p)) return true;
        }
        return false;
    }

    function isCandidate(n, composer) {
        if (!n || n.nodeType !== 1 || !n.isConnected) return false;
        if (n.closest('[data-cg-arc], .cg-bar') || isSiteHidden(n)) return false;
        if (composer && (n === composer || n.contains(composer) || composer.contains(n))) return false;
        return n.childNodes.length > 0;
    }

    function turnsViaCommonAncestor(msgs, composer) {
        msgs = topLevelOnly(msgs);
        if (msgs.length < 2) return msgs.filter(n => isCandidate(n, composer));
        const c = commonAncestor(msgs[0], msgs[msgs.length - 1]);
        if (!c || c === document.body || c === document.documentElement) return [];
        const turns = new Set();
        for (const m of msgs) {
            let x = m;
            while (x && x.parentElement !== c) x = x.parentElement;
            if (x) turns.add(x);
        }
        return Array.from(c.children).filter(ch => turns.has(ch) && isCandidate(ch, composer));
    }

    const GPT_UNIT_MARK = '[class*="prose"], .markdown, [data-message-author-role], [class*="whitespace-pre-wrap"]';
    let gptContainer = null;

    function findGptContainer(main) {
        if (gptContainer?.isConnected && !isSiteHidden(gptContainer) && gptContainer.childElementCount >= 2 &&
            gptContainer.querySelector('[class*="prose"], .markdown, [data-message-author-role]')) return gptContainer;
        gptContainer = null;
        const outside = n => !isSiteHidden(n) && !n.closest('aside, nav, form, [role="dialog"]');
        const prose = topLevelOnly(qsa('[class*="prose"], .markdown', main).filter(outside));
        const roles = qsa('[data-message-author-role]', main).filter(outside);
        const marks = roles.length >= 2 ? roles : prose.length >= 2 ? prose : null;
        if (!marks) return null;
        const c = commonAncestor(marks[0], marks[marks.length - 1]);
        if (!c || c === document.body || c === document.documentElement || c === main.parentElement) return null;
        for (const u of c.children) {
            if (topLevelOnly(qsa('[class*="prose"], .markdown', u)).length > 3) return null;
        }
        gptContainer = c;
        return c;
    }

    let dsContainer = null;

    function findDeepSeekContainer() {
        if (dsContainer?.isConnected && !isSiteHidden(dsContainer) && dsContainer.childElementCount >= 2) return dsContainer;
        dsContainer = null;

        const pick = els => {
            if (els.length < 2) return null;
            const c = commonAncestor(els[0], els[els.length - 1]);
            return c && c !== document.body && c !== document.documentElement && c.childElementCount >= 2 ? c : null;
        };

        const dsMsgs = topLevelOnly(qsa('.ds-message'));
        const markdowns = topLevelOnly(qsa('.ds-markdown').filter(n => !n.closest('[class*="think"]')));

        dsContainer = pick(dsMsgs) || qs('.dad65929') || pick(markdowns);
        return dsContainer;
    }

    const messageId = n => n.getAttribute('data-message-id') || n.querySelector('[data-message-id]')?.getAttribute('data-message-id') || '';

    const ADAPTERS = {
        chatgpt: {
            historyId: () => location.pathname.match(/\/c\/([\da-f-]{36})(?:\/|$)/i)?.[1],
            history: readGptHistory,
            botName: 'ChatGPT',
            accent: '#10a37f',
            match: () => /(^|\.)chatgpt\.com$/.test(location.hostname),
            composerSel: ['#prompt-textarea', '[data-testid="prompt-textarea"]', 'form .ProseMirror[contenteditable="true"]', 'form textarea'],
            thinkSel: null,
            root: () => {
                const main = document.querySelector('main') || document.body;
                return findGptContainer(main) || main;
            },

            getMessages(composer) {
                const main = document.querySelector('main') || document.body;
                const turns = qsa('[data-testid^="conversation-turn-"]', main).filter(n =>
                    n.matches('[data-turn="user"], [data-turn="assistant"]') || n.querySelector(GPT_UNIT_MARK));
                if (turns.length) return topLevelOnly(turns).filter(n => isCandidate(n, composer));
                const c = findGptContainer(main);
                if (!c) return [];
                return Array.from(c.children).filter(ch =>
                    isCandidate(ch, composer) && (ch.matches(GPT_UNIT_MARK) || !!ch.querySelector(GPT_UNIT_MARK)));
            },

            getRole(node) {
                const turn = node.getAttribute('data-turn');
                if (turn === 'user' || turn === 'assistant') return turn;
                const r = node.matches('[data-message-author-role]') ? node : node.querySelector('[data-message-author-role]');
                if (r) return r.getAttribute('data-message-author-role') === 'user' ? 'user' : 'assistant';
                const label = node.querySelector('h4.sr-only, h5.sr-only, h6.sr-only');
                if (label) return /chatgpt/i.test(label.textContent) ? 'assistant' : 'user';
                return node.querySelector('[class*="prose"], .markdown') ? 'assistant' : 'user';
            },

            parts(node) {
                const sel = '[data-message-author-role]';
                const list = node.matches(sel) ? [node] : topLevelOnly(qsa(sel, node));
                if (list.length) {
                    return list.map(r => {
                        const role = r.getAttribute('data-message-author-role') === 'user' ? 'user' : 'assistant';
                        const el = role === 'user'
                            ? (r.querySelector('[class*="whitespace-pre-wrap"]') || r)
                            : (r.querySelector('[class*="prose"], .markdown') || r);
                        return { role, el };
                    });
                }
                const role = this.getRole(node);
                if (role === 'user') return [{ role, el: node.querySelector('[class*="whitespace-pre-wrap"]') || node }];
                const pr = topLevelOnly(qsa('[class*="prose"], .markdown', node));
                return pr.length ? pr.map(el => ({ role, el })) : [{ role, el: node }];
            },

            idOf: messageId,
        },

        deepseek: {
            historyId: () => location.pathname.match(/\/chat\/s\/([\w-]+)(?:\/|$)/)?.[1],
            history: readDeepSeekHistory,
            botName: 'DeepSeek',
            accent: '#4d6bfe',
            match: () => location.hostname === 'chat.deepseek.com',
            composerSel: ['#chat-input', 'textarea'],
            thinkSel: '.ds-think-content, [class*="think-content"], [class*="thinking-content"]',
            root: () => findDeepSeekContainer() || document.body,

            getMessages(composer) {
                const c = findDeepSeekContainer();
                if (!c) return [];
                const hasDsMsg = !!c.querySelector('.ds-message');
                return Array.from(c.children).filter(n =>
                    (!hasDsMsg || n.matches('.ds-message') || n.querySelector('.ds-message')) &&
                    isCandidate(n, composer));
            },

            getRole: n => (n.querySelector('.ds-markdown') ? 'assistant' : 'user'),

            parts(node) {
                const role = this.getRole(node);
                if (role === 'user') return [{ role, el: node }];
                const md = topLevelOnly(qsa('.ds-markdown', node).filter(m => !m.closest('[class*="think"]')));
                return md.length ? md.map(el => ({ role, el })) : [{ role, el: node }];
            },

            idOf: messageId,
        },

        claude: {
            historyId: () => location.pathname.match(/\/chat\/([\da-f-]{36})(?:\/|$)/i)?.[1],
            history: readClaudeHistory,
            botName: 'Claude',
            accent: '#d97757',
            match: () => location.hostname === 'claude.ai',
            composerSel: ['[data-testid="chat-input"]', 'fieldset div.ProseMirror[contenteditable="true"]', 'div.ProseMirror[contenteditable="true"]'],
            thinkSel: null,
            root: () => document.querySelector('main') || document.body,

            getMessages(composer) {
                const root = this.root();
                const messages = topLevelOnly(qsa('[data-testid="user-message"], .font-claude-response, .font-claude-message', root));
                if (messages.length) return turnsViaCommonAncestor(messages, composer);
                const turns = qsa('div[data-test-render-count]', root);
                if (turns.length) return topLevelOnly(turns).filter(n => isCandidate(n, composer));
                return [];
            },

            getRole: n => (n.matches('[data-testid="user-message"]') || n.querySelector('[data-testid="user-message"]') ? 'user' : 'assistant'),

            parts(node) {
                const u = node.matches('[data-testid="user-message"]') ? node : node.querySelector('[data-testid="user-message"]');
                if (u) return [{ role: 'user', el: u }];
                const a = node.matches('.font-claude-response, .font-claude-message') ? [node] : topLevelOnly(qsa('.font-claude-response, .font-claude-message', node));
                return a.length ? a.map(el => ({ role: 'assistant', el })) : [{ role: 'assistant', el: node }];
            },

            idOf: messageId,
        },

        gemini: {
            historyId: () => location.pathname.match(/\/app\/([\da-f]{8,})(?:\/|$)/i)?.[1],
            history: readGeminiHistory,
            botName: 'Gemini',
            accent: '#4c8df6',
            pairs: true,
            match: () => location.hostname === 'gemini.google.com',
            composerSel: ['rich-textarea .ql-editor', '.ql-editor[contenteditable="true"]'],
            thinkSel: null,
            root: () => qs('#chat-history') || qs('infinite-scroller') || document.querySelector('main') || document.body,

            getMessages(composer) {
                const root = this.root();
                const turns = qsa('.conversation-container', root).filter(n =>
                    n.querySelectorAll('user-query').length <= 1 && n.querySelectorAll('model-response').length <= 1);
                if (turns.length) return topLevelOnly(turns).filter(n => isCandidate(n, composer));
                return turnsViaCommonAncestor(qsa('user-query, model-response', root), composer);
            },

            getRole(node) {
                const parts = this.parts(node).filter(p => !isSiteHidden(p.el));
                return parts.some(p => p.role === 'user') ? (parts.length > 1 ? 'pair' : 'user') : 'assistant';
            },

            parts(node) {
                const out = [];
                const q = node.matches('user-query') ? node : node.querySelector('user-query');
                if (q) out.push({ role: 'user', el: q.querySelector('.query-text') || q });
                const r = node.matches('model-response') ? node : node.querySelector('model-response');
                if (r) out.push({ role: 'assistant', el: r.querySelector('message-content') || r.querySelector('.markdown') || r });
                return out.length ? out : [{ role: 'assistant', el: node }];
            },

            idOf: n => messageId(n) || n.id || n.querySelector('.conversation-container[id]')?.id || '',
        },
    };

    const SITE = Object.values(ADAPTERS).find(a => a.match()) || ADAPTERS.chatgpt;

    async function historyRequest(path, signal, options = {}) {
        const response = await fetch(path, { ...options, credentials: 'same-origin', redirect: 'error',
            signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]) });
        if (!response.ok) throw Object.assign(new Error(L.historyFail), { status: response.status });
        return response;
    }

    function historyLineage(nodes, leaf) {
        if (!Array.isArray(nodes)) throw new Error(L.historyFail);
        if (nodes.some(n => n.id == null || n.id === '')) throw new Error(L.historyFail);
        const index = new Map(nodes.map(n => [String(n.id), n]));
        if (index.size !== nodes.length) throw new Error(L.historyFail);
        if (!nodes.length || (!leaf && nodes.every(n => n.parent === undefined))) return nodes;
        if (!leaf) {
            const parents = new Set(nodes.map(n => String(n.parent)));
            const leaves = nodes.filter(n => !parents.has(String(n.id)));
            if (leaves.length !== 1) throw new Error(L.historyFail);
            leaf = leaves[0].id;
        }
        const result = [];
        const seen = new Set();
        while (leaf != null && leaf !== '') {
            const key = String(leaf);
            const node = index.get(key);
            if (!node && ['0', '00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000000'].includes(key)) break;
            if (!node || seen.has(key)) throw new Error(L.historyFail);
            seen.add(key);
            result.push(node);
            leaf = node.parent;
        }
        return result.reverse();
    }

    function historyFiles(files) {
        return Array.isArray(files) ? files.map(f => f?.file_name || f?.name || '').filter(Boolean)
            .map(name => `[${name}]`).join('\n') : '';
    }

    function gptHistoryMessage(raw) {
        const m = raw.message || raw;
        const role = m.author?.role;
        if (!['user', 'assistant'].includes(role) || m.metadata?.is_visually_hidden_from_conversation ||
            m.channel === 'analysis' || (m.recipient && m.recipient !== 'all')) return null;
        if (typeof (m.id || raw.id) !== 'string' || !(m.id || raw.id)) throw new Error(L.historyFail);
        const content = m.content;
        if (!content || typeof content !== 'object') throw new Error(L.historyFail);
        let text = Array.isArray(content.parts) ? content.parts.map(part => typeof part === 'string' ? part
            : part?.content_type === 'image_asset_pointer' ? L.historyImage : typeof part?.text === 'string' ? part.text : '').join('\n')
            : typeof content.text === 'string' ? content.text : '';
        for (const ref of m.metadata?.content_references || []) {
            if (typeof ref.matched_text === 'string' && /[\uE000-\uF8FF]/.test(ref.matched_text)) {
                text = text.replaceAll(ref.matched_text, typeof ref.alt === 'string' ? ref.alt : '');
            }
        }
        text = [text, historyFiles(m.metadata?.attachments)].filter(Boolean).join('\n\n');
        return text.trim() ? { id: String(m.id || raw.id), role, text } : null;
    }

    async function readGptHistory(id, signal) {
        const session = await (await historyRequest('/api/auth/session', signal)).json();
        if (typeof session.accessToken !== 'string' || !session.accessToken) throw new Error(L.historyFail);
        const options = { headers: { Authorization: `Bearer ${session.accessToken}`, Accept: 'application/json' } };
        let endpoint = `/backend-api/conversations/${encodeURIComponent(id)}`;
        let data;
        try { data = await (await historyRequest(endpoint + '?num_turns=100', signal, options)).json(); }
        catch (error) {
            if (![404, 405].includes(error.status)) throw error;
            endpoint = `/backend-api/conversation/${encodeURIComponent(id)}`;
            data = await (await historyRequest(endpoint, signal, options)).json();
        }
        if (data.mapping && typeof data.mapping === 'object') {
            return historyLineage(Object.entries(data.mapping).map(([key, n]) => ({ ...n, id: n.id || key })), data.current_node)
                .filter(n => n.message).map(gptHistoryMessage).filter(Boolean);
        }
        if (!Array.isArray(data.messages) || typeof data.page_info?.has_previous_page !== 'boolean' || data.page_info.has_next_page) throw new Error(L.historyFail);
        const pages = [data.messages];
        const cursors = new Set();
        while (data.page_info?.has_previous_page) {
            const cursor = data.page_info.start_cursor;
            if (typeof cursor !== 'string' || !cursor || cursors.has(cursor)) throw new Error(L.historyFail);
            cursors.add(cursor);
            const query = new URLSearchParams({ num_turns: '100', before: cursor });
            data = await (await historyRequest(endpoint + '?' + query, signal, options)).json();
            if (!Array.isArray(data.messages) || !data.messages.length || typeof data.page_info?.has_previous_page !== 'boolean') throw new Error(L.historyFail);
            pages.unshift(data.messages);
        }
        return [...new Map(pages.flat().map(gptHistoryMessage).filter(Boolean).map(m => [m.id, m])).values()];
    }

    async function readClaudeHistory(id, signal) {
        const cookie = document.cookie.match(/(?:^|;\s*)lastActiveOrg=([^;]+)/)?.[1];
        const org = cookie ? decodeURIComponent(cookie) : '';
        const organizations = /^[\da-f-]{36}$/i.test(org) ? [{ uuid: org }]
            : await (await historyRequest('/api/organizations', signal)).json();
        if (!Array.isArray(organizations)) throw new Error(L.historyFail);
        for (const organization of organizations) {
            if (!/^[\da-f-]{36}$/i.test(organization?.uuid || '')) continue;
            let data;
            try {
                data = await (await historyRequest(`/api/organizations/${organization.uuid}/chat_conversations/${encodeURIComponent(id)}?tree=true&rendering_mode=messages&render_all_tools=true`, signal)).json();
            } catch (error) {
                if (error.status === 404) continue;
                throw error;
            }
            if (!Array.isArray(data.chat_messages)) throw new Error(L.historyFail);
            return historyLineage(data.chat_messages.map(m => ({ id: m.uuid, parent: m.parent_message_uuid, message: m })), data.current_leaf_message_uuid)
                .map(({ message: m }) => {
                    const role = m.sender === 'human' ? 'user' : m.sender === 'assistant' ? 'assistant' : null;
                    const text = [Array.isArray(m.content) ? m.content.filter(b => b.type === 'text')
                        .map(b => typeof b.text === 'string' ? b.text : '').join('\n\n') : typeof m.text === 'string' ? m.text : '', historyFiles(m.files)]
                        .filter(Boolean).join('\n\n');
                    return role && text.trim() ? { id: String(m.uuid), role, text } : null;
                }).filter(Boolean);
        }
        throw new Error(L.historyFail);
    }

    async function readDeepSeekHistory(id, signal) {
        let token;
        try {
            const stored = JSON.parse(localStorage.getItem('userToken') || 'null');
            token = typeof stored === 'string' ? stored : stored?.value;
        } catch { }
        if (typeof token !== 'string' || !token) throw new Error(L.historyFail);
        const query = new URLSearchParams({ chat_session_id: id, cache_version: '0', cache_reset_at: '0' });
        const data = await (await historyRequest('/api/v0/chat/history_messages?' + query, signal, {
            headers: { Authorization: `Bearer ${token}`, 'x-client-platform': 'web', 'x-client-version': '2.7.0',
                'x-client-bundle-id': 'com.deepseek.chat', 'x-client-locale': 'en_US' },
        })).json();
        const payload = data.data?.biz_data;
        if (data.code !== 0 || !Array.isArray(payload?.chat_messages)) throw new Error(L.historyFail);
        return historyLineage(payload.chat_messages.map(m => ({ id: m.message_id, parent: m.parent_id, message: m })), payload.chat_session?.current_message_id)
            .map(({ message: m }) => {
                const role = m.role === 'USER' ? 'user' : m.role === 'ASSISTANT' ? 'assistant' : null;
                const text = [Array.isArray(m.fragments) ? m.fragments.filter(f => ['REQUEST', 'RESPONSE'].includes(f.type))
                    .map(f => typeof f.content === 'string' ? f.content : '').join('\n\n') : typeof m.content === 'string' ? m.content : '', historyFiles(m.files)]
                    .filter(Boolean).join('\n\n');
                return role && text.trim() ? { id: String(m.message_id), role, text } : null;
            }).filter(Boolean);
    }

    async function readGeminiHistory(id, signal) {
        let token = window.WIZ_global_data?.SNlM0e;
        if (!token) {
            for (const script of document.scripts) {
                const match = script.textContent.match(/"SNlM0e"\s*:\s*("(?:\\.|[^"\\])*")/);
                if (match) { token = JSON.parse(match[1]); break; }
            }
        }
        if (typeof token !== 'string' || !token) throw new Error(L.historyFail);
        const rpc = 'hNvQHb';
        const turns = [];
        const cursors = new Set();
        let cursor = null;
        do {
            const query = new URLSearchParams({ rpcids: rpc, 'source-path': location.pathname, rt: 'c' });
            const account = location.pathname.match(/\/u\/(\d+)\//)?.[1];
            if (account) query.set('authuser', account);
            const body = new URLSearchParams({ at: token, 'f.req': JSON.stringify([[[rpc,
                JSON.stringify(['c_' + id, 100, cursor, 1, [1], [4], null, 1]), null, 'generic']]]) });
            const response = await historyRequest('/_/BardChatUi/data/batchexecute?' + query, signal, {
                method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'X-Same-Domain': '1' }, body,
            });
            let payload;
            for (const line of (await response.text()).split('\n')) {
                if (!line.trim().startsWith('[[')) continue;
                try {
                    const row = JSON.parse(line).find(row => row[0] === 'wrb.fr' && row[1] === rpc);
                    if (row && typeof row[2] === 'string') { payload = JSON.parse(row[2]); break; }
                } catch { }
            }
            if (!Array.isArray(payload?.[0])) throw new Error(L.historyFail);
            turns.push(...payload[0]);
            cursor = payload[1];
            if (cursor == null || cursor === '' || (Array.isArray(cursor) && !cursor.length)) break;
            const key = JSON.stringify(cursor);
            if (!payload[0].length || cursors.has(key)) throw new Error(L.historyFail);
            cursors.add(key);
        } while (true);
        const flatten = value => Array.isArray(value) ? value.map(flatten).filter(Boolean).join('\n') : typeof value === 'string' ? value : '';
        const messages = [];
        for (const turn of turns.reverse()) {
            if (!Array.isArray(turn)) throw new Error(L.historyFail);
            const key = hash(JSON.stringify([turn[0], turn[1], turn[4], turn[2]]));
            const prompt = turn[2]?.[0]?.[0];
            const answer = Array.isArray(turn[3]?.[0]) ? turn[3][0].map(part => flatten(part?.[1])).filter(Boolean).join('\n') : '';
            if (typeof prompt === 'string' && prompt.trim()) messages.push({ id: key + ':user', role: 'user', text: prompt });
            if (answer.trim()) messages.push({ id: key + ':assistant', role: 'assistant', text: answer });
        }
        return [...new Map(messages.map(m => [m.id, m])).values()];
    }

    let fullHistory = null;
    let readerId = null;
    let navHistoryId = null;

    function resetHistory() {
        fullHistory?.controller.abort();
        fullHistory = { path: location.pathname, controller: new AbortController(), messages: null,
            pending: null, dirty: true, version: 0, error: null };
        readerId = null;
        navHistoryId = null;
    }

    function historyStatus() {
        if (!SITE.historyId()) return '';
        if (fullHistory?.pending) return L.historyLoading;
        if (fullHistory?.error) return L.historyFail;
        return fullHistory?.messages ? L.historyReady(fullHistory.messages.length) : '';
    }

    function updateHistoryUI() {
        if (!ui) return;
        ui.historyStatus.textContent = historyStatus();
        ui.historyRetry.hidden = !fullHistory?.error;
        ui.tocStatus.textContent = historyStatus();
    }

    function ensureHistory(refresh = false) {
        const id = SITE.historyId();
        if (!id) return Promise.resolve(null);
        if (!fullHistory || fullHistory.path !== location.pathname) resetHistory();
        const state = fullHistory;
        if (state.pending) return state.pending;
        if (state.messages && !state.dirty && !state.error && !refresh) return Promise.resolve(state.messages);
        const version = state.version;
        state.error = null;
        state.pending = SITE.history(id, state.controller.signal).then(messages => {
            if (state !== fullHistory || state.path !== location.pathname) throw new DOMException('Aborted', 'AbortError');
            if (!Array.isArray(messages) || messages.some(m => !m.id || !['user', 'assistant'].includes(m.role) || typeof m.text !== 'string')) {
                throw new Error(L.historyFail);
            }
            state.messages = messages;
            state.dirty = version !== state.version;
            return messages;
        }).catch(error => {
            if (state === fullHistory && error.name !== 'AbortError') state.error = L.historyFail;
            throw error;
        }).finally(() => {
            if (state === fullHistory) { state.pending = null; updateHistoryUI(); }
        });
        updateHistoryUI();
        return state.pending;
    }

    function dialogMessages() {
        const loaded = allUnits().flatMap(u => partsOf(u.node).map((part, i) => ({
            id: SITE.idOf(u.node) || `dom:${unitId(u.node)}:${i}`, role: part.role, node: u.node, el: part.el,
            text: cleanText(part.el, Infinity), starred: u.node.hasAttribute('data-cg-star'), e: u.e,
        })));
        if (!fullHistory?.messages || fullHistory.path !== location.pathname) return loaded;
        const messages = fullHistory.messages.map(m => ({ ...m, node: null, el: null, starred: stars.has(m.id), e: null }));
        let before = messages.length;
        const unmatched = [];
        const key = text => text.replace(/^`{3,}[^\n]*$/gm, '')
            .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_#>\[\]()\s]/g, '');
        const ids = new Map(), texts = new Map(), prefixes = new Map();
        const add = (map, value, index) => {
            if (!map.has(value)) map.set(value, []);
            map.get(value).push(index);
        };
        messages.forEach((m, i) => {
            const text = key(m.text);
            add(ids, m.role + ':' + m.id, i);
            if (text) add(texts, m.role + ':' + text, i);
            if (text.length >= 40) add(prefixes, m.role + ':' + text.slice(0, 80), i);
        });
        const find = (map, value) => {
            const candidates = map.get(value);
            while (candidates?.length && candidates.at(-1) >= before) candidates.pop();
            return candidates?.at(-1) ?? -1;
        };
        for (const item of loaded.slice().reverse()) {
            let index = find(ids, item.role + ':' + item.id);
            if (index < 0) {
                const text = key(item.text);
                index = find(texts, item.role + ':' + text);
                if (index < 0 && text.length >= 40) index = find(prefixes, item.role + ':' + text.slice(0, 80));
            }
            if (index >= 0) {
                messages[index] = { ...messages[index], node: item.node, el: item.el, starred: item.starred, e: item.e };
                before = index;
            } else unmatched.unshift(item);
        }
        return [...messages, ...unmatched];
    }

    const partsOf = n => SITE.parts(n).filter(p => !isSiteHidden(p.el));
    const unitSize = n => SITE.pairs ? partsOf(n).length : 1;
    const isUserUnit = n => ['user', 'pair'].includes(SITE.getRole(n));

    function recentStart(visible) {
        let start = visible.length;
        let messages = 0;
        while (start > 0 && messages < 2) messages += unitSize(visible[--start]);
        const lastUser = visible.findLastIndex(isUserUnit);
        return lastUser < 0 ? start : Math.min(start, lastUser);
    }

    function resolveComposer() {
        for (const sel of SITE.composerSel) {
            const el = qs(sel);
            if (el) return el;
        }
        return null;
    }

    function getVisible() {
        pruneDead();
        const composer = resolveComposer();
        const root = SITE.root();
        return uniq(SITE.getMessages(composer).map(node => {
            for (let p = node.parentElement; p && p !== root &&
                !p.matches('body, html, main, form, aside, nav, [role="log"], #chat-history, infinite-scroller') &&
                p.childElementCount === 1 && (!composer || !p.contains(composer)); p = node.parentElement) node = p;
            return node;
        }).filter(n => isCandidate(n, composer))).sort(byDocOrder);
    }

    function sanitizeCfg(raw) {
        const c = { ...DEFAULTS };
        if (raw && typeof raw === 'object') {
            for (const k of Object.keys(DEFAULTS)) {
                if (k in raw && typeof raw[k] === typeof DEFAULTS[k]) c[k] = raw[k];
            }
        }
        c.KEEP_OPEN = clamp(Math.round(c.KEEP_OPEN), 2, 100);
        c.SHOW_STEP = clamp(Math.round(c.SHOW_STEP), 1, 100);
        c.CODE_LINES = clamp(Math.round(c.CODE_LINES), 5, 500);
        c.NODE_BUDGET = clamp(Math.round(c.NODE_BUDGET / 1000) * 1000, 2000, 200000);
        if (!['soft', 'hard'].includes(c.MODE)) c.MODE = 'soft';
        if (!['count', 'nodes'].includes(c.LIMIT_BY)) c.LIMIT_BY = 'count';
        if (!['hide', 'view', 'tools'].includes(c.TAB)) c.TAB = 'hide';
        return c;
    }

    function loadCfg() {
        let raw = {};
        try { raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch { }
        return sanitizeCfg(raw);
    }

    function saveCfg() {
        try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch { }
    }

    const cfg = loadCfg();
    let enabled = cfg.ENABLED;

    let entries = [];
    const byNode = new WeakMap();
    let bars = [];
    let barsDirty = false;

    let paused = false;
    let pausedTotal = 0;

    let scrollEl = null;
    let mo = null;
    let moRoot = null;
    let schedT = null;
    let schedFirst = 0;
    let lastPath = location.pathname;
    const lightened = new Map();
    let visibleSet = new WeakSet();
    let ui = null;
    let styleEl = null;

    const isKept = n => n.hasAttribute('data-cg-pin') || n.hasAttribute('data-cg-star') || n.contains(document.activeElement);
    const nodeCount = n => n.getElementsByTagName('*').length + 1;

    const CSS = `
    [data-cg-arc="s"] { display: none !important; }
 
    [data-cg-arc="f"] {
      padding: 0 !important;
      margin: 0 !important;
      border: 0 !important;
      min-height: 0 !important;
      height: 0 !important;
      max-height: 0 !important;
      flex: none !important;
      overflow: hidden !important;
    }
    [data-cg-arc="f"][hidden] {
      display: block !important;
      content-visibility: hidden !important;
    }
 
    [data-cg-lazy] {
      content-visibility: auto;
      contain-intrinsic-size: auto 600px;
    }
 
    html.cg-noanim, html.cg-noanim body { scroll-behavior: auto !important; }
    html.cg-noanim *:not(#g-obstructore-host),
    html.cg-noanim *:not(#g-obstructore-host)::before,
    html.cg-noanim *:not(#g-obstructore-host)::after {
      animation: none !important;
      transition: none !important;
    }
 
    html.cg-wide [data-cg-wide] { max-width: min(1400px, 96%) !important; }
    html.cg-wide [class*="thread-content-max-width"] { --thread-content-max-width: min(1400px, 96%) !important; }
 
    pre[data-cg-code="c"] {
      max-height: 16em !important;
      overflow: hidden !important;
      -webkit-mask-image: linear-gradient(#000 55%, transparent);
      mask-image: linear-gradient(#000 55%, transparent);
    }
 
    [data-cg-think="c"] { display: none !important; }
 
    [data-cg-flash] {
      outline: 2px solid ${SITE.accent} !important;
      outline-offset: 4px;
      border-radius: 10px;
    }
 
    .cg-code-control {
      all: initial !important;
      display: block !important;
      box-sizing: border-box !important;
      flex: 0 0 100% !important;
      grid-column: 1 / -1 !important;
      width: 100% !important;
      min-width: 0 !important;
      color: inherit !important;
    }
    [data-cg-code-host="row"] { flex-wrap: wrap !important; }
    [data-cg-code-host="row"] > pre { flex: 1 1 100% !important; min-width: 0 !important; }
    html body .cg-code-btn, html body .cg-think-btn {
      all: unset !important;
      box-sizing: border-box !important;
      display: inline-flex !important;
      position: static !important;
      align-items: center !important;
      align-self: flex-start !important;
      justify-self: start !important;
      flex: none !important;
      width: fit-content !important;
      max-width: 100% !important;
      height: auto !important;
      min-height: 0 !important;
      margin: 6px 0 10px !important;
      padding: 5px 9px !important;
      border-radius: 7px !important;
      cursor: pointer !important;
      font: 500 12px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif !important;
      color: inherit !important;
      background: color-mix(in srgb, currentColor 7%, transparent) !important;
      border: 1px solid color-mix(in srgb, currentColor 14%, transparent) !important;
      user-select: none !important;
      -webkit-user-select: none !important;
    }
    html body .cg-code-btn:hover, html body .cg-think-btn:hover { background: color-mix(in srgb, currentColor 12%, transparent) !important; }
    html body .cg-code-btn:focus-visible, html body .cg-think-btn:focus-visible { outline: 2px solid currentColor !important; outline-offset: 1px !important; }
 
    .cg-bar {
      display: flex !important;
      flex: 0 0 auto !important;
      grid-column: 1 / -1;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px 10px;
      box-sizing: border-box;
      width: min(48rem, calc(100% - 32px));
      margin: 10px auto;
      padding: 7px 12px;
      border-radius: 12px;
      border: 1px dashed color-mix(in srgb, currentColor 22%, transparent);
      background: color-mix(in srgb, currentColor 5%, transparent);
      font: 500 12.5px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: inherit;
      min-height: 38px !important;
      height: auto !important;
      visibility: visible !important;
      opacity: 1 !important;
      user-select: none;
      -webkit-user-select: none;
    }
    html.cg-wide .cg-bar { width: min(1400px, calc(100% - 32px)); }
    .cg-bar-txt { display: inline-flex; align-items: center; gap: 6px; opacity: .72; }
    .cg-bar-btn {
      all: unset;
      cursor: pointer;
      padding: 3px 10px;
      border-radius: 8px;
      background: color-mix(in srgb, currentColor 9%, transparent);
    }
    .cg-bar-btn:hover { background: color-mix(in srgb, currentColor 16%, transparent); }
    .cg-bar-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
 
  `;

    const UI_CSS = `
    :host { all: initial; }
 
    .cg-fab {
      --cg-fg: rgba(255,255,255,.94);
      --cg-dim: rgba(255,255,255,.6);
      --cg-g1: rgba(58,58,66,.82);
      --cg-g2: rgba(30,30,36,.78);
      --cg-border: rgba(255,255,255,.14);
      --cg-hi: rgba(255,255,255,.12);
      --cg-ctrl: rgba(255,255,255,.08);
      --cg-ctrl-h: rgba(255,255,255,.16);
      --cg-shadow: 0 12px 32px rgba(0,0,0,.35);
      --cg-accent: ${SITE.accent};
      --cg-ease: cubic-bezier(.2, .8, .2, 1);
 
      position: fixed;
      right: 14px;
      bottom: 18px;
      font: 600 12px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: var(--cg-fg);
      user-select: none;
      -webkit-user-select: none;
      -webkit-font-smoothing: antialiased;
    }
    .cg-fab[data-theme="light"] {
      --cg-fg: rgba(18,18,24,.92);
      --cg-dim: rgba(18,18,24,.56);
      --cg-g1: rgba(255,255,255,.94);
      --cg-g2: rgba(244,244,248,.88);
      --cg-border: rgba(0,0,0,.1);
      --cg-hi: rgba(255,255,255,.9);
      --cg-ctrl: rgba(0,0,0,.05);
      --cg-ctrl-h: rgba(0,0,0,.1);
      --cg-shadow: 0 12px 32px rgba(0,0,0,.14);
    }
    .cg-fab *, .cg-fab *::before, .cg-fab *::after { box-sizing: border-box; }
    .cg-fab [hidden] { display: none !important; }
    .cg-btn:disabled { opacity: .45; cursor: default; }
 
    .cg-glass {
      background: linear-gradient(135deg, var(--cg-g1), var(--cg-g2));
      border: 1px solid var(--cg-border);
      box-shadow: var(--cg-shadow), inset 0 1px 0 var(--cg-hi);
      backdrop-filter: blur(18px) saturate(160%);
      -webkit-backdrop-filter: blur(18px) saturate(160%);
    }
 
    .cg-pill {
      display: flex;
      flex-direction: column;
      padding: 6px;
      border-radius: 22px;
    }
    .cg-fab.open .cg-pill { width: min(316px, calc(100vw - 16px)); border-radius: 18px; }
 
    .cg-head { display: flex; align-items: center; gap: 8px; min-height: 32px; }
 
    .cg-icon {
      position: relative;
      flex: none;
      width: 32px; height: 32px;
      border-radius: 999px;
      display: grid;
      place-items: center;
      font-size: 16px;
      line-height: 1;
      cursor: grab;
      touch-action: none;
      color: var(--cg-fg);
      background: linear-gradient(135deg, var(--cg-hi), var(--cg-ctrl));
      border: 1px solid var(--cg-border);
      transition: box-shadow .15s var(--cg-ease), filter .2s, opacity .2s;
    }
    .cg-icon:hover { filter: brightness(1.12); }
    .cg-icon:active { cursor: grabbing; box-shadow: inset 0 0 0 2px var(--cg-border); }
    .cg-icon:focus-visible { outline: 2px solid var(--cg-accent); outline-offset: 2px; }
    .cg-fab[data-enabled="false"] .cg-icon { filter: grayscale(1); opacity: .55; }
 
    .cg-badge {
      position: absolute;
      top: -6px; left: -6px;
      min-width: 17px; height: 17px;
      padding: 0 4px;
      border-radius: 9px;
      background: var(--cg-accent);
      color: #fff;
      font: 700 10px/17px system-ui, sans-serif;
      text-align: center;
      pointer-events: none;
      transition: opacity .2s, transform .2s var(--cg-ease);
    }
    .cg-badge[hidden] { display: none; }
    .cg-fab.open .cg-badge { opacity: 0; transform: scale(.6); }
 
    .cg-head-main {
      flex: 1 1 auto;
      min-width: 0;
      max-width: none;
      margin: 0;
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      overflow: hidden;
      white-space: nowrap;
    }
    .cg-fab.open .cg-head-main {
      display: flex;
    }
 
    .cg-nav { flex: none; display: flex; flex-direction: column; gap: 2px; width: 28px; height: 32px; }
    .cg-fab:not([data-nav="1"]) .cg-nav { display: none; }
    .cg-nav svg {
      display: block;
      width: 10px; height: 6px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
 
    .cg-body {
      display: none;
    }
    .cg-fab.open .cg-body {
      display: block;
      margin-top: 10px;
      max-height: calc(100dvh - 100px);
      overflow-y: auto;
    }
    .cg-body-in {
      min-height: 0;
      overflow: hidden;
      width: 100%;
      padding: 2px 8px 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
 
    .cg-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; white-space: nowrap; }
    .cg-title { font-weight: 700; letter-spacing: .01em; overflow: hidden; text-overflow: ellipsis; }
    .cg-ver { opacity: .5; font-weight: 500; margin-left: 4px; }
    .cg-dim { color: var(--cg-dim); font-weight: 500; }
    .cg-dim b { color: var(--cg-fg); font-weight: 600; }
 
    .cg-sw, .cg-stepper button, .cg-btn, .cg-seg button, .cg-tabs button, .cg-nav button, .cg-star, .cg-opt {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      color: var(--cg-fg);
      font: 600 12px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      -webkit-tap-highlight-color: transparent;
    }
 
    .cg-sw {
      position: relative;
      flex: none;
      width: 36px; height: 20px;
      border-radius: 999px;
      background: var(--cg-ctrl-h);
      border: 1px solid var(--cg-border);
      transition: background .2s, border-color .2s;
    }
    .cg-sw::after {
      content: "";
      position: absolute;
      top: 2px; left: 2px;
      width: 14px; height: 14px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0,0,0,.3);
      transition: transform .2s var(--cg-ease);
    }
    .cg-fab[data-enabled="true"] .cg-sw { background: var(--cg-accent); border-color: transparent; }
    .cg-fab[data-enabled="true"] .cg-sw::after { transform: translateX(16px); }
 
    .cg-stepper { display: inline-flex; align-items: center; gap: 6px; }
    .cg-stepper button {
      width: 22px; height: 22px;
      display: grid; place-items: center;
      border-radius: 7px;
      font-size: 14px;
      background: var(--cg-ctrl);
      border: 1px solid var(--cg-border);
    }
    .cg-val { min-width: 34px; text-align: center; font-variant-numeric: tabular-nums; }
 
    .cg-nav button {
      width: 28px; height: 15px;
      display: grid; place-items: center;
      border-radius: 5px;
      background: var(--cg-ctrl);
      border: 1px solid var(--cg-border);
    }
 
    .cg-seg, .cg-tabs { display: inline-flex; gap: 2px; padding: 2px; border-radius: 9px; background: var(--cg-ctrl); }
    .cg-seg button { padding: 5px 9px; border-radius: 7px; text-align: center; transition: background .15s; }
    .cg-seg button.on { background: var(--cg-accent); color: #fff; }
    .cg-tabs { display: flex; }
    .cg-tabs button { flex: 1; padding: 6px 4px; border-radius: 7px; text-align: center; transition: background .15s; }
    .cg-tabs button.on { background: var(--cg-ctrl-h); }
 
    .cg-pane { display: none; flex-direction: column; gap: 7px; }
    .cg-pane.on { display: flex; animation: cg-fade .22s var(--cg-ease); }
    .cg-pane > .cg-btn { flex: none; }
    @keyframes cg-fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
 
    .cg-opt {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      padding: 3px 0;
      font-weight: 500;
      line-height: 1.3;
      white-space: normal;
    }
    .cg-mini {
      position: relative;
      flex: none;
      width: 28px; height: 16px;
      border-radius: 999px;
      background: var(--cg-ctrl-h);
      border: 1px solid var(--cg-border);
      transition: background .2s, border-color .2s;
    }
    .cg-mini::after {
      content: "";
      position: absolute;
      top: 1px; left: 1px;
      width: 12px; height: 12px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 2px rgba(0,0,0,.3);
      transition: transform .2s var(--cg-ease);
    }
    .cg-opt[aria-checked="true"] .cg-mini { background: var(--cg-accent); border-color: transparent; }
    .cg-opt[aria-checked="true"] .cg-mini::after { transform: translateX(12px); }
 
    .cg-sep { height: 1px; background: var(--cg-border); margin: 2px 0; }
    .cg-stat { font-size: 11.5px; font-weight: 500; color: var(--cg-dim); }
    .cg-stat b { color: var(--cg-fg); font-weight: 600; font-variant-numeric: tabular-nums; }
 
    .cg-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 6px; vertical-align: 1px; background: #8a8a8a; }
    .cg-dot.ok { background: #22c55e; }
    .cg-dot.warn { background: #eab308; }
    .cg-dot.bad { background: #ef4444; }
 
    .cg-btn {
      flex: 1;
      padding: 7px 8px;
      border-radius: 7px;
      text-align: center;
      background: var(--cg-ctrl);
      border: 1px solid var(--cg-border);
      transition: background .15s;
    }
    .cg-btn:hover, .cg-stepper button:hover, .cg-nav button:hover, .cg-seg button:not(.on):hover, .cg-tabs button:not(.on):hover {
      background: var(--cg-ctrl-h);
    }
    .cg-btn:focus-visible, .cg-stepper button:focus-visible, .cg-seg button:focus-visible, .cg-tabs button:focus-visible,
    .cg-nav button:focus-visible, .cg-sw:focus-visible, .cg-star:focus-visible, .cg-opt:focus-visible {
      outline: 2px solid var(--cg-accent);
      outline-offset: 1px;
      border-radius: 7px;
    }
 
    .cg-paused { display: none; }
    .cg-fab.paused .cg-paused { display: flex; }
    .cg-hint { font-size: 10.5px; font-weight: 500; color: var(--cg-dim); line-height: 1.5; }
 
    .cg-toc, .cg-reader {
      position: absolute;
      right: 0;
      bottom: calc(100% + 8px);
      width: min(380px, calc(100vw - 24px));
      max-height: min(60vh, 520px);
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px;
      border-radius: 14px;
      opacity: 0;
      visibility: hidden;
      transform: translateY(6px) scale(.98);
      transform-origin: bottom right;
      transition: opacity .2s ease, transform .24s var(--cg-ease), visibility 0s linear .24s;
    }
    .cg-fab.toc .cg-toc { opacity: 1; visibility: visible; transform: none; transition: opacity .2s ease, transform .24s var(--cg-ease), visibility 0s; }
    .cg-fab.reader .cg-reader { opacity: 1; visibility: visible; transform: none; transition: opacity .2s ease, transform .24s var(--cg-ease), visibility 0s; }
    .cg-fab.below .cg-toc, .cg-fab.below .cg-reader, .cg-fab.below .cg-toast { bottom: auto; top: calc(100% + 8px); transform-origin: top right; }
    .cg-history-status { font-size: 11px; color: var(--cg-dim); white-space: normal; }
    .cg-history-status:empty { display: none; }
    .cg-reader-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .cg-reader-body { margin: 0; padding: 8px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font: 400 13px/1.6 system-ui, sans-serif; user-select: text; }
    .cg-toc-q {
      all: unset;
      box-sizing: border-box;
      width: 100%;
      padding: 7px 10px;
      border-radius: 8px;
      background: var(--cg-ctrl);
      border: 1px solid var(--cg-border);
      font: 500 12.5px/1.3 system-ui, sans-serif;
      color: var(--cg-fg);
      user-select: text;
      -webkit-user-select: text;
    }
    .cg-toc-q::placeholder { color: var(--cg-dim); }
    .cg-toc-list { overflow-y: auto; display: flex; flex-direction: column; gap: 1px; min-height: 0; overscroll-behavior: contain; }
    .cg-toc-item {
      display: flex;
      gap: 8px;
      align-items: baseline;
      padding: 6px 8px;
      border-radius: 7px;
      cursor: pointer;
      font-weight: 500;
      white-space: nowrap;
    }
    .cg-toc-item:hover, .cg-toc-item.sel { background: var(--cg-ctrl-h); }
    .cg-toc-n { color: var(--cg-dim); font-variant-numeric: tabular-nums; min-width: 22px; text-align: right; flex: none; }
    .cg-toc-t { overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; }
    .cg-toc-item.hid .cg-toc-t { opacity: .6; }
    .cg-toc-tag { color: var(--cg-dim); font-size: 10.5px; flex: none; }
    .cg-toc-empty { color: var(--cg-dim); text-align: center; padding: 12px; font-weight: 500; }
 
    .cg-star {
      position: fixed;
      display: grid;
      width: 28px; height: 28px;
      border-radius: 999px;
      place-items: center;
      font-size: 13px;
      background: linear-gradient(135deg, var(--cg-g1), var(--cg-g2));
      border: 1px solid var(--cg-border);
      box-shadow: 0 4px 14px rgba(0,0,0,.18);
      opacity: 0;
      visibility: hidden;
      transform: scale(.85);
      transition: opacity .15s ease, transform .18s var(--cg-ease), visibility 0s linear .18s;
    }
    .cg-star.show { opacity: 1; visibility: visible; transform: none; transition: opacity .15s ease, transform .18s var(--cg-ease), visibility 0s; }
    .cg-star:not(.on) span { filter: grayscale(1); opacity: .45; }
    .cg-star:hover span { filter: none; opacity: 1; }
 
    .cg-toast {
      position: absolute;
      right: 0;
      bottom: calc(100% + 8px);
      padding: 6px 12px;
      border-radius: 10px;
      background: var(--cg-accent);
      color: #fff;
      font-weight: 600;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transform: translateY(4px);
      transition: opacity .2s, transform .2s var(--cg-ease);
    }
    .cg-toast.show { opacity: 1; transform: none; }
    .cg-fab.toc .cg-toast { display: none; }
 
    @media (prefers-reduced-motion: reduce) {
      .cg-fab *, .cg-fab *::before, .cg-fab *::after { transition: none !important; animation: none !important; }
    }
  `;

    function ensureStyle() {
        if (styleEl?.isConnected) return;
        styleEl = document.createElement('style');
        styleEl.id = 'g-obstructore-style';
        styleEl.textContent = CSS;
        (document.head || document.documentElement).appendChild(styleEl);
    }

    let guardOn = false;

    function hardEntry(n) {
        const e = n && typeof n === 'object' ? byNode.get(n) : null;
        return e && e.anchor ? e : null;
    }

    function releaseHard(e) {
        const p = e.anchor?.parentNode;
        if (p) native.removeChild.call(p, e.anchor);
        unmark(e);
        forget(e);
        scheduleArchive(50);
    }

    function ensureGuard() {
        if (guardOn) return;
        guardOn = true;
        const P = Node.prototype;

        P.removeChild = function (child) {
            const e = hardEntry(child);
            if (e && child.parentNode !== this && e.anchor.parentNode === this) {
                native.removeChild.call(this, e.anchor);
                unmark(e);
                forget(e);
                scheduleArchive(50);
                return child;
            }
            const result = native.removeChild.call(this, child);
            if (e) releaseHard(e);
            return result;
        };

        P.insertBefore = function (node, ref) {
            const en = hardEntry(node);
            const er = hardEntry(ref);
            if (er && ref.parentNode !== this && er.anchor.parentNode === this) {
                if (node === ref) return node;
                ref = er.anchor;
            }
            const result = native.insertBefore.call(this, node, ref);
            if (en) releaseHard(en);
            return result;
        };

        P.appendChild = function (node) {
            const en = hardEntry(node);
            const result = native.appendChild.call(this, node);
            if (en) releaseHard(en);
            return result;
        };

        P.replaceChild = function (node, old) {
            const en = hardEntry(node);
            const eo = hardEntry(old);
            if (eo && old.parentNode !== this && eo.anchor.parentNode === this) {
                if (node === old) return old;
                const anchor = eo.anchor;
                native.replaceChild.call(this, node, anchor);
                if (en) releaseHard(en);
                unmark(eo);
                forget(eo);
                scheduleArchive(50);
                return old;
            }
            const result = native.replaceChild.call(this, node, old);
            if (en) releaseHard(en);
            if (eo && eo !== en) releaseHard(eo);
            return result;
        };

        for (const method of ['before', 'after', 'replaceWith', 'remove']) {
            const original = Element.prototype[method];
            const onAnchor = CharacterData.prototype[method];
            Element.prototype[method] = function (...nodes) {
                const e = hardEntry(this);
                if (!e || !e.anchor.parentNode) return original.apply(this, nodes);
                if (this.parentNode) {
                    const result = original.apply(this, nodes);
                    releaseHard(e);
                    return result;
                }
                if (nodes.length === 1 && nodes[0] === this && method !== 'remove') return;
                const result = onAnchor.apply(e.anchor, nodes);
                if (method === 'remove' || method === 'replaceWith') releaseHard(e);
                else scheduleArchive(50);
                return result;
            };
        }
    }

    const refOf = e => e.anchor || e.node;

    function archiveNode(node) {
        const parent = node.parentNode;
        if (!parent) return;

        const e = {
            node,
            anchor: null,
            bar: null,
            role: SITE.getRole(node),
            nodes: nodeCount(node),
            searchable: false,
            prevHidden: null,
        };

        node.removeAttribute('data-cg-lazy');
        node.removeAttribute('data-cg-pin');

        if (cfg.MODE === 'hard') {
            ensureGuard();
            const a = document.createComment(ANCHOR_TEXT);
            native.insertBefore.call(parent, a, node);
            e.anchor = a;
            node.setAttribute('data-cg-arc', 'h');
            native.removeChild.call(parent, node);
        } else if (UNTIL_FOUND) {
            e.prevHidden = node.getAttribute('hidden');
            e.searchable = true;
            node.setAttribute('data-cg-arc', 'f');
            node.setAttribute('hidden', 'until-found');
        } else {
            node.setAttribute('data-cg-arc', 's');
        }

        entries.push(e);
        byNode.set(node, e);
        barsDirty = true;
    }

    function unmark(e) {
        const n = e.node;
        idCache.delete(n);
        qsa('pre', n).forEach(pre => dirtyCode.add(pre));
        n.removeAttribute('data-cg-arc');
        if (e.searchable) {
            if (e.prevHidden == null) n.removeAttribute('hidden');
            else n.setAttribute('hidden', e.prevHidden);
        }
    }

    function forget(e) {
        const i = entries.indexOf(e);
        if (i >= 0) entries.splice(i, 1);
        byNode.delete(e.node);
        e.anchor = null;
        barsDirty = true;
    }

    function restoreEntry(e, pin) {
        const n = e.node;
        if (e.anchor && n.parentNode) {
            releaseHard(e);
            if (pin && n.isConnected && !isSiteHidden(n)) n.setAttribute('data-cg-pin', '1');
            return;
        }
        if (e.anchor) {
            const p = e.anchor.parentNode;
            if (p) {
                native.insertBefore.call(p, n, e.anchor);
                native.removeChild.call(p, e.anchor);
            }
        }
        unmark(e);
        if (pin && n.isConnected && !isSiteHidden(n)) n.setAttribute('data-cg-pin', '1');
        forget(e);
    }

    function pruneDead() {
        entries = entries.filter(e => {
            if (e.anchor && e.node.parentNode) {
                if (e.anchor.parentNode) native.removeChild.call(e.anchor.parentNode, e.anchor);
                unmark(e);
                byNode.delete(e.node);
                e.anchor = null;
                barsDirty = true;
                return false;
            }
            if (refOf(e).isConnected) return true;
            unmark(e);
            byNode.delete(e.node);
            barsDirty = true;
            return false;
        });
    }

    function allUnits(visible = getVisible()) {
        pruneDead();
        return [
            ...visible.map(n => ({ node: n, ref: n, e: null })),
            ...entries.filter(e => !isSiteHidden(refOf(e))).map(e => ({ node: e.node, ref: refOf(e), e })),
        ].sort((a, b) => byDocOrder(a.ref, b.ref));
    }

    function restoreAll(pin) {
        if (!entries.length) return;
        const sc = getScrollEl();
        const fromEnd = sc.scrollHeight - sc.scrollTop;
        for (const e of [...entries]) restoreEntry(e, pin);
        clearBars();
        sc.scrollTop = sc.scrollHeight - fromEnd;
    }

    function restoreNewest(e) {
        const sc = getScrollEl();
        const fromEnd = sc.scrollHeight - sc.scrollTop;
        restoreEntry(e, false);
        sc.scrollTop = sc.scrollHeight - fromEnd;
    }

    function refill() {
        if (!enabled) return;
        pruneDead();
        if (!entries.length) return;
        entries.sort((a, b) => byDocOrder(refOf(a), refOf(b)));
        const available = entries.filter(e => !isSiteHidden(refOf(e)));
        const visible = getVisible();
        if (cfg.LIMIT_BY === 'count') {
            let n = visible.reduce((sum, node) => sum + unitSize(node), 0);
            while (available.length && n < cfg.KEEP_OPEN) {
                const e = available.pop();
                n += unitSize(e.node);
                restoreNewest(e);
            }
            return;
        }
        let sum = visible.reduce((s, n) => s + (isKept(n) ? 0 : nodeCount(n)), 0);
        while (available.length && sum + available[available.length - 1].nodes <= cfg.NODE_BUDGET) {
            const e = available.pop();
            sum += e.nodes;
            restoreNewest(e);
        }
    }

    function clearBars() {
        for (const b of bars) b.el.remove();
        bars = [];
        barsDirty = false;
    }

    function renderBars(visible) {
        if (!barsDirty && bars.every(b => b.el.isConnected)) return;
        clearBars();
        if (!entries.length) return;

        const items = allUnits(visible);
        entries.sort((a, b) => byDocOrder(refOf(a), refOf(b)));

        let run = null;
        for (const it of items) {
            if (it.e) (run ||= []).push(it.e);
            else if (run) { addBar(run); run = null; }
        }
        if (run) addBar(run);
        barsDirty = false;
    }

    function addBar(run) {
        const first = refOf(run[0]);
        if (!first.parentNode) return;

        const n = run.length;
        const step = cfg.SHOW_STEP;
        const pairs = run.filter(e => e.role === 'pair').length;
        const users = pairs + run.filter(e => e.role === 'user').length;
        const paired = pairs === n;
        const messages = run.reduce((sum, e) => sum + unitSize(e.node), 0);

        const el = document.createElement('div');
        el.className = 'cg-bar';
        el.setAttribute('role', 'group');
        el.title = `👤 ${L.you}: ${users} · 🤖 ${SITE.botName}: ${messages - users}`;
        el.append(h('span', { class: 'cg-bar-txt' },
            h('span', { text: 'G-O' }), h('span', { text: paired ? L.hiddenPairs(n) : L.hiddenN(messages) })));
        if (n > step) el.append(h('button', { type: 'button', class: 'cg-bar-btn', 'data-act': 'more', text: L.showMore(step) }));
        el.append(h('button', { type: 'button', class: 'cg-bar-btn', 'data-act': 'all', text: n > step ? L.showAll : L.show }));

        el.addEventListener('click', ev => {
            const b = ev.target.closest('[data-act]');
            if (!b) return;
            ev.preventDefault();
            ev.stopPropagation();
            restoreRun(run, b.dataset.act === 'all' ? Infinity : step, el);
        });

        native.insertBefore.call(first.parentNode, el, first);
        for (const e of run) e.bar = el;
        bars.push({ el, run });
    }

    function restoreRun(run, count, barEl) {
        const sc = getScrollEl();
        const top0 = barEl.getBoundingClientRect().top;
        const k = Math.min(count, run.length);
        const target = run.slice(run.length - k);

        for (const e of target) restoreEntry(e, true);

        const visible = getVisible();
        renderBars(visible);
        decorate(visible);

        const keep = (k < run.length && bars.find(b => b.run[0] === run[0])?.el) || target[0]?.node;
        if (keep?.isConnected) {
            const d = keep.getBoundingClientRect().top - top0;
            if (Math.abs(d) > 1) sc.scrollTop += d;
        }
        updateStats(visible);
    }

    const starKey = () => STAR_PREFIX + lastPath;
    let idCache = new WeakMap();
    let pinnedIds = new WeakMap();

    function loadStars() {
        try {
            const saved = JSON.parse(localStorage.getItem(starKey()) || '[]');
            return new Set(Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []);
        } catch { return new Set(); }
    }

    function saveStars() {
        try {
            if (stars.size) localStorage.setItem(starKey(), JSON.stringify([...stars]));
            else localStorage.removeItem(starKey());
        } catch { }
    }

    let stars = loadStars();

    function unitId(n, cache = true) {
        const stable = SITE.idOf(n);
        if (stable) return stable;
        if (cache && idCache.has(n)) return idCache.get(n);
        const id = 't:' + hash(SITE.getRole(n) + '|' + cleanText(n, Infinity));
        idCache.set(n, id);
        return id;
    }

    function starIds(visible) {
        const counts = new Map();
        const ids = new Map();
        for (const { node } of allUnits(visible)) {
            const base = unitId(node, node !== visible[visible.length - 1]);
            const occurrence = counts.get(base) || 0;
            counts.set(base, occurrence + 1);
            ids.set(node, SITE.idOf(node) ? base : `${base}:${occurrence}`);
        }
        return ids;
    }

    function applyStars(visible) {
        if (mo) onMutations(mo.takeRecords());
        const ids = stars.size ? starIds(visible) : new Map();
        const changed = visible.filter(n => pinnedIds.has(n) && stars.has(pinnedIds.get(n)) && pinnedIds.get(n) !== ids.get(n));
        for (const n of changed) stars.delete(pinnedIds.get(n));
        for (const n of changed) stars.add(ids.get(n));
        let dirty = changed.length > 0;
        const legacy = [...stars].some(id => /^h[0-9a-z]+$/.test(id));
        visible.forEach(n => {
            const id = ids.get(n);
            if (legacy) {
                const old = 'h' + hash((SITE.pairs ? 'pair' : SITE.getRole(n)) + '|' + cleanText(n, 500));
                if (stars.delete(old)) { stars.add(id); dirty = true; }
            }
            const want = stars.has(id);
            if (want !== n.hasAttribute('data-cg-star')) {
                if (want) n.setAttribute('data-cg-star', '');
                else n.removeAttribute('data-cg-star');
            }
            if (want) pinnedIds.set(n, id);
            else pinnedIds.delete(n);
        });
        if (dirty) saveStars();
    }

    function toggleStar(n) {
        if (!n?.isConnected) return;
        const visible = getVisible();
        if (!visible.includes(n)) return;
        applyStars(visible);
        const id = starIds(visible).get(n);
        if (stars.has(id)) {
            stars.delete(id);
            pinnedIds.delete(n);
            n.removeAttribute('data-cg-star');
        } else {
            stars.add(id);
            pinnedIds.set(n, id);
            n.setAttribute('data-cg-star', '');
        }
        saveStars();
        placeStar();
        scheduleArchive(50);
    }

    function getScrollEl(msgs) {
        if (scrollEl?.isConnected && scrollEl.scrollHeight - scrollEl.clientHeight > 20) return scrollEl;
        const probe = msgs?.[msgs.length - 1] || getVisible().pop();
        scrollEl = findScrollParent(probe);
        return scrollEl;
    }

    const distFromBottom = el => el.scrollHeight - el.scrollTop - el.clientHeight;

    function nearBottom(visible, sc) {
        if (distFromBottom(sc) < NEAR_BOTTOM_PX) return true;
        const last = visible[visible.length - 1];
        if (!last) return true;
        const r = last.getBoundingClientRect();
        return r.height > 0 && r.top < innerHeight + NEAR_BOTTOM_PX;
    }
    const isDocScroller = el => el === document.scrollingElement || el === document.documentElement || el === document.body;

    function applyLazy(visible) {
        const on = enabled && cfg.LAZY_RENDER;
        const cut = recentStart(visible);
        visible.forEach((n, i) => {
            const want = on && i < cut;
            if (want !== n.hasAttribute('data-cg-lazy')) {
                if (want) n.setAttribute('data-cg-lazy', '');
                else n.removeAttribute('data-cg-lazy');
            }
        });
    }

    const codeBtns = new WeakMap();
    const codeLines = new WeakMap();
    const dirtyCode = new WeakSet();

    function processCode(visible) {
        if (!enabled || !cfg.CODE_COLLAPSE) return;
        const cut = recentStart(visible);
        for (const node of visible.slice(Math.max(0, cut))) {
            qsa('.cg-code-control, .cg-code-btn', node).forEach(b => b.remove());
            qsa('pre[data-cg-code]', node).forEach(pre => pre.removeAttribute('data-cg-code'));
            qsa('[data-cg-code-host]', node).forEach(el => el.removeAttribute('data-cg-code-host'));
        }
        for (let i = 0; i < cut; i++) {
            for (const pre of Array.from(visible[i].getElementsByTagName('pre'))) {
                const st = pre.getAttribute('data-cg-code');
                const changed = dirtyCode.delete(pre);
                if (st === 's' && !changed) continue;
                if (!st || changed) {
                    const lines = (pre.textContent.match(/\n/g) || []).length + 1;
                    codeLines.set(pre, lines);
                    if (lines <= cfg.CODE_LINES) {
                        pre.setAttribute('data-cg-code', 's');
                        const button = codeBtns.get(pre);
                        if (button?.parentElement?.classList.contains('cg-code-control')) button.parentElement.remove();
                        else button?.remove();
                        if (!pre.parentElement.querySelector('.cg-code-control')) pre.parentElement.removeAttribute('data-cg-code-host');
                        continue;
                    }
                    pre.setAttribute('data-cg-code', st === 'o' ? 'o' : 'c');
                }
                ensureCodeBtn(pre);
            }
        }
    }

    function setCodeLabel(pre, b) {
        if (!codeLines.has(pre)) codeLines.set(pre, (pre.textContent.match(/\n/g) || []).length + 1);
        b.textContent = pre.getAttribute('data-cg-code') === 'c' ? L.codeExpand(codeLines.get(pre)) : L.codeCollapse;
        b.setAttribute('aria-expanded', String(pre.getAttribute('data-cg-code') !== 'c'));
    }

    function ensureCodeBtn(pre) {
        let b = codeBtns.get(pre);
        if (b?.isConnected && b.parentElement?.classList.contains('cg-code-control') && b.parentElement.previousSibling === pre) {
            setCodeLabel(pre, b);
            return;
        }
        if (!pre.parentNode) return;
        if (!b) {
            b = h('button', { type: 'button', class: 'cg-code-btn' });
            b.addEventListener('click', ev => {
                ev.preventDefault();
                ev.stopPropagation();
                const collapse = pre.getAttribute('data-cg-code') !== 'c';
                pre.setAttribute('data-cg-code', collapse ? 'c' : 'o');
                setCodeLabel(pre, b);
                if (collapse) pre.scrollIntoView?.({ block: 'nearest' });
            });
            codeBtns.set(pre, b);
        }
        setCodeLabel(pre, b);
        const parent = pre.parentElement;
        const layout = getComputedStyle(parent);
        if (layout.display.includes('flex') && layout.flexDirection.startsWith('row')) parent.setAttribute('data-cg-code-host', 'row');
        const control = b.parentElement?.classList.contains('cg-code-control') ? b.parentElement : h('div', { class: 'cg-code-control' }, b);
        native.insertBefore.call(parent, control, pre.nextSibling);
    }

    const thinkBtns = new WeakMap();

    function processThink(visible) {
        if (!enabled || !cfg.THINK_COLLAPSE || !SITE.thinkSel) return;
        const cut = recentStart(visible);
        for (const node of visible.slice(Math.max(0, cut))) {
            qsa('.cg-think-btn', node).forEach(b => b.remove());
            qsa('[data-cg-think]', node).forEach(el => el.removeAttribute('data-cg-think'));
        }
        for (let i = 0; i < cut; i++) {
            for (const el of topLevelOnly(qsa(SITE.thinkSel, visible[i]))) {
                if (!el.hasAttribute('data-cg-think')) el.setAttribute('data-cg-think', 'c');
                ensureThinkBtn(el);
            }
        }
    }

    function ensureThinkBtn(el) {
        let b = thinkBtns.get(el);
        if (b && b.isConnected && b.nextSibling === el) return;
        if (!el.parentNode) return;
        if (!b) {
            b = h('button', { type: 'button', class: 'cg-think-btn' });
            b.addEventListener('click', ev => {
                ev.preventDefault();
                ev.stopPropagation();
                el.setAttribute('data-cg-think', el.getAttribute('data-cg-think') === 'c' ? 'o' : 'c');
                b.textContent = el.getAttribute('data-cg-think') === 'c' ? L.thinkShow : L.thinkHide;
            });
            thinkBtns.set(el, b);
        }
        b.textContent = el.getAttribute('data-cg-think') === 'c' ? L.thinkShow : L.thinkHide;
        native.insertBefore.call(el.parentNode, b, el);
    }

    const wideChecked = new WeakSet();

    function checkWide(el) {
        if (wideChecked.has(el)) return;
        if (isOwnUi(el)) return;
        let mw = '';
        try { mw = getComputedStyle(el).maxWidth; } catch { }
        const v = parseFloat(mw);
        if (mw.endsWith('px') && v >= 400 && v < 1400) {
            el.setAttribute('data-cg-wide', '');
            wideChecked.add(el);
        }
    }

    function walkWide(root, depth) {
        let level = [root];
        for (let d = 0; d <= depth && level.length; d++) {
            const next = [];
            for (const el of level) {
                checkWide(el);
                if (next.length < 80) next.push(...el.children);
            }
            level = next;
        }
    }

    function applyWide(visible) {
        const on = enabled && cfg.WIDE;
        document.documentElement.classList.toggle('cg-wide', on);
        if (!on) return;
        const sc = getScrollEl(visible);
        for (const p of [...visible, resolveComposer()]) {
            if (!p) continue;
            for (let el = p.parentElement; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
                checkWide(el);
                if (el === sc) break;
            }
            walkWide(p, 4);
        }
    }

    function decorate(visible) {
        visibleSet = new WeakSet(visible);
        applyLazy(visible);
        processCode(visible);
        processThink(visible);
        applyWide(visible);
    }

    function pickCandidates(visible) {
        let cut = -1;
        if (cfg.LIMIT_BY === 'nodes') {
            let sum = 0;
            let kept = 0;
            for (let i = visible.length - 1; i >= 0; i--) {
                const n = visible[i];
                if (isKept(n)) continue;
                const c = nodeCount(n);
                if (kept < 2 || sum + c <= cfg.NODE_BUDGET) {
                    sum += c;
                    kept += unitSize(n);
                } else {
                    cut = i;
                    break;
                }
            }
        } else {
            let messages = 0;
            for (let i = visible.length - 1; i >= 0; i--) {
                messages += unitSize(visible[i]);
                if (messages >= cfg.KEEP_OPEN) { cut = i - 1; break; }
            }
        }
        cut = Math.min(cut, recentStart(visible) - 1);
        return cut < 0 ? [] : visible.slice(0, cut + 1).filter(n => n.parentNode && !isKept(n));
    }

    function archiveOld(force = false) {
        if (!enabled) return;
        if (mo) onMutations(mo.takeRecords());

        let visible = getVisible();
        pruneDead();

        const total = visible.length + entries.length;
        if (paused && total > pausedTotal) { paused = false; syncUI(); }

        applyStars(visible);

        let sc = null;
        let fromEnd = null;

        if (!paused) {
            const cands = pickCandidates(visible);
            if (cands.length) {
                sc = getScrollEl(visible);
                if (force || nearBottom(visible, sc)) {
                    fromEnd = sc.scrollHeight - sc.scrollTop;
                    cands.forEach(archiveNode);
                    visible = visible.filter(n => !byNode.has(n));
                }
            }
        }

        renderBars(visible);
        decorate(visible);
        if (fromEnd != null) sc.scrollTop = sc.scrollHeight - fromEnd;
        updateStats(visible);
    }

    function scheduleArchive(delay = 400) {
        if (!enabled || document.hidden) return;
        const now = performance.now();
        if (schedT) clearTimeout(schedT);
        else schedFirst = now;
        const wait = Math.max(0, Math.min(delay, schedFirst + 2500 - now));
        schedT = setTimeout(() => {
            schedT = null;
            idle(() => archiveOld(false));
        }, wait);
    }

    function isOwnNode(n) {
        if (n.nodeType === 8) return n.data === ANCHOR_TEXT;
        if (n.nodeType !== 1) return false;
        return isOwnUi(n) || n.getAttribute('data-cg-arc') === 'h';
    }

    function onMutations(list) {
        let changed = false;
        for (const m of list) {
            const target = m.target.nodeType === 1 ? m.target : m.target.parentElement;
            if (target?.closest('.cg-bar, .cg-code-control, .cg-code-btn, .cg-think-btn')) continue;
            if (m.type === 'attributes') {
                if (m.attributeName === 'hidden' && target.getAttribute('data-cg-arc') === 'f' && target.getAttribute('hidden') === 'until-found') continue;
                barsDirty = true;
            } else if (m.type !== 'characterData' && [...m.addedNodes, ...m.removedNodes].every(isOwnNode)) continue;
            const unit = unitFrom(target);
            if (unit) idCache.delete(unit);
            const pre = target?.closest('pre');
            if (pre) dirtyCode.add(pre);
            changed = true;
        }
        if (changed) {
            if (fullHistory) { fullHistory.dirty = true; fullHistory.version++; }
            scheduleArchive();
        }
    }

    function connectMO() {
        const root = SITE.root();
        if (mo && moRoot === root && root?.isConnected) return;
        mo?.disconnect();
        moRoot = root;
        if (!root) return;
        mo = new MutationObserver(onMutations);
        mo.observe(root, { childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden'], subtree: true });
    }

    function flash(n) {
        n.setAttribute('data-cg-flash', '');
        setTimeout(() => {
            n.removeAttribute('data-cg-flash');
            n.style.removeProperty('scroll-margin-top');
        }, 1400);
    }

    let navNode = null;
    let navScroll = 0;

    function goTo(node) {
        const e = byNode.get(node);
        if (e) {
            restoreEntry(e, true);
            const v = getVisible();
            renderBars(v);
            decorate(v);
            updateStats(v);
        }
        if (!node.isConnected) return;
        node.style.scrollMarginTop = NAV_OFFSET + 'px';
        node.scrollIntoView?.({ block: 'start', behavior: 'auto' });
        navNode = node;
        navScroll = getScrollEl().scrollTop;
        flash(node);
    }

    function closeReader() {
        ui?.root.classList.remove('reader');
        if (ui) ui.readerBody.textContent = '';
    }

    function goToDialog(message) {
        navHistoryId = message.id;
        if (message.node && (message.node.isConnected || byNode.has(message.node))) {
            closeReader();
            goTo(message.node);
            return;
        }
        closeToc();
        readerId = message.id;
        const items = dialogMessages();
        const index = items.findIndex(m => m.id === message.id);
        ui.readerTitle.textContent = `${index + 1} / ${items.length} · ${message.role === 'user' ? L.you : SITE.botName}`;
        ui.readerBody.textContent = message.text;
        ui.readerBody.scrollTop = 0;
        ui.readerPrev.disabled = index <= 0;
        ui.readerNext.disabled = index < 0 || index >= items.length - 1;
        ui.root.classList.add('reader');
        placePopovers();
        navNode = null;
        navScroll = getScrollEl().scrollTop;
        ui.readerBody.focus({ preventScroll: true });
    }

    async function navigate(dir) {
        const path = location.pathname;
        if (SITE.historyId()) {
            try { await ensureHistory(); }
            catch (error) { if (error.name === 'AbortError' || path !== location.pathname) return; toast(L.historyFail); }
            if (path !== location.pathname) return;
        }
        const visible = getVisible();
        renderBars(visible);
        const items = dialogMessages().filter(m => m.role === 'user');
        if (!items.length) return;

        const sc = getScrollEl(visible);
        const current = sc.scrollTop === navScroll ? items.findIndex(u => u.id === navHistoryId || (u.node && u.node === navNode)) : -1;
        if (current >= 0) {
            const next = items[current + dir];
            if (next) goToDialog(next);
            else if (dir > 0) sc.scrollTop = sc.scrollHeight;
            return;
        }
        const anchor = (isDocScroller(sc) ? 0 : sc.getBoundingClientRect().top) + NAV_OFFSET;
        const pos = u => {
            if (!u.node) return -Infinity;
            if (!u.e) return u.node.getBoundingClientRect().top;
            return u.e.bar?.isConnected ? u.e.bar.getBoundingClientRect().top : -Infinity;
        };

        let target = null;
        if (dir < 0) {
            for (const u of items) {
                if (pos(u) < anchor - 8) target = u;
                else break;
            }
        } else {
            target = items.find(u => pos(u) > anchor + 8) || null;
        }

        if (target) goToDialog(target);
        else if (dir > 0) sc.scrollTop = sc.scrollHeight;
    }

    function onRouteMaybeChanged() {
        if (location.pathname === lastPath) return;
        applyStars(getVisible());
        resetHistory();
        closeReader();
        updateHistoryUI();
        lastPath = location.pathname;

        restoreAll(false);
        entries = [];
        clearBars();
        paused = false;
        qsa('[data-cg-pin]').forEach(n => n.removeAttribute('data-cg-pin'));
        dsContainer = null;
        gptContainer = null;
        scrollEl = null;
        navNode = null;
        unlightenComposer();
        stars = loadStars();
        idCache = new WeakMap();
        pinnedIds = new WeakMap();
        hoverUnit = null;
        closeToc();
        placeStar();
        syncUI();
        updateStats([]);

        setTimeout(() => {
            connectMO();
            scheduleArchive(0);
            if (enabled && SITE.historyId()) ensureHistory().catch(() => {});
        }, 700);
    }

    function installHistoryHooks() {
        for (const m of ['pushState', 'replaceState']) {
            const orig = history[m];
            if (typeof orig !== 'function') continue;
            history[m] = function (...args) {
                applyStars(getVisible());
                const r = orig.apply(this, args);
                setTimeout(onRouteMaybeChanged, 0);
                return r;
            };
        }
        window.addEventListener('popstate', () => {
            applyStars(getVisible());
            setTimeout(onRouteMaybeChanged, 0);
        }, true);
    }

    const COMPOSER_ATTRS = [['autocomplete', 'off'], ['autocorrect', 'off'], ['autocapitalize', 'off'], ['spellcheck', 'false']];

    function restoreComposer(el, values) {
        COMPOSER_ATTRS.forEach(([k], i) => {
            if (values[i] == null) el.removeAttribute(k);
            else el.setAttribute(k, values[i]);
        });
    }

    function lightenComposer() {
        for (const [el, values] of lightened) {
            if (!el.isConnected) {
                restoreComposer(el, values);
                lightened.delete(el);
            }
        }
        for (const sel of SITE.composerSel) {
            for (const el of qsa(sel)) {
                if (lightened.has(el)) continue;
                lightened.set(el, COMPOSER_ATTRS.map(([k]) => el.getAttribute(k)));
                for (const [k, v] of COMPOSER_ATTRS) { try { el.setAttribute(k, v); } catch { } }
            }
        }
    }

    function unlightenComposer() {
        for (const [el, values] of lightened) {
            restoreComposer(el, values);
        }
        lightened.clear();
    }

    function parseRGB(s) {
        const m = s && s.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
        if (p.length > 3 && p[3] === 0) return null;
        return p;
    }

    function detectTheme() {
        const de = document.documentElement;
        const b = document.body;
        const darkRe = /(^|\s)(dark|dark-theme|dark-mode|theme-dark)(\s|$)/;
        const lightRe = /(^|\s)(light|light-theme|light-mode|theme-light)(\s|$)/;
        const cls = `${de.className || ''} ${b?.className || ''}`;
        const attr = de.dataset.mode || de.dataset.theme || de.style.colorScheme || '';
        if (darkRe.test(cls) || attr === 'dark') return 'dark';
        if (lightRe.test(cls) || attr === 'light') return 'light';
        for (const el of [b, de]) {
            if (!el) continue;
            const c = parseRGB(getComputedStyle(el).backgroundColor);
            if (c) return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 128 ? 'dark' : 'light';
        }
        return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function applyTheme() {
        if (!ui) return;
        const t = detectTheme();
        if (ui.root.dataset.theme !== t) ui.root.dataset.theme = t;
    }

    const lagEvents = [];

    function recordLag(d) {
        if (document.hidden || d < 100) return;
        const now = performance.now();
        while (lagEvents.length && lagEvents[0][0] < now - 60000) lagEvents.shift();
        lagEvents.push([now, d]);
    }

    function startLagMonitor() {
        try {
            if (PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
                new PerformanceObserver(list => {
                    for (const e of list.getEntries()) recordLag(e.duration);
                }).observe({ type: 'longtask' });
                return;
            }
        } catch { }
        let last = performance.now();
        setInterval(() => {
            const now = performance.now();
            const gap = now - last;
            last = now;
            if (!document.hidden && gap > 300 && gap < 10000) recordLag(gap - 250);
        }, 250);
    }

    function lagStats() {
        const since = performance.now() - 60000;
        while (lagEvents.length && lagEvents[0][0] < since) lagEvents.shift();
        return { n: lagEvents.length, max: Math.round(lagEvents.reduce((m, e) => Math.max(m, e[1]), 0)) };
    }

    const MD_BLOCK = new Set(['DIV', 'SECTION', 'ARTICLE', 'MAIN', 'HEADER', 'FOOTER', 'FIGURE', 'FIGCAPTION', 'DETAILS', 'SUMMARY', 'ASIDE', 'NAV', 'DL', 'DT', 'DD', 'CENTER']);
    const MD_SKIP = new Set(['BUTTON', 'STYLE', 'SCRIPT', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'TEMPLATE', 'IFRAME', 'CANVAS', 'VIDEO', 'AUDIO', 'SVG']);

    function toMarkdown(root, preserve = false) {
        const codes = [];
        const IND = '\u0001';
        const stash = s => s.split('\n').map(line => `\u0002${codes.push(line) - 1}\u0002`).join('\n');
        const skip = el => MD_SKIP.has(el.tagName.toUpperCase()) || isOwnUi(el) || hasSiteHiddenFlag(el) ||
            HIDDEN_CLASSES.some(c => el.classList.contains(c));

        const tidy = s => {
            s = s.replace(/[ \t]+\n/g, '\n');
            if (!preserve) s = s.replace(/\n[ \t]+/g, '\n');
            return s.replace(/\n{3,}/g, '\n\n');
        };

        const wrap = (mark, s) => {
            const t = s.trim();
            if (!t) return s;
            return s.match(/^\s*/)[0] + mark + t + mark + s.match(/\s*$/)[0];
        };

        const texOf = el => {
            const a = el.querySelector('annotation[encoding="application/x-tex"]');
            return a ? a.textContent.trim() : null;
        };

        const kids = el => Array.from(el.childNodes, walk).join('');
        const fenceFor = (text, minimum) => '`'.repeat(
            (text.match(/`+/g) || []).reduce((length, run) => Math.max(length, run.length + 1), minimum));

        function codeText(el) {
            if (skip(el)) return '';
            const copy = el.cloneNode(true);
            copy.querySelectorAll('*').forEach(node => {
                if (skip(node)) node.remove();
            });
            return copy.textContent;
        }

        function codeBlock(pre) {
            const code = pre.querySelector('code');
            let text = codeText(code || pre);
            const m = String(code?.className || '').match(/language-([\w+#.-]+)/) || String(pre.className || '').match(/language-([\w+#.-]+)/);
            const lang = m ? m[1] : (pre.getAttribute('data-language') || '');
            text = text.replace(/\n$/, '');
            const fence = fenceFor(text, 3);
            return `${fence}${lang}\n${text}\n${fence}`;
        }

        function list(el, ordered) {
            let i = ordered ? el.start : 0;
            const out = [];
            for (const li of el.children) {
                if (li.tagName !== 'LI') continue;
                const marker = ordered ? `${i++}. ` : '- ';
                const body = tidy(kids(li)).trim();
                out.push(body.split('\n').map((l, j) => (j ? (l ? IND.repeat(marker.length) + l : l) : marker + l)).join('\n'));
            }
            return out.join('\n');
        }

        function table(el) {
            const rows = Array.from(el.querySelectorAll('tr')).map(tr =>
                Array.from(tr.children)
                    .filter(c => /^T[HD]$/.test(c.tagName))
                    .map(c => tidy(kids(c)).replace(/\n+/g, ' ').replace(/\|/g, '\\|').trim()));
            if (!rows.length) return '';
            const w = Math.max(...rows.map(r => r.length));
            const row = r => '| ' + Array.from({ length: w }, (_, i) => r[i] || '').join(' | ') + ' |';
            return [row(rows[0]), '| ' + Array(w).fill('---').join(' | ') + ' |', ...rows.slice(1).map(row)].join('\n');
        }

        function walk(node) {
            if (node.nodeType === 3) return preserve ? node.nodeValue : node.nodeValue.replace(/\s+/g, ' ');
            if (node.nodeType !== 1) return '';
            const el = node;
            const tag = el.tagName.toUpperCase();
            if (skip(el)) return '';

            if (el.classList.contains('katex-display')) {
                const tex = texOf(el);
                if (tex != null) return `\n\n${stash(`$$\n${tex}\n$$`)}\n\n`;
            }
            if (el.classList.contains('katex')) {
                const tex = texOf(el);
                if (tex != null) return `$${tex}$`;
            }

            switch (tag) {
                case 'BR': return preserve ? '\n' : '\\\n';
                case 'HR': return '\n\n---\n\n';
                case 'PRE': return `\n\n${stash(codeBlock(el))}\n\n`;
                case 'CODE': {
                    const t = codeText(el);
                    const f = fenceFor(t, 1);
                    const pad = t.startsWith('`') || t.endsWith('`') ||
                        (t.startsWith(' ') && t.endsWith(' ') && t.trim()) ? ' ' : '';
                    return `${f}${pad}${t}${pad}${f}`;
                }
                case 'H1': case 'H2': case 'H3': case 'H4': case 'H5': case 'H6':
                    return `\n\n${'#'.repeat(+tag[1])} ${kids(el).trim()}\n\n`;
                case 'STRONG': case 'B': return wrap('**', kids(el));
                case 'EM': case 'I': return wrap('*', kids(el));
                case 'DEL': case 'S': case 'STRIKE': return wrap('~~', kids(el));
                case 'A': {
                    const t = kids(el).trim();
                    const href = el.href || el.getAttribute('href') || '';
                    if (!href || href.startsWith('javascript:')) return t;
                    if (!t || t === href) return `<${href}>`;
                    return `[${t}](${href})`;
                }
                case 'IMG': {
                    const alt = el.getAttribute('alt') || '';
                    const src = el.currentSrc || el.src || '';
                    if (src && !src.startsWith('data:')) return `![${alt}](${src})`;
                    return alt ? `[${alt}]` : '';
                }
                case 'UL': case 'OL': return `\n\n${list(el, tag === 'OL')}\n\n`;
                case 'BLOCKQUOTE': {
                    const t = tidy(kids(el)).trim();
                    return `\n\n${t.split('\n').map(l => '> ' + l).join('\n')}\n\n`;
                }
                case 'TABLE': return `\n\n${table(el)}\n\n`;
                case 'P': return `\n\n${kids(el)}\n\n`;
            }

            const inner = kids(el);
            return MD_BLOCK.has(tag) ? `\n${inner}\n` : inner;
        }

        return tidy(walk(root))
            .trim()
            .replace(/\u0001/g, ' ')
            .replace(/\u0002(\d+)\u0002/g, (_, i) => codes[+i]);
    }

    function buildMarkdown() {
        const out = [
            `# ${document.title || SITE.botName}`,
            '',
            `> ${SITE.botName} · ${new Date().toLocaleString(LANG)} · ${location.href}`,
            '',
        ];
        for (const message of dialogMessages()) {
            const body = message.el ? toMarkdown(message.el, message.role === 'user') : message.text;
            if (!body) continue;
            const star = message.starred ? ' 📌' : '';
            const who = message.role === 'user' ? `👤 ${L.you}` : `🤖 ${SITE.botName}`;
            out.push('---', '', `### ${who}${star}`, '', body, '');
        }
        return out.join('\n');
    }

    const mdFileName = () =>
        `${(document.title || SITE.botName).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'chat'}.md`;

    function downloadText(name, text) {
        const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
        const a = h('a', { href: url, download: name });
        a.style.display = 'none';
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch { }
        let t;
        const focus = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
        try {
            t = h('textarea');
            t.value = text;
            t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
            document.body.append(t);
            t.select();
            return document.execCommand('copy');
        } catch {
            return false;
        } finally {
            t?.remove();
            focus?.focus({ preventScroll: true });
        }
    }

    let tocOpen = false;
    let tocItems = [];
    let tocShown = [];
    let tocSel = -1;

    function placePopovers() {
        if (!ui) return;
        const r = ui.root.getBoundingClientRect();
        ui.root.classList.toggle('below', r.top < Math.min(360, innerHeight * 0.45));
    }

    function buildToc() {
        tocItems = [];
        let q = 0;
        for (const message of dialogMessages()) {
            const user = message.role === 'user';
            const starred = message.starred;
            if (!user && !starred) continue;
            if (user) q++;
            const text = message.text.replace(/\s+/g, ' ').trim().slice(0, 140) || '…';
            tocItems.push({ message, n: user ? q : 0, text, lower: text.toLowerCase(), hidden: !!message.e, remote: !message.node, starred });
        }
    }

    function renderToc() {
        const q = ui.tocQ.value.trim().toLowerCase();
        const list = ui.tocList;
        list.textContent = '';
        tocShown = tocItems.filter(it => !q || it.lower.includes(q));
        tocSel = -1;
        if (!tocShown.length) {
            list.append(h('div', { class: 'cg-toc-empty', text: tocItems.length ? L.tocNone : L.tocEmpty }));
            return;
        }
        const frag = document.createDocumentFragment();
        tocShown.forEach((it, i) => {
            const row = h('div', { class: 'cg-toc-item' + (it.hidden ? ' hid' : ''), 'data-i': String(i) },
                h('span', { class: 'cg-toc-n', text: it.n ? String(it.n) : '🤖' }),
                h('span', { class: 'cg-toc-t', text: (it.starred ? '📌 ' : '') + it.text, title: it.text }));
            if (it.hidden || it.remote) row.append(h('span', { class: 'cg-toc-tag', text: it.remote ? L.historyRemote : L.tocHidden }));
            frag.append(row);
        });
        list.append(frag);
        if (!q) list.scrollTop = list.scrollHeight;
    }

    function selectToc(i) {
        const rows = ui.tocList.querySelectorAll('.cg-toc-item');
        if (!rows.length) return;
        tocSel = (i + rows.length) % rows.length;
        rows.forEach((r, j) => r.classList.toggle('sel', j === tocSel));
        rows[tocSel].scrollIntoView?.({ block: 'nearest' });
    }

    function pickToc(i) {
        const it = tocShown[i];
        if (!it) return;
        closeToc();
        goToDialog(it.message);
    }

    function openToc() {
        if (!ui) return;
        closeReader();
        tocOpen = true;
        ui.root.classList.add('toc');
        placePopovers();
        buildToc();
        ui.tocQ.value = '';
        renderToc();
        ui.tocQ.focus({ preventScroll: true });
        if (SITE.historyId()) {
            const path = location.pathname;
            ensureHistory().then(() => {
                if (tocOpen && path === location.pathname) { buildToc(); renderToc(); }
            }).catch(error => {
                if (error.name !== 'AbortError' && path === location.pathname) updateHistoryUI();
            });
        }
    }

    function closeToc() {
        tocOpen = false;
        ui?.root.classList.remove('toc');
    }

    const toggleToc = () => (tocOpen ? closeToc() : openToc());

    let hoverUnit = null;
    let hoverRaf = 0;
    let hoverHideT = 0;
    let lastMove = null;

    function unitFrom(t) {
        for (let n = t; n && n !== document.body; n = n.parentElement) if (visibleSet.has(n)) return n;
        return null;
    }

    function placeStar() {
        const s = ui?.star;
        if (!s) return;
        const u = hoverUnit;
        if (!u || !u.isConnected || !enabled || !cfg.STAR_BUTTON) {
            s.classList.remove('show');
            return;
        }
        const anchor = partsOf(u)[0]?.el;
        const r = (anchor?.isConnected ? anchor : u).getBoundingClientRect();
        if (!r.width || r.bottom < 40 || r.top > innerHeight - 20) {
            s.classList.remove('show');
            return;
        }
        const left = r.right + 40 <= innerWidth ? r.right + 6 : r.right - 34;
        s.style.top = clamp(r.top + 4, 8, innerHeight - 40) + 'px';
        s.style.left = clamp(left, 8, innerWidth - 36) + 'px';
        const on = u.hasAttribute('data-cg-star');
        s.classList.toggle('on', on);
        s.title = on ? L.starOn : L.starOff;
        s.classList.add('show');
    }

    function onHover() {
        hoverRaf = 0;
        if (!ui || !lastMove) return;
        const t = lastMove.target;
        if (t === ui.host || (t?.nodeType === 1 && ui.star.contains(t))) {
            clearTimeout(hoverHideT);
            hoverHideT = 0;
            return;
        }
        const u = enabled && cfg.STAR_BUTTON && t?.nodeType === 1 ? unitFrom(t) : null;
        if (u) {
            clearTimeout(hoverHideT);
            hoverHideT = 0;
            hoverUnit = u;
            placeStar();
        } else if (hoverUnit && !hoverHideT) {
            hoverHideT = setTimeout(() => {
                hoverHideT = 0;
                hoverUnit = null;
                placeStar();
            }, 600);
        }
    }

    function onMouseMove(ev) {
        lastMove = ev;
        if (!hoverRaf) hoverRaf = requestAnimationFrame(onHover);
    }

    let toastT = 0;

    function toast(msg) {
        if (!ui) return;
        placePopovers();
        ui.toast.textContent = msg;
        ui.toast.classList.add('show');
        clearTimeout(toastT);
        toastT = setTimeout(() => ui.toast.classList.remove('show'), 1800);
    }

    const SVG_UP = () => h('svg', { viewBox: '0 0 10 6', 'aria-hidden': 'true' }, h('path', { d: 'M1 5 5 1 9 5' }));
    const SVG_DOWN = () => h('svg', { viewBox: '0 0 10 6', 'aria-hidden': 'true' }, h('path', { d: 'M1 1 5 5 9 1' }));

    function makeLogo() {
        return h('svg', { viewBox: '0 0 256 256', width: '28', height: '28', 'aria-hidden': 'true' },
            h('path', { d: 'M216 64 128 32 40 64V132Q40 188 128 224Q216 188 216 132V112H120V144H180Q168 171 128 188Q76 160 76 130V88L128 69 192 88Z', fill: 'currentColor' }));
    }

    function buildUI() {
        const opts = [
            ['LAZY_RENDER', L.lazy, L.lazyTip],
            ['NO_ANIM', L.noAnim, L.noAnimTip],
            ['LIGHT_COMPOSER', L.lightComp, L.lightCompTip],
            ['FIND_RESTORE', L.findRestore, L.findTip],
            ['WIDE', L.wide, L.wideTip],
            ['CODE_COLLAPSE', L.code, L.codeTip(cfg.CODE_LINES)],
            ['THINK_COLLAPSE', L.think, L.thinkTip],
            ['NAV_BUTTONS', L.navBtns, L.navTip],
            ['STAR_BUTTON', L.starBtn, L.starTip],
        ].map(([k, label, tip]) =>
            h('button', { type: 'button', class: 'cg-opt', 'data-act': 'opt', 'data-opt': k, role: 'switch', 'aria-checked': 'false', title: tip },
                h('span', { text: label }), h('span', { class: 'cg-mini' }))
        );

        const host = document.createElement('div');
        host.id = 'g-obstructore-host';
        host.setAttribute('style', 'all: initial !important; position: fixed !important; top: 0 !important; left: 0 !important; width: 0 !important; height: 0 !important; z-index: 2147483646 !important;');
        const shadow = host.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = UI_CSS;

        const root = document.createElement('div');
        root.className = 'cg-fab';
        root.append(
            h('div', { class: 'cg-toc cg-glass', role: 'dialog' },
                h('div', { class: 'cg-history-status', 'data-ref': 'tocStatus', 'aria-live': 'polite' }),
                h('input', { type: 'text', class: 'cg-toc-q', placeholder: L.tocSearch, spellcheck: 'false', autocomplete: 'off' }),
                h('div', { class: 'cg-toc-list' })),
            h('div', { class: 'cg-reader cg-glass', role: 'dialog', 'aria-label': L.historyMessage },
                h('div', { class: 'cg-reader-head' },
                    h('span', { 'data-ref': 'readerTitle' }),
                    h('button', { type: 'button', class: 'cg-btn', 'data-act': 'reader-close', 'aria-label': L.historyClose, style: 'flex:none' }, '×')),
                h('div', { class: 'cg-reader-body', tabindex: '0', 'data-ref': 'readerBody' }),
                h('div', { class: 'cg-row' },
                    h('button', { type: 'button', class: 'cg-btn', 'data-act': 'reader-prev', 'data-ref': 'readerPrev' }, L.historyPrev),
                    h('button', { type: 'button', class: 'cg-btn', 'data-act': 'reader-next', 'data-ref': 'readerNext' }, L.historyNext))),
            h('div', { class: 'cg-toast' }),
            h('button', { type: 'button', class: 'cg-star', 'data-act': 'star' },
                h('span', {}, '📌')),
            h('div', { class: 'cg-pill cg-glass' },
                h('div', { class: 'cg-head' },
                    h('div', { class: 'cg-icon', tabindex: '0', role: 'button', title: L.iconTip(SITE.botName) },
                        makeLogo(),
                        h('span', { class: 'cg-badge', hidden: '' })),
                    h('div', { class: 'cg-head-main' },
                        h('span', { class: 'cg-title' },
                            'G-Obstructore',
                            h('span', { class: 'cg-ver' }, VERSION)),
                        h('button', { class: 'cg-sw', type: 'button', 'data-act': 'toggle', title: L.toggle, 'aria-label': L.toggle })),
                    h('div', { class: 'cg-nav' },
                        h('button', { type: 'button', 'data-act': 'prev', title: L.prev, 'aria-label': L.prev }, SVG_UP()),
                        h('button', { type: 'button', 'data-act': 'next', title: L.next, 'aria-label': L.next }, SVG_DOWN()))),
                h('div', { class: 'cg-body' },
                    h('div', { class: 'cg-body-in' },
                        h('div', { class: 'cg-tabs' },
                            h('button', { type: 'button', 'data-act': 'tab', 'data-tab': 'hide' }, L.tabHide),
                            h('button', { type: 'button', 'data-act': 'tab', 'data-tab': 'view' }, L.tabView),
                            h('button', { type: 'button', 'data-act': 'tab', 'data-tab': 'tools' }, L.tabTools)),
                        h('div', { class: 'cg-pane', 'data-pane': 'hide' },
                            h('div', { class: 'cg-row' },
                                h('span', { class: 'cg-dim' }, L.limitBy),
                                h('div', { class: 'cg-seg' },
                                    h('button', { type: 'button', 'data-act': 'limit', 'data-limit': 'count', title: L.byCountTip }, L.byCount),
                                    h('button', { type: 'button', 'data-act': 'limit', 'data-limit': 'nodes', title: L.byNodesTip }, L.byNodes))),
                            h('div', { class: 'cg-row', title: L.stepTip },
                                h('span', { class: 'cg-dim', 'data-ref': 'limitLabel' }),
                                h('div', { class: 'cg-stepper' },
                                    h('button', { type: 'button', 'data-act': 'dec', 'aria-label': '-' }, '−'),
                                    h('span', { class: 'cg-val', 'data-ref': 'limitVal' }),
                                    h('button', { type: 'button', 'data-act': 'inc', 'aria-label': '+' }, '+'))),
                            h('div', { class: 'cg-row' },
                                h('span', { class: 'cg-dim' }, L.mode),
                                h('div', { class: 'cg-seg' },
                                    h('button', { type: 'button', 'data-act': 'mode', 'data-mode': 'soft', title: L.softTip }, L.soft),
                                    h('button', { type: 'button', 'data-act': 'mode', 'data-mode': 'hard', title: L.hardTip }, L.hard))),
                            h('div', { class: 'cg-sep' }),
                            h('div', { class: 'cg-row cg-stat' },
                                h('span', {}, L.hidden),
                                h('b', { 'data-ref': 'hidden' }, '0')),
                            h('div', { class: 'cg-row cg-stat' },
                                h('span', {}, L.domHidden),
                                h('b', { 'data-ref': 'domHidden' }, '0')),
                            h('div', { class: 'cg-row cg-stat' },
                                h('span', {}, L.domTotal),
                                h('b', { 'data-ref': 'domTotal' }, '0')),
                            h('div', { class: 'cg-row cg-stat', title: L.lagTip },
                                h('span', {}, L.lags),
                                h('b', {},
                                    h('span', { class: 'cg-dot', 'data-ref': 'lagDot' }),
                                    h('span', { 'data-ref': 'lags' }, '—'))),
                            h('div', { class: 'cg-row cg-paused' },
                                h('span', { class: 'cg-dim' }, '⏸ ' + L.paused),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'resume', style: 'flex:none' }, L.resume)),
                            h('div', { class: 'cg-row' },
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'showall' }, L.showAll),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'rehide' }, L.rehide))),
                        h('div', { class: 'cg-pane', 'data-pane': 'view' }, ...opts),
                        h('div', { class: 'cg-pane', 'data-pane': 'tools' },
                            h('div', { class: 'cg-history-status', 'data-ref': 'historyStatus', 'aria-live': 'polite' }),
                            h('button', { type: 'button', class: 'cg-btn', 'data-act': 'history-retry', 'data-ref': 'historyRetry', hidden: '' }, L.historyRetry),
                            h('button', { type: 'button', class: 'cg-btn', 'data-act': 'toc' }, L.toc),
                            h('div', { class: 'cg-row', title: L.mdTip },
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'mdsave' }, L.mdSave),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'mdcopy' }, L.mdCopy)),
                            h('div', { class: 'cg-sep' }),
                            h('div', { class: 'cg-dim' },
                                L.settingsFor + ' ',
                                h('b', {}, location.hostname)),
                            h('div', { class: 'cg-row' },
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'cfgexport', title: L.cfgExportTip }, L.cfgExport),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'cfgimport', title: L.cfgImportTip }, L.cfgImport),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'cfgreset' }, L.cfgReset)),
                            h('div', { class: 'cg-hint' }, ...L.hotkeys.flatMap((key, i) => i ? [h('br'), key] : [key])))))));

        shadow.append(style, root);

        const ref = name => root.querySelector(`[data-ref="${name}"]`);
        ui = {
            host,
            root,
            pill: root.querySelector('.cg-pill'),
            icon: root.querySelector('.cg-icon'),
            badge: root.querySelector('.cg-badge'),
            star: root.querySelector('.cg-star'),
            toast: root.querySelector('.cg-toast'),
            tocQ: root.querySelector('.cg-toc-q'),
            tocList: root.querySelector('.cg-toc-list'),
            limitLabel: ref('limitLabel'),
            limitVal: ref('limitVal'),
            hidden: ref('hidden'),
            domHidden: ref('domHidden'),
            domTotal: ref('domTotal'),
            lags: ref('lags'),
            lagDot: ref('lagDot'),
            historyStatus: ref('historyStatus'),
            historyRetry: ref('historyRetry'),
            tocStatus: ref('tocStatus'),
            readerTitle: ref('readerTitle'),
            readerBody: ref('readerBody'),
            readerPrev: ref('readerPrev'),
            readerNext: ref('readerNext'),
        };

        root.addEventListener('click', ev => {
            const b = ev.target.closest('[data-act]');
            if (!b || !root.contains(b)) return;
            ev.stopPropagation();
            onAction(b.dataset.act, b, ev);
        });

        ui.icon.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); togglePanel(); }
        });

        ui.tocQ.addEventListener('input', renderToc);
        ui.tocQ.addEventListener('keydown', ev => {
            ev.stopPropagation();
            if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
            if (ev.key === 'ArrowDown') { ev.preventDefault(); selectToc(tocSel + 1); }
            else if (ev.key === 'ArrowUp') { ev.preventDefault(); selectToc(tocSel - 1); }
            else if (ev.key === 'Enter') { ev.preventDefault(); pickToc(tocSel >= 0 ? tocSel : tocShown.length - 1); }
            else if (ev.key === 'Escape') { ev.preventDefault(); closeToc(); }
        });
        ui.tocList.addEventListener('click', ev => {
            const row = ev.target.closest('.cg-toc-item');
            if (row) pickToc(+row.dataset.i);
        });

        makeDraggable(ui.icon);
        document.documentElement.appendChild(host);
        syncUI();
        placeFab();
        applyTheme();
    }

    async function onAction(act, b, ev) {
        switch (act) {
            case 'toggle': setEnabled(!enabled); break;
            case 'opt': cfg[b.dataset.opt] = !cfg[b.dataset.opt]; saveCfg(); applyOptions(); scheduleArchive(0); break;
            case 'tab': cfg.TAB = b.dataset.tab; saveCfg(); syncUI(); requestAnimationFrame(placeFab); break;
            case 'limit': setLimitBy(b.dataset.limit); break;
            case 'dec': stepLimit(-1, ev.shiftKey); break;
            case 'inc': stepLimit(1, ev.shiftKey); break;
            case 'mode': setMode(b.dataset.mode); break;
            case 'showall': paused = false; restoreAll(true); syncUI(); updateStats(); break;
            case 'rehide': rehide(); break;
            case 'resume': paused = false; syncUI(); archiveOld(true); break;
            case 'prev': navigate(-1); break;
            case 'next': navigate(1); break;
            case 'star': toggleStar(hoverUnit); break;
            case 'toc': toggleToc(); break;
            case 'mdsave':
            case 'mdcopy': {
                const path = location.pathname;
                try {
                    await ensureHistory();
                    if (path !== location.pathname) return;
                    if (act === 'mdsave') { downloadText(mdFileName(), buildMarkdown()); toast(L.fileSaved); }
                    else toast(await copyText(buildMarkdown()) ? L.copied : L.copyFail);
                } catch (error) { if (error.name !== 'AbortError' && path === location.pathname) toast(L.historyFail); }
                break;
            }
            case 'history-retry': {
                const path = location.pathname;
                try { await ensureHistory(true); if (tocOpen && path === location.pathname) { buildToc(); renderToc(); } }
                catch (error) { if (error.name !== 'AbortError' && path === location.pathname) toast(L.historyFail); }
                break;
            }
            case 'reader-close': closeReader(); ui.icon.focus({ preventScroll: true }); break;
            case 'reader-prev':
            case 'reader-next': {
                const items = dialogMessages();
                const index = items.findIndex(m => m.id === readerId);
                const item = items[index + (act === 'reader-prev' ? -1 : 1)];
                if (item) goToDialog(item);
                break;
            }
            case 'cfgexport': copyText(JSON.stringify(cfg, null, 2)).then(ok => toast(ok ? L.copied : L.copyFail)); break;
            case 'cfgimport': importCfg(); break;
            case 'cfgreset': if (confirm(L.resetConfirm)) applyCfg({ ...DEFAULTS, PANEL_OPEN: true, TAB: 'tools' }, L.resetDone); break;
        }
    }

    function togglePanel() {
        cfg.PANEL_OPEN = !cfg.PANEL_OPEN;
        saveCfg();
        syncUI();
        if (cfg.PANEL_OPEN) updateStats();
        requestAnimationFrame(placeFab);
    }

    function placeFab() {
        if (!ui) return;
        const r = ui.pill;
        const w = r.offsetWidth || 44;
        const hgt = r.offsetHeight || 44;
        cfg.FAB_RIGHT = clamp(cfg.FAB_RIGHT, 4, Math.max(4, innerWidth - w - 4));
        cfg.FAB_BOTTOM = clamp(cfg.FAB_BOTTOM, 4, Math.max(4, innerHeight - hgt - 4));
        ui.root.style.right = cfg.FAB_RIGHT + 'px';
        ui.root.style.bottom = cfg.FAB_BOTTOM + 'px';
        placePopovers();
    }

    function makeDraggable(handle) {
        let sx = 0, sy = 0, sr = 0, sb = 0, moved = false, active = false;

        handle.addEventListener('pointerdown', ev => {
            if (ev.button !== 0) return;
            active = true;
            moved = false;
            sx = ev.clientX; sy = ev.clientY;
            sr = cfg.FAB_RIGHT; sb = cfg.FAB_BOTTOM;
            try { handle.setPointerCapture(ev.pointerId); } catch { }
        });

        handle.addEventListener('pointermove', ev => {
            if (!active) return;
            const dx = ev.clientX - sx;
            const dy = ev.clientY - sy;
            if (!moved && Math.hypot(dx, dy) < 5) return;
            moved = true;
            cfg.FAB_RIGHT = sr - dx;
            cfg.FAB_BOTTOM = sb - dy;
            placeFab();
        });

        handle.addEventListener('pointerup', () => {
            if (!active) return;
            active = false;
            if (moved) saveCfg();
            else togglePanel();
        });

        handle.addEventListener('pointercancel', () => { active = false; });
    }

    function syncUI() {
        if (!ui) return;
        const r = ui.root;
        r.dataset.enabled = String(enabled);
        r.querySelector('.cg-sw').setAttribute('aria-pressed', String(enabled));
        r.dataset.nav = cfg.NAV_BUTTONS ? '1' : '0';
        r.classList.toggle('open', cfg.PANEL_OPEN);
        r.classList.toggle('paused', paused);
        r.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === cfg.TAB));
        r.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('on', p.dataset.pane === cfg.TAB));
        r.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === cfg.MODE));
        r.querySelectorAll('[data-limit]').forEach(b => b.classList.toggle('on', b.dataset.limit === cfg.LIMIT_BY));
        r.querySelectorAll('.cg-opt').forEach(o => o.setAttribute('aria-checked', String(!!cfg[o.dataset.opt])));
        const byNodes = cfg.LIMIT_BY === 'nodes';
        ui.limitLabel.textContent = byNodes ? L.budget : L.keepOpen;
        ui.limitVal.textContent = byNodes ? `${Math.round(cfg.NODE_BUDGET / 1000)}k` : String(cfg.KEEP_OPEN);
    }

    function updateStats(visible) {
        if (!ui) return;
        const active = entries.filter(e => !isSiteHidden(refOf(e)));
        const count = active.length;
        ui.badge.hidden = count === 0;
        ui.badge.textContent = count > 999 ? '999+' : String(count);
        if (!cfg.PANEL_OPEN) return;

        const vis = visible || getVisible();
        const hiddenMessages = active.reduce((sum, e) => sum + unitSize(e.node), 0);
        ui.hidden.textContent = `${fmt(hiddenMessages)} ${L.of} ${fmt(hiddenMessages + vis.reduce((sum, n) => sum + unitSize(n), 0))}`;
        ui.domHidden.textContent = fmt(active.reduce((s, e) => s + e.nodes, 0));
        ui.domTotal.textContent = fmt(document.getElementsByTagName('*').length);

        const ls = lagStats();
        ui.lags.textContent = L.lagsVal(ls.n, ls.max);
        ui.lagDot.className = 'cg-dot ' + (ls.n === 0 ? 'ok' : ls.n < 5 && ls.max < 400 ? 'warn' : 'bad');
    }

    function applyOptions() {
        const de = document.documentElement;
        de.classList.toggle('cg-noanim', enabled && cfg.NO_ANIM);
        de.classList.toggle('cg-wide', enabled && cfg.WIDE);
        if (!enabled || !cfg.LAZY_RENDER) qsa('[data-cg-lazy]').forEach(n => n.removeAttribute('data-cg-lazy'));
        for (const root of [document, ...entries.filter(e => e.anchor).map(e => e.node)]) {
            if (!enabled || !cfg.CODE_COLLAPSE) {
                qsa('.cg-code-control, .cg-code-btn', root).forEach(b => b.remove());
                qsa('pre[data-cg-code]', root).forEach(p => p.removeAttribute('data-cg-code'));
                qsa('[data-cg-code-host]', root).forEach(el => el.removeAttribute('data-cg-code-host'));
            }
            if (!enabled || !cfg.THINK_COLLAPSE) {
                qsa('.cg-think-btn', root).forEach(b => b.remove());
                qsa('[data-cg-think]', root).forEach(p => p.removeAttribute('data-cg-think'));
            }
        }
        if (enabled && cfg.LIGHT_COMPOSER) lightenComposer();
        else unlightenComposer();
        placeStar();
        syncUI();
    }

    function setEnabled(v) {
        enabled = v;
        cfg.ENABLED = v;
        saveCfg();
        if (!v) {
            clearTimeout(schedT);
            schedT = null;
            paused = false;
            restoreAll(false);
            qsa('[data-cg-pin]').forEach(n => n.removeAttribute('data-cg-pin'));
        }
        applyOptions();
        if (v) archiveOld(true);
        else updateStats();
    }

    function stepLimit(dir, alt) {
        if (cfg.LIMIT_BY === 'nodes') {
            cfg.NODE_BUDGET = clamp(cfg.NODE_BUDGET + dir * (alt ? 1000 : 5000), 2000, 200000);
        } else {
            cfg.KEEP_OPEN = clamp(cfg.KEEP_OPEN + dir * (alt ? 5 : 1), 2, 100);
        }
        saveCfg();
        syncUI();
        if (!enabled) return;
        if (dir > 0) refill();
        archiveOld(true);
    }

    function setLimitBy(m) {
        if (m === cfg.LIMIT_BY || !['count', 'nodes'].includes(m)) return;
        cfg.LIMIT_BY = m;
        saveCfg();
        syncUI();
        if (!enabled) return;
        refill();
        archiveOld(true);
    }

    function setMode(m) {
        if (m === cfg.MODE || !['soft', 'hard'].includes(m)) return;
        restoreAll(false);
        cfg.MODE = m;
        saveCfg();
        syncUI();
        archiveOld(true);
    }

    function rehide() {
        qsa('[data-cg-pin]').forEach(n => n.removeAttribute('data-cg-pin'));
        paused = false;
        syncUI();
        archiveOld(true);
    }

    function applyCfg(obj, msg, persist = true) {
        restoreAll(false);
        qsa('[data-cg-pin]').forEach(n => n.removeAttribute('data-cg-pin'));
        qsa('.cg-code-control, .cg-code-btn').forEach(b => b.remove());
        qsa('pre[data-cg-code]').forEach(p => p.removeAttribute('data-cg-code'));
        qsa('[data-cg-code-host]').forEach(el => el.removeAttribute('data-cg-code-host'));
        Object.assign(cfg, sanitizeCfg(obj));
        enabled = cfg.ENABLED;
        paused = false;
        if (persist) saveCfg();
        applyOptions();
        placeFab();
        if (enabled) archiveOld(true);
        else updateStats();
        if (msg) toast(msg);
    }

    function importCfg() {
        const s = prompt(L.importPrompt);
        if (s == null) return;
        let obj;
        try { obj = JSON.parse(s); } catch { toast(L.importBad); return; }
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { toast(L.importBad); return; }
        applyCfg({ ...obj, PANEL_OPEN: true, TAB: 'tools' }, L.imported);
    }

    function onKey(ev) {
        if (ev.key === 'Escape' && ui?.root.classList.contains('reader')) {
            ev.preventDefault();
            closeReader();
            ui.icon.focus({ preventScroll: true });
            return;
        }
        const plainAlt = ev.altKey && !ev.ctrlKey && !ev.metaKey;
        if (plainAlt && ev.shiftKey && ev.code === 'KeyG') {
            ev.preventDefault();
            setEnabled(!enabled);
            return;
        }
        if (plainAlt && ev.shiftKey && ev.code === 'KeyT') {
            ev.preventDefault();
            toggleToc();
            return;
        }
        if (enabled && plainAlt && !ev.shiftKey && (ev.code === 'ArrowUp' || ev.code === 'ArrowDown') && !isEditable(ev.composedPath()[0])) {
            ev.preventDefault();
            navigate(ev.code === 'ArrowUp' ? -1 : 1);
            return;
        }
        if (ev.key === 'Escape' && tocOpen) {
            closeToc();
            return;
        }
        if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && ev.code === 'KeyF' &&
            enabled && cfg.FIND_RESTORE && entries.some(e => !e.searchable)) {
            pausedTotal = getVisible().length + entries.length;
            paused = true;
            restoreAll(false);
            syncUI();
            updateStats();
        }
    }

    function onBeforeMatch(ev) {
        const e = byNode.get(ev.target);
        if (!e) return;
        unmark(e);
        e.node.setAttribute('data-cg-pin', '1');
        forget(e);
        scheduleArchive(50);
    }

    function tick() {
        if (document.hidden) return;
        onRouteMaybeChanged();
        ensureStyle();
        if (ui && !ui.host.isConnected) document.documentElement.appendChild(ui.host);
        if (enabled) {
            connectMO();
            if (cfg.LIGHT_COMPOSER) lightenComposer();
            if (!schedT) scheduleArchive(0);
        }
        applyTheme();
        if (cfg.PANEL_OPEN) updateStats();
    }

    function init() {
        ensureStyle();
        buildUI();
        installHistoryHooks();
        startLagMonitor();

        window.addEventListener('keydown', onKey, true);
        document.addEventListener('beforematch', onBeforeMatch, true);
        document.addEventListener('mousemove', onMouseMove, { passive: true });
        document.addEventListener('scroll', () => {
            if (hoverUnit && !hoverRaf) hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; placeStar(); });
        }, { capture: true, passive: true });
        document.addEventListener('pointerdown', ev => {
            if (!ev.composedPath().includes(ui.host)) { closeToc(); closeReader(); }
        }, true);
        window.addEventListener('resize', placeFab);
        window.addEventListener('storage', ev => {
            if (ev.storageArea !== localStorage || (ev.key !== CFG_KEY && ev.key !== null)) return;
            const next = { ...loadCfg(), PANEL_OPEN: cfg.PANEL_OPEN, TAB: cfg.TAB,
                FAB_RIGHT: cfg.FAB_RIGHT, FAB_BOTTOM: cfg.FAB_BOTTOM };
            if (Object.keys(next).some(key => next[key] !== cfg[key])) applyCfg(next, null, false);
        });
        window.addEventListener('pagehide', () => applyStars(getVisible()));
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                clearTimeout(schedT);
                schedT = null;
            } else {
                tick();
                scheduleArchive(0);
            }
        });

        applyOptions();
        connectMO();
        setInterval(tick, TICK_MS);
        scheduleArchive(0);
        if (enabled && SITE.historyId()) ensureHistory().catch(() => {});
    }

    setTimeout(init, 300);
})();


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
