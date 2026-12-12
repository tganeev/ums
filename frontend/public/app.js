if (window.__umsBootedScript) { /* already initialized */ } else { window.__umsBootedScript = true;
(function() {
    'use strict';

    // ============================================================
    // ДАННЫЕ / API
    // ============================================================
    const API_BASE = (window.UMS_API_BASE || '/api').replace(/\/$/, '');
    let departments = [];
    let stages = [];
    let TOTAL_CELLS = 0;
    const STORAGE_KEY = 'ums_heatmap_survey_v1';
    const MAX_ATTACHMENT = 1.5 * 1024 * 1024;
    let authToken = localStorage.getItem('ums_token') || '';

    function authHeaders(extra) {
        const h = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
        if (authToken) h['Authorization'] = 'Bearer ' + authToken;
        return h;
    }
    async function apiFetch(path, opts) {
        const o = Object.assign({}, opts || {});
        o.headers = Object.assign(authHeaders(), o.headers || {});
        const res = await fetch(API_BASE + path, o);
        if (res.status === 401) {
            authToken = '';
            localStorage.removeItem('ums_token');
            showLogin();
            throw new Error('Unauthorized');
        }
        return res;
    }
    async function apiJson(path, opts) {
        const res = await apiFetch(path, opts);
        const txt = await res.text();
        let data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
        if (!res.ok) {
            const msg = (data && data.error) ? data.error : ('Ошибка запроса: ' + res.status);
            throw new Error(msg);
        }
        return data;
    }
    function setAuth(token, username) {
        authToken = token || '';
        if (authToken) localStorage.setItem('ums_token', authToken); else localStorage.removeItem('ums_token');
        const badge = document.getElementById('userBadge');
        if (badge) badge.textContent = username ? username : '';
        const overlay = document.getElementById('loginOverlay');
        if (overlay) overlay.hidden = !!authToken;
        // also set cookie for convenience
        if (authToken) document.cookie = 'ums_token=' + encodeURIComponent(authToken) + '; path=/; SameSite=Lax';
        else document.cookie = 'ums_token=; path=/; Max-Age=0';
    }
    function showLogin() {
        const overlay = document.getElementById('loginOverlay');
        if (overlay) overlay.hidden = false;
    }

    const levels = [
        { key: 'low',    name: 'Низкий',        range: '0–20%',   color: '#e85d5d' },
        { key: 'basic',  name: 'Базовый',       range: '21–40%',  color: '#f0a84e' },
        { key: 'medium', name: 'Средний',       range: '41–60%',  color: '#f5d742' },
        { key: 'high',   name: 'Высокий',       range: '61–80%',  color: '#7cc47f' },
        { key: 'max',    name: 'Максимальный',  range: '81–100%', color: '#2a7de1' }
    ];
    const NO_LEVEL = { key: 'none', name: 'Не заполнено', range: '—', color: '#3a414d' };

    const tools = [
        { key: '1c',      name: '1С',                        icon: 'fa-calculator' },
        { key: 'excel',   name: 'Excel',                     icon: 'fa-file-excel' },
        { key: 'paper',   name: 'Бумага',                    icon: 'fa-copy' },
        { key: 'special', name: 'Специализированный софт',   icon: 'fa-laptop-code' },
        { key: 'custom',  name: 'Самописная система',        icon: 'fa-code' }
    ];

    const frequencies = [
        { key: 'daily',    name: 'Ежедневно' },
        { key: 'weekly',   name: 'Еженедельно' },
        { key: 'semester', name: 'Раз в семестр' },
        { key: 'yearly',   name: 'Раз в год' }
    ];

    // Три фактора автоматизации. Итоговый уровень считается автоматически.
    const ASSESSMENT_FACTORS = [
        {
            id: 'method', weight: 0.5, title: 'Способ выполнения',
            question: 'Как выполняется этот этап в настоящее время?',
            options: [
                { value: 0, label: 'Вручную на бумаге', hint: 'Сотрудники пишут от руки, используют печатные бланки.' },
                { value: 20, label: 'Вручную в Excel/Word', hint: 'Данные вбиваются в таблицы, пересылаются по почте.' },
                { value: 50, label: 'Частичная автоматизация', hint: 'Специализированный софт (например, 1С), но данные переносятся вручную или этапы не связаны.' },
                { value: 80, label: 'Высокая автоматизация', hint: 'Единая БД и одна система, но требуются ручные триггеры.' },
                { value: 100, label: 'Полная автоматизация', hint: 'Процесс выполняется автоматически по расписанию, участие человека минимально.' }
            ]
        },
        {
            id: 'transfer', weight: 0.3, title: 'Передача данных',
            question: 'Как передаются результаты этого этапа на следующий этап?',
            options: [
                { value: 0, label: 'Бумажный носитель', hint: 'Распечатки, подписи от руки.' },
                { value: 30, label: 'Электронная почта / мессенджеры', hint: 'Пересылка файлов вручную.' },
                { value: 60, label: 'Общие сетевые папки / облако', hint: 'Сохранение в общую папку без интеграции систем.' },
                { value: 100, label: 'Автоматическая интеграция (API/БД)', hint: 'Данные автоматически подхватываются следующим этапом.' }
            ]
        },
        {
            id: 'control', weight: 0.2, title: 'Проверка ошибок',
            question: 'Как контролируется качество и отсутствие ошибок на этом этапе?',
            options: [
                { value: 0, label: 'Визуально (человеком)', hint: '«Глазами проверяем, нет ли накладок».' },
                { value: 50, label: 'Через формулы / макросы', hint: 'Условное форматирование, простые скрипты.' },
                { value: 100, label: 'Системная валидация', hint: 'Система не даёт сохранить данные при конфликте.' }
            ]
        }
    ];
    const FACTOR_BY_ID = {};
    ASSESSMENT_FACTORS.forEach(f => { FACTOR_BY_ID[f.id] = f; });

    // Специфические инструментальные вопросы. Ключ — этап или конкретная ячейка "этап:подразделение".
    const specificQuestions = {
        collect: [
            { id: 'rup_registry', label: 'Ведётся ли единый электронный реестр учебных планов?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'rup_versions', label: 'Хранятся ли версии и история изменений РУПов?', type: 'select', options: ['Да', 'Нет'] },
            { id: 'rup_validation', label: 'Проверяется ли корректность РУПа автоматически?', type: 'select', options: ['Да', 'Нет', 'Только вручную'] }
        ],
        distribute: [
            { id: 'load_system', label: 'Используется ли единая система для расчёта нагрузки?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'load_limits', label: 'Проверяет ли система превышение нагрузки автоматически?', type: 'select', options: ['Да', 'Нет', 'Только вручную'] },
            { id: 'load_history', label: 'Сохраняется ли история изменений нагрузки?', type: 'select', options: ['Да', 'Нет'] }
        ],
        assign: [
            { id: 'assignment_registry', label: 'Формируются ли учебные поручения в единой системе?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'assignment_auto', label: 'Автоматически ли подставляются данные преподавателя и дисциплины?', type: 'select', options: ['Да', 'Нет'] },
            { id: 'assignment_notify', label: 'Получают ли преподаватели уведомления о поручениях автоматически?', type: 'select', options: ['Да', 'Нет', 'Только вручную'] }
        ],
        slots: [
            { id: 'rooms_registry', label: 'Ведется ли единый реестр аудиторий (с вместимостью и оборудованием)?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'rooms_free_check', label: 'Может ли система проверить, что аудитория свободна в нужное время?', type: 'select', options: ['Да', 'Нет', 'Только вручную'] },
            { id: 'rooms_booking_link', label: 'Связано ли расписание с заявками на бронирование аудиторий?', type: 'select', options: ['Да', 'Нет'] }
        ],
        conflicts: [
            { id: 'conflict_auto', label: 'Выявляет ли система конфликты автоматически?', type: 'select', options: ['Да', 'Нет', 'Только вручную'] },
            { id: 'conflict_rules', label: 'Заданы ли жёсткие правила (преподаватель, аудитория, группа) в системе?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'conflict_history', label: 'Фиксируются ли история и причины разрешения конфликтов?', type: 'select', options: ['Да', 'Нет'] }
        ],
        generate: [
            { id: 'generation_auto', label: 'Запускается ли генерация расписания автоматически?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'generation_constraints', label: 'Учитывает ли система все ограничения без ручной правки?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'generation_scenarios', label: 'Можно ли сравнить несколько сценариев расписания?', type: 'select', options: ['Да', 'Нет'] }
        ],
        approve: [
            { id: 'approval_routes', label: 'Настроены ли маршруты согласования в системе?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'approval_status', label: 'Виден ли статус согласования всем участникам онлайн?', type: 'select', options: ['Да', 'Нет', 'Только по запросу'] },
            { id: 'approval_history', label: 'Хранится ли история согласований и замечаний?', type: 'select', options: ['Да', 'Нет'] }
        ],
        publish: [
            { id: 'publish_source', label: 'Публикуется ли расписание из единого источника?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'publish_channels', label: 'Есть ли автоматическая публикация на портал/сайт/приложение?', type: 'select', options: ['Да', 'Нет', 'Только вручную'] },
            { id: 'publish_notify', label: 'Отправляются ли уведомления об изменениях автоматически?', type: 'select', options: ['Да', 'Нет', 'Частично'] }
        ],
        changes: [
            { id: 'change_request_system', label: 'Подаются ли заявки на перенос через систему?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'change_conflict_check', label: 'Проверяет ли система конфликты при переносе автоматически?', type: 'select', options: ['Да', 'Нет', 'Только вручную'] },
            { id: 'change_history', label: 'Фиксируются ли причины и история переносов?', type: 'select', options: ['Да', 'Нет'] }
        ],
        reports: [
            { id: 'report_catalog', label: 'Есть ли готовые отчёты в системе?', type: 'select', options: ['Да', 'Нет', 'Частично'] },
            { id: 'report_auto', label: 'Формируются ли отчёты автоматически по расписанию?', type: 'select', options: ['Да', 'Нет', 'Только по запросу'] },
            { id: 'report_export', label: 'Выгружаются ли данные в Excel/API без ручной подготовки?', type: 'select', options: ['Да', 'Нет', 'Частично'] }
        ]
    };

    // ============================================================
    // УТИЛИТЫ
    // ============================================================
    function keyOf(stageKey, deptKey) { return stageKey + ':' + deptKey; }
    function stageByKey(k) { return stages.find(s => s.key === k); }
    function deptByKey(k) { return departments.find(d => d.key === k); }
    function toolByKey(k) { return tools.find(t => t.key === k); }
    function freqByKey(k) { return frequencies.find(f => f.key === k); }
    function levelMeta(k) { return levels.find(l => l.key === k) || NO_LEVEL; }
    function factorOption(factorId, value) {
        const f = FACTOR_BY_ID[factorId];
        return f ? f.options.find(o => o.value === value) || null : null;
    }

    function computeAssessment(factors) {
        if (!factors || typeof factors !== 'object') return null;
        let total = 0;
        for (let i = 0; i < ASSESSMENT_FACTORS.length; i++) {
            const f = ASSESSMENT_FACTORS[i];
            const v = factors[f.id];
            if (typeof v !== 'number' || !f.options.some(o => o.value === v)) return null;
            total += v * f.weight;
        }
        return Math.max(0, Math.min(100, Math.round(total)));
    }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function levelOf(score) {
        if (typeof score !== 'number' || !isFinite(score)) return 'none';
        if (score <= 20) return 'low';
        if (score <= 40) return 'basic';
        if (score <= 60) return 'medium';
        if (score <= 80) return 'high';
        return 'max';
    }
    function levelName(key) { return levelMeta(key).name; }
    function levelColor(key) { return levelMeta(key).color; }
    function bgClass(key) { return key === 'none' ? 'bg-none' : 'bg-' + key; }
    function nowIso() { return new Date().toISOString(); }
    function hasValue(v) { return v !== null && v !== undefined && String(v).trim() !== ''; }
    function toNumOrNull(v) {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return isFinite(n) ? n : null;
    }

    function normalizeAttachment(src) {
        if (!src || !src.name) return null;
        return {
            name: String(src.name),
            type: String(src.type || ''),
            size: Number(src.size) || 0,
            data: typeof src.data === 'string' ? src.data : ''
        };
    }

    function normalizeFlowItems(src, fallbackStageId) {
        if (!Array.isArray(src)) return [];
        const out = [];
        src.forEach(item => {
            if (!item || typeof item !== 'object') return;
            const deptId = String(item.deptId || item.deptKey || '').trim();
            if (!deptId) return;
            const stageId = String(item.stageId || fallbackStageId || '').trim();
            const info = typeof item.info === 'string' ? item.info : '';
            const attachment = normalizeAttachment(item.attachment);
            out.push({ deptId, stageId, info, attachment });
        });
        return out;
    }

    function hasFlowData(items) {
        return Array.isArray(items) && items.length > 0;
    }

    function hasData(rec) {
        if (!rec || typeof rec !== 'object') return false;
        if (typeof rec.score === 'number' && isFinite(rec.score)) return true;
        if (rec.factors && ASSESSMENT_FACTORS.some(f => typeof rec.factors[f.id] === 'number')) return true;
        if (Array.isArray(rec.tools) && rec.tools.length > 0) return true;
        if (rec.attachment && rec.attachment.name) return true;
        if (hasValue(rec.link) || hasValue(rec.frequency) || hasValue(rec.peak)) return true;
        if (rec.people !== null && rec.people !== undefined) return true;
        if (rec.hours !== null && rec.hours !== undefined) return true;
        if (hasValue(rec.pains) || hasValue(rec.wishes)) return true;
        if (rec.specific && Object.keys(rec.specific).some(q => hasValue(rec.specific[q]))) return true;
        if (hasFlowData(rec.inputs) || hasFlowData(rec.outputs)) return true;
        return false;
    }

    function emptyRecord() {
        return {
            score: null, factors: {}, tools: [], link: '', attachment: null, frequency: '',
            people: null, hours: null, hoursUnit: 'hours', peak: '', pains: '', wishes: '',
            specific: {}, inputs: [], outputs: [], updatedAt: nowIso()
        };
    }

    function normalizeRecord(src) {
        const out = emptyRecord();
        if (!src || typeof src !== 'object') return out;
        if (src.factors && typeof src.factors === 'object') {
            ASSESSMENT_FACTORS.forEach(f => {
                const raw = src.factors[f.id];
                const v = Number(raw);
                const present = raw !== null && raw !== undefined && String(raw).trim() !== '';
                if (present && f.options.some(o => o.value === v)) out.factors[f.id] = v;
            });
        }
        out.score = computeAssessment(out.factors);
        if (Array.isArray(src.tools)) out.tools = src.tools.filter(t => toolByKey(t));
        out.link = typeof src.link === 'string' ? src.link : '';
        out.attachment = normalizeAttachment(src.attachment);
        out.frequency = freqByKey(src.frequency) ? src.frequency : '';
        out.people = toNumOrNull(src.people);
        out.hours = toNumOrNull(src.hours);
        out.hoursUnit = src.hoursUnit === 'days' ? 'days' : 'hours';
        out.peak = typeof src.peak === 'string' ? src.peak : '';
        out.pains = typeof src.pains === 'string' ? src.pains : '';
        out.wishes = typeof src.wishes === 'string' ? src.wishes : '';
        if (src.specific && typeof src.specific === 'object') {
            Object.keys(src.specific).forEach(q => {
                if (hasValue(src.specific[q])) out.specific[q] = String(src.specific[q]);
            });
        }
        out.inputs = normalizeFlowItems(src.inputs, '');
        out.outputs = normalizeFlowItems(src.outputs, '');
        out.updatedAt = typeof src.updatedAt === 'string' ? src.updatedAt : nowIso();
        return out;
    }

    let surveyData = {};

    function loadLocalSurvey() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            const data = parsed && parsed.data ? parsed.data : parsed;
            if (!data || typeof data !== 'object') return {};
            const clean = {};
            Object.keys(data).forEach(k => {
                const parts = k.split(':');
                if (parts.length !== 2) return;
                if (!stageByKey(parts[0]) || !deptByKey(parts[1])) return;
                const rec = normalizeRecord(data[k]);
                if (hasData(rec)) clean[k] = rec;
            });
            return clean;
        } catch (e) { return {}; }
    }

    function persistLocal() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, updatedAt: nowIso(), data: surveyData }));
        } catch (e) { /* ignore */ }
    }

    async function loadStructure() {
        const [deps, stgs] = await Promise.all([apiJson('/departments'), apiJson('/stages')]);
        departments = deps.map(d => ({ id: d.id, key: String(d.id), name: d.name, icon: d.icon || 'fa-building', sub: d.subLabel || '' }));
        stages = stgs.map(s => ({ id: s.id, key: String(s.id), name: s.name, icon: s.icon || 'fa-circle', sub: s.subLabel || '' }));
        TOTAL_CELLS = stages.length * departments.length;
        state.visibleDepts = new Set(departments.map(d => d.key));
    }

    async function loadSurvey() {
        const list = await apiJson('/assessments');
        const clean = {};
        (list || []).forEach(item => {
            const key = String(item.stageId) + ':' + String(item.departmentId);
            if (!stageByKey(String(item.stageId)) || !deptByKey(String(item.departmentId))) return;
            const rec = normalizeRecord(item.data || {});
            if (hasData(rec)) clean[key] = rec;
        });
        surveyData = clean;
        persistLocal();
        return surveyData;
    }

    const saveTimers = {};
    function persist(key) {
        persistLocal();
        scheduleSave(key);
        return true;
    }
    function scheduleSave(key) {
        if (!key) return;
        clearTimeout(saveTimers[key]);
        saveTimers[key] = setTimeout(() => { saveAssessment(key).catch(err => { console.error(err); toast('Ошибка сохранения: ' + err.message); }); }, 350);
    }
    async function saveAssessment(key) {
        const [stageId, deptId] = key.split(':');
        const rec = surveyData[key];
        if (!rec || !hasData(rec)) {
            await apiJson('/assessments/' + encodeURIComponent(stageId) + '/' + encodeURIComponent(deptId), { method: 'DELETE' });
            return;
        }
        await apiJson('/assessments/' + encodeURIComponent(stageId) + '/' + encodeURIComponent(deptId), {
            method: 'PUT',
            body: JSON.stringify({ data: rec })
        });
    }

    function ensureRecord(key) {
        if (!surveyData[key]) surveyData[key] = emptyRecord();
        return surveyData[key];
    }

    function cleanUpRecord(key) {
        const rec = surveyData[key];
        if (!rec) return;
        rec.factors = rec.factors || {};
        Object.keys(rec.factors).forEach(id => {
            const f = FACTOR_BY_ID[id];
            if (!f || !f.options.some(o => o.value === rec.factors[id])) delete rec.factors[id];
        });
        if (Object.keys(rec.factors).length > 0) {
            rec.score = computeAssessment(rec.factors);
        } else {
            rec.score = null;
        }
        rec.tools = Array.from(new Set((rec.tools || []).filter(t => toolByKey(t))));
        rec.specific = rec.specific || {};
        Object.keys(rec.specific).forEach(q => {
            if (!hasValue(rec.specific[q])) delete rec.specific[q];
        });
        ['inputs','outputs'].forEach(kind => {
            const arr = Array.isArray(rec[kind]) ? rec[kind] : [];
            const seen = new Set();
            rec[kind] = [];
            arr.forEach(item => {
                const deptId = String(item && (item.deptId || item.deptKey) || '').trim();
                if (!deptId || !deptByKey(deptId)) return;
                const stageId = String(item && item.stageId || '').trim();
                const normStage = stageByKey(stageId) ? stageId : '';
                const uniq = deptId + '::' + normStage;
                if (seen.has(uniq)) return;
                seen.add(uniq);
                const info = typeof item.info === 'string' ? item.info : '';
                const attachment = normalizeAttachment(item.attachment);
                rec[kind].push({ deptId, stageId: normStage, info, attachment });
            });
        });
        if (!hasData(rec)) { delete surveyData[key]; return; }
        rec.updatedAt = nowIso();
    }

    function filledKeys() {
        return Object.keys(surveyData).filter(k => hasData(surveyData[k]));
    }
    function filledCount() { return filledKeys().length; }

    function stageStats(stage) {
        let filled = 0, sum = 0, scored = 0;
        departments.forEach(d => {
            const rec = surveyData[keyOf(stage.key, d.key)];
            if (!hasData(rec)) return;
            filled++;
            if (typeof rec.score === 'number') { sum += rec.score; scored++; }
        });
        const avg = scored ? Math.round(sum / scored) : null;
        return { filled: filled, total: departments.length, avg: avg, level: avg === null ? 'none' : levelOf(avg) };
    }

    function getSpecificQuestions(stageKey, deptKey) {
        return specificQuestions[keyOf(stageKey, deptKey)] || specificQuestions[stageKey] || [];
    }

    function searchBlob(stage, dept, rec) {
        const parts = [stage.name, stage.sub, dept.name, dept.sub];
        if (rec) {
            const lvl = typeof rec.score === 'number' ? levelName(levelOf(rec.score)) : '';
            parts.push(lvl, rec.link, rec.peak, rec.pains, rec.wishes);
            (rec.tools || []).forEach(t => { const tool = toolByKey(t); if (tool) parts.push(tool.name); });
            ASSESSMENT_FACTORS.forEach(f => {
                const opt = factorOption(f.id, rec.factors ? rec.factors[f.id] : null);
                if (opt) parts.push(f.title, opt.label);
            });
            if (rec.specific) Object.keys(rec.specific).forEach(q => parts.push(rec.specific[q]));
        }
        return parts.join(' ').toLowerCase();
    }

    // ============================================================
    // СОСТОЯНИЕ
    // ============================================================
    const state = {
        visibleDepts: new Set(departments.map(d => d.key)),
        level: null,
        query: '',
        hideUnfilled: false,
        selectedKey: null,
        mode: 'fill',
        showAllLinks: false,
        hoveredKey: null
    };
    let cellEls = [];
    let toastTimer = null;

    // ============================================================
    // DOM
    // ============================================================
    const colHeaders = document.getElementById('colHeaders');
    const heatmapGrid = document.getElementById('heatmapGrid');
    const heatmapWrapper = document.getElementById('heatmapWrapper');
    const heatmapContainer = document.getElementById('heatmapContainer');
    const panelResizer = document.getElementById('panelResizer');
    const leftResizer = document.getElementById('leftResizer');
    const sidebarEl = document.querySelector('.sidebar');
    const detailPanel = document.getElementById('detailPanel');
    const detailEmpty = document.getElementById('detailEmpty');
    const detailContent = document.getElementById('detailContent');
    const stageNavEl = document.getElementById('stageNav');
    const deptTogglesEl = document.getElementById('deptToggles');
    const levelFiltersEl = document.getElementById('levelFilters');
    const kpiStrip = document.getElementById('kpiStrip');
    const summaryValue = document.getElementById('summaryValue');
    const summaryBar = document.getElementById('summaryBar');
    const toastEl = document.getElementById('toast');
    const searchInput = document.getElementById('searchInput');
    const hideNoDataEl = document.getElementById('hideNoData');
    const showAllLinksEl = document.getElementById('showAllLinks');
    const connStatsEl = document.getElementById('connStats');
    const resetBtn = document.getElementById('resetBtn');
    const exportBtn = document.getElementById('exportBtn');
    const importBtn = document.getElementById('importBtn');
    const importFile = document.getElementById('importFile');
    const modeSwitchEl = document.getElementById('modeSwitch');

    // ============================================================
    // TOAST
    // ============================================================
    function toast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add('visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2600);
    }

    // ============================================================
    // САЙДБАР
    // ============================================================
    function renderStageNav() {
        stageNavEl.innerHTML = '';
        stages.forEach(stage => {
            const st = stageStats(stage);
            const item = document.createElement('div');
            item.className = 'nav-item';
            item.dataset.stageKey = stage.key;
            item.innerHTML = '<i class="fas ' + stage.icon + '"></i>'
                + '<span style="padding-right:34px">' + esc(stage.name) + '</span>'
                + '<span class="status-dot ' + st.level + '" title="Заполнено ' + st.filled + ' из ' + departments.length + '" style="margin-right:34px"></span>'
                + '<span class="item-actions">'
                +   '<button type="button" data-edit-stage="' + stage.key + '" title="Редактировать"><i class="fas fa-pen"></i></button>'
                +   '<button type="button" data-del-stage="' + stage.key + '" title="Удалить"><i class="fas fa-trash"></i></button>'
                + '</span>';
            item.addEventListener('click', function(e) {
                if (e.target.closest('.item-actions')) return;
                document.querySelectorAll('#stageNav .nav-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                const rh = heatmapGrid.querySelector('.row-header[data-stage-key="' + stage.key + '"]');
                if (rh) rh.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            item.querySelector('[data-edit-stage]').addEventListener('click', (e) => { e.stopPropagation(); openCrudModal('stage', stage); });
            item.querySelector('[data-del-stage]').addEventListener('click', (e) => { e.stopPropagation(); deleteStage(stage); });
            stageNavEl.appendChild(item);
        });
    }

    function renderDeptToggles() {
        deptTogglesEl.innerHTML = '';
        departments.forEach(d => {
            const label = document.createElement('label');
            label.className = 'dept-toggle';
            label.innerHTML = '<input type="checkbox" ' + (state.visibleDepts.has(d.key) ? 'checked' : '') + '>'
                + '<i class="fas ' + d.icon + '"></i><span style="padding-right:34px">' + esc(d.name) + '</span>'
                + '<span class="item-actions">'
                +   '<button type="button" data-edit-dept="' + d.key + '" title="Редактировать"><i class="fas fa-pen"></i></button>'
                +   '<button type="button" data-del-dept="' + d.key + '" title="Удалить"><i class="fas fa-trash"></i></button>'
                + '</span>';
            label.querySelector('input').addEventListener('change', function() {
                if (this.checked) state.visibleDepts.add(d.key);
                else state.visibleDepts.delete(d.key);
                renderGrid();
                updateKpis();
                updateSidebarCounts();
            });
            label.querySelector('[data-edit-dept]').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openCrudModal('dept', d); });
            label.querySelector('[data-del-dept]').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); deleteDept(d); });
            deptTogglesEl.appendChild(label);
        });
    }

    function renderLevelFilters() {
        levelFiltersEl.innerHTML = '';
        levels.concat([NO_LEVEL]).forEach(l => {
            const item = document.createElement('div');
            item.className = 'level-filter';
            item.dataset.levelKey = l.key;
            item.innerHTML = '<span class="level-swatch" style="background:' + l.color
                + (l.key === 'none' ? ';border:1px dashed #6c7888' : '') + '"></span>'
                + '<span>' + l.name + (l.range !== '—' ? ' (' + l.range + ')' : '') + '</span>'
                + '<span class="count" data-count="' + l.key + '">0</span>';
            item.addEventListener('click', () => setLevel(l.key));
            levelFiltersEl.appendChild(item);
        });
    }

    function setLevel(key) {
        state.level = (state.level === key) ? null : key;
        document.querySelectorAll('[data-level-key]').forEach(el => {
            el.classList.toggle('active', el.dataset.levelKey === state.level);
        });
        applyFilters();
    }

    // ============================================================
    // СЕТКА
    // ============================================================
    function cellInner(stage, dept, rec) {
        const filled = hasData(rec);
        const score = rec && typeof rec.score === 'number' ? rec.score : null;
        const lvl = score !== null ? levelOf(score) : 'none';
        const value = score !== null ? score + '%' : (filled ? 'Не рассчитано' : 'Не заполнено');
        const badge = score !== null ? levelName(lvl) : (filled ? 'Заполнено' : 'Нет данных');
        const toolsCount = rec && rec.tools ? rec.tools.length : 0;
        return '<div>'
            + '<div class="cell-title">' + esc(stage.name) + '</div>'
            + '<div class="cell-value ' + (score !== null ? '' : 'no-data') + '">' + value + '</div>'
            + '</div><div>'
            + '<div class="cell-sub">' + esc(dept.name) + '</div>'
            + '<span class="cell-badge">' + esc(badge) + (toolsCount ? ' · ' + toolsCount + ' инстр.' : '') + '</span>'
            + '</div>'
            + (filled ? '<span class="cell-check" title="Ячейка заполнена"><i class="fas fa-check"></i></span>' : '');
    }

    function applyCellFilters(cell) {
        const matchLevel = !state.level || cell.dataset.level === state.level;
        const matchSearch = !state.query || cell.dataset.search.indexOf(state.query) !== -1;
        const hide = state.hideUnfilled && cell.dataset.filled === '0';
        cell.classList.toggle('is-dim', !(matchLevel && matchSearch));
        cell.classList.toggle('is-hidden', hide);
    }

    function applyFilters() {
        cellEls.forEach(applyCellFilters);
        scheduleRenderConnections();
    }

    // ============================================================
    // CONNECTIONS
    // ============================================================
    function flowItems(rec, kind) {
        if (!rec) return [];
        const arr = kind === 'input' ? rec.inputs : rec.outputs;
        return Array.isArray(arr) ? arr : [];
    }

    function getConnections() {
        const edges = [];
        const seen = new Set();
        stages.forEach(stage => {
            departments.forEach(dept => {
                const key = keyOf(stage.key, dept.key);
                const rec = surveyData[key];
                if (!rec) return;
                flowItems(rec, 'output').forEach(item => {
                    const targetDept = deptByKey(String(item.deptId));
                    const targetStage = stageByKey(String(item.stageId)) || stage;
                    if (!targetDept || !targetStage) return;
                    const toKey = keyOf(targetStage.key, targetDept.key);
                    if (toKey === key) return;
                    const id = key + '=>' + toKey + '|out|' + String(item.deptId) + '|' + String(item.stageId || '');
                    if (seen.has(id)) return;
                    seen.add(id);
                    edges.push({
                        fromKey: key, toKey: toKey,
                        kind: 'output',
                        label: hasValue(item.info) ? item.info : 'Выход',
                        deptName: targetDept.name,
                        fromDept: dept.name,
                        toDept: targetDept.name,
                        toStageName: targetStage.name
                    });
                });
                flowItems(rec, 'input').forEach(item => {
                    const sourceDept = deptByKey(String(item.deptId));
                    const sourceStage = stageByKey(String(item.stageId)) || stage;
                    if (!sourceDept || !sourceStage) return;
                    const fromKey = keyOf(sourceStage.key, sourceDept.key);
                    if (fromKey === key) return;
                    const id = fromKey + '=>' + key + '|in|' + String(item.deptId) + '|' + String(item.stageId || '');
                    if (seen.has(id)) return;
                    seen.add(id);
                    edges.push({
                        fromKey: fromKey, toKey: key,
                        kind: 'input',
                        label: hasValue(item.info) ? item.info : 'Вход',
                        deptName: sourceDept.name,
                        fromDept: sourceDept.name,
                        toDept: dept.name,
                        fromStageName: sourceStage.name
                    });
                });
            });
        });
        return edges;
    }

    function ensureConnectionsOverlay() {
        let svg = heatmapWrapper.querySelector('#connectionsOverlay');
        if (!svg) {
            svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('id', 'connectionsOverlay');
            svg.classList.add('connections-overlay');
            heatmapWrapper.appendChild(svg);
        }
        return svg;
    }

    function clearConnectionHighlights() {
        cellEls.forEach(c => c.classList.remove('conn-focus', 'conn-dim', 'conn-input', 'conn-output'));
    }

    function updateConnStats(edges, visibleOnly) {
        if (!connStatsEl) return;
        const show = state.mode === 'view' && (state.showAllLinks || !!state.hoveredKey);
        connStatsEl.hidden = !show;
        if (!show) { connStatsEl.innerHTML = ''; return; }
        const visibleKeys = new Set(cellEls.filter(c => !c.classList.contains('is-hidden')).map(c => keyOf(c.dataset.stage, c.dataset.dept)));
        const relevant = edges.filter(e => visibleKeys.has(e.fromKey) && visibleKeys.has(e.toKey));
        const nodes = new Set();
        relevant.forEach(e => { nodes.add(e.fromKey); nodes.add(e.toKey); });
        const totalVisible = visibleKeys.size;
        const label = state.showAllLinks ? 'Все связи' : 'Связи карточки';
        connStatsEl.innerHTML = '<span>' + label + ':</span><span>элементов <b>' + (state.showAllLinks ? totalVisible : nodes.size) + '</b></span><span>связей <b>' + relevant.length + '</b></span>';
    }

    function renderConnections() {
        const svg = ensureConnectionsOverlay();
        const w = Math.max(heatmapWrapper.scrollWidth, heatmapWrapper.clientWidth);
        const h = Math.max(heatmapWrapper.scrollHeight, heatmapWrapper.clientHeight);
        svg.setAttribute('width', w);
        svg.setAttribute('height', h);
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        while (svg.firstChild) svg.removeChild(svg.firstChild);

        clearConnectionHighlights();

        const showAll = state.mode === 'view' && state.showAllLinks;
        const focusKey = (state.mode === 'view' && state.hoveredKey) ? state.hoveredKey : null;
        const allEdges = getConnections();
        updateConnStats(allEdges);

        if (!showAll && !focusKey) return;

        const edges = allEdges.filter(e => {
            const fromCell = getCellByKey(e.fromKey);
            const toCell = getCellByKey(e.toKey);
            if (!fromCell || !toCell) return false;
            if (fromCell.classList.contains('is-hidden') || toCell.classList.contains('is-hidden')) return false;
            if (showAll) return true;
            return e.fromKey === focusKey || e.toKey === focusKey;
        });

        if (focusKey) {
            const focusCell = getCellByKey(focusKey);
            if (focusCell) focusCell.classList.add('conn-focus');
            const connected = new Set([focusKey]);
            edges.forEach(e => { connected.add(e.fromKey); connected.add(e.toKey); });
            cellEls.forEach(c => {
                const k = keyOf(c.dataset.stage, c.dataset.dept);
                if (!connected.has(k)) c.classList.add('conn-dim');
            });
            edges.forEach(e => {
                if (e.toKey === focusKey) { const c = getCellByKey(e.fromKey); if (c) c.classList.add('conn-input'); }
                if (e.fromKey === focusKey) { const c = getCellByKey(e.toKey); if (c) c.classList.add('conn-output'); }
            });
        }

        const wrapRect = heatmapWrapper.getBoundingClientRect();
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = '<marker id="arrow-out" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z" fill="#d4a34a"></path></marker>'
            + '<marker id="arrow-in" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z" fill="#2a7de1"></path></marker>';
        svg.appendChild(defs);

        edges.forEach((e, idx) => {
            const fromCell = getCellByKey(e.fromKey);
            const toCell = getCellByKey(e.toKey);
            if (!fromCell || !toCell) return;
            const a = fromCell.getBoundingClientRect();
            const b = toCell.getBoundingClientRect();
            const x1 = a.left - wrapRect.left + a.width / 2;
            const y1 = a.top - wrapRect.top + a.height / 2;
            const x2 = b.left - wrapRect.left + b.width / 2;
            const y2 = b.top - wrapRect.top + b.height / 2;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const curve = Math.min(120, Math.max(30, Math.abs(dx) * 0.25, Math.abs(dy) * 0.25));
            const cx1 = x1 + dx * 0.25;
            const cy1 = y1 - curve;
            const cx2 = x1 + dx * 0.75;
            const cy2 = y2 - curve;
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' C ' + cx1 + ' ' + cy1 + ', ' + cx2 + ' ' + cy2 + ', ' + x2 + ' ' + y2);
            path.setAttribute('class', 'connection-path ' + (e.kind === 'input' ? 'input' : 'output'));
            path.setAttribute('marker-end', e.kind === 'input' ? 'url(#arrow-in)' : 'url(#arrow-out)');
            path.setAttribute('data-from', e.fromKey);
            path.setAttribute('data-to', e.toKey);
            const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
            title.textContent = e.fromDept + ' → ' + e.toDept + ': ' + e.label;
            path.appendChild(title);
            svg.appendChild(path);

            if (edges.length <= 40) {
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2 - curve * 0.5 - 4;
                const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('x', mx);
                text.setAttribute('y', my);
                text.setAttribute('text-anchor', 'middle');
                text.setAttribute('class', 'connection-label');
                const t = (e.label || '').length > 28 ? (e.label.slice(0, 27) + '…') : (e.label || '');
                text.textContent = t;
                svg.appendChild(text);
            }
        });
    }

    let connRenderTimer = null;
    function scheduleRenderConnections() {
        clearTimeout(connRenderTimer);
        connRenderTimer = setTimeout(renderConnections, 30);
    }

    function onCellHover(key) {
        if (state.mode !== 'view' || state.showAllLinks) return;
        state.hoveredKey = key;
        renderConnections();
    }
    function onCellLeave(key) {
        if (state.hoveredKey !== key) return;
        state.hoveredKey = null;
        renderConnections();
    }

    function renderGrid() {
        const depts = departments.filter(d => state.visibleDepts.has(d.key));
        const cols = '190px repeat(' + Math.max(depts.length, 1) + ', minmax(112px, 1fr))';
        colHeaders.style.gridTemplateColumns = cols;
        heatmapGrid.style.gridTemplateColumns = cols;
        heatmapWrapper.style.minWidth = (190 + Math.max(depts.length, 1) * 118) + 'px';

        colHeaders.innerHTML = '';
        const corner = document.createElement('div');
        corner.className = 'col-header corner';
        colHeaders.appendChild(corner);

        depts.forEach(d => {
            const h = document.createElement('div');
            h.className = 'col-header';
            h.innerHTML = '<i class="fas ' + d.icon + '"></i><span>' + esc(d.name) + '</span><span class="ch-sub">' + esc(d.sub) + '</span>';
            colHeaders.appendChild(h);
        });

        heatmapGrid.innerHTML = '';
        cellEls = [];

        stages.forEach(stage => {
            const st = stageStats(stage);
            const rh = document.createElement('div');
            rh.className = 'row-header';
            rh.dataset.stageKey = stage.key;
            rh.innerHTML = '<i class="fas ' + esc(stage.icon) + '"></i>'
                + '<span>' + esc(stage.name) + '</span>'
                + '<div class="row-sub">' + esc(stage.sub) + '</div>'
                + '<div class="row-avg">Заполнено: ' + st.filled + ' из ' + departments.length + '</div>';
            heatmapGrid.appendChild(rh);

            depts.forEach(dept => {
                const key = keyOf(stage.key, dept.key);
                const rec = surveyData[key];
                const filled = hasData(rec);
                const lvl = rec && typeof rec.score === 'number' ? levelOf(rec.score) : 'none';
                const cell = document.createElement('div');
                cell.className = 'heat-cell ' + bgClass(lvl);
                cell.dataset.stage = stage.key;
                cell.dataset.dept = dept.key;
                cell.dataset.level = lvl;
                cell.dataset.filled = filled ? '1' : '0';
                cell.dataset.search = searchBlob(stage, dept, rec);
                cell.innerHTML = cellInner(stage, dept, rec);
                cell.title = stage.name + ' — ' + dept.name;
                cell.addEventListener('click', function() {
                    selectCell(key);
                });
                cell.addEventListener('mouseenter', function() { onCellHover(key); });
                cell.addEventListener('mouseleave', function() { onCellLeave(key); });
                heatmapGrid.appendChild(cell);
                cellEls.push(cell);
            });
        });

        if (state.selectedKey) {
            const selected = getCellByKey(state.selectedKey);
            if (selected) selected.classList.add('selected');
            else clearSelection();
        }
        applyFilters();
        scheduleRenderConnections();
    }

    function getCellByKey(key) {
        if (!key) return null;
        const parts = key.split(':');
        return cellEls.find(c => c.dataset.stage === parts[0] && c.dataset.dept === parts[1]) || null;
    }

    function refreshCell(key) {
        const cell = getCellByKey(key);
        if (!cell) return;
        const stage = stageByKey(cell.dataset.stage);
        const dept = deptByKey(cell.dataset.dept);
        const rec = surveyData[key];
        const filled = hasData(rec);
        const lvl = rec && typeof rec.score === 'number' ? levelOf(rec.score) : 'none';
        cell.className = 'heat-cell ' + bgClass(lvl) + (state.selectedKey === key ? ' selected' : '');
        cell.dataset.level = lvl;
        cell.dataset.filled = filled ? '1' : '0';
        cell.dataset.search = searchBlob(stage, dept, rec);
        cell.innerHTML = cellInner(stage, dept, rec);
        applyCellFilters(cell);
    }

    // ============================================================
    // KPI / СВОДКА
    // ============================================================
    function toolStats() {
        const counts = {};
        filledKeys().forEach(k => {
            (surveyData[k].tools || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; });
        });
        let top = null;
        tools.forEach(t => {
            const count = counts[t.key] || 0;
            if (count > 0 && (!top || count > top.count)) top = { key: t.key, name: t.name, count: count };
        });
        return top;
    }

    function updateKpis() {
        const filled = filledCount();
        const pct = TOTAL_CELLS ? Math.round(filled / TOTAL_CELLS * 100) : 0;
        const scores = filledKeys().map(k => surveyData[k].score).filter(s => typeof s === 'number');
        const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
        const bottlenecks = filledKeys().filter(k => {
            const s = surveyData[k].score;
            return typeof s === 'number' && s <= 40;
        }).length;
        const top = toolStats();
        const topPct = top && filled ? Math.round(top.count / filled * 100) : 0;

        const kpis = [
            { icon: 'fa-clipboard-check', value: filled + ' / ' + TOTAL_CELLS, label: 'Заполнено ' + filled + ' из ' + TOTAL_CELLS + ' (' + pct + '%)' },
            { icon: 'fa-gauge-high', value: avg === null ? '—' : avg + '%', label: 'Средний уровень (по оценкам)' },
            { icon: 'fa-screwdriver-wrench', value: top ? esc(top.name) : '—', label: top ? 'Преобладает · ' + topPct + '% ячеек' : 'Инструменты не указаны' },
            { icon: 'fa-triangle-exclamation', value: String(bottlenecks), label: 'Узких мест (≤ 40%)' }
        ];
        kpiStrip.innerHTML = kpis.map(k =>
            '<div class="kpi-card"><div class="kpi-icon"><i class="fas ' + k.icon + '"></i></div>'
            + '<div class="kpi-text"><b>' + k.value + '</b><span>' + k.label + '</span></div></div>'
        ).join('');

        summaryValue.innerHTML = filled + ' <small>/ ' + TOTAL_CELLS + '</small>';
        summaryBar.style.width = pct + '%';
    }

    function updateSidebarCounts() {
        const keys = departments.filter(d => state.visibleDepts.has(d.key)).map(d => d.key);
        const counts = { low: 0, basic: 0, medium: 0, high: 0, max: 0, none: 0 };
        stages.forEach(stage => {
            keys.forEach(k => {
                const rec = surveyData[keyOf(stage.key, k)];
                const lvl = rec && typeof rec.score === 'number' ? levelOf(rec.score) : 'none';
                counts[lvl]++;
            });
        });
        Object.keys(counts).forEach(k => {
            const el = levelFiltersEl.querySelector('[data-count="' + k + '"]');
            if (el) el.textContent = counts[k];
        });
    }

    function updateStageStatsUI() {
        stages.forEach(stage => {
            const st = stageStats(stage);
            const avgEl = heatmapGrid.querySelector('.row-header[data-stage-key="' + stage.key + '"] .row-avg');
            if (avgEl) avgEl.textContent = 'Заполнено: ' + st.filled + ' из ' + departments.length;
            const dot = stageNavEl.querySelector('.nav-item[data-stage-key="' + stage.key + '"] .status-dot');
            if (dot) {
                dot.className = 'status-dot ' + st.level;
                dot.title = 'Заполнено ' + st.filled + ' из ' + departments.length;
            }
        });
    }

    // ============================================================
    // ПАНЕЛЬ ДЕТАЛЕЙ
    // ============================================================
    function updateEmptyHint() {
        if (!detailEmpty) return;
        const icon = detailEmpty.querySelector('i');
        const title = detailEmpty.querySelector('h3');
        const text = detailEmpty.querySelector('p');
        if (state.mode === 'fill') {
            if (icon) icon.className = 'fas fa-pen-to-square';
            if (title) title.textContent = 'Режим заполнения';
            if (text) text.textContent = 'Кликните по ячейке, чтобы ответить на вопросы оценки, указать инструменты, трудозатраты, боли и пожелания.';
        } else {
            if (icon) icon.className = 'fas fa-eye';
            if (title) title.textContent = 'Режим просмотра';
            if (text) text.textContent = 'Кликните по ячейке, чтобы посмотреть сохранённые ответы. Для ввода данных переключитесь в режим заполнения.';
        }
    }

    function setMode(mode) {
        state.mode = mode;
        modeSwitchEl.querySelectorAll('[data-mode]').forEach(b => {
            b.classList.toggle('active', b.dataset.mode === mode);
        });
        if (mode !== 'view') { state.hoveredKey = null; }
        const wrap = document.getElementById('showAllLinksWrap');
        if (wrap) wrap.style.display = mode === 'view' ? '' : 'none';
        if (mode !== 'view' && connStatsEl) connStatsEl.hidden = true;
        updateEmptyHint();
        if (state.selectedKey) renderDetailForKey(state.selectedKey);
        scheduleRenderConnections();
    }

    function selectCell(key) {
        state.selectedKey = key;
        cellEls.forEach(c => {
            c.classList.toggle('selected', keyOf(c.dataset.stage, c.dataset.dept) === key);
        });
        renderDetailForKey(key);
    }

    function clearSelection() {
        state.selectedKey = null;
        cellEls.forEach(c => c.classList.remove('selected'));
        detailContent.hidden = true;
        detailContent.innerHTML = '';
        detailEmpty.hidden = false;
        updateEmptyHint();
    }

    function renderDetailForKey(key) {
        const parts = key.split(':');
        const stage = stageByKey(parts[0]);
        const dept = deptByKey(parts[1]);
        if (!stage || !dept) { clearSelection(); return; }
        detailEmpty.hidden = true;
        detailContent.hidden = false;
        if (state.mode === 'fill') renderForm(key, stage, dept);
        else renderReadOnly(key, stage, dept);
        detailPanel.scrollTop = 0;
    }

    function detailHead(stage, dept, rec) {
        const score = rec && typeof rec.score === 'number' ? rec.score : null;
        const lvl = score !== null ? levelOf(score) : 'none';
        const scoreHtml = score !== null
            ? score + '%<span>' + levelName(lvl) + '</span>'
            : (hasData(rec) ? 'Не рассчитано' : 'Не заполнено');
        const color = score !== null ? levelColor(lvl) : '#8a96a6';
        return '<div class="detail-head">'
            + '<div class="detail-kicker">Этап · ' + esc(stage.sub) + '</div>'
            + '<div class="detail-title">' + esc(stage.name) + '</div>'
            + '<div class="detail-sub">' + esc(dept.name) + ' · ' + esc(dept.sub) + '</div>'
            + '<div class="detail-score" id="detailScore" style="color:' + color + '">' + scoreHtml + '</div>'
            + '</div>';
    }

    function factorAnswersHtml(rec) {
        return ASSESSMENT_FACTORS.map(f => {
            const opt = factorOption(f.id, rec && rec.factors ? rec.factors[f.id] : null);
            return '<div class="kv"><span>' + esc(f.title) + ' · ' + Math.round(f.weight * 100) + '%</span><b>'
                + (opt ? esc(opt.label) : '—') + '</b></div>';
        }).join('');
    }

    function renderReadOnly(key, stage, dept) {
        const rec = surveyData[key];
        const filled = hasData(rec);
        let html = detailHead(stage, dept, rec);

        if (!filled) {
            html += '<div class="detail-section">'
                + '<p class="detail-text">Ячейка ещё не заполнена. Переключитесь в режим заполнения или нажмите кнопку ниже.</p>'
                + '</div>'
                + '<div class="form-actions"><button type="button" class="form-action primary" data-action="edit"><i class="fas fa-pen"></i> Заполнить ячейку</button></div>';
            detailContent.innerHTML = html;
            return;
        }

        const selectedTools = (rec.tools || []).map(t => toolByKey(t)).filter(Boolean);
        const toolsHtml = selectedTools.length
            ? '<div class="tag-row">' + selectedTools.map(t => '<span class="tag on"><i class="fas ' + t.icon + '"></i> ' + esc(t.name) + '</span>').join('') + '</div>'
            : '<p class="detail-text">Не указаны</p>';

        let linksHtml = '';
        if (hasValue(rec.link)) {
            const isUrl = /^https?:\/\//i.test(rec.link);
            linksHtml += isUrl
                ? '<p class="detail-text"><a href="' + esc(rec.link) + '" target="_blank" rel="noopener" style="color:#d4a34a">' + esc(rec.link) + '</a></p>'
                : '<p class="detail-text">' + esc(rec.link) + '</p>';
        }
        if (rec.attachment) {
            linksHtml += rec.attachment.data
                ? '<p class="detail-text"><a href="' + rec.attachment.data + '" download="' + esc(rec.attachment.name) + '" style="color:#d4a34a"><i class="fas fa-paperclip"></i> ' + esc(rec.attachment.name) + '</a></p>'
                : '<p class="detail-text"><i class="fas fa-paperclip"></i> ' + esc(rec.attachment.name) + '</p>';
        }
        if (!linksHtml) linksHtml = '<p class="detail-text">Не указаны</p>';

        const freq = freqByKey(rec.frequency);
        const kv = [
            ['Частота выполнения', freq ? freq.name : '—'],
            ['Задействовано лиц', rec.people !== null ? rec.people + ' чел.' : '—'],
            ['Трудозатраты на цикл', rec.hours !== null ? rec.hours + (rec.hoursUnit === 'days' ? ' дн.' : ' ч.') : '—'],
            ['Пиковые периоды', hasValue(rec.peak) ? rec.peak : '—']
        ];
        const kvHtml = '<div class="kv-grid">' + kv.map(p =>
            '<div class="kv"><span>' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></div>'
        ).join('') + '</div>';

        const qs = getSpecificQuestions(stage.key, dept.key);
        const answered = qs.filter(q => hasValue(rec.specific[q.id]));
        const specificHtml = answered.length
            ? answered.map(q => '<div class="kv" style="margin-bottom:7px"><span>' + esc(q.label) + '</span><b>' + esc(rec.specific[q.id]) + '</b></div>').join('')
            : '<p class="detail-text">Ответы не заполнены</p>';

        html += '<div class="detail-section">'
            + '<div class="assessment-blocks">'
            + '<div class="assessment-block"><div class="assessment-head"><span class="assessment-title"><i class="fas fa-right-to-bracket" style="color:var(--accent);margin-right:6px"></i>Вход</span><span class="assessment-weight">Что поступает</span></div>'
            + '<div class="assessment-question">Данные/материалы, которые поступают на этот этап.</div>'
            + flowReadHtml(rec, 'input', stage) + '</div>'
            + '<div class="assessment-block"><div class="assessment-head"><span class="assessment-title"><i class="fas fa-right-from-bracket" style="color:var(--accent);margin-right:6px"></i>Выход</span><span class="assessment-weight">Что передаётся</span></div>'
            + '<div class="assessment-question">Результаты, которые передаются дальше.</div>'
            + flowReadHtml(rec, 'output', stage) + '</div>'
            + '</div></div>'
            + '<div class="detail-section"><h4><i class="fas fa-calculator"></i> Оценка автоматизации</h4>'
            + '<div class="kv-grid">' + factorAnswersHtml(rec) + '</div></div>'
            + '<div class="detail-section"><h4><i class="fas fa-screwdriver-wrench"></i> Используемые инструменты</h4>' + toolsHtml + '</div>'
            + '<div class="detail-section"><h4><i class="fas fa-link"></i> Ссылка и файл</h4>' + linksHtml + '</div>'
            + '<div class="detail-section"><h4><i class="fas fa-clock"></i> Трудозатраты и время</h4>' + kvHtml + '</div>'
            + '<div class="detail-section"><h4><i class="fas fa-triangle-exclamation"></i> Типичные ошибки (боли)</h4><p class="detail-text">' + (hasValue(rec.pains) ? esc(rec.pains) : '—') + '</p></div>'
            + '<div class="detail-section"><h4><i class="fas fa-lightbulb"></i> Пожелания к автоматизации</h4><p class="detail-text">' + (hasValue(rec.wishes) ? esc(rec.wishes) : '—') + '</p></div>'
            + '<div class="detail-section"><h4><i class="fas fa-circle-question"></i> Специфические вопросы</h4>' + specificHtml + '</div>'
            + '<div class="detail-note"><i class="fas fa-clock-rotate-left"></i> Обновлено: ' + esc(formatDate(rec.updatedAt)) + '</div>'
            + '<div class="form-actions">'
            + '<button type="button" class="form-action primary" data-action="edit"><i class="fas fa-pen"></i> Редактировать</button>'
            + '<button type="button" class="form-action danger" data-action="clear"><i class="fas fa-trash"></i> Очистить</button>'
            + '</div>';

        detailContent.innerHTML = html;
    }

    function flowReadHtml(rec, kind, stage) {
        const items = flowItems(rec, kind);
        if (!items.length) return '<p class="detail-text">Не указано</p>';
        return items.map(item => {
            const dep = deptByKey(String(item.deptId));
            const st = stageByKey(String(item.stageId)) || stage;
            const name = dep ? dep.name : 'Подразделение';
            const info = hasValue(item.info) ? esc(item.info) : '<span style="color:#e88989">Информация не заполнена</span>';
            let fileHtml = '';
            if (item.attachment && item.attachment.name) {
                if (item.attachment.data) {
                    fileHtml = '<div class="flow-read-meta"><a href="' + item.attachment.data + '" download="' + esc(item.attachment.name) + '"><i class="fas fa-paperclip"></i> ' + esc(item.attachment.name) + '</a></div>';
                } else {
                    fileHtml = '<div class="flow-read-meta"><i class="fas fa-paperclip"></i> ' + esc(item.attachment.name) + '</div>';
                }
            }
            return '<div class="flow-read-item">'
                + '<div class="flow-read-head"><i class="fas ' + (kind === 'input' ? 'fa-right-to-bracket' : 'fa-right-from-bracket') + '"></i>' + esc(name) + '</div>'
                + '<div class="flow-read-meta" style="margin-bottom:4px;color:#a0adbb"><i class="fas fa-diagram-project"></i> Этап: ' + esc(st ? st.name : '—') + '</div>'
                + '<p>' + info + '</p>' + fileHtml + '</div>';
        }).join('');
    }

    function questionField(q, rec) {
        const val = rec.specific && rec.specific[q.id] ? rec.specific[q.id] : '';
        const attrs = ' data-specific="' + esc(q.id) + '"';
        if (q.type === 'select') {
            const opts = (q.options || []).map(o =>
                '<option value="' + esc(o) + '"' + (val === o ? ' selected' : '') + '>' + esc(o) + '</option>'
            ).join('');
            return '<select class="form-select"' + attrs + '><option value="">Выберите...</option>' + opts + '</select>';
        }
        if (q.type === 'textarea') {
            return '<textarea class="form-textarea"' + attrs + ' placeholder="' + esc(q.placeholder || '') + '">' + esc(val) + '</textarea>';
        }
        return '<input type="text" class="form-input"' + attrs + ' value="' + esc(val) + '" placeholder="' + esc(q.placeholder || '') + '">';
    }

    function factorBlock(f, rec) {
        const current = rec.factors && typeof rec.factors[f.id] === 'number' ? rec.factors[f.id] : null;
        const options = f.options.map(o => {
            const checked = current === o.value ? ' checked' : '';
            return '<label class="radio-option">'
                + '<input type="radio" name="factor-' + f.id + '" data-factor="' + f.id + '" value="' + o.value + '"' + checked + '>'
                + '<span><span class="radio-title">' + o.value + '% · ' + esc(o.label) + '</span>'
                + '<span class="radio-hint">' + esc(o.hint) + '</span></span></label>';
        }).join('');
        return '<div class="assessment-block" data-assessment="' + f.id + '">'
            + '<div class="assessment-head"><span class="assessment-title">' + esc(f.title) + '</span>'
            + '<span class="assessment-weight">Вес ' + Math.round(f.weight * 100) + '%</span></div>'
            + '<div class="assessment-question">' + esc(f.question) + '</div>'
            + '<div class="radio-list">' + options + '</div></div>';
    }

    function flowEditorHtml(rec, kind, stage) {
        const items = flowItems(rec, kind);
        const deptOptions = departments.map(d => '<option value="' + esc(d.key) + '">' + esc(d.name) + '</option>').join('');
        const listHtml = items.length ? items.map((item, idx) => {
            const dep = deptByKey(String(item.deptId));
            const name = dep ? dep.name : 'Подразделение';
            const info = typeof item.info === 'string' ? item.info : '';
            const file = item.attachment;
            const stageId = String(item.stageId || stage.key || '');
            const stageOptions = stages.map(st =>
                '<option value="' + esc(st.key) + '"' + (String(st.key) === stageId ? ' selected' : '') + '>' + esc(st.name) + '</option>'
            ).join('');
            const fileHtml = file && file.name
                ? '<span class="flow-file-name" title="' + esc(file.name) + '"><i class="fas fa-paperclip"></i> ' + esc(file.name) + '</span>'
                  + '<button type="button" class="link-btn danger" data-action="remove-flow-file" data-flow-kind="' + kind + '" data-flow-idx="' + idx + '">Удалить файл</button>'
                : '<span class="flow-file-name">Файл/форма не прикреплены</span>';
            return '<div class="flow-card" data-flow-kind="' + kind + '" data-flow-idx="' + idx + '">'
                + '<div class="flow-card-head"><div class="flow-card-title"><i class="fas fa-building"></i>' + esc(name) + '</div>'
                + '<button type="button" class="flow-remove" data-action="remove-flow" data-flow-kind="' + kind + '" data-flow-idx="' + idx + '" title="Убрать подразделение"><i class="fas fa-xmark"></i></button></div>'
                + '<div class="form-group" style="margin-bottom:8px"><label class="field-label">Этап</label>'
                + '<select class="form-select" data-flow-kind="' + kind + '" data-flow-idx="' + idx + '" data-flow-field="stageId"><option value="">Выберите этап...</option>' + stageOptions + '</select></div>'
                + '<div class="form-group" style="margin-bottom:8px"><label class="field-label">' + (kind === 'input' ? 'Что поступает на вход' : 'Что передаётся на выход') + '</label>'
                + '<textarea class="form-textarea" data-flow-kind="' + kind + '" data-flow-idx="' + idx + '" data-flow-field="info" placeholder="' + (kind === 'input' ? 'Опишите, что поступает от этого подразделения...' : 'Опишите, что передаётся этому подразделению...') + '">' + esc(info) + '</textarea></div>'
                + '<div class="flow-file-row">'
                + '<label class="file-btn"><i class="fas fa-paperclip"></i> ' + (file && file.name ? 'Заменить файл/форму' : 'Прикрепить файл/форму')
                + '<input type="file" data-flow-kind="' + kind + '" data-flow-idx="' + idx + '" data-flow-file="1" hidden accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.xls,.xlsx,.csv,.doc,.docx"></label>'
                + fileHtml + '</div>'
                + '</div>';
        }).join('') : '<div class="flow-empty">Подразделения не выбраны.</div>';

        return '<div class="flow-list" id="flow-' + kind + '-list">' + listHtml + '</div>'
            + '<div class="flow-add-row">'
            + '<select class="form-select" id="flow-' + kind + '-dept-select"><option value="">Подразделение...</option>' + deptOptions + '</select>'
            + '<select class="form-select" id="flow-' + kind + '-stage-select"><option value="">Этап...</option>' + stages.map(st => '<option value="' + esc(st.key) + '"' + (String(st.key) === String(stage.key) ? ' selected' : '') + '>' + esc(st.name) + '</option>').join('') + '</select>'
            + '<button type="button" class="btn-secondary" data-action="add-flow" data-flow-kind="' + kind + '"><i class="fas fa-plus"></i> Добавить</button>'
            + '</div>';
    }

    function renderForm(key, stage, dept) {
        const rec = surveyData[key] || emptyRecord();
        const qs = getSpecificQuestions(stage.key, dept.key);

        const assessmentHtml = ASSESSMENT_FACTORS.map(f => factorBlock(f, rec)).join('');

        const toolsHtml = tools.map(t =>
            '<label class="check-option"><input type="checkbox" data-field="tools" value="' + t.key + '"'
            + ((rec.tools || []).indexOf(t.key) >= 0 ? ' checked' : '') + '>'
            + '<i class="fas ' + t.icon + '"></i><span>' + esc(t.name) + '</span></label>'
        ).join('');

        const freqOptions = frequencies.map(f =>
            '<option value="' + f.key + '"' + (rec.frequency === f.key ? ' selected' : '') + '>' + f.name + '</option>'
        ).join('');

        const attachmentHtml = rec.attachment
            ? '<div class="file-row"><span class="file-name" title="' + esc(rec.attachment.name) + '"><i class="fas fa-paperclip"></i> ' + esc(rec.attachment.name) + '</span>'
              + '<button type="button" class="link-btn danger" data-action="remove-attachment">Удалить</button></div>'
            : '<div class="file-row"><span class="file-name">Файл не выбран</span></div>';

        const specificHtml = qs.length
            ? '<div class="detail-section"><h4><i class="fas fa-circle-question"></i> Специфические вопросы</h4>'
              + qs.map(q => '<div class="form-group"><label class="field-label">' + esc(q.label) + '</label>' + questionField(q, rec) + '</div>').join('')
              + '</div>'
            : '';

        detailContent.innerHTML =
            detailHead(stage, dept, rec)
            + '<div class="detail-section">'
            + '<div class="assessment-blocks">'
            + '<div class="assessment-block"><div class="assessment-head"><span class="assessment-title"><i class="fas fa-right-to-bracket" style="color:var(--accent);margin-right:6px"></i>Вход</span><span class="assessment-weight">Что поступает</span></div>'
            + '<div class="assessment-question">Выберите этап и подразделения, от которых поступают данные/материалы. Для каждого обязательно укажите, что поступает.</div>'
            + flowEditorHtml(rec, 'input', stage) + '</div>'
            + '<div class="assessment-block"><div class="assessment-head"><span class="assessment-title"><i class="fas fa-right-from-bracket" style="color:var(--accent);margin-right:6px"></i>Выход</span><span class="assessment-weight">Что передаётся</span></div>'
            + '<div class="assessment-question">Выберите этап и подразделения, которым передаётся результат. Для каждого обязательно укажите, что передаётся.</div>'
            + flowEditorHtml(rec, 'output', stage) + '</div>'
            + '</div></div>'
            + '<div class="detail-section">'
            + '<h4><i class="fas fa-calculator"></i> Оценка автоматизации</h4>'
            + '<div class="form-group"><label class="field-label">Итоговый уровень автоматизации</label>'
            + '<div class="assessment-result">'
            + '<div class="level-current" id="formLevelCurrent"><b id="formLevelValue">—</b><span id="formLevelName">Не рассчитано</span></div>'
            + '<input type="text" class="form-input assessment-readonly" id="formLevelInput" readonly value="Ответьте на 3 вопроса" aria-label="Итоговый уровень автоматизации">'
            + '</div><div class="assessment-formula">Формула: способ × 50% + передача × 30% + проверка × 20%</div></div>'
            + '<div class="assessment-blocks" style="margin-top:10px">' + assessmentHtml + '</div>'
            + '</div>'
            + '<div class="detail-section"><h4><i class="fas fa-screwdriver-wrench"></i> Инструменты и доступность</h4>'
            + '<div class="form-group"><label class="field-label">Используемые инструменты (мультивыбор)</label>'
            + '<div class="check-grid">' + toolsHtml + '</div></div>'
            + '<div class="form-group"><label class="field-label">Ссылка на шаблон / скан (Google Drive, Яндекс.Диск)</label>'
            + '<input type="url" class="form-input" data-field="link" value="' + esc(rec.link || '') + '" placeholder="https://..."></div>'
            + '<div class="form-group"><label class="field-label">Файл (картинка, Excel, PDF)</label>'
            + '<label class="file-btn"><i class="fas fa-paperclip"></i> ' + (rec.attachment ? 'Заменить файл' : 'Прикрепить файл')
            + '<input type="file" id="attachmentInput" hidden accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.xls,.xlsx,.csv,.doc,.docx"></label>'
            + attachmentHtml + '</div>'
            + '</div>'
            + '<div class="detail-section"><h4><i class="fas fa-clock"></i> Трудозатраты и время</h4>'
            + '<div class="form-row">'
            + '<div class="form-group"><label class="field-label">Частота выполнения</label><select class="form-select" data-field="frequency"><option value="">Выберите...</option>' + freqOptions + '</select></div>'
            + '<div class="form-group"><label class="field-label">Количество задействованных лиц (чел.)</label><input type="number" min="0" step="1" class="form-input" data-field="people" value="' + (rec.people !== null ? rec.people : '') + '" placeholder="0"></div>'
            + '</div>'
            + '<div class="form-row">'
            + '<div class="form-group"><label class="field-label">Трудозатраты на 1 цикл</label><input type="number" min="0" step="0.5" class="form-input" data-field="hours" value="' + (rec.hours !== null ? rec.hours : '') + '" placeholder="0"></div>'
            + '<div class="form-group"><label class="field-label">Единица</label><select class="form-select" data-field="hoursUnit"><option value="hours"' + (rec.hoursUnit !== 'days' ? ' selected' : '') + '>Часы</option><option value="days"' + (rec.hoursUnit === 'days' ? ' selected' : '') + '>Дни</option></select></div>'
            + '</div>'
            + '<div class="form-group"><label class="field-label">Пиковые периоды</label><input type="text" class="form-input" data-field="peak" value="' + esc(rec.peak || '') + '" placeholder="Например, начало семестра"></div>'
            + '</div>'
            + '<div class="detail-section"><h4><i class="fas fa-triangle-exclamation"></i> Проблемы и пожелания</h4>'
            + '<div class="form-group"><label class="field-label">Типичные ошибки (боли)</label><textarea class="form-textarea" data-field="pains" placeholder="Что чаще всего идёт не так?">' + esc(rec.pains || '') + '</textarea></div>'
            + '<div class="form-group"><label class="field-label">Пожелания к автоматизации (что хотим получить)</label><textarea class="form-textarea" data-field="wishes" placeholder="Каких улучшений ждут сотрудники?">' + esc(rec.wishes || '') + '</textarea></div>'
            + '</div>'
            + specificHtml
            + '<div class="form-note"><i class="fas fa-database"></i> Черновик автоматически сохраняется в localStorage. Итоговый уровень рассчитывается по формуле и тоже сохраняется.</div>'
            + '<div class="form-actions">'
            + '<button type="button" class="form-action danger" data-action="clear"><i class="fas fa-trash"></i> Очистить ячейку</button>'
            + '<button type="button" class="form-action primary" data-action="save-close"><i class="fas fa-floppy-disk"></i> Сохранить</button>'
            + '</div>';

        updateAssessmentUI(rec);
    }

    function formatDate(iso) {
        if (!iso) return '—';
        try {
            return new Date(iso).toLocaleString('ru-RU', {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });
        } catch (e) { return '—'; }
    }

    function updateDetailScore(rec) {
        const el = detailContent.querySelector('#detailScore');
        if (!el) return;
        const score = rec && typeof rec.score === 'number' ? rec.score : null;
        const lvl = score !== null ? levelOf(score) : 'none';
        el.style.color = score !== null ? levelColor(lvl) : '#8a96a6';
        el.innerHTML = score !== null
            ? score + '%<span>' + levelName(lvl) + '</span>'
            : (hasData(rec) ? 'Не рассчитано' : 'Не заполнено');
    }

    function updateAssessmentUI(rec) {
        const computed = computeAssessment(rec && rec.factors ? rec.factors : {});
        const meta = computed !== null ? levelMeta(levelOf(computed)) : null;
        const valueEl = detailContent.querySelector('#formLevelValue');
        const nameEl = detailContent.querySelector('#formLevelName');
        const input = detailContent.querySelector('#formLevelInput');
        if (valueEl) {
            valueEl.textContent = computed !== null ? computed + '%' : '—';
            valueEl.style.color = meta ? meta.color : '#8a96a6';
        }
        if (nameEl) nameEl.textContent = meta ? meta.name : 'Не рассчитано';
        if (input) {
            input.value = computed !== null ? computed + '% · ' + meta.name : 'Ответьте на 3 вопроса';
            input.style.color = meta ? meta.color : '#8a96a6';
            input.style.borderColor = meta ? meta.color : '#2f3540';
        }
        updateDetailScore(rec);
    }

    function commitDetailField(el) {
        const key = state.selectedKey;
        if (!key) return;
        const stageKey = key.split(':')[0];
        const rec = ensureRecord(key);
        const field = el.dataset.field;

        if (el.dataset.factor) {
            if (el.type === 'radio' && !el.checked) return;
            const f = FACTOR_BY_ID[el.dataset.factor];
            const v = Number(el.value);
            if (!f || !f.options.some(o => o.value === v)) return;
            rec.factors = rec.factors || {};
            rec.factors[f.id] = v;
            cleanUpRecord(key);
            persist(key);
            updateAssessmentUI(rec);
            refreshCell(key);
            updateStageStatsUI();
            updateKpis();
            updateSidebarCounts();
            return;
        }
        if (el.dataset.flowField) {
            const kind = el.dataset.flowKind === 'input' ? 'inputs' : 'outputs';
            const idx = Number(el.dataset.flowIdx);
            const arr = Array.isArray(rec[kind]) ? rec[kind] : [];
            if (!arr[idx]) return;
            const field = el.dataset.flowField;
            if (field === 'stageId') arr[idx].stageId = el.value;
            else arr[idx].info = el.value;
            cleanUpRecord(key);
            persist(key);
            refreshCell(key);
            updateStageStatsUI();
            updateKpis();
            updateSidebarCounts();
            scheduleRenderConnections();
            return;
        }
        if (el.dataset.specific) {
            rec.specific[el.dataset.specific] = el.value;
        } else if (field === 'tools') {
            rec.tools = Array.from(detailContent.querySelectorAll('input[data-field="tools"]:checked')).map(x => x.value);
        } else if (field === 'frequency') {
            rec.frequency = el.value || '';
        } else if (field === 'people') {
            rec.people = toNumOrNull(el.value);
        } else if (field === 'hours') {
            rec.hours = toNumOrNull(el.value);
        } else if (field === 'hoursUnit') {
            rec.hoursUnit = el.value === 'days' ? 'days' : 'hours';
        } else if (field === 'link') {
            rec.link = el.value.trim();
        } else if (field === 'peak') {
            rec.peak = el.value;
        } else if (field === 'pains') {
            rec.pains = el.value;
        } else if (field === 'wishes') {
            rec.wishes = el.value;
        } else {
            return;
        }

        cleanUpRecord(key);
        persist(key);
        refreshCell(key);
        updateStageStatsUI();
        updateKpis();
        updateSidebarCounts();
        if (!surveyData[key] && state.selectedKey === key) {
            // Все поля очищены — оставляем панель в режиме заполнения с пустой формой.
            renderForm(key, stageByKey(stageKey), deptByKey(key.split(':')[1]));
            detailPanel.scrollTop = 0;
        }
    }

    function handleFile(file) {
        const key = state.selectedKey;
        if (!key || !file) return;
        if (file.size > MAX_ATTACHMENT) {
            toast('Файл больше 1.5 МБ — прикрепите ссылку на облако');
            if (importFile) importFile.value = '';
            const input = document.getElementById('attachmentInput');
            if (input) input.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = function() {
            const rec = ensureRecord(key);
            rec.attachment = {
                name: file.name,
                type: file.type || '',
                size: file.size,
                data: String(reader.result || '')
            };
            cleanUpRecord(key);
            persist(key);
            refreshCell(key);
            updateStageStatsUI();
            updateKpis();
            updateSidebarCounts();
            renderDetailForKey(key);
            toast('Файл прикреплён');
        };
        reader.onerror = function() { toast('Не удалось прочитать файл'); };
        reader.readAsDataURL(file);
    }

    function addFlowItem(kind) {
        const key = state.selectedKey;
        if (!key) return;
        const deptSelect = document.getElementById('flow-' + (kind === 'input' ? 'input' : 'output') + '-dept-select');
        const stageSelect = document.getElementById('flow-' + (kind === 'input' ? 'input' : 'output') + '-stage-select');
        const deptId = deptSelect ? String(deptSelect.value || '') : '';
        const stageId = stageSelect ? String(stageSelect.value || '') : '';
        if (!deptId) { toast('Выберите подразделение'); return; }
        if (!stageId) { toast('Выберите этап'); return; }
        const rec = ensureRecord(key);
        const listName = kind === 'input' ? 'inputs' : 'outputs';
        rec[listName] = Array.isArray(rec[listName]) ? rec[listName] : [];
        if (rec[listName].some(i => String(i.deptId) === deptId && String(i.stageId || '') === stageId)) { toast('Эта связка этап+подразделение уже выбрана'); return; }
        rec[listName].push({ deptId: deptId, stageId: stageId, info: '', attachment: null });
        cleanUpRecord(key);
        persist(key);
        refreshCell(key);
        updateStageStatsUI();
        updateKpis();
        updateSidebarCounts();
        renderDetailForKey(key);
        scheduleRenderConnections();
    }

    function removeFlowItem(kind, idx) {
        const key = state.selectedKey;
        if (!key) return;
        const rec = ensureRecord(key);
        const listName = kind === 'input' ? 'inputs' : 'outputs';
        const arr = Array.isArray(rec[listName]) ? rec[listName] : [];
        if (idx < 0 || idx >= arr.length) return;
        arr.splice(idx, 1);
        rec[listName] = arr;
        cleanUpRecord(key);
        persist(key);
        refreshCell(key);
        updateStageStatsUI();
        updateKpis();
        updateSidebarCounts();
        renderDetailForKey(key);
        scheduleRenderConnections();
    }

    function removeFlowFile(kind, idx) {
        const key = state.selectedKey;
        if (!key) return;
        const rec = ensureRecord(key);
        const listName = kind === 'input' ? 'inputs' : 'outputs';
        const arr = Array.isArray(rec[listName]) ? rec[listName] : [];
        if (!arr[idx]) return;
        arr[idx].attachment = null;
        cleanUpRecord(key);
        persist(key);
        refreshCell(key);
        updateStageStatsUI();
        updateKpis();
        updateSidebarCounts();
        renderDetailForKey(key);
        scheduleRenderConnections();
    }

    function handleFlowFile(kind, idx, file) {
        const key = state.selectedKey;
        if (!key || !file) return;
        if (file.size > MAX_ATTACHMENT) { toast('Файл больше 1.5 МБ — прикрепите ссылку на облако'); return; }
        const reader = new FileReader();
        reader.onload = function() {
            const rec = ensureRecord(key);
            const listName = kind === 'input' ? 'inputs' : 'outputs';
            const arr = Array.isArray(rec[listName]) ? rec[listName] : [];
            if (!arr[idx]) return;
            arr[idx].attachment = {
                name: file.name,
                type: file.type || '',
                size: file.size,
                data: String(reader.result || '')
            };
            cleanUpRecord(key);
            persist(key);
            refreshCell(key);
            updateStageStatsUI();
            updateKpis();
            updateSidebarCounts();
            renderDetailForKey(key);
            scheduleRenderConnections();
            toast('Файл прикреплён');
        };
        reader.onerror = function() { toast('Не удалось прочитать файл'); };
        reader.readAsDataURL(file);
    }

    function collectCurrentFormData() {
        const key = state.selectedKey;
        if (!key) return null;
        const rec = ensureRecord(key);
        rec.factors = rec.factors || {};
        detailContent.querySelectorAll('[data-factor]').forEach(el => {
            if (el.type === 'radio' && !el.checked) return;
            const f = FACTOR_BY_ID[el.dataset.factor];
            const v = Number(el.value);
            if (f && f.options.some(o => o.value === v)) rec.factors[f.id] = v;
        });
        rec.tools = Array.from(detailContent.querySelectorAll('input[data-field="tools"]:checked')).map(x => x.value);
        const linkEl = detailContent.querySelector('[data-field="link"]');
        if (linkEl) rec.link = linkEl.value.trim();
        const freqEl = detailContent.querySelector('[data-field="frequency"]');
        if (freqEl) rec.frequency = freqEl.value || '';
        const peopleEl = detailContent.querySelector('[data-field="people"]');
        if (peopleEl) rec.people = toNumOrNull(peopleEl.value);
        const hoursEl = detailContent.querySelector('[data-field="hours"]');
        if (hoursEl) rec.hours = toNumOrNull(hoursEl.value);
        const hoursUnitEl = detailContent.querySelector('[data-field="hoursUnit"]');
        if (hoursUnitEl) rec.hoursUnit = hoursUnitEl.value === 'days' ? 'days' : 'hours';
        const peakEl = detailContent.querySelector('[data-field="peak"]');
        if (peakEl) rec.peak = peakEl.value;
        const painsEl = detailContent.querySelector('[data-field="pains"]');
        if (painsEl) rec.pains = painsEl.value;
        const wishesEl = detailContent.querySelector('[data-field="wishes"]');
        if (wishesEl) rec.wishes = wishesEl.value;
        rec.specific = rec.specific || {};
        detailContent.querySelectorAll('[data-specific]').forEach(el => { rec.specific[el.dataset.specific] = el.value; });
        detailContent.querySelectorAll('[data-flow-field]').forEach(el => {
            const kind = el.dataset.flowKind === 'input' ? 'inputs' : 'outputs';
            const idx = Number(el.dataset.flowIdx);
            const arr = Array.isArray(rec[kind]) ? rec[kind] : [];
            if (!arr[idx]) return;
            const field = el.dataset.flowField;
            if (field === 'stageId') arr[idx].stageId = el.value;
            else arr[idx].info = el.value;
        });
        return rec;
    }

    function validateFlows(rec) {
        const missing = [];
        (rec.inputs || []).forEach(it => {
            const d = deptByKey(String(it.deptId));
            const st = stageByKey(String(it.stageId));
            if (!st) missing.push('Вход: выберите этап для ' + (d ? d.name : 'подразделения'));
            if (!hasValue(it.info)) missing.push('Вход: заполните информацию (' + (st ? st.name + ' / ' : '') + (d ? d.name : 'подразделение') + ')');
        });
        (rec.outputs || []).forEach(it => {
            const d = deptByKey(String(it.deptId));
            const st = stageByKey(String(it.stageId));
            if (!st) missing.push('Выход: выберите этап для ' + (d ? d.name : 'подразделения'));
            if (!hasValue(it.info)) missing.push('Выход: заполните информацию (' + (st ? st.name + ' / ' : '') + (d ? d.name : 'подразделение') + ')');
        });
        return missing;
    }

    async function saveCurrentCard(closeAfter) {
        const key = state.selectedKey;
        if (!key) return;
        const rec = collectCurrentFormData();
        if (!rec) return;
        const missing = validateFlows(rec);
        if (missing.length) {
            toast('Заполните информацию: ' + missing[0] + (missing.length > 1 ? (' (ещё ' + (missing.length - 1) + ')') : ''));
            // keep data but don't lose it
            cleanUpRecord(key);
            persistLocal();
            refreshCell(key);
            updateStageStatsUI();
            updateKpis();
            updateSidebarCounts();
            scheduleRenderConnections();
            try { await saveAssessment(key); } catch (e) { /* keep local */ }
            return;
        }
        cleanUpRecord(key);
        persistLocal();
        refreshCell(key);
        updateStageStatsUI();
        updateKpis();
        updateSidebarCounts();
        scheduleRenderConnections();
        try {
            await saveAssessment(key);
            toast('Карточка сохранена');
            if (closeAfter) clearSelection();
            else renderDetailForKey(key);
        } catch (e) {
            toast('Ошибка сохранения: ' + (e && e.message ? e.message : 'сервер недоступен'));
            renderDetailForKey(key);
        }
    }

    // ============================================================
    // ЭКСПОРТ / ИМПОРТ
    // ============================================================
    function exportJson() {
        const payload = {
            meta: {
                tool: 'UMS HeatMap',
                version: 1,
                exportedAt: nowIso(),
                cellsTotal: TOTAL_CELLS,
                cellsFilled: filledCount()
            },
            data: surveyData
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const date = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = 'ums_heatmap_survey_' + date + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('Отчёт выгружен: ' + filledCount() + ' заполненных ячеек');
    }

    function importJson(text) {
        try {
            const parsed = JSON.parse(text);
            const data = parsed && parsed.data ? parsed.data : parsed;
            if (!data || typeof data !== 'object') throw new Error('bad payload');
            const clean = {};
            Object.keys(data).forEach(k => {
                const parts = k.split(':');
                if (parts.length !== 2) return;
                if (!stageByKey(parts[0]) || !deptByKey(parts[1])) return;
                const rec = normalizeRecord(data[k]);
                if (hasData(rec)) clean[k] = rec;
            });
            const count = Object.keys(clean).length;
            if (!count) throw new Error('empty payload');
            if (!confirm('Импорт заменит текущие ответы (' + filledCount() + ' заполненных ячеек). Продолжить?')) return;
            // delete existing on server then import
            const oldKeys = Object.keys(surveyData);
            surveyData = clean;
            persistLocal();
            (async () => {
                for (const k of oldKeys) { if (!clean[k]) { try { await saveAssessment(k); } catch(e){} } }
                for (const k of Object.keys(clean)) { try { await saveAssessment(k); } catch(e){} }
                await reloadAll();
                toast('Импортировано: ' + count + ' ячеек');
            })().catch(e => toast('Ошибка импорта: ' + e.message));
            return;
        } catch (e) {
            toast('Не удалось импортировать JSON');
        }
    }

    // ============================================================
    // CRUD / AUTH
    // ============================================================
    const crudModal = document.getElementById('crudModal');
    const crudModalTitle = document.getElementById('crudModalTitle');
    const crudName = document.getElementById('crudName');
    const crudSub = document.getElementById('crudSub');
    const crudIcon = document.getElementById('crudIcon');
    const crudCancel = document.getElementById('crudCancel');
    const crudSave = document.getElementById('crudSave');
    let crudState = null;

    function openCrudModal(kind, item) {
        crudState = { kind, id: item ? item.id : null };
        crudModalTitle.textContent = (item ? 'Редактировать ' : 'Добавить ') + (kind === 'dept' ? 'подразделение' : 'этап');
        crudName.value = item ? (item.name || '') : '';
        crudSub.value = item ? (item.sub || '') : '';
        crudIcon.value = item ? (item.icon || '') : (kind === 'dept' ? 'fa-building' : 'fa-circle');
        crudModal.hidden = false;
        crudName.focus();
    }
    function closeCrudModal() { crudModal.hidden = true; crudState = null; }

    crudCancel.addEventListener('click', closeCrudModal);
    crudModal.addEventListener('click', (e) => { if (e.target === crudModal) closeCrudModal(); });

    crudSave.addEventListener('click', async () => {
        if (!crudState) return;
        const payload = { name: crudName.value.trim(), subLabel: crudSub.value.trim(), icon: crudIcon.value.trim() };
        if (!payload.name) { toast('Введите название'); return; }
        try {
            if (crudState.kind === 'dept') {
                if (crudState.id) await apiJson('/departments/' + crudState.id, { method:'PUT', body: JSON.stringify(payload) });
                else await apiJson('/departments', { method:'POST', body: JSON.stringify(payload) });
            } else {
                if (crudState.id) await apiJson('/stages/' + crudState.id, { method:'PUT', body: JSON.stringify(payload) });
                else await apiJson('/stages', { method:'POST', body: JSON.stringify(payload) });
            }
            closeCrudModal();
            await reloadAll();
            toast('Сохранено');
        } catch (e) { toast(e.message || 'Ошибка сохранения'); }
    });

    async function deleteDept(d) {
        if (!confirm('Удалить подразделение «' + d.name + '»? Данные оценок по нему будут удалены.')) return;
        try { await apiJson('/departments/' + d.id, { method:'DELETE' }); await reloadAll(); toast('Подразделение удалено'); }
        catch(e){ toast(e.message || 'Ошибка удаления'); }
    }
    async function deleteStage(s) {
        if (!confirm('Удалить этап «' + s.name + '»? Данные оценок по нему будут удалены.')) return;
        try { await apiJson('/stages/' + s.id, { method:'DELETE' }); await reloadAll(); toast('Этап удалён'); }
        catch(e){ toast(e.message || 'Ошибка удаления'); }
    }

    document.getElementById('addDeptBtn').addEventListener('click', () => openCrudModal('dept', null));
    document.getElementById('addStageBtn').addEventListener('click', () => openCrudModal('stage', null));

    document.getElementById('logoutBtn').addEventListener('click', () => {
        setAuth('', '');
        showLogin();
        toast('Вы вышли из системы');
    });

    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        const err = document.getElementById('loginError');
        err.textContent = '';
        try {
            const res = await fetch(API_BASE + '/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Ошибка входа');
            setAuth(data.token, data.username);
            await reloadAll();
        } catch (e2) {
            err.textContent = e2.message || 'Ошибка входа';
        }
    });

    async function reloadAll() {
        await loadStructure();
        await loadSurvey();
        renderStageNav();
        renderDeptToggles();
        renderLevelFilters();
        renderGrid();
        updateSidebarCounts();
        updateKpis();
        if (state.selectedKey) {
            const [sid, did] = state.selectedKey.split(':');
            if (!stageByKey(sid) || !deptByKey(did)) clearSelection();
            else renderDetailForKey(state.selectedKey);
        }
    }

    async function bootstrap() {
        try {
            if (!authToken) { showLogin(); return; }
            const me = await apiJson('/auth/me');
            setAuth(authToken, me.username || 'admin');
            await reloadAll();
        } catch (e) {
            showLogin();
        }
    }

    // ============================================================
    // РАЗМЕР ПАНЕЛЕЙ
    // ============================================================
    const PANEL_WIDTH_KEY = 'ums_heatmap_panel_width';
    const PANEL_MIN_WIDTH = 300;
    const PANEL_MAX_WIDTH = 760;

    function clampPanelWidth(width) {
        const viewportMax = Math.max(PANEL_MIN_WIDTH, Math.min(PANEL_MAX_WIDTH, window.innerWidth - 420));
        return Math.max(PANEL_MIN_WIDTH, Math.min(viewportMax, Math.round(width)));
    }

    function applyPanelWidth(width, save) {
        const w = clampPanelWidth(width);
        detailPanel.style.flexBasis = w + 'px';
        detailPanel.style.width = w + 'px';
        if (save) {
            try { localStorage.setItem(PANEL_WIDTH_KEY, String(w)); } catch (e) {}
        }
        return w;
    }

    (function restorePanelWidth() {
        try {
            const saved = Number(localStorage.getItem(PANEL_WIDTH_KEY));
            if (isFinite(saved) && saved > 0) applyPanelWidth(saved, false);
        } catch (e) {}
    })();

    let resizeState = null;
    panelResizer.addEventListener('pointerdown', function(e) {
        if (e.button !== 0) return;
        resizeState = { startX: e.clientX, startWidth: detailPanel.getBoundingClientRect().width };
        document.body.classList.add('is-resizing');
        try { panelResizer.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
    });
    panelResizer.addEventListener('pointermove', function(e) {
        if (!resizeState) return;
        applyPanelWidth(resizeState.startWidth + (resizeState.startX - e.clientX), false);
    });
    function finishResize(e) {
        if (!resizeState) return;
        resizeState = null;
        document.body.classList.remove('is-resizing');
        applyPanelWidth(detailPanel.getBoundingClientRect().width, true);
        try { panelResizer.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    panelResizer.addEventListener('pointerup', finishResize);
    panelResizer.addEventListener('pointercancel', finishResize);
    panelResizer.addEventListener('dblclick', function() {
        applyPanelWidth(window.innerWidth <= 1400 ? 330 : 350, true);
    });
    panelResizer.addEventListener('keydown', function(e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const delta = e.key === 'ArrowLeft' ? 20 : -20;
        applyPanelWidth(detailPanel.getBoundingClientRect().width + delta, true);
    });
    window.addEventListener('resize', function() {
        if (resizeState) return;
        const current = detailPanel.getBoundingClientRect().width;
        const clamped = clampPanelWidth(current);
        if (Math.abs(clamped - current) > 1) applyPanelWidth(clamped, false);
    });

    // Left sidebar resizer
    const LEFT_PANEL_KEY = 'ums_heatmap_left_panel_width';
    const LEFT_MIN = 260;
    const LEFT_MAX = 620;
    function clampLeftWidth(width) {
        const viewportMax = Math.max(LEFT_MIN, Math.min(LEFT_MAX, window.innerWidth - 520));
        return Math.max(LEFT_MIN, Math.min(viewportMax, Math.round(width)));
    }
    function applyLeftWidth(width, save) {
        if (!sidebarEl) return 340;
        const w = clampLeftWidth(width);
        sidebarEl.style.width = w + 'px';
        sidebarEl.style.flexBasis = w + 'px';
        if (save) { try { localStorage.setItem(LEFT_PANEL_KEY, String(w)); } catch (e) {} }
        return w;
    }
    (function restoreLeftWidth() {
        try {
            const saved = Number(localStorage.getItem(LEFT_PANEL_KEY));
            if (isFinite(saved) && saved > 0) applyLeftWidth(saved, false);
            else applyLeftWidth(340, false);
        } catch (e) { applyLeftWidth(340, false); }
    })();

    let leftResizeState = null;
    if (leftResizer && sidebarEl) {
        leftResizer.addEventListener('pointerdown', function(e) {
            if (e.button !== 0) return;
            leftResizeState = { startX: e.clientX, startWidth: sidebarEl.getBoundingClientRect().width };
            document.body.classList.add('is-resizing');
            try { leftResizer.setPointerCapture(e.pointerId); } catch (err) {}
            e.preventDefault();
        });
        leftResizer.addEventListener('pointermove', function(e) {
            if (!leftResizeState) return;
            applyLeftWidth(leftResizeState.startWidth + (e.clientX - leftResizeState.startX), false);
        });
        function finishLeftResize(e) {
            if (!leftResizeState) return;
            leftResizeState = null;
            document.body.classList.remove('is-resizing');
            applyLeftWidth(sidebarEl.getBoundingClientRect().width, true);
            try { leftResizer.releasePointerCapture(e.pointerId); } catch (err) {}
            scheduleRenderConnections();
        }
        leftResizer.addEventListener('pointerup', finishLeftResize);
        leftResizer.addEventListener('pointercancel', finishLeftResize);
        leftResizer.addEventListener('dblclick', function() { applyLeftWidth(340, true); scheduleRenderConnections(); });
        leftResizer.addEventListener('keydown', function(e) {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            const delta = e.key === 'ArrowRight' ? 20 : -20;
            applyLeftWidth(sidebarEl.getBoundingClientRect().width + delta, true);
            scheduleRenderConnections();
        });
        window.addEventListener('resize', function() {
            if (leftResizeState) return;
            const current = sidebarEl.getBoundingClientRect().width;
            const clamped = clampLeftWidth(current);
            if (Math.abs(clamped - current) > 1) applyLeftWidth(clamped, false);
        });
    }

    // ============================================================
    // СОБЫТИЯ
    // ============================================================
    modeSwitchEl.addEventListener('click', function(e) {
        const btn = e.target.closest('[data-mode]');
        if (btn) setMode(btn.dataset.mode);
    });

    detailContent.addEventListener('input', function(e) {
        const el = e.target.closest('[data-field],[data-specific],[data-factor],[data-flow-field]');
        if (!el || !state.selectedKey) return;
        if (el.type === 'file') return;
        commitDetailField(el);
    });

    detailContent.addEventListener('change', function(e) {
        if (e.target.id === 'attachmentInput') {
            const file = e.target.files && e.target.files[0];
            handleFile(file);
            return;
        }
        const flowFile = e.target.closest('[data-flow-file]');
        if (flowFile) {
            const file = flowFile.files && flowFile.files[0];
            handleFlowFile(flowFile.dataset.flowKind, Number(flowFile.dataset.flowIdx), file);
            return;
        }
        const el = e.target.closest('[data-field],[data-specific],[data-factor],[data-flow-field]');
        if (!el || !state.selectedKey) return;
        commitDetailField(el);
    });

    detailContent.addEventListener('click', function(e) {
        const actionEl = e.target.closest('[data-action]');
        if (actionEl) {
            const action = actionEl.dataset.action;
            if (action === 'edit') { setMode('fill'); return; }
            if (action === 'save-close') { saveCurrentCard(true); return; }
            if (action === 'close') { clearSelection(); return; }
            if (action === 'clear') {
                if (!state.selectedKey) return;
                if (!confirm('Очистить все данные этой ячейки?')) return;
                delete surveyData[state.selectedKey];
                persist(state.selectedKey);
                refreshCell(state.selectedKey);
                updateStageStatsUI();
                updateKpis();
                updateSidebarCounts();
                renderDetailForKey(state.selectedKey);
                scheduleRenderConnections();
                toast('Данные ячейки очищены');
                return;
            }
            if (action === 'remove-attachment') {
                if (!state.selectedKey) return;
                const rec = surveyData[state.selectedKey];
                if (!rec) return;
                rec.attachment = null;
                cleanUpRecord(state.selectedKey);
                persist(state.selectedKey);
                refreshCell(state.selectedKey);
                updateStageStatsUI();
                updateKpis();
                updateSidebarCounts();
                renderDetailForKey(state.selectedKey);
                toast('Файл удалён');
                return;
            }
            if (action === 'add-flow') {
                addFlowItem(actionEl.dataset.flowKind);
                return;
            }
            if (action === 'remove-flow') {
                removeFlowItem(actionEl.dataset.flowKind, Number(actionEl.dataset.flowIdx));
                return;
            }
            if (action === 'remove-flow-file') {
                removeFlowFile(actionEl.dataset.flowKind, Number(actionEl.dataset.flowIdx));
                return;
            }
        }

    });

    searchInput.addEventListener('input', function(e) {
        state.query = e.target.value.toLowerCase().trim();
        applyFilters();
    });

    hideNoDataEl.addEventListener('change', function() {
        state.hideUnfilled = this.checked;
        applyFilters();
        scheduleRenderConnections();
    });

    if (showAllLinksEl) {
        showAllLinksEl.addEventListener('change', function() {
            state.showAllLinks = this.checked;
            if (state.showAllLinks) state.hoveredKey = null;
            renderConnections();
        });
    }

    heatmapContainer.addEventListener('scroll', scheduleRenderConnections);
    window.addEventListener('resize', scheduleRenderConnections);
    heatmapGrid.addEventListener('mouseleave', function() {
        if (state.hoveredKey) { state.hoveredKey = null; renderConnections(); }
    });

    resetBtn.addEventListener('click', function() {
        state.level = null;
        state.query = '';
        state.hideUnfilled = false;
        state.visibleDepts = new Set(departments.map(d => d.key));
        searchInput.value = '';
        hideNoDataEl.checked = false;
        if (showAllLinksEl) showAllLinksEl.checked = false;
        state.showAllLinks = false;
        state.hoveredKey = null;
        document.querySelectorAll('[data-level-key]').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('#stageNav .nav-item').forEach(el => el.classList.remove('active'));
        clearSelection();
        renderDeptToggles();
        renderGrid();
        updateSidebarCounts();
        updateKpis();
        toast('Фильтры сброшены');
    });

    exportBtn.addEventListener('click', exportJson);
    importBtn.addEventListener('click', function() { importFile.click(); });
    importFile.addEventListener('change', function() {
        const file = this.files && this.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function() { importJson(String(reader.result || '')); };
        reader.onerror = function() { toast('Не удалось прочитать файл'); };
        reader.readAsText(file);
        this.value = '';
    });



    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') clearSelection();
    });

    // ============================================================
    // ИНИЦИАЛИЗАЦИЯ
    // ============================================================
    setMode('fill');
    bootstrap().then(() => {
        if (filledCount() > 0) toast('Загружены сохранённые ответы: ' + filledCount() + ' ячеек');
    });
})();

}
