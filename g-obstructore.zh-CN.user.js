// ==UserScript==
// @name         G-Obstructore
// @namespace    https://chatgpt.com/
// @version      6.5.14
// @description  Speeds up and tidies long ChatGPT, DeepSeek, Claude & Gemini chats
// @author       lucz
// @match        https://chatgpt.com/*
// @match        https://chat.deepseek.com/*
// @match        https://claude.ai/*
// @match        https://gemini.google.com/*
// @run-at       document-idle
// @noframes
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        unsafeWindow
// @connect      edns.ip-api.com
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNTYgMjU2Ij48dGl0bGU+Ry1PYnN0cnVjdG9yZTwvdGl0bGU+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTIxNiA2NCAxMjggMzIgNDAgNjRWMTMyUTQwIDE4OCAxMjggMjI0UTIxNiAxODggMjE2IDEzMlYxMTJIMTIwVjE0NEgxODBRMTY4IDE3MSAxMjggMTg4UTc2IDE2MCA3NiAxMzBWODhMMTI4IDY5IDE5MiA4OFoiLz48L3N2Zz4=
// @license      MIT
// @name:zh-CN        G-Obstructore（AI长对话防卡顿+按钮强制显形版）
// @description:zh-CN 精简大白话界面，强制修复关闭动画时底部与左下角按钮不显示问题
// @updateURL         https://raw.githubusercontent.com/Zeeeeeephyr/g-obstructore-zh/main/g-obstructore.zh-CN.user.js
// @downloadURL       https://raw.githubusercontent.com/Zeeeeeephyr/g-obstructore-zh/main/g-obstructore.zh-CN.user.js
// ==/UserScript==

(() => {
    'use strict';

    const PAGE = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    if (PAGE.__gObstructoreLoaded) return;
    PAGE.__gObstructoreLoaded = true;

    const VERSION = '6.5';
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
            hiddenPairs: n => `Скрыто пар вопрос-ответ: ${n}`,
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
            thinkTip: 'Блоки размышлений модели в старых ответах сворачиваются.',
            showStep: 'Шаг показа:',
            showStepTip: 'Сколько сообщений открывать кнопкой «Показать ещё».',
            codeLinesLabel: 'Порог кода (строк):',
            codeLinesTip: 'Минимальное число строк для сворачивания блока кода.',
            navBtns: 'Кнопки ▲▼ к вашим сообщениям',
            navTip: 'То же самое делают Alt+↑ и Alt+↓.',
            starBtn: 'Кнопка 📌 при наведении',
            starTip: 'Закреплённые сообщения никогда не скрываются и отмечены в оглавлении.',
            hidden: 'Скрыто сообщений:',
            of: 'из',
            domHidden: 'Узлов скрыто:',
            domTotal: 'Узлов в DOM:',
            lags: 'Лаги за минуту:',
            lagsVal: (n, max) => (n ? `${n}, до ${max} мс` : 'нет'),
            lagTip: 'Сколько раз за последнюю минуту страница подвисала дольше 100 мс.',
            paused: 'Пауза (поиск)',
            resume: 'Продолжить',
            rehide: 'Скрыть снова',
            toggle: 'Вкл/выкл (Alt+Shift+G)',
            toc: '📑 Оглавление',
            tocSearch: 'Поиск по вопросам…',
            tocSearchAll: 'Поиск по всему чату…',
            tocQuestions: 'Вопросы',
            tocAll: 'Весь чат',
            tocEmpty: 'Пока нет сообщений',
            tocNone: 'Ничего не найдено',
            tocHidden: 'скрыто',
            historyLoading: 'Загружаем весь диалог…',
            historyReady: n => `Весь диалог: ${fmt(n)} ${plural(n, ['сообщение', 'сообщения', 'сообщений'])}`,
            historyFail: 'Не удалось загрузить весь диалог. Повторите попытку.',
            historyRetry: 'Повторить загрузку',
            historyRemote: 'не на странице',
            historyMessage: 'Сообщение',
            historyClose: 'Закрыть просмотр',
            readerCopy: 'Копировать сообщение',
            netTip: 'Echeck: сетевая диагностика (IP, регион, WebRTC и причины блокировки)',
            netTitle: 'Echeck',
            netRefresh: 'Обновить проверку',
            netCopy: 'Копировать отчёт',
            netJson: '⬇ Скачать отчёт .json',
            netClose: 'Закрыть Echeck',
            netLoading: 'Проверяем соединение, IP и сигналы региона…',
            netSite: 'Сайт',
            netIp: 'Выходной IP',
            netRegion: 'Регион / узел CF',
            netProto: 'WARP / TLS / HTTP',
            netDns: 'DNS-резолвер',
            netWebrtc: 'WebRTC (UDP)',
            netTz: 'Часовой пояс',
            netLang: 'Языки браузера',
            netConn: 'Канал связи',
            netOk: 'Явных признаков region-lock не найдено',
            netWarn: 'Есть косвенные сигналы прокси / региона',
            netBad: 'Высокий риск region-lock или блокировки',
            netNoTrace: 'нет /cdn-cgi/trace на этом сайте',
            netWebrtcLeak: ips => `Утечка IP: ${ips.join(', ')}`,
            netWebrtcMatch: ip => `Совпадает (${ip})`,
            netWebrtcSafe: 'Скрыт (mDNS / заблокирован)',
            netWebrtcPub: ips => `Публичный IP: ${ips.join(', ')}`,
            netWebrtcUnavail: 'Недоступен',
            netReasonOffline: 'Браузер в режиме offline.',
            netReasonStatus: (code, cf) => `Сайт ответил HTTP ${code}${cf ? ` (Cloudflare: ${cf})` : ''}: возможна блокировка IP или капча.`,
            netReasonNetErr: (err, ms) => `Сайт не ответил (${err}, ${ms} мс): прокси зависает, режет соединение или заблокирован.`,
            netReasonRestricted: loc => `Страна выходного IP (${loc}) входит в ограниченный регион для этого сервиса.`,
            netReasonTor: 'Выходной IP определён Cloudflare как узел Tor (T1), сервисы часто блокируют такие адреса.',
            netReasonWebrtc: (pub, ip) => `WebRTC раскрывает реальный UDP IP (${pub}), отличный от IP прокси (${ip}).`,
            netReasonIpv6: 'Подключение идёт по IPv6: часть прокси проксирует только IPv4, и реальный IPv6 утекает.',
            netReasonWarp: w => `Активен Cloudflare WARP (${w}): адреса WARP часто попадают под лимиты и region-lock.`,
            netReasonTz: (tz, hint, loc) => `Часовой пояс ${tz} (${hint}) не совпадает со страной IP (${loc}).`,
            netReasonLang: (lang, loc) => `Основной язык браузера (${lang}) не совпадает со страной IP (${loc}).`,
            netReasonWebrtcPub: ips => `WebRTC открывает публичный IP (${ips.join(', ')}), а сверить его с /cdn-cgi/trace на этом сайте нельзя.`,
            netReasonNoTrace: 'На этом сайте нет /cdn-cgi/trace, поэтому выходной IP и страну сервер не отдаёт напрямую.',
            netReasonDnsLeak: (geo, loc) => `Утечка DNS: резолвер в ${geo}, а выходной IP в ${loc}. Включите удалённый DNS (SOCKS5h / DoH).`,
            netReasonEdns: (ip, geo) => `EDNS Client Subnet передаёт подсеть ${ip}${geo ? ` (${geo})` : ''}.`,
            netDnsUnavail: 'недоступен (нужен GM_xmlhttpRequest)',
            netDnsTip: 'Если IP, DNS и WebRTC чистые, а доступ всё равно закрыт, проверьте аккаунт, куки (режим инкогнито) или смените выходной узел прокси.',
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
            codeExpand: n => `▾ Развернуть код (${n} ${plural(n, ['строка', 'строки', 'строк'])})`,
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
            thinkTip: 'Model reasoning blocks in older answers get collapsed.',
            showStep: 'Reveal step:',
            showStepTip: 'How many messages the "Show more" button reveals.',
            codeLinesLabel: 'Code threshold (lines):',
            codeLinesTip: 'Minimum lines before a code block gets collapsed.',
            navBtns: '▲▼ buttons for your messages',
            navTip: 'Alt+↑ and Alt+↓ do the same.',
            starBtn: '📌 button on hover',
            starTip: 'Pinned messages are never hidden and are marked in the outline.',
            hidden: 'Hidden messages:',
            of: 'of',
            domHidden: 'Nodes hidden:',
            domTotal: 'DOM nodes:',
            lags: 'Lags per minute:',
            lagsVal: (n, max) => (n ? `${n}, up to ${max} ms` : 'none'),
            lagTip: 'How many times the page froze for more than 100 ms during the last minute.',
            paused: 'Paused (search)',
            resume: 'Resume',
            rehide: 'Hide again',
            toggle: 'Toggle (Alt+Shift+G)',
            toc: '📑 Outline',
            tocSearch: 'Search your questions…',
            tocSearchAll: 'Search the whole chat…',
            tocQuestions: 'Questions',
            tocAll: 'Whole chat',
            tocEmpty: 'No messages yet',
            tocNone: 'Nothing found',
            tocHidden: 'hidden',
            historyLoading: 'Loading the whole conversation…',
            historyReady: n => `Whole conversation: ${fmt(n)} ${plural(n, ['message', 'messages'])}`,
            historyFail: 'Could not load the whole conversation. Please retry.',
            historyRetry: 'Retry loading',
            historyRemote: 'not on page',
            historyMessage: 'Message',
            historyClose: 'Close preview',
            readerCopy: 'Copy message',
            netTip: 'Echeck: network diagnostics (IP, region, WebRTC & region-lock checks)',
            netTitle: 'Echeck',
            netRefresh: 'Re-run check',
            netCopy: 'Copy report',
            netJson: '⬇ Download .json report',
            netClose: 'Close Echeck',
            netLoading: 'Checking connection, IP and region signals…',
            netSite: 'Site',
            netIp: 'Exit IP',
            netRegion: 'Region / CF colo',
            netProto: 'WARP / TLS / HTTP',
            netDns: 'DNS resolver',
            netWebrtc: 'WebRTC (UDP)',
            netTz: 'Timezone',
            netLang: 'Browser languages',
            netConn: 'Connection',
            netOk: 'No obvious region-lock signals found',
            netWarn: 'Indirect proxy / region mismatch signals',
            netBad: 'High risk of region-lock or block',
            netNoTrace: 'no /cdn-cgi/trace on this host',
            netWebrtcLeak: ips => `IP leak: ${ips.join(', ')}`,
            netWebrtcMatch: ip => `Matches exit (${ip})`,
            netWebrtcSafe: 'Masked (mDNS / blocked)',
            netWebrtcPub: ips => `Public IP: ${ips.join(', ')}`,
            netWebrtcUnavail: 'Unavailable',
            netReasonOffline: 'Browser reports offline state.',
            netReasonStatus: (code, cf) => `Site returned HTTP ${code}${cf ? ` (Cloudflare: ${cf})` : ''}: IP block or challenge likely.`,
            netReasonNetErr: (err, ms) => `Site did not respond (${err}, ${ms} ms): proxy stalled, dropped or blocked.`,
            netReasonRestricted: loc => `Exit IP country (${loc}) is in a restricted region for this provider.`,
            netReasonTor: 'Cloudflare flags exit IP as Tor (T1), which is commonly blocked.',
            netReasonWebrtc: (pub, ip) => `WebRTC exposes UDP IP (${pub}) different from proxy IP (${ip}).`,
            netReasonIpv6: 'Connection uses IPv6: many proxies only tunnel IPv4, leaking real IPv6.',
            netReasonWarp: w => `Cloudflare WARP (${w}) is active: WARP IPs are frequently rate-limited or region-flagged.`,
            netReasonTz: (tz, hint, loc) => `Timezone ${tz} (${hint}) does not match exit IP country (${loc}).`,
            netReasonLang: (lang, loc) => `Primary browser language (${lang}) differs from exit IP country (${loc}).`,
            netReasonWebrtcPub: ips => `WebRTC exposes public IP (${ips.join(', ')}), and this host has no /cdn-cgi/trace to compare.`,
            netReasonNoTrace: 'This host has no /cdn-cgi/trace, so exit IP and country cannot be read same-origin.',
            netReasonDnsLeak: (geo, loc) => `DNS leak: resolver is in ${geo} while exit IP is in ${loc}. Enable remote DNS (SOCKS5h / DoH).`,
            netReasonEdns: (ip, geo) => `EDNS Client Subnet exposes subnet ${ip}${geo ? ` (${geo})` : ''}.`,
            netDnsUnavail: 'unavailable (requires GM_xmlhttpRequest)',
            netDnsTip: 'If IP, DNS and WebRTC look clean yet access is blocked, test in an incognito tab or switch to a residential exit IP.',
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
            codeExpand: n => `▾ Expand code (${n} ${plural(n, ['line', 'lines'])})`,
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
            thinkTip: 'Model reasoning blocks in older answers get collapsed.',
            showStep: 'Reveal step:',
            showStepTip: 'How many messages the "Show more" button reveals.',
            codeLinesLabel: 'Code threshold (lines):',
            codeLinesTip: 'Minimum lines before a code block gets collapsed.',
            navBtns: '▲▼ buttons for your messages',
            navTip: 'Alt+↑ and Alt+↓ do the same.',
            starBtn: '📌 button on hover',
            starTip: 'Pinned messages are never hidden and are marked in the outline.',
            hidden: 'Hidden messages:',
            of: 'of',
            domHidden: 'Nodes hidden:',
            domTotal: 'DOM nodes:',
            lags: 'Lags per minute:',
            lagsVal: (n, max) => (n ? `${n}, up to ${max} ms` : 'none'),
            lagTip: 'How many times the page froze for more than 100 ms during the last minute.',
            paused: 'Paused (search)',
            resume: 'Resume',
            rehide: 'Hide again',
            toggle: 'Toggle (Alt+Shift+G)',
            toc: '📑 Outline',
            tocSearch: 'Search your questions…',
            tocSearchAll: 'Search the whole chat…',
            tocQuestions: 'Questions',
            tocAll: 'Whole chat',
            tocEmpty: 'No messages yet',
            tocNone: 'Nothing found',
            tocHidden: 'hidden',
            historyLoading: 'Loading the whole conversation…',
            historyReady: n => `Whole conversation: ${fmt(n)} ${plural(n, ['message', 'messages'])}`,
            historyFail: 'Could not load the whole conversation. Please retry.',
            historyRetry: 'Retry loading',
            historyRemote: 'not on page',
            historyMessage: 'Message',
            historyClose: 'Close preview',
            readerCopy: 'Copy message',
            netTip: 'Echeck: network diagnostics (IP, region, WebRTC & region-lock checks)',
            netTitle: 'Echeck',
            netRefresh: 'Re-run check',
            netCopy: 'Copy report',
            netJson: '⬇ Download .json report',
            netClose: 'Close Echeck',
            netLoading: 'Checking connection, IP and region signals…',
            netSite: 'Site',
            netIp: 'Exit IP',
            netRegion: 'Region / CF colo',
            netProto: 'WARP / TLS / HTTP',
            netDns: 'DNS resolver',
            netWebrtc: 'WebRTC (UDP)',
            netTz: 'Timezone',
            netLang: 'Browser languages',
            netConn: 'Connection',
            netOk: 'No obvious region-lock signals found',
            netWarn: 'Indirect proxy / region mismatch signals',
            netBad: 'High risk of region-lock or block',
            netNoTrace: 'no /cdn-cgi/trace on this host',
            netWebrtcLeak: ips => `IP leak: ${ips.join(', ')}`,
            netWebrtcMatch: ip => `Matches exit (${ip})`,
            netWebrtcSafe: 'Masked (mDNS / blocked)',
            netWebrtcPub: ips => `Public IP: ${ips.join(', ')}`,
            netWebrtcUnavail: 'Unavailable',
            netReasonOffline: 'Browser reports offline state.',
            netReasonStatus: (code, cf) => `Site returned HTTP ${code}${cf ? ` (Cloudflare: ${cf})` : ''}: IP block or challenge likely.`,
            netReasonNetErr: (err, ms) => `Site did not respond (${err}, ${ms} ms): proxy stalled, dropped or blocked.`,
            netReasonRestricted: loc => `Exit IP country (${loc}) is in a restricted region for this provider.`,
            netReasonTor: 'Cloudflare flags exit IP as Tor (T1), which is commonly blocked.',
            netReasonWebrtc: (pub, ip) => `WebRTC exposes UDP IP (${pub}) different from proxy IP (${ip}).`,
            netReasonIpv6: 'Connection uses IPv6: many proxies only tunnel IPv4, leaking real IPv6.',
            netReasonWarp: w => `Cloudflare WARP (${w}) is active: WARP IPs are frequently rate-limited or region-flagged.`,
            netReasonTz: (tz, hint, loc) => `Timezone ${tz} (${hint}) does not match exit IP country (${loc}).`,
            netReasonLang: (lang, loc) => `Primary browser language (${lang}) differs from exit IP country (${loc}).`,
            netReasonWebrtcPub: ips => `WebRTC exposes public IP (${ips.join(', ')}), and this host has no /cdn-cgi/trace to compare.`,
            netReasonNoTrace: 'This host has no /cdn-cgi/trace, so exit IP and country cannot be read same-origin.',
            netReasonDnsLeak: (geo, loc) => `DNS leak: resolver is in ${geo} while exit IP is in ${loc}. Enable remote DNS (SOCKS5h / DoH).`,
            netReasonEdns: (ip, geo) => `EDNS Client Subnet exposes subnet ${ip}${geo ? ` (${geo})` : ''}.`,
            netDnsUnavail: 'unavailable (requires GM_xmlhttpRequest)',
            netDnsTip: 'If IP, DNS and WebRTC look clean yet access is blocked, test in an incognito tab or switch to a residential exit IP.',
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
            codeExpand: n => `▾ Expand code (${n} ${plural(n, ['line', 'lines'])})`,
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
            thinkTip: 'Model reasoning blocks in older answers get collapsed.',
            showStep: 'Reveal step:',
            showStepTip: 'How many messages the "Show more" button reveals.',
            codeLinesLabel: 'Code threshold (lines):',
            codeLinesTip: 'Minimum lines before a code block gets collapsed.',
            navBtns: '▲▼ buttons for your messages',
            navTip: 'Alt+↑ and Alt+↓ do the same.',
            starBtn: '📌 button on hover',
            starTip: 'Pinned messages are never hidden and are marked in the outline.',
            hidden: 'Hidden messages:',
            of: 'of',
            domHidden: 'Nodes hidden:',
            domTotal: 'DOM nodes:',
            lags: 'Lags per minute:',
            lagsVal: (n, max) => (n ? `${n}, up to ${max} ms` : 'none'),
            lagTip: 'How many times the page froze for more than 100 ms during the last minute.',
            paused: 'Paused (search)',
            resume: 'Resume',
            rehide: 'Hide again',
            toggle: 'Toggle (Alt+Shift+G)',
            toc: '📑 Outline',
            tocSearch: 'Search your questions…',
            tocSearchAll: 'Search the whole chat…',
            tocQuestions: 'Questions',
            tocAll: 'Whole chat',
            tocEmpty: 'No messages yet',
            tocNone: 'Nothing found',
            tocHidden: 'hidden',
            historyLoading: 'Loading the whole conversation…',
            historyReady: n => `Whole conversation: ${fmt(n)} ${plural(n, ['message', 'messages'])}`,
            historyFail: 'Could not load the whole conversation. Please retry.',
            historyRetry: 'Retry loading',
            historyRemote: 'not on page',
            historyMessage: 'Message',
            historyClose: 'Close preview',
            readerCopy: 'Copy message',
            netTip: 'Echeck: network diagnostics (IP, region, WebRTC & region-lock checks)',
            netTitle: 'Echeck',
            netRefresh: 'Re-run check',
            netCopy: 'Copy report',
            netJson: '⬇ Download .json report',
            netClose: 'Close Echeck',
            netLoading: 'Checking connection, IP and region signals…',
            netSite: 'Site',
            netIp: 'Exit IP',
            netRegion: 'Region / CF colo',
            netProto: 'WARP / TLS / HTTP',
            netDns: 'DNS resolver',
            netWebrtc: 'WebRTC (UDP)',
            netTz: 'Timezone',
            netLang: 'Browser languages',
            netConn: 'Connection',
            netOk: 'No obvious region-lock signals found',
            netWarn: 'Indirect proxy / region mismatch signals',
            netBad: 'High risk of region-lock or block',
            netNoTrace: 'no /cdn-cgi/trace on this host',
            netWebrtcLeak: ips => `IP leak: ${ips.join(', ')}`,
            netWebrtcMatch: ip => `Matches exit (${ip})`,
            netWebrtcSafe: 'Masked (mDNS / blocked)',
            netWebrtcPub: ips => `Public IP: ${ips.join(', ')}`,
            netWebrtcUnavail: 'Unavailable',
            netReasonOffline: 'Browser reports offline state.',
            netReasonStatus: (code, cf) => `Site returned HTTP ${code}${cf ? ` (Cloudflare: ${cf})` : ''}: IP block or challenge likely.`,
            netReasonNetErr: (err, ms) => `Site did not respond (${err}, ${ms} ms): proxy stalled, dropped or blocked.`,
            netReasonRestricted: loc => `Exit IP country (${loc}) is in a restricted region for this provider.`,
            netReasonTor: 'Cloudflare flags exit IP as Tor (T1), which is commonly blocked.',
            netReasonWebrtc: (pub, ip) => `WebRTC exposes UDP IP (${pub}) different from proxy IP (${ip}).`,
            netReasonIpv6: 'Connection uses IPv6: many proxies only tunnel IPv4, leaking real IPv6.',
            netReasonWarp: w => `Cloudflare WARP (${w}) is active: WARP IPs are frequently rate-limited or region-flagged.`,
            netReasonTz: (tz, hint, loc) => `Timezone ${tz} (${hint}) does not match exit IP country (${loc}).`,
            netReasonLang: (lang, loc) => `Primary browser language (${lang}) differs from exit IP country (${loc}).`,
            netReasonWebrtcPub: ips => `WebRTC exposes public IP (${ips.join(', ')}), and this host has no /cdn-cgi/trace to compare.`,
            netReasonNoTrace: 'This host has no /cdn-cgi/trace, so exit IP and country cannot be read same-origin.',
            netReasonDnsLeak: (geo, loc) => `DNS leak: resolver is in ${geo} while exit IP is in ${loc}. Enable remote DNS (SOCKS5h / DoH).`,
            netReasonEdns: (ip, geo) => `EDNS Client Subnet exposes subnet ${ip}${geo ? ` (${geo})` : ''}.`,
            netDnsUnavail: 'unavailable (requires GM_xmlhttpRequest)',
            netDnsTip: 'If IP, DNS and WebRTC look clean yet access is blocked, test in an incognito tab or switch to a residential exit IP.',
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
            codeExpand: n => `▾ Expand code (${n} ${plural(n, ['line', 'lines'])})`,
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
                if (isOwnUi(n) || hasSiteHiddenFlag(n) || /^(BUTTON|STYLE|SCRIPT|svg)$/i.test(n.tagName) ||
                    HIDDEN_CLASSES.some(c => n.classList?.contains(c)) ||
                    (n.tagName?.toUpperCase() === 'ANNOTATION' && n.closest('.katex-mathml'))) {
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
        insertBefore: PAGE.Node.prototype.insertBefore,
        removeChild: PAGE.Node.prototype.removeChild,
        appendChild: PAGE.Node.prototype.appendChild,
        replaceChild: PAGE.Node.prototype.replaceChild,
    };

    const UNTIL_FOUND = 'onbeforematch' in HTMLElement.prototype;

    function hasSiteHiddenFlag(node) {
        const hidden = node.getAttribute('hidden');
        return node.getAttribute('aria-hidden') === 'true' ||
            (hidden != null && !(hidden === 'until-found' && (node.getAttribute('data-cg-arc') === 'f' || node.getAttribute('data-cg-think') === 'c')));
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
            thinkSel: '[data-testid="reasoning-block"], [class*="reasoning-content"]',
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
                    const out = [];
                    for (const r of list) {
                        const rawRole = r.getAttribute('data-message-author-role');
                        if (rawRole !== 'user' && rawRole !== 'assistant') continue;
                        const id = messageId(r);
                        if (rawRole === 'user') {
                            out.push({ role: 'user', el: r.querySelector('[class*="whitespace-pre-wrap"]') || r, id });
                        } else {
                            const blocks = topLevelOnly(qsa('[class*="prose"], .markdown', r));
                            if (blocks.length === 1) out.push({ role: 'assistant', el: blocks[0], id });
                            else if (blocks.length > 1) out.push({ role: 'assistant', el: r, els: blocks, id });
                            else out.push({ role: 'assistant', el: r, id });
                        }
                    }
                    if (out.length) return out;
                }
                const role = this.getRole(node);
                if (role === 'user') return [{ role, el: node.querySelector('[class*="whitespace-pre-wrap"]') || node }];
                const pr = topLevelOnly(qsa('[class*="prose"], .markdown', node));
                if (pr.length === 1) return [{ role, el: pr[0] }];
                if (pr.length > 1) return [{ role, el: node, els: pr }];
                return [{ role, el: node }];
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

            getRole(n) {
                return n.querySelector('.ds-markdown') || (this.thinkSel && n.querySelector(this.thinkSel)) ? 'assistant' : 'user';
            },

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
            thinkSel: '[data-testid="thinking-block"], [class*="thinking-block"]',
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
            thinkSel: 'model-thoughts, .thoughts-container',
            root: () => qs('#chat-history') || qs('infinite-scroller') || document.querySelector('main') || document.body,

            getMessages(composer) {
                const root = this.root();
                const turns = qsa('.conversation-container', root).filter(n => {
                    const q = n.querySelectorAll('user-query').length;
                    const r = n.querySelectorAll('model-response').length;
                    return (q + r) > 0 && q <= 1 && r <= 1;
                });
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

    const pageFetch = (...args) => PAGE.fetch(...args);

    async function historyRequest(path, signal, options = {}) {
        const response = await pageFetch(path, { ...options, credentials: 'same-origin', redirect: 'error',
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
        const headers = { Authorization: `Bearer ${session.accessToken}`, Accept: 'application/json' };
        try {
            const acc = document.cookie.match(/(?:^|;\s*)_account=([^;]+)/)?.[1];
            const accountId = acc ? decodeURIComponent(acc) : '';
            if (accountId) headers['ChatGPT-Account-Id'] = accountId;
        } catch { }
        const options = { headers };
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
        let org = '';
        try {
            const cookie = document.cookie.match(/(?:^|;\s*)lastActiveOrg=([^;]+)/)?.[1];
            org = cookie ? decodeURIComponent(cookie) : '';
        } catch { }
        const tryOrg = async uuid => {
            if (!/^[\da-f-]{36}$/i.test(uuid || '')) return null;
            try {
                return await (await historyRequest(`/api/organizations/${uuid}/chat_conversations/${encodeURIComponent(id)}?tree=true&rendering_mode=messages&render_all_tools=true`, signal)).json();
            } catch (error) {
                if (error.status === 404 || error.status === 403) return null;
                throw error;
            }
        };
        let data = /^[\da-f-]{36}$/i.test(org) ? await tryOrg(org) : null;
        if (!data) {
            const organizations = await (await historyRequest('/api/organizations', signal)).json();
            if (!Array.isArray(organizations)) throw new Error(L.historyFail);
            for (const organization of organizations) {
                if (organization?.uuid === org) continue;
                data = await tryOrg(organization?.uuid);
                if (data) break;
            }
        }
        if (!data || !Array.isArray(data.chat_messages)) throw new Error(L.historyFail);
        return historyLineage(data.chat_messages.map(m => ({ id: m.uuid, parent: m.parent_message_uuid, message: m })), data.current_leaf_message_uuid)
            .map(({ message: m }) => {
                const role = m.sender === 'human' ? 'user' : m.sender === 'assistant' ? 'assistant' : null;
                const blocks = Array.isArray(m.content) ? m.content.filter(b => b.type === 'text')
                    .map(b => typeof b.text === 'string' ? b.text : '').filter(Boolean).join('\n\n') : '';
                const body = blocks || (typeof m.text === 'string' ? m.text : '');
                const files = historyFiles([...(Array.isArray(m.files) ? m.files : []), ...(Array.isArray(m.attachments) ? m.attachments : [])]);
                const text = [body, files].filter(Boolean).join('\n\n');
                return role && text.trim() ? { id: String(m.uuid), role, text } : null;
            }).filter(Boolean);
    }

    async function readDeepSeekHistory(id, signal) {
        let token;
        const rawToken = localStorage.getItem('userToken');
        try {
            const stored = JSON.parse(rawToken || 'null');
            token = typeof stored === 'string' ? stored : stored?.value;
        } catch {
            if (typeof rawToken === 'string' && rawToken.trim()) token = rawToken.trim();
        }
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
                const frags = Array.isArray(m.fragments) ? m.fragments.filter(f => ['REQUEST', 'RESPONSE'].includes(f.type))
                    .map(f => typeof f.content === 'string' ? f.content : '').filter(Boolean).join('\n\n') : '';
                const body = frags || (typeof m.content === 'string' ? m.content : '');
                const text = [body, historyFiles(m.files)].filter(Boolean).join('\n\n');
                return role && text.trim() ? { id: String(m.message_id), role, text } : null;
            }).filter(Boolean);
    }

    async function readGeminiHistory(id, signal) {
        let token = PAGE.WIZ_global_data?.SNlM0e;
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
            const candidate = Array.isArray(turn[3]?.[0]) ? turn[3][0][0] : null;
            const answer = candidate ? flatten(candidate[1]) : '';
            if (typeof prompt === 'string' && prompt.trim()) messages.push({ id: key + ':user', role: 'user', text: prompt });
            if (answer.trim()) messages.push({ id: key + ':assistant', role: 'assistant', text: answer });
        }
        return [...new Map(messages.map(m => [m.id, m])).values()];
    }

    let fullHistory = null;
    let readerId = null;
    let navHistoryId = null;
    let domVersion = 0;
    let dialogCache = null;
    const bumpDom = () => { domVersion++; dialogCache = null; };

    function resetHistory() {
        fullHistory?.controller.abort();
        fullHistory = { path: location.pathname, controller: new AbortController(), messages: null,
            pending: null, pendingVersion: 0, dirty: true, version: 0, error: null };
        readerId = null;
        navHistoryId = null;
        bumpDom();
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
        if (mo) onMutations(mo.takeRecords());
        if (!fullHistory || fullHistory.path !== location.pathname) resetHistory();
        const state = fullHistory;
        if (state.pending) {
            return state.pending.then(msgs => (
                state === fullHistory && state.dirty && state.version > state.pendingVersion && !refresh
                    ? ensureHistory(false) : msgs
            ));
        }
        if (state.messages && !state.dirty && !state.error && !refresh) return Promise.resolve(state.messages);
        const version = state.version;
        state.error = null;
        state.pendingVersion = version;
        state.pending = SITE.history(id, state.controller.signal).then(messages => {
            if (state !== fullHistory || state.path !== location.pathname) throw new DOMException('Aborted', 'AbortError');
            if (!Array.isArray(messages) || messages.some(m => !m.id || !['user', 'assistant'].includes(m.role) || typeof m.text !== 'string')) {
                throw new Error(L.historyFail);
            }
            state.messages = messages;
            state.dirty = version !== state.version;
            bumpDom();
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

    const partText = part => part.els
        ? part.els.map(e => cleanText(e, Infinity)).filter(Boolean).join('\n\n')
        : cleanText(part.el, Infinity);

    const partMarkdown = (part, preserve) => part.els
        ? part.els.map(e => toMarkdown(e, preserve)).filter(Boolean).join('\n\n')
        : toMarkdown(part.el, preserve);

    function dialogMessages() {
        if (mo) onMutations(mo.takeRecords());
        const hVer = fullHistory?.path === location.pathname ? fullHistory.version : -1;
        const hLen = fullHistory?.path === location.pathname && fullHistory.messages ? fullHistory.messages.length : -1;
        if (dialogCache && dialogCache.path === location.pathname && dialogCache.domVersion === domVersion &&
            dialogCache.hVer === hVer && dialogCache.hLen === hLen && dialogCache.hMsgs === fullHistory?.messages) {
            return dialogCache.items;
        }
        const loaded = allUnits().flatMap(u => {
            const parts = partsOf(u.node);
            return parts.map((part, i) => ({
                id: part.id || (parts.length === 1 ? SITE.idOf(u.node) : '') || `dom:${unitId(u.node)}:${i}`,
                role: part.role, node: u.node, el: part.el, els: part.els || null,
                text: partText(part), starred: u.node.hasAttribute('data-cg-star'), e: u.e,
            }));
        });
        let result = loaded;
        if (fullHistory?.messages && fullHistory.path === location.pathname) {
            const occ = new Map();
            const messages = fullHistory.messages.map(m => {
                const base = 't:' + hash(m.role + '|' + m.text.replace(/\s+/g, ' ').trim());
                const n = occ.get(base) || 0;
                occ.set(base, n + 1);
                const starHashKey = `${base}:${n}`;
                return { ...m, node: null, el: null, els: null, starHashKey, starred: stars.has(m.id) || stars.has(starHashKey), e: null };
            });
            let before = messages.length;
            const unmatched = [];
            const key = text => text
                .replace(/^`{3,}[^\n]*$/gm, '')
                .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
                .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
                .replace(/[$`*_#>\[\]()\s]/g, '');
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
                if (index < 0 && item.el) {
                    const mdText = key(partMarkdown(item, item.role === 'user'));
                    if (mdText) {
                        index = find(texts, item.role + ':' + mdText);
                        if (index < 0 && mdText.length >= 40) index = find(prefixes, item.role + ':' + mdText.slice(0, 80));
                    }
                }
                if (index >= 0) {
                    messages[index] = { ...messages[index], node: item.node, el: item.el, els: item.els, starred: item.starred, e: item.e };
                    before = index;
                } else if (before === messages.length) {
                    unmatched.unshift(item);
                }
            }
            result = [...messages, ...unmatched];
        }
        dialogCache = { path: location.pathname, domVersion, hVer, hLen, hMsgs: fullHistory?.messages || null, items: result };
        return result;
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
        const rawMsgs = SITE.getMessages(composer);
        const climb = rawMsgs.length >= 2;
        return uniq(rawMsgs.map(node => {
            if (!climb) return node;
            for (let p = node.parentElement; p && p !== root && p !== scrollEl &&
                !p.matches('body, html, main, form, aside, nav, [role="log"], #chat-history, infinite-scroller, [data-testid="conversation-turns"], .dad65929') &&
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
    let hardCount = 0;
    let archiveNeeded = true;
    let wasNearBottom = true;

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
 
    [data-cg-think="c"]:not([hidden]) { display: none !important; }
    [data-cg-think="c"][hidden] {
      display: block !important;
      content-visibility: hidden !important;
      height: 0 !important;
      max-height: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      border: 0 !important;
      overflow: hidden !important;
    }

    [data-cg-flash] {
      scroll-margin-top: ${NAV_OFFSET}px;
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
      position: relative;
      z-index: 1;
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
 
    .cg-toc, .cg-reader, .cg-net {
      position: fixed;
      z-index: 2;
      right: 14px;
      bottom: 70px;
      width: min(380px, calc(100vw - 16px));
      max-height: min(540px, calc(100dvh - 16px));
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
    .cg-fab.net .cg-net { opacity: 1; visibility: visible; transform: none; transition: opacity .2s ease, transform .24s var(--cg-ease), visibility 0s; }
    .cg-fab.below .cg-toast { bottom: auto; top: calc(100% + 8px); transform-origin: top right; }
    .cg-fab.align-left .cg-toast { right: auto; left: 0; transform-origin: bottom left; }
    .cg-fab.below.align-left .cg-toast { transform-origin: top left; }
    .cg-net-btn {
      all: unset;
      box-sizing: border-box;
      flex: none;
      width: 24px; height: 24px;
      display: grid;
      place-items: center;
      border-radius: 7px;
      cursor: pointer;
      color: #22c55e;
      background: rgba(34,197,94,.1);
      border: 1px solid rgba(34,197,94,.28);
      transition: background .15s, border-color .15s;
    }
    .cg-net-btn:hover { background: rgba(34,197,94,.2); border-color: rgba(34,197,94,.5); }
    .cg-net-btn:focus-visible { outline: 2px solid #22c55e; outline-offset: 1px; }
    .cg-net-btn svg, .cg-net-title svg {
      display: block;
      width: 14px; height: 14px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.9;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .cg-net-title { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; min-width: 0; }
    .cg-net-title svg { color: #22c55e; flex: none; }
    .cg-net-body { display: flex; flex-direction: column; gap: 8px; overflow-y: auto; padding: 2px; overscroll-behavior: contain; user-select: text; -webkit-user-select: text; }
    .cg-net-verdict {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 10px;
      border-radius: 9px;
      font-weight: 600;
      line-height: 1.35;
      white-space: normal;
      border: 1px solid var(--cg-border);
      background: var(--cg-ctrl);
    }
    .cg-net-verdict.ok { border-color: rgba(34,197,94,.38); background: rgba(34,197,94,.1); }
    .cg-net-verdict.warn { border-color: rgba(234,179,8,.42); background: rgba(234,179,8,.1); }
    .cg-net-verdict.bad { border-color: rgba(239,68,68,.45); background: rgba(239,68,68,.12); }
    .cg-net-reasons { margin: 2px 0 0; padding-left: 16px; font-weight: 500; font-size: 11px; color: var(--cg-dim); display: flex; flex-direction: column; gap: 3px; }
    .cg-net-list { display: flex; flex-direction: column; gap: 4px; }
    .cg-net-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 4px 6px; border-radius: 7px; background: var(--cg-ctrl); font-size: 11.5px; }
    .cg-net-k { color: var(--cg-dim); font-weight: 500; flex: none; }
    .cg-net-v { color: var(--cg-fg); font-weight: 600; text-align: right; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
    .cg-net-note { font-size: 10.5px; font-weight: 500; color: var(--cg-dim); line-height: 1.45; white-space: normal; padding: 2px 4px; }
    .cg-history-status { font-size: 11px; color: var(--cg-dim); white-space: normal; }
    .cg-history-status:empty { display: none; }
    .cg-reader-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .cg-reader-actions { display: inline-flex; align-items: center; gap: 4px; flex: none; }
    .cg-reader-act { padding: 4px 7px; flex: none; line-height: 1.2; }
    .cg-reader-act.on { background: var(--cg-accent); color: #fff; border-color: transparent; }
    .cg-reader-body { margin: 0; padding: 8px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font: 400 13px/1.6 system-ui, sans-serif; user-select: text; }
    .cg-reader-code { margin: 8px 0; padding: 8px 10px; border-radius: 8px; background: var(--cg-ctrl); border: 1px solid var(--cg-border); overflow-x: auto; white-space: pre; font: 400 12px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .cg-reader-code[data-lang]::before { content: attr(data-lang); display: block; margin-bottom: 4px; font: 600 10px/1 system-ui, sans-serif; color: var(--cg-dim); text-transform: uppercase; }
    .cg-toc-bar { display: flex; align-items: center; gap: 6px; }
    .cg-toc-bar .cg-toc-q { flex: 1; min-width: 0; }
    .cg-toc-scope { flex: none; }
    .cg-toc-scope button { padding: 5px 7px; font-size: 11px; }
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
      z-index: 3;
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

    function collectHard(nodes) {
        const out = [];
        for (const n of nodes) {
            if (!n || typeof n !== 'object') continue;
            const e = hardEntry(n);
            if (e) out.push(e);
            else if (n.nodeType === 11 && entries.length) {
                for (const entry of entries) {
                    if (entry.anchor && n.contains(entry.node)) out.push(entry);
                }
            }
        }
        return out;
    }

    function ensureGuard() {
        if (guardOn) return;
        guardOn = true;
        const P = PAGE.Node.prototype;

        P.removeChild = function (child) {
            if (!hardCount) return native.removeChild.call(this, child);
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
            if (!hardCount) return native.insertBefore.call(this, node, ref);
            const hardNodes = collectHard([node]);
            const er = hardEntry(ref);
            if (er && ref.parentNode !== this && er.anchor.parentNode === this) {
                if (node === ref) return node;
                ref = er.anchor;
            }
            const result = native.insertBefore.call(this, node, ref);
            for (const h of hardNodes) if (h.node.parentNode) releaseHard(h);
            return result;
        };

        P.appendChild = function (node) {
            if (!hardCount) return native.appendChild.call(this, node);
            const hardNodes = collectHard([node]);
            const result = native.appendChild.call(this, node);
            for (const h of hardNodes) if (h.node.parentNode) releaseHard(h);
            return result;
        };

        P.replaceChild = function (node, old) {
            if (!hardCount) return native.replaceChild.call(this, node, old);
            const hardNodes = collectHard([node]);
            const eo = hardEntry(old);
            if (eo && old.parentNode !== this && eo.anchor.parentNode === this) {
                if (node === old) return old;
                const anchor = eo.anchor;
                native.replaceChild.call(this, node, anchor);
                for (const h of hardNodes) if (h.node.parentNode) releaseHard(h);
                unmark(eo);
                forget(eo);
                scheduleArchive(50);
                return old;
            }
            const result = native.replaceChild.call(this, node, old);
            for (const h of hardNodes) if (h.node.parentNode) releaseHard(h);
            if (eo && !hardNodes.includes(eo)) releaseHard(eo);
            return result;
        };

        for (const method of ['before', 'after', 'replaceWith', 'remove']) {
            const original = PAGE.Element.prototype[method];
            const onAnchor = PAGE.CharacterData.prototype[method];
            PAGE.Element.prototype[method] = function (...nodes) {
                if (!hardCount) return original.apply(this, nodes);
                const hardNodes = collectHard(nodes);
                const e = hardEntry(this);
                if (!e || !e.anchor.parentNode) {
                    const result = original.apply(this, nodes);
                    for (const h of hardNodes) if (h.node.parentNode) releaseHard(h);
                    return result;
                }
                if (this.parentNode) {
                    const result = original.apply(this, nodes);
                    releaseHard(e);
                    for (const h of hardNodes) if (h !== e && h.node.parentNode) releaseHard(h);
                    return result;
                }
                if (nodes.length === 1 && nodes[0] === this && method !== 'remove') return;
                const result = onAnchor.apply(e.anchor, nodes);
                if (method === 'remove' || method === 'replaceWith' || this.parentNode) releaseHard(e);
                else scheduleArchive(50);
                for (const h of hardNodes) if (h !== e && h.node.parentNode) releaseHard(h);
                return result;
            };
        }

        for (const method of ['append', 'prepend', 'replaceChildren']) {
            const original = PAGE.Element.prototype[method];
            if (typeof original !== 'function') continue;
            PAGE.Element.prototype[method] = function (...nodes) {
                if (!hardCount) return original.apply(this, nodes);
                const hardNodes = collectHard(nodes);
                const replaced = method === 'replaceChildren'
                    ? entries.filter(e => e.anchor?.parentNode === this && !hardNodes.includes(e))
                    : [];
                const result = original.apply(this, nodes);
                for (const h of hardNodes) if (h.node.parentNode) releaseHard(h);
                for (const r of replaced) if (!r.anchor?.isConnected) releaseHard(r);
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
            hardCount++;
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
        bumpDom();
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
        if (e.anchor) {
            e.anchor = null;
            hardCount = Math.max(0, hardCount - 1);
        }
        barsDirty = true;
        bumpDom();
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
        let pruned = false;
        entries = entries.filter(e => {
            if (e.anchor && e.node.parentNode) {
                if (e.anchor.parentNode) native.removeChild.call(e.anchor.parentNode, e.anchor);
                unmark(e);
                byNode.delete(e.node);
                e.anchor = null;
                hardCount = Math.max(0, hardCount - 1);
                barsDirty = true;
                pruned = true;
                return false;
            }
            if (refOf(e).isConnected) return true;
            unmark(e);
            byNode.delete(e.node);
            if (e.anchor) {
                e.anchor = null;
                hardCount = Math.max(0, hardCount - 1);
            }
            barsDirty = true;
            pruned = true;
            return false;
        });
        if (pruned) bumpDom();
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

    function refill() {
        if (!enabled) return;
        pruneDead();
        if (!entries.length) return;
        entries.sort((a, b) => byDocOrder(refOf(a), refOf(b)));
        const available = entries.filter(e => !isSiteHidden(refOf(e)));
        const visible = getVisible();
        const sc = getScrollEl(visible);
        const fromEnd = sc.scrollHeight - sc.scrollTop;
        let restored = 0;
        if (cfg.LIMIT_BY === 'count') {
            let n = visible.reduce((sum, node) => sum + unitSize(node), 0);
            while (available.length && n < cfg.KEEP_OPEN) {
                const e = available.pop();
                n += unitSize(e.node);
                restoreEntry(e, false);
                restored++;
            }
        } else {
            let sum = visible.reduce((s, n) => s + (isKept(n) ? 0 : nodeCount(n)), 0);
            while (available.length && sum + available[available.length - 1].nodes <= cfg.NODE_BUDGET) {
                const e = available.pop();
                sum += e.nodes;
                restoreEntry(e, false);
                restored++;
            }
        }
        if (restored) sc.scrollTop = sc.scrollHeight - fromEnd;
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
        el.title = `👤 ${L.you}: ${users} | 🤖 ${SITE.botName}: ${messages - users}`;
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
        const live = run.filter(e => byNode.get(e.node) === e);
        if (!live.length) return;
        const sc = getScrollEl();
        const top0 = barEl.getBoundingClientRect().top;
        const k = Math.min(count, live.length);
        const target = live.slice(live.length - k);

        for (const e of target) restoreEntry(e, true);

        const visible = getVisible();
        renderBars(visible);
        decorate(visible);

        const keep = (k < live.length && bars.find(b => b.run[0] === live[0])?.el) || target[0]?.node;
        if (keep?.isConnected) {
            const d = keep.getBoundingClientRect().top - top0;
            if (Math.abs(d) > 1) sc.scrollTop += d;
        }
        updateStats(visible);
    }

    const STAR_LRU_KEY = 'gostars:_lru';
    const STAR_MAX_CHATS = 200;
    const starKey = () => STAR_PREFIX + lastPath;
    let idCache = new WeakMap();
    let pinnedIds = new WeakMap();

    function loadStars() {
        try {
            const saved = JSON.parse(localStorage.getItem(starKey()) || '[]');
            return new Set(Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []);
        } catch { return new Set(); }
    }

    function touchStarLru(key, active) {
        try {
            const raw = JSON.parse(localStorage.getItem(STAR_LRU_KEY) || '[]');
            const lru = Array.isArray(raw) ? raw.filter(k => typeof k === 'string' && k !== key) : [];
            if (active) lru.push(key);
            while (lru.length > STAR_MAX_CHATS) {
                const oldest = lru.shift();
                if (oldest && oldest !== key) localStorage.removeItem(oldest);
            }
            if (lru.length) localStorage.setItem(STAR_LRU_KEY, JSON.stringify(lru));
            else localStorage.removeItem(STAR_LRU_KEY);
        } catch { }
    }

    function saveStars() {
        const key = starKey();
        if (!stars.size) {
            try { localStorage.removeItem(key); } catch { }
            touchStarLru(key, false);
            return;
        }
        const payload = JSON.stringify([...stars]);
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                localStorage.setItem(key, payload);
                touchStarLru(key, true);
                return;
            } catch {
                try {
                    const raw = JSON.parse(localStorage.getItem(STAR_LRU_KEY) || '[]');
                    const lru = Array.isArray(raw) ? raw : [];
                    const drop = Math.max(1, Math.ceil(lru.length / 4));
                    for (let i = 0; i < drop && lru.length; i++) {
                        const oldest = lru.shift();
                        if (oldest && oldest !== key) localStorage.removeItem(oldest);
                    }
                    localStorage.setItem(STAR_LRU_KEY, JSON.stringify(lru));
                } catch { break; }
            }
        }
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
        if (dirty) {
            bumpDom();
            saveStars();
        }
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
        bumpDom();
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

    function clearCodeUi(root) {
        qsa('.cg-code-control, .cg-code-btn', root).forEach(b => b.remove());
        qsa('pre[data-cg-code]', root).forEach(p => p.removeAttribute('data-cg-code'));
        qsa('[data-cg-code-host]', root).forEach(el => el.removeAttribute('data-cg-code-host'));
    }

    function processCode(visible) {
        if (!enabled || !cfg.CODE_COLLAPSE) return;
        const cut = recentStart(visible);
        for (const node of visible.slice(Math.max(0, cut))) clearCodeUi(node);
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
                        if (!pre.parentElement?.querySelector(':scope > .cg-code-control')) pre.parentElement?.removeAttribute('data-cg-code-host');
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
    const thinkPrevHidden = new WeakMap();

    function setThinkState(el, collapsed) {
        el.setAttribute('data-cg-think', collapsed ? 'c' : 'o');
        if (UNTIL_FOUND) {
            if (collapsed) {
                if (!thinkPrevHidden.has(el)) thinkPrevHidden.set(el, el.getAttribute('hidden'));
                el.setAttribute('hidden', 'until-found');
            } else if (thinkPrevHidden.has(el)) {
                const prev = thinkPrevHidden.get(el);
                thinkPrevHidden.delete(el);
                if (prev == null) el.removeAttribute('hidden');
                else el.setAttribute('hidden', prev);
            } else if (el.getAttribute('hidden') === 'until-found') {
                el.removeAttribute('hidden');
            }
        }
        const b = thinkBtns.get(el);
        if (b) b.textContent = collapsed ? L.thinkShow : L.thinkHide;
    }

    function clearThinkUi(root) {
        qsa('.cg-think-btn', root).forEach(b => b.remove());
        qsa('[data-cg-think]', root).forEach(el => {
            if (thinkPrevHidden.has(el)) {
                const prev = thinkPrevHidden.get(el);
                thinkPrevHidden.delete(el);
                if (prev == null) el.removeAttribute('hidden');
                else el.setAttribute('hidden', prev);
            } else if (el.getAttribute('hidden') === 'until-found') {
                el.removeAttribute('hidden');
            }
            el.removeAttribute('data-cg-think');
        });
    }

    function processThink(visible) {
        if (!enabled || !cfg.THINK_COLLAPSE || !SITE.thinkSel) return;
        const cut = recentStart(visible);
        for (const node of visible.slice(Math.max(0, cut))) clearThinkUi(node);
        for (let i = 0; i < cut; i++) {
            for (const el of topLevelOnly(qsa(SITE.thinkSel, visible[i]))) {
                if (!el.hasAttribute('data-cg-think')) setThinkState(el, true);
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
                setThinkState(el, el.getAttribute('data-cg-think') !== 'c');
            });
            thinkBtns.set(el, b);
        }
        b.textContent = el.getAttribute('data-cg-think') === 'c' ? L.thinkShow : L.thinkHide;
        native.insertBefore.call(el.parentNode, b, el);
    }

    let wideState = new WeakMap();

    function checkWide(el) {
        if (el.hasAttribute('data-cg-wide') || isOwnUi(el)) return;
        const sig = (el.getAttribute('class') || '') + '|' + (el.getAttribute('style') || '');
        if (wideState.get(el) === sig) return;
        wideState.set(el, sig);
        let mw = '';
        try { mw = getComputedStyle(el).maxWidth; } catch { }
        const v = parseFloat(mw);
        if (mw.endsWith('px') && v >= 400 && v < 1400) {
            el.setAttribute('data-cg-wide', '');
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
        if (paused) {
            if (total > pausedTotal) { paused = false; syncUI(); }
            else if (total < pausedTotal) pausedTotal = total;
        }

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
        archiveNeeded = false;
        updateStats(visible);
    }

    function scheduleArchive(delay = 400) {
        if (!enabled || document.hidden) return;
        archiveNeeded = true;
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
        if (!list.length) return;
        let domChanged = false;
        let historyChanged = false;
        const composer = resolveComposer();
        for (const m of list) {
            const target = m.target.nodeType === 1 ? m.target : m.target.parentElement;
            if (target?.closest('.cg-bar, .cg-code-control, .cg-code-btn, .cg-think-btn')) continue;
            if (m.type === 'attributes') {
                const attr = m.attributeName;
                if (attr === 'hidden' && target.getAttribute('hidden') === 'until-found' &&
                    (target.getAttribute('data-cg-arc') === 'f' || target.getAttribute('data-cg-think') === 'c')) continue;
                barsDirty = true;
            } else if (m.type !== 'characterData' && [...m.addedNodes, ...m.removedNodes].every(isOwnNode)) continue;
            const unit = unitFrom(target);
            if (unit) idCache.delete(unit);
            const pre = target?.closest('pre');
            if (pre) dirtyCode.add(pre);
            domChanged = true;
            const inComposer = composer && target && (target === composer || composer.contains(target));
            const inChrome = target?.closest('button, svg, [role="tooltip"], [role="menu"]');
            if (!inComposer && !inChrome) {
                if (m.type !== 'attributes' || unit || target?.querySelector?.('[data-message-author-role], .ds-message, [data-testid="user-message"], user-query, model-response')) {
                    historyChanged = true;
                }
            }
        }
        if (domChanged) {
            bumpDom();
            if (historyChanged && fullHistory) { fullHistory.dirty = true; fullHistory.version++; }
            scheduleArchive();
        }
    }

    function connectMO() {
        const root = SITE.root();
        if (mo && moRoot === root && root?.isConnected) return false;
        mo?.disconnect();
        moRoot = root;
        if (!root) return false;
        mo = new MutationObserver(onMutations);
        mo.observe(root, { childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden'], subtree: true });
        return true;
    }

    const flashTimers = new WeakMap();

    function flash(n) {
        n.setAttribute('data-cg-flash', '');
        clearTimeout(flashTimers.get(n));
        flashTimers.set(n, setTimeout(() => {
            n.removeAttribute('data-cg-flash');
            flashTimers.delete(n);
        }, 1400));
    }

    let navNode = null;
    let navScroll = 0;
    let navSeq = 0;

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
        flash(node);
        node.scrollIntoView?.({ block: 'start', behavior: 'auto' });
        navNode = node;
        navScroll = getScrollEl().scrollTop;
    }

    function renderReaderBody(container, text) {
        container.textContent = '';
        const re = /^(`{3,})([^\n]*)\n(?:([\s\S]*?)\n)?\1[ \t]*(?=\n|$)/gm;
        let last = 0;
        let match;
        while ((match = re.exec(text))) {
            if (match.index > last) container.append(document.createTextNode(text.slice(last, match.index)));
            const lang = match[2].trim();
            container.append(h('pre', { class: 'cg-reader-code', ...(lang ? { 'data-lang': lang } : {}) }, h('code', { text: match[3] || '' })));
            last = re.lastIndex;
        }
        if (last === 0) container.textContent = text;
        else if (last < text.length) container.append(document.createTextNode(text.slice(last)));
    }

    function toggleDialogStar(message) {
        if (!message) return;
        if (message.node?.isConnected) {
            toggleStar(message.node);
            return;
        }
        const keys = [message.id, message.starHashKey].filter(Boolean);
        if (keys.some(k => stars.has(k))) {
            for (const k of keys) stars.delete(k);
        } else {
            stars.add(message.id);
        }
        bumpDom();
        saveStars();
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
        closeNet();
        readerId = message.id;
        const items = dialogMessages();
        const index = items.findIndex(m => m.id === message.id);
        ui.readerTitle.textContent = `${index + 1} / ${items.length} - ${message.role === 'user' ? L.you : SITE.botName}`;
        renderReaderBody(ui.readerBody, message.text);
        const starred = !!message.starred;
        ui.readerPin.classList.toggle('on', starred);
        ui.readerPin.setAttribute('aria-pressed', String(starred));
        ui.readerPin.title = starred ? L.starOn : L.starOff;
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
        const seq = ++navSeq;
        const path = location.pathname;
        if (SITE.historyId()) {
            try { await ensureHistory(); }
            catch (error) { if (error.name === 'AbortError' || seq !== navSeq || path !== location.pathname) return; toast(L.historyFail); }
            if (seq !== navSeq || path !== location.pathname) return;
        }
        const visible = getVisible();
        renderBars(visible);
        const items = dialogMessages().filter(m => m.role === 'user');
        if (!items.length) return;

        const sc = getScrollEl(visible);
        const current = Math.abs(sc.scrollTop - navScroll) <= 2 ? items.findIndex(u => u.id === navHistoryId || (u.node && u.node === navNode)) : -1;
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
        resetHistory();
        closeReader();
        closeNet();
        updateHistoryUI();
        lastPath = location.pathname;

        restoreAll(false);
        entries = [];
        hardCount = 0;
        clearBars();
        paused = false;
        qsa('[data-cg-pin]').forEach(n => n.removeAttribute('data-cg-pin'));
        dsContainer = null;
        gptContainer = null;
        scrollEl = null;
        navNode = null;
        wideState = new WeakMap();
        archiveNeeded = true;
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
        const hist = PAGE.history;
        for (const m of ['pushState', 'replaceState']) {
            const orig = hist[m];
            if (typeof orig !== 'function') continue;
            hist[m] = function (...args) {
                applyStars(getVisible());
                const r = orig.apply(this, args);
                setTimeout(onRouteMaybeChanged, 0);
                return r;
            };
        }
        PAGE.addEventListener('popstate', () => {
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
            const rows = Array.from(el.querySelectorAll('tr')).filter(tr => tr.closest('table') === el).map(tr =>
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
                    const safeHref = href.replace(/\(/g, '%28').replace(/\)/g, '%29');
                    return `[${t}](${safeHref})`;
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
            .replace(/\u0002(\d+)\u0002/g, (m, i) => codes[+i] ?? m);
    }

    function buildMarkdown() {
        const out = [
            `# ${document.title || SITE.botName}`,
            '',
            `> ${SITE.botName} | ${new Date().toLocaleString(LANG)} | ${location.href}`,
            '',
        ];
        for (const message of dialogMessages()) {
            const body = message.el ? partMarkdown(message, message.role === 'user') : message.text;
            if (!body) continue;
            const star = message.starred ? ' 📌' : '';
            const who = message.role === 'user' ? `👤 ${L.you}` : `🤖 ${SITE.botName}`;
            out.push('---', '', `### ${who}${star}`, '', body, '');
        }
        return out.join('\n');
    }

    const mdFileName = () =>
        `${(document.title || SITE.botName).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'chat'}.md`;

    function downloadText(name, text, type = 'text/markdown;charset=utf-8') {
        const url = URL.createObjectURL(new Blob([text], { type }));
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
    let tocScope = 'questions';
    let tocItems = [];
    let tocShown = [];
    let tocSel = -1;

    function placePopovers() {
        if (!ui) return;
        const r = ui.pill.getBoundingClientRect();
        const pad = 8;
        const gap = 10;
        const popW = Math.min(380, Math.max(220, innerWidth - pad * 2));
        const maxH = Math.min(540, Math.max(160, innerHeight - pad * 2));
        const alignLeft = r.right < Math.min(popW + pad + 4, innerWidth - pad);
        ui.root.classList.toggle('below', r.top < Math.min(360, innerHeight * 0.45));
        ui.root.classList.toggle('align-left', alignLeft);

        let left, top = null, bottom = null, availH = maxH;
        const spaceLeft = r.left - gap - pad;
        const spaceRight = innerWidth - r.right - gap - pad;
        const spaceAbove = r.top - gap - pad;
        const spaceBelow = innerHeight - r.bottom - gap - pad;

        if (cfg.PANEL_OPEN && spaceLeft >= popW) {
            left = r.left - gap - popW;
            bottom = clamp(innerHeight - r.bottom, pad, Math.max(pad, innerHeight - pad - 120));
            availH = Math.min(maxH, innerHeight - bottom - pad);
        } else if (cfg.PANEL_OPEN && spaceRight >= popW) {
            left = r.right + gap;
            bottom = clamp(innerHeight - r.bottom, pad, Math.max(pad, innerHeight - pad - 120));
            availH = Math.min(maxH, innerHeight - bottom - pad);
        } else if (spaceAbove >= 220 || spaceAbove >= spaceBelow) {
            left = clamp(alignLeft ? r.left : r.right - popW, pad, Math.max(pad, innerWidth - popW - pad));
            if (spaceAbove >= 200) {
                bottom = innerHeight - r.top + gap;
                availH = Math.min(maxH, spaceAbove);
            } else {
                top = pad;
                availH = maxH;
            }
        } else {
            left = clamp(alignLeft ? r.left : r.right - popW, pad, Math.max(pad, innerWidth - popW - pad));
            if (spaceBelow >= 200) {
                top = r.bottom + gap;
                availH = Math.min(maxH, spaceBelow);
            } else {
                top = pad;
                availH = maxH;
            }
        }

        for (const el of ui.popovers) {
            el.style.width = popW + 'px';
            el.style.left = Math.round(left) + 'px';
            el.style.right = 'auto';
            el.style.top = top != null ? Math.round(top) + 'px' : 'auto';
            el.style.bottom = bottom != null ? Math.round(bottom) + 'px' : 'auto';
            el.style.maxHeight = Math.max(140, Math.floor(availH)) + 'px';
        }
    }

    function tocSnippet(full, q, limit = 140) {
        if (!full) return '…';
        if (!q) return full.slice(0, limit);
        const idx = full.toLowerCase().indexOf(q);
        if (idx < 0 || idx + q.length <= limit - 10) return full.slice(0, limit);
        const start = Math.max(0, idx - 32);
        return (start > 0 ? '…' : '') + full.slice(start, start + limit);
    }

    function buildToc() {
        tocItems = [];
        let q = 0;
        const all = tocScope === 'all';
        for (const message of dialogMessages()) {
            const user = message.role === 'user';
            const starred = message.starred;
            if (user) q++;
            if (!all && !user && !starred) continue;
            const full = message.text.replace(/\s+/g, ' ').trim();
            const preview = full.slice(0, 140) || '…';
            tocItems.push({ message, n: user ? q : 0, full, preview, lower: full.toLowerCase(), hidden: !!message.e, remote: !message.node, starred });
        }
    }

    function renderToc() {
        const q = ui.tocQ.value.trim().toLowerCase();
        ui.tocQ.placeholder = tocScope === 'all' ? L.tocSearchAll : L.tocSearch;
        ui.root.querySelectorAll('[data-act="toc-scope"]').forEach(b => b.classList.toggle('on', b.dataset.scope === tocScope));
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
            const label = q ? tocSnippet(it.full, q) : it.preview;
            const row = h('div', { class: 'cg-toc-item' + (it.hidden ? ' hid' : ''), 'data-i': String(i) },
                h('span', { class: 'cg-toc-n', text: it.n ? String(it.n) : '🤖' }),
                h('span', { class: 'cg-toc-t', text: (it.starred ? '📌 ' : '') + label, title: label }));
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
        closeNet();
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

    const RESTRICTED_LOCS = new Set(['RU', 'BY', 'CN', 'HK', 'IR', 'KP', 'SY', 'CU']);
    const TZ_HINTS = {
        'Europe/Moscow': 'RU', 'Europe/Samara': 'RU', 'Europe/Kaliningrad': 'RU', 'Europe/Volgograd': 'RU',
        'Europe/Saratov': 'RU', 'Europe/Kirov': 'RU', 'Europe/Astrakhan': 'RU', 'Europe/Ulyanovsk': 'RU',
        'Asia/Yekaterinburg': 'RU', 'Asia/Omsk': 'RU', 'Asia/Novosibirsk': 'RU', 'Asia/Barnaul': 'RU',
        'Asia/Tomsk': 'RU', 'Asia/Novokuznetsk': 'RU', 'Asia/Krasnoyarsk': 'RU', 'Asia/Irkutsk': 'RU',
        'Asia/Chita': 'RU', 'Asia/Yakutsk': 'RU', 'Asia/Vladivostok': 'RU', 'Asia/Magadan': 'RU',
        'Asia/Sakhalin': 'RU', 'Asia/Kamchatka': 'RU', 'Asia/Anadyr': 'RU',
        'Europe/Minsk': 'BY', 'Asia/Shanghai': 'CN', 'Asia/Chongqing': 'CN', 'Asia/Hong_Kong': 'HK',
        'Asia/Tehran': 'IR', 'Asia/Pyongyang': 'KP', 'Asia/Damascus': 'SY', 'America/Havana': 'CU',
        'Europe/Amsterdam': 'NL', 'Europe/Berlin': 'DE', 'Europe/London': 'GB', 'Europe/Paris': 'FR',
        'Europe/Warsaw': 'PL', 'Europe/Kyiv': 'UA', 'Europe/Kiev': 'UA', 'Europe/Istanbul': 'TR',
        'Europe/Helsinki': 'FI', 'Europe/Stockholm': 'SE', 'Europe/Zurich': 'CH', 'Europe/Madrid': 'ES',
        'Europe/Rome': 'IT', 'Europe/Prague': 'CZ', 'Europe/Vienna': 'AT', 'Europe/Dublin': 'IE',
        'Asia/Almaty': 'KZ', 'Asia/Qyzylorda': 'KZ', 'Asia/Dubai': 'AE', 'Asia/Singapore': 'SG',
        'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Kolkata': 'IN',
        'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
        'America/Phoenix': 'US', 'America/Toronto': 'CA', 'America/Vancouver': 'CA',
    };

    const isPrivateIp = ip => /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|::1$|f[cd]|fe80:)/i.test(ip);
    const isIpv6 = ip => typeof ip === 'string' && ip.includes(':');
    const fmtOffset = min => {
        const sign = min <= 0 ? '+' : '-';
        const a = Math.abs(min);
        const hh = Math.floor(a / 60);
        const mm = a % 60;
        return `UTC${sign}${hh}${mm ? ':' + String(mm).padStart(2, '0') : ''}`;
    };

    let netOpen = false;
    let netController = null;
    let netReport = null;

    async function probeTrace(signal) {
        const t0 = performance.now();
        try {
            const res = await pageFetch('/cdn-cgi/trace', {
                cache: 'no-store', credentials: 'same-origin', redirect: 'error',
                signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
            });
            const ms = Math.round(performance.now() - t0);
            if (!res.ok) return { ok: false, status: res.status, ms };
            const kv = {};
            for (const line of (await res.text()).split('\n')) {
                const i = line.indexOf('=');
                if (i > 0) kv[line.slice(0, i).trim()] = line.slice(i + 1).trim();
            }
            if (!kv.ip && !kv.loc) return { ok: false, status: res.status, ms };
            return { ok: true, status: res.status, ms, ...kv };
        } catch (error) {
            if (error?.name === 'AbortError' && signal.aborted) throw error;
            return { ok: false, error: String(error?.name || 'Error'), ms: Math.round(performance.now() - t0) };
        }
    }

    async function probeSite(signal) {
        const t0 = performance.now();
        try {
            const res = await pageFetch('/', {
                method: 'HEAD', cache: 'no-store', credentials: 'same-origin', redirect: 'manual',
                signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
            });
            return {
                ok: res.ok || res.status === 405 || res.type === 'opaqueredirect',
                status: res.status,
                ms: Math.round(performance.now() - t0),
                cfMitigated: res.headers.get('cf-mitigated') || '',
                cfRay: res.headers.get('cf-ray') || '',
            };
        } catch (error) {
            if (error?.name === 'AbortError' && signal.aborted) throw error;
            return { ok: false, error: String(error?.name || 'Error'), ms: Math.round(performance.now() - t0) };
        }
    }

    function probeWebRTC(signal) {
        if (typeof RTCPeerConnection !== 'function') return Promise.resolve({ state: 'unavailable', publicIps: [], localIps: [], mdns: false });
        return new Promise(resolve => {
            const publicIps = new Set();
            const localIps = new Set();
            let mdns = false;
            let pc = null;
            let done = false;
            let timer = 0;
            const finish = (state = 'ok') => {
                if (done) return;
                done = true;
                clearTimeout(timer);
                signal?.removeEventListener('abort', onAbort);
                try { pc?.close(); } catch { }
                resolve({ state, publicIps: [...publicIps], localIps: [...localIps], mdns });
            };
            const onAbort = () => finish('aborted');
            signal?.addEventListener('abort', onAbort, { once: true });
            timer = setTimeout(() => finish('ok'), 1500);
            try {
                pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
                pc.createDataChannel('echeck');
                pc.onicecandidate = ev => {
                    const cand = ev.candidate?.candidate || '';
                    if (!cand) { finish('ok'); return; }
                    const parts = cand.split(/\s+/);
                    const addr = parts[4] || '';
                    const typIdx = parts.indexOf('typ');
                    const typ = typIdx >= 0 ? parts[typIdx + 1] : '';
                    if (!addr) return;
                    if (addr.endsWith('.local')) mdns = true;
                    else if (typ === 'srflx' || (!isPrivateIp(addr) && /^[\da-f:.]+$/i.test(addr))) publicIps.add(addr);
                    else localIps.add(addr);
                };
                pc.onicegatheringstatechange = () => { if (pc?.iceGatheringState === 'complete') finish('ok'); };
                pc.createOffer().then(o => pc.setLocalDescription(o)).catch(() => finish('unavailable'));
            } catch {
                finish('unavailable');
            }
        });
    }

    function gmRequest(gmXhr, url, signal) {
        const t0 = performance.now();
        return new Promise(resolve => {
            let done = false;
            let req = null;
            const finish = res => {
                if (done) return;
                done = true;
                signal?.removeEventListener('abort', onAbort);
                resolve({ ...res, ms: Math.round(performance.now() - t0) });
            };
            const onAbort = () => {
                try { req?.abort?.(); } catch { }
                finish({ ok: false, state: 'aborted', error: 'Aborted' });
            };
            signal?.addEventListener('abort', onAbort, { once: true });
            try {
                req = gmXhr({
                    method: 'GET',
                    url,
                    timeout: 6000,
                    onload: r => {
                        try {
                            const j = JSON.parse(r.responseText || '{}');
                            if (j?.dns?.ip || j?.dns?.geo) finish({ ok: true, dns: j.dns || null, edns: j.edns || null });
                            else finish({ ok: false, status: r.status, error: `HTTP ${r.status || 0}` });
                        } catch { finish({ ok: false, status: r.status, error: `HTTP ${r.status || 0}` }); }
                    },
                    onerror: () => finish({ ok: false, error: 'NetworkError' }),
                    ontimeout: () => finish({ ok: false, error: 'Timeout' }),
                });
            } catch (err) {
                finish({ ok: false, error: String(err?.message || err?.name || 'GM_xhr error') });
            }
        });
    }

    async function probeDns(signal) {
        const gmXhr = typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest
            : (typeof GM !== 'undefined' && typeof GM?.xmlHttpRequest === 'function') ? GM.xmlHttpRequest.bind(GM)
            : typeof PAGE.GM_xmlhttpRequest === 'function' ? PAGE.GM_xmlhttpRequest : null;
        if (!gmXhr) return { ok: false, state: 'unavailable' };
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        const rand = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
        let res = await gmRequest(gmXhr, `http://${rand}.edns.ip-api.com/json`, signal);
        if (!res.ok && res.state !== 'aborted') {
            const fallback = await gmRequest(gmXhr, 'http://edns.ip-api.com/json', signal);
            if (fallback.ok) res = fallback;
        }
        return res;
    }

    function analyzeNet(data) {
        const { trace, site, webrtc, dns, tz, offsetMin, langs, locale, navProto, conn, online } = data;
        const reasons = [];
        let level = 'ok';
        const bump = next => { if (next === 'bad' || (next === 'warn' && level === 'ok')) level = next; };

        const restricted = new Set(RESTRICTED_LOCS);
        if (SITE === ADAPTERS.deepseek) { restricted.delete('CN'); restricted.delete('HK'); }

        if (!online) { bump('bad'); reasons.push(L.netReasonOffline); }
        if (site.status && ([403, 451, 429].includes(site.status) || site.cfMitigated)) {
            bump('bad');
            reasons.push(L.netReasonStatus(site.status, site.cfMitigated));
        } else if (!site.ok && site.error) {
            bump('bad');
            reasons.push(L.netReasonNetErr(site.error, site.ms));
        }

        const loc = trace.ok ? (trace.loc || '').toUpperCase() : '';
        const ip = trace.ok ? (trace.ip || '') : '';
        if (loc === 'T1') { bump('bad'); reasons.push(L.netReasonTor); }
        else if (loc && restricted.has(loc)) { bump('bad'); reasons.push(L.netReasonRestricted(loc)); }

        if (ip && isIpv6(ip)) { bump('warn'); reasons.push(L.netReasonIpv6); }
        if (trace.ok && trace.warp && trace.warp !== 'off') { bump('warn'); reasons.push(L.netReasonWarp(trace.warp)); }
        if (!trace.ok && !trace.error) { bump('warn'); reasons.push(L.netReasonNoTrace); }

        const dnsGeo = dns?.ok ? (dns.dns?.geo || '') : '';
        const dnsIp = dns?.ok ? (dns.dns?.ip || '') : '';
        const ednsIp = dns?.ok ? (dns.edns?.ip || '') : '';
        const ednsGeo = dns?.ok ? (dns.edns?.geo || '') : '';
        const restrictedDnsRe = SITE === ADAPTERS.deepseek
            ? /\b(Russia|Belarus|Iran|North Korea|Syria|Cuba)\b/i
            : /\b(Russia|Belarus|China|Hong Kong|Iran|North Korea|Syria|Cuba)\b/i;
        let dnsDot = dns?.ok ? 'ok' : 'warn';
        if (dnsGeo && restrictedDnsRe.test(dnsGeo) && (!loc || !restricted.has(loc))) {
            bump('bad');
            dnsDot = 'bad';
            reasons.push(L.netReasonDnsLeak(dnsGeo, loc || '?'));
        }
        if (ednsIp && ip && ednsIp !== ip) {
            bump('warn');
            if (dnsDot === 'ok') dnsDot = 'warn';
            reasons.push(L.netReasonEdns(ednsIp, ednsGeo));
        }
        const dnsVal = dns?.ok
            ? `${dnsIp || '-'}${dnsGeo ? ` (${dnsGeo})` : ''}${ednsIp ? ` | EDNS ${ednsIp}` : ''}`
            : (dns?.error || (dns?.status ? `HTTP ${dns.status}` : L.netDnsUnavail));

        const leakIps = ip ? webrtc.publicIps.filter(addr => addr !== ip) : [];
        let webrtcText = L.netWebrtcUnavail;
        let webrtcDot = 'warn';
        if (webrtc.state === 'ok') {
            if (leakIps.length) {
                bump('bad');
                reasons.push(L.netReasonWebrtc(leakIps.join(', '), ip));
                webrtcText = L.netWebrtcLeak(leakIps);
                webrtcDot = 'bad';
            } else if (webrtc.publicIps.length && ip) {
                webrtcText = L.netWebrtcMatch(ip);
                webrtcDot = 'ok';
            } else if (webrtc.publicIps.length) {
                bump('warn');
                reasons.push(L.netReasonWebrtcPub(webrtc.publicIps));
                webrtcText = L.netWebrtcPub(webrtc.publicIps);
                webrtcDot = 'warn';
            } else {
                webrtcText = L.netWebrtcSafe;
                webrtcDot = 'ok';
            }
        }

        const tzHint = TZ_HINTS[tz] || '';
        const tzMismatch = !!(loc && tzHint && tzHint !== loc);
        if (tzMismatch) { bump('warn'); reasons.push(L.netReasonTz(tz, tzHint, loc)); }

        const primaryLang = (langs[0] || '').toLowerCase();
        const langCode = primaryLang.split('-')[0];
        const restrictedLangs = SITE === ADAPTERS.deepseek ? ['ru', 'be', 'fa'] : ['ru', 'be', 'zh', 'fa'];
        const langMismatch = !!(loc && !restricted.has(loc) && restrictedLangs.includes(langCode));
        if (langMismatch) { bump('warn'); reasons.push(L.netReasonLang(langs[0], loc)); }

        const siteVal = site.status
            ? `${location.hostname}, HTTP ${site.status}, ${site.ms} ms${site.cfMitigated ? ' (CF)' : ''}`
            : `${location.hostname}, ${site.error || 'ERR'}, ${site.ms} ms`;
        const siteDot = (site.status && ([403, 451, 429].includes(site.status) || site.cfMitigated)) || (!site.ok && site.error) ? 'bad' : site.ok ? 'ok' : 'warn';

        const ipVal = ip ? `${ip} (${isIpv6(ip) ? 'IPv6' : 'IPv4'})` : (trace.error ? `${trace.error} (${trace.ms} ms)` : L.netNoTrace);
        const ipDot = !ip ? (trace.error ? 'bad' : 'warn') : isIpv6(ip) ? 'warn' : 'ok';

        const regionVal = loc ? `${loc}${trace.colo ? ' / ' + trace.colo : ''}` : '-';
        const regionDot = !loc ? 'warn' : (loc === 'T1' || restricted.has(loc)) ? 'bad' : 'ok';

        const protoParts = [
            trace.ok && trace.warp ? `WARP:${trace.warp}` : '',
            trace.ok && trace.tls ? trace.tls : location.protocol.replace(':', '').toUpperCase(),
            (trace.ok && trace.http) || navProto || '',
        ].filter(Boolean);
        const protoDot = trace.ok && trace.warp && trace.warp !== 'off' ? 'warn' : 'ok';

        const tzVal = `${tz || 'unknown'} (${fmtOffset(offsetMin)})`;
        const langVal = [langs.slice(0, 3).join(', '), locale && !langs.includes(locale) ? `locale:${locale}` : ''].filter(Boolean).join(', ') || '-';
        const connVal = [online ? 'online' : 'offline', conn?.effectiveType, conn?.rtt != null ? `RTT ${conn.rtt} ms` : ''].filter(Boolean).join(', ');

        const rows = [
            { k: L.netSite, v: siteVal, dot: siteDot },
            { k: L.netIp, v: ipVal, dot: ipDot },
            { k: L.netRegion, v: regionVal, dot: regionDot },
            { k: L.netProto, v: protoParts.join(' / ') || '-', dot: protoDot },
            { k: L.netDns, v: dnsVal, dot: dnsDot },
            { k: L.netWebrtc, v: webrtcText, dot: webrtcDot },
            { k: L.netTz, v: tzVal, dot: tzMismatch ? 'warn' : 'ok' },
            { k: L.netLang, v: langVal, dot: langMismatch ? 'warn' : 'ok' },
            { k: L.netConn, v: connVal, dot: online ? 'ok' : 'bad' },
        ];

        const summary = level === 'bad' ? L.netBad : level === 'warn' ? L.netWarn : L.netOk;
        const textLines = [
            `G-Obstructore ${VERSION} | Echeck (${location.hostname})`,
            `Verdict: ${level.toUpperCase()} - ${summary}`,
            ...(reasons.length ? ['Reasons:', ...reasons.map(r => `- ${r}`)] : []),
            '',
            ...rows.map(r => `${r.k}: ${r.v}`),
        ];

        const jsonPayload = {
            component: 'Echeck',
            version: VERSION,
            timestamp: new Date().toISOString(),
            host: location.hostname,
            adapter: SITE.botName,
            verdict: { level, summary, reasons },
            site: { status: site.status ?? null, ok: !!site.ok, ms: site.ms, cfMitigated: site.cfMitigated || null, cfRay: site.cfRay || null, error: site.error || null },
            trace: trace.ok
                ? { ip, ipVersion: isIpv6(ip) ? 6 : 4, loc, colo: trace.colo || null, warp: trace.warp || null, tls: trace.tls || null, http: trace.http || null, gateway: trace.gateway || null, ms: trace.ms }
                : { available: false, status: trace.status ?? null, error: trace.error || null, ms: trace.ms },
            webrtc: { state: webrtc.state, publicIps: webrtc.publicIps, leakIps, localIps: webrtc.localIps, mdns: webrtc.mdns },
            dns: dns?.ok ? { ip: dnsIp || null, geo: dnsGeo || null, edns: dns.edns || null, ms: dns.ms } : { available: false, state: dns?.state || null, error: dns?.error || null },
            browser: {
                online,
                timezone: tz || null,
                timezoneOffsetMinutes: offsetMin,
                timezoneCountryHint: tzHint || null,
                timezoneMismatch: tzMismatch,
                languages: langs,
                locale: locale || null,
                languageMismatch: langMismatch,
                protocol: navProto || location.protocol,
                connection: conn ? { effectiveType: conn.effectiveType || null, rtt: conn.rtt ?? null, downlink: conn.downlink ?? null } : null,
                userAgent: navigator.userAgent,
            },
        };

        return { level, summary, reasons, rows, textReport: textLines.join('\n'), jsonReport: JSON.stringify(jsonPayload, null, 2) };
    }

    function renderNet(report) {
        if (!ui) return;
        const body = ui.netBody;
        body.textContent = '';
        if (!report) {
            body.append(h('div', { class: 'cg-toc-empty', text: L.netLoading }));
            if (ui.netJson) ui.netJson.disabled = true;
            return;
        }
        const verdict = h('div', { class: `cg-net-verdict ${report.level}` },
            h('div', {}, h('span', { class: `cg-dot ${report.level}` }), report.summary));
        if (report.reasons.length) {
            verdict.append(h('ul', { class: 'cg-net-reasons' }, ...report.reasons.map(r => h('li', { text: r }))));
        }
        const list = h('div', { class: 'cg-net-list' }, ...report.rows.map(r =>
            h('div', { class: 'cg-net-row' },
                h('span', { class: 'cg-net-k' }, h('span', { class: `cg-dot ${r.dot}` }), r.k),
                h('span', { class: 'cg-net-v', text: r.v }))
        ));
        body.append(verdict, list, h('div', { class: 'cg-net-note', text: L.netDnsTip }));
        if (ui.netJson) ui.netJson.disabled = false;
    }

    async function runNetDiag() {
        netController?.abort();
        const controller = new AbortController();
        netController = controller;
        netReport = null;
        renderNet(null);
        try {
            const [trace, site, webrtc, dns] = await Promise.all([
                probeTrace(controller.signal),
                probeSite(controller.signal),
                probeWebRTC(controller.signal),
                probeDns(controller.signal),
            ]);
            if (controller.signal.aborted || controller !== netController) return;
            const resolved = Intl.DateTimeFormat?.().resolvedOptions?.() || {};
            const navEntry = performance.getEntriesByType?.('navigation')?.[0];
            const c = navigator.connection;
            netReport = analyzeNet({
                trace,
                site,
                webrtc,
                dns,
                tz: resolved.timeZone || '',
                offsetMin: new Date().getTimezoneOffset(),
                langs: Array.isArray(navigator.languages) && navigator.languages.length ? [...navigator.languages] : [navigator.language].filter(Boolean),
                locale: resolved.locale || '',
                navProto: navEntry?.nextHopProtocol || '',
                conn: c ? { effectiveType: c.effectiveType, rtt: c.rtt, downlink: c.downlink } : null,
                online: navigator.onLine !== false,
            });
            renderNet(netReport);
        } catch (error) {
            if (error?.name !== 'AbortError' && controller === netController) {
                ui.netBody.textContent = L.historyFail;
            }
        }
    }

    function openNet() {
        if (!ui) return;
        closeToc();
        closeReader();
        netOpen = true;
        ui.root.classList.add('net');
        placePopovers();
        ui.netBody.focus({ preventScroll: true });
        runNetDiag();
    }

    function closeNet() {
        netOpen = false;
        netController?.abort();
        netController = null;
        ui?.root.classList.remove('net');
    }

    const toggleNet = () => (netOpen ? closeNet() : openNet());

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
    const SVG_GLOBE = () => h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
        h('path', { d: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z' }),
        h('path', { d: 'M2 12h20' }),
        h('path', { d: 'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z' }));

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
            h('div', { class: 'cg-toc cg-glass', role: 'dialog', 'aria-label': L.toc },
                h('div', { class: 'cg-history-status', 'data-ref': 'tocStatus', 'aria-live': 'polite' }),
                h('div', { class: 'cg-toc-bar' },
                    h('input', { type: 'text', class: 'cg-toc-q', placeholder: L.tocSearch, spellcheck: 'false', autocomplete: 'off' }),
                    h('div', { class: 'cg-seg cg-toc-scope' },
                        h('button', { type: 'button', 'data-act': 'toc-scope', 'data-scope': 'questions' }, L.tocQuestions),
                        h('button', { type: 'button', 'data-act': 'toc-scope', 'data-scope': 'all' }, L.tocAll))),
                h('div', { class: 'cg-toc-list' })),
            h('div', { class: 'cg-reader cg-glass', role: 'dialog', 'aria-label': L.historyMessage },
                h('div', { class: 'cg-reader-head' },
                    h('span', { 'data-ref': 'readerTitle' }),
                    h('div', { class: 'cg-reader-actions' },
                        h('button', { type: 'button', class: 'cg-btn cg-reader-act', 'data-act': 'reader-pin', 'data-ref': 'readerPin', 'aria-pressed': 'false' }, '📌'),
                        h('button', { type: 'button', class: 'cg-btn cg-reader-act', 'data-act': 'reader-copy', 'data-ref': 'readerCopy', title: L.readerCopy, 'aria-label': L.readerCopy }, '📋'),
                        h('button', { type: 'button', class: 'cg-btn cg-reader-act', 'data-act': 'reader-close', 'aria-label': L.historyClose }, '×'))),
                h('div', { class: 'cg-reader-body', tabindex: '0', 'data-ref': 'readerBody' }),
                h('div', { class: 'cg-row' },
                    h('button', { type: 'button', class: 'cg-btn', 'data-act': 'reader-prev', 'data-ref': 'readerPrev' }, L.historyPrev),
                    h('button', { type: 'button', class: 'cg-btn', 'data-act': 'reader-next', 'data-ref': 'readerNext' }, L.historyNext))),
            h('div', { class: 'cg-net cg-glass', role: 'dialog', 'aria-label': L.netTitle },
                h('div', { class: 'cg-reader-head' },
                    h('span', { class: 'cg-net-title' }, SVG_GLOBE(), h('span', { text: L.netTitle })),
                    h('div', { class: 'cg-reader-actions' },
                        h('button', { type: 'button', class: 'cg-btn cg-reader-act', 'data-act': 'net-refresh', title: L.netRefresh, 'aria-label': L.netRefresh }, '↻'),
                        h('button', { type: 'button', class: 'cg-btn cg-reader-act', 'data-act': 'net-copy', title: L.netCopy, 'aria-label': L.netCopy }, '📋'),
                        h('button', { type: 'button', class: 'cg-btn cg-reader-act', 'data-act': 'net-close', 'aria-label': L.netClose }, '×'))),
                h('div', { class: 'cg-net-body', tabindex: '0', 'data-ref': 'netBody' }),
                h('div', { class: 'cg-row' },
                    h('button', { type: 'button', class: 'cg-btn', 'data-act': 'net-json', 'data-ref': 'netJson', disabled: '' }, L.netJson))),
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
                            h('div', { class: 'cg-row', title: L.showStepTip },
                                h('span', { class: 'cg-dim' }, L.showStep),
                                h('div', { class: 'cg-stepper' },
                                    h('button', { type: 'button', 'data-act': 'step-dec', 'aria-label': '-' }, '−'),
                                    h('span', { class: 'cg-val', 'data-ref': 'showStepVal' }),
                                    h('button', { type: 'button', 'data-act': 'step-inc', 'aria-label': '+' }, '+'))),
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
                                    h('span', { 'data-ref': 'lags' }, '-'))),
                            h('div', { class: 'cg-row cg-paused' },
                                h('span', { class: 'cg-dim' }, '⏸ ' + L.paused),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'resume', style: 'flex:none' }, L.resume)),
                            h('div', { class: 'cg-row' },
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'showall' }, L.showAll),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'rehide' }, L.rehide))),
                        h('div', { class: 'cg-pane', 'data-pane': 'view' },
                            ...opts,
                            h('div', { class: 'cg-row', title: L.codeLinesTip },
                                h('span', { class: 'cg-dim' }, L.codeLinesLabel),
                                h('div', { class: 'cg-stepper' },
                                    h('button', { type: 'button', 'data-act': 'code-dec', 'aria-label': '-' }, '−'),
                                    h('span', { class: 'cg-val', 'data-ref': 'codeLinesVal' }),
                                    h('button', { type: 'button', 'data-act': 'code-inc', 'aria-label': '+' }, '+')))),
                        h('div', { class: 'cg-pane', 'data-pane': 'tools' },
                            h('div', { class: 'cg-history-status', 'data-ref': 'historyStatus', 'aria-live': 'polite' }),
                            h('button', { type: 'button', class: 'cg-btn', 'data-act': 'history-retry', 'data-ref': 'historyRetry', hidden: '' }, L.historyRetry),
                            h('button', { type: 'button', class: 'cg-btn', 'data-act': 'toc' }, L.toc),
                            h('div', { class: 'cg-row', title: L.mdTip },
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'mdsave' }, L.mdSave),
                                h('button', { type: 'button', class: 'cg-btn', 'data-act': 'mdcopy' }, L.mdCopy)),
                            h('div', { class: 'cg-sep' }),
                            h('div', { class: 'cg-row' },
                                h('div', { class: 'cg-dim' },
                                    L.settingsFor + ' ',
                                    h('b', {}, location.hostname)),
                                h('button', { type: 'button', class: 'cg-net-btn', 'data-act': 'net', title: L.netTip, 'aria-label': L.netTip }, SVG_GLOBE())),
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
            showStepVal: ref('showStepVal'),
            codeLinesVal: ref('codeLinesVal'),
            hidden: ref('hidden'),
            domHidden: ref('domHidden'),
            domTotal: ref('domTotal'),
            lags: ref('lags'),
            lagDot: ref('lagDot'),
            historyStatus: ref('historyStatus'),
            historyRetry: ref('historyRetry'),
            tocStatus: ref('tocStatus'),
            readerTitle: ref('readerTitle'),
            readerPin: ref('readerPin'),
            readerCopy: ref('readerCopy'),
            readerBody: ref('readerBody'),
            readerPrev: ref('readerPrev'),
            readerNext: ref('readerNext'),
            netBody: ref('netBody'),
            netJson: ref('netJson'),
            popovers: Array.from(root.querySelectorAll('.cg-toc, .cg-reader, .cg-net')),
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
            case 'step-dec':
            case 'step-inc': {
                const d = (act === 'step-inc' ? 1 : -1) * (ev.shiftKey ? 5 : 1);
                cfg.SHOW_STEP = clamp(cfg.SHOW_STEP + d, 1, 100);
                saveCfg(); syncUI(); barsDirty = true; renderBars();
                break;
            }
            case 'code-dec':
            case 'code-inc': {
                const d = (act === 'code-inc' ? 1 : -1) * (ev.shiftKey ? 25 : 5);
                cfg.CODE_LINES = clamp(cfg.CODE_LINES + d, 5, 500);
                saveCfg(); syncUI();
                for (const root of [document, ...entries.filter(e => e.anchor).map(e => e.node)]) clearCodeUi(root);
                if (enabled) scheduleArchive(0);
                break;
            }
            case 'mode': setMode(b.dataset.mode); break;
            case 'showall': paused = false; restoreAll(true); syncUI(); updateStats(); break;
            case 'rehide': rehide(); break;
            case 'resume': paused = false; syncUI(); archiveOld(true); break;
            case 'prev': navigate(-1); break;
            case 'next': navigate(1); break;
            case 'star': toggleStar(hoverUnit); break;
            case 'toc': toggleToc(); break;
            case 'toc-scope':
                tocScope = b.dataset.scope === 'all' ? 'all' : 'questions';
                buildToc();
                renderToc();
                ui.tocQ.focus({ preventScroll: true });
                break;
            case 'mdsave':
            case 'mdcopy': {
                const path = location.pathname;
                const ready = !SITE.historyId() || (fullHistory?.path === path && fullHistory.messages && !fullHistory.dirty && !fullHistory.error && !fullHistory.pending);
                if (act === 'mdcopy' && !ready && typeof ClipboardItem === 'function' && typeof navigator.clipboard?.write === 'function') {
                    let historyFailed = false;
                    const blobPromise = ensureHistory().then(() => {
                        if (path !== location.pathname) throw new DOMException('Aborted', 'AbortError');
                        return new Blob([buildMarkdown()], { type: 'text/plain' });
                    }, err => { historyFailed = true; throw err; });
                    try {
                        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blobPromise })]);
                        if (path === location.pathname) toast(L.copied);
                        break;
                    } catch (error) {
                        if (error?.name === 'AbortError' || path !== location.pathname) break;
                        if (historyFailed) { toast(L.historyFail); break; }
                    }
                }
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
            case 'reader-copy': {
                const item = dialogMessages().find(m => m.id === readerId);
                if (item) copyText(item.text).then(ok => toast(ok ? L.copied : L.copyFail));
                break;
            }
            case 'reader-pin': {
                const item = dialogMessages().find(m => m.id === readerId);
                if (!item) break;
                toggleDialogStar(item);
                const updated = dialogMessages().find(m => m.id === readerId);
                const starred = !!updated?.starred;
                ui.readerPin.classList.toggle('on', starred);
                ui.readerPin.setAttribute('aria-pressed', String(starred));
                ui.readerPin.title = starred ? L.starOn : L.starOff;
                if (tocOpen) { buildToc(); renderToc(); }
                break;
            }
            case 'reader-prev':
            case 'reader-next': {
                const items = dialogMessages();
                const index = items.findIndex(m => m.id === readerId);
                if (index < 0) break;
                const item = items[index + (act === 'reader-prev' ? -1 : 1)];
                if (item) goToDialog(item);
                break;
            }
            case 'cfgexport': copyText(JSON.stringify(cfg, null, 2)).then(ok => toast(ok ? L.copied : L.copyFail)); break;
            case 'cfgimport': importCfg(); break;
            case 'cfgreset': if (confirm(L.resetConfirm)) applyCfg({ ...DEFAULTS, PANEL_OPEN: true, TAB: 'tools' }, L.resetDone); break;
            case 'net': toggleNet(); break;
            case 'net-refresh': runNetDiag(); break;
            case 'net-copy': if (netReport) copyText(netReport.textReport).then(ok => toast(ok ? L.copied : L.copyFail)); break;
            case 'net-json':
                if (netReport) {
                    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
                    downloadText(`echeck-${location.hostname}-${stamp}.json`, netReport.jsonReport, 'application/json;charset=utf-8');
                    toast(L.fileSaved);
                }
                break;
            case 'net-close': closeNet(); ui.icon.focus({ preventScroll: true }); break;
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
        const right = clamp(cfg.FAB_RIGHT, 4, Math.max(4, innerWidth - w - 4));
        const bottom = clamp(cfg.FAB_BOTTOM, 4, Math.max(4, innerHeight - hgt - 4));
        ui.root.style.right = right + 'px';
        ui.root.style.bottom = bottom + 'px';
        placePopovers();
    }

    function makeDraggable(handle) {
        let sx = 0, sy = 0, sr = 0, sb = 0, moved = false, active = false;

        handle.addEventListener('pointerdown', ev => {
            if (ev.button !== 0) return;
            active = true;
            moved = false;
            sx = ev.clientX; sy = ev.clientY;
            sr = parseFloat(ui.root.style.right) || cfg.FAB_RIGHT;
            sb = parseFloat(ui.root.style.bottom) || cfg.FAB_BOTTOM;
            try { handle.setPointerCapture(ev.pointerId); } catch { }
        });

        handle.addEventListener('pointermove', ev => {
            if (!active) return;
            const dx = ev.clientX - sx;
            const dy = ev.clientY - sy;
            if (!moved && Math.hypot(dx, dy) < 5) return;
            moved = true;
            const w = ui.pill.offsetWidth || 44;
            const hgt = ui.pill.offsetHeight || 44;
            cfg.FAB_RIGHT = clamp(sr - dx, 4, Math.max(4, innerWidth - w - 4));
            cfg.FAB_BOTTOM = clamp(sb - dy, 4, Math.max(4, innerHeight - hgt - 4));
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
        ui.showStepVal.textContent = String(cfg.SHOW_STEP);
        ui.codeLinesVal.textContent = String(cfg.CODE_LINES);
        const codeOpt = r.querySelector('[data-opt="CODE_COLLAPSE"]');
        if (codeOpt) codeOpt.title = L.codeTip(cfg.CODE_LINES);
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
            if (!enabled || !cfg.CODE_COLLAPSE) clearCodeUi(root);
            if (!enabled || !cfg.THINK_COLLAPSE) clearThinkUi(root);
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
        clearCodeUi(document);
        clearThinkUi(document);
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
        if (ev.key === 'Escape' && netOpen) {
            ev.preventDefault();
            ev.stopPropagation();
            closeNet();
            ui.icon.focus({ preventScroll: true });
            return;
        }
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
        if (plainAlt && !ev.shiftKey && (ev.code === 'ArrowUp' || ev.code === 'ArrowDown') && !isEditable(ev.composedPath()[0])) {
            ev.preventDefault();
            navigate(ev.code === 'ArrowUp' ? -1 : 1);
            return;
        }
        if (ev.key === 'Escape' && tocOpen) {
            ev.preventDefault();
            ev.stopPropagation();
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
        const target = ev.target;
        if (target?.getAttribute?.('data-cg-think') === 'c') {
            setThinkState(target, false);
            return;
        }
        const e = byNode.get(target);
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
            if (connectMO()) archiveNeeded = true;
            if (cfg.LIGHT_COMPOSER) lightenComposer();
            if (archiveNeeded && !schedT) {
                archiveNeeded = false;
                scheduleArchive(0);
            }
        }
        applyTheme();
        if (cfg.PANEL_OPEN && !schedT && !archiveNeeded) updateStats();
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
            if (enabled && !paused && !schedT && scrollEl?.isConnected) {
                const near = distFromBottom(scrollEl) < NEAR_BOTTOM_PX;
                if (near && !wasNearBottom) scheduleArchive(250);
                wasNearBottom = near;
            }
        }, { capture: true, passive: true });
        document.addEventListener('pointerdown', ev => {
            if (!ev.composedPath().includes(ui.host)) { closeToc(); closeReader(); closeNet(); }
        }, true);
        window.addEventListener('resize', () => { wideState = new WeakMap(); placeFab(); });
        window.addEventListener('storage', ev => {
            if (ev.storageArea !== localStorage) return;
            if (ev.key === starKey() || ev.key === null) {
                stars = loadStars();
                bumpDom();
                applyStars(getVisible());
                placeStar();
            }
            if (ev.key !== CFG_KEY && ev.key !== null) return;
            const next = { ...loadCfg(), PANEL_OPEN: cfg.PANEL_OPEN, TAB: cfg.TAB,
                FAB_RIGHT: cfg.FAB_RIGHT, FAB_BOTTOM: cfg.FAB_BOTTOM };
            const changed = Object.keys(next).filter(key => next[key] !== cfg[key]);
            if (!changed.length) return;
            const structural = ['ENABLED', 'MODE', 'LIMIT_BY', 'KEEP_OPEN', 'NODE_BUDGET', 'CODE_LINES'];
            if (changed.some(k => structural.includes(k))) {
                applyCfg(next, null, false);
            } else {
                Object.assign(cfg, sanitizeCfg(next));
                applyOptions();
                placeFab();
                if (enabled) scheduleArchive(0);
            }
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
