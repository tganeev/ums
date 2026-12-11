'use client';

import { useEffect } from 'react';

const BODY_HTML = `
    <div class="login-overlay" id="loginOverlay">
        <div class="login-card">
            <div class="login-brand">
                <i class="fas fa-layer-group"></i>
                <div class="logo-text"><b>UMS</b><span>HeatMap</span></div>
            </div>
            <h2>Вход в систему</h2>
            <p>Введите учетные данные для доступа к инструменту обследования.</p>
            <form id="loginForm">
                <div class="form-group">
                    <label class="field-label">Логин</label>
                    <input type="text" class="form-input" id="loginUsername" autocomplete="username" value="admin">
                </div>
                <div class="form-group">
                    <label class="field-label">Пароль</label>
                    <input type="password" class="form-input" id="loginPassword" autocomplete="current-password" value="admin">
                </div>
                <div class="login-error" id="loginError"></div>
                <button type="submit" class="login-btn">Войти</button>
            </form>
        </div>
    </div>

    <div class="modal-overlay" id="crudModal" hidden>
        <div class="modal-card">
            <h3 id="crudModalTitle"></h3>
            <div class="form-group">
                <label class="field-label">Название</label>
                <input type="text" class="form-input" id="crudName">
            </div>
            <div class="form-group">
                <label class="field-label">Подпись / подзаголовок</label>
                <input type="text" class="form-input" id="crudSub">
            </div>
            <div class="form-group">
                <label class="field-label">Иконка FontAwesome (например, fa-building)</label>
                <input type="text" class="form-input" id="crudIcon" placeholder="fa-building">
            </div>
            <div class="modal-actions">
                <button type="button" class="btn-secondary" id="crudCancel">Отмена</button>
                <button type="button" class="btn-primary" id="crudSave">Сохранить</button>
            </div>
        </div>
    </div>

    <!-- ===== БОКОВАЯ ПАНЕЛЬ ===== -->
    <aside class="sidebar">
        <div class="logo">
            <div class="logo-row" style="width:100%">
                <i class="fas fa-layer-group"></i>
                <div class="logo-text">
                    <b>UMS</b>
                    <span>HeatMap</span>
                </div>
                <span class="user-badge" id="userBadge"></span>
                <button class="logout-btn" id="logoutBtn" title="Выйти"><i class="fas fa-right-from-bracket"></i></button>
            </div>
        </div>
        <div class="sidebar-content">
            <div class="search-box">
                <i class="fas fa-search"></i>
                <input type="text" id="searchInput" placeholder="Поиск по этапу или подразделению...">
            </div>

            <div class="nav-section">
                <div class="nav-header-row">
                    <div class="nav-header">Подпроцессы</div>
                    <button class="icon-btn" id="addStageBtn" title="Добавить подпроцесс"><i class="fas fa-plus"></i></button>
                </div>
                <div class="process-summary">
                    <div class="ps-label">Заполнено ячеек</div>
                    <div class="ps-value" id="summaryValue">0 <small>/ 80</small></div>
                    <div class="ps-bar"><span id="summaryBar" style="width:0%"></span></div>
                </div>
                <div id="stageNav"></div>
            </div>

            <div class="nav-section">
                <div class="nav-header-row">
                    <div class="nav-header">Подразделения</div>
                    <button class="icon-btn" id="addDeptBtn" title="Добавить подразделение"><i class="fas fa-plus"></i></button>
                </div>
                <div id="deptToggles"></div>
            </div>

            <div class="nav-section">
                <div class="nav-header">Уровни автоматизации</div>
                <div id="levelFilters"></div>
            </div>
        </div>
    </aside>

    <!-- ===== ОСНОВНАЯ ОБЛАСТЬ ===== -->
    <main class="main">
        <div class="topbar">
            <div class="topbar-left">
                <div class="topbar-title">Составление расписания / <span>Обследование</span></div>
                <div class="mode-switch" id="modeSwitch">
                    <button type="button" data-mode="view"><i class="fas fa-eye"></i> Режим просмотра</button>
                    <button type="button" data-mode="fill" class="active"><i class="fas fa-pen"></i> Режим заполнения</button>
                </div>
                <label class="topbar-checkbox">
                    <input type="checkbox" id="hideNoData"> Скрыть незаполненные
                </label>
            </div>
            <div class="topbar-actions">
                <button class="topbar-btn primary" id="exportBtn" title="Скачать все ответы в JSON">
                    <i class="fas fa-download"></i> <span class="btn-text">Выгрузить в JSON</span>
                </button>
                <button class="topbar-btn" id="importBtn" title="Загрузить ранее сохранённый JSON">
                    <i class="fas fa-upload"></i> <span class="btn-text">Импорт</span>
                </button>
                <button class="topbar-btn" id="resetBtn" title="Сбросить фильтры">
                    <i class="fas fa-sync-alt"></i> <span class="btn-text">Сброс</span>
                </button>
                <input type="file" id="importFile" accept="application/json,.json" hidden>
            </div>
        </div>

        <div class="kpi-strip" id="kpiStrip"></div>

        <div class="workspace">
            <div class="heatmap-container" id="heatmapContainer">
                <div class="heatmap-wrapper" id="heatmapWrapper">
                    <div class="col-headers" id="colHeaders"></div>
                    <div class="heatmap-grid" id="heatmapGrid"></div>
                </div>
            </div>

            <div class="panel-resizer" id="panelResizer" role="separator" aria-orientation="vertical"
                 aria-label="Изменить ширину панели" tabindex="0" title="Потяните, чтобы изменить ширину. Двойной клик — сброс"></div>

            <aside class="detail-panel" id="detailPanel">
                <div class="detail-empty" id="detailEmpty">
                    <i class="fas fa-pen-to-square"></i>
                    <h3>Режим заполнения</h3>
                    <p>Кликните по ячейке, чтобы заполнить оценку автоматизации, используемые инструменты, трудозатраты, боли и пожелания.</p>
                </div>
                <div class="detail-content" id="detailContent" hidden></div>
            </aside>
        </div>
    </main>

    <!-- Легенда -->
    <div class="legend-bar" id="legendBar">
        <span data-level-key="low"><span class="legend-dot" style="background:#e85d5d;"></span> Низкий (0–20%)</span>
        <span data-level-key="basic"><span class="legend-dot" style="background:#f0a84e;"></span> Базовый (21–40%)</span>
        <span data-level-key="medium"><span class="legend-dot" style="background:#f5d742;"></span> Средний (41–60%)</span>
        <span data-level-key="high"><span class="legend-dot" style="background:#7cc47f;"></span> Высокий (61–80%)</span>
        <span data-level-key="max"><span class="legend-dot" style="background:#2a7de1;"></span> Максимальный (81–100%)</span>
        <span data-level-key="none"><span class="legend-dot" style="background:#3a414d;border:1px dashed #6c7888;"></span> Не заполнено</span>
    </div>

    <div class="toast" id="toast"></div>
`;

export default function Home() {
  useEffect(() => {
    if (window.__umsBooted) return;
    window.__umsBooted = true;
    const s = document.createElement('script');
    s.src = '/app.js';
    s.async = false;
    document.body.appendChild(s);
    return () => {
      // keep booted to avoid double init in strict mode remounts
    };
  }, []);

  return <div id="ums-root" dangerouslySetInnerHTML={{ __html: BODY_HTML }} />;
}
