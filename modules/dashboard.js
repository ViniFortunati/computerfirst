/**
 * @file dashboard.js
 * @description Main dashboard view. Shows module grid, user stats,
 *              XP level ring, and achievement gallery.
 * @module ComputerFirst/Dashboard
 * @version 1.0.0
 */

import { router } from '../scripts/router.js';

/** Module card definitions */
const MODULES = [
  {
    id: 'windows',
    title: 'Windows',
    description: 'Aprenda a usar a área de trabalho, ícones, pastas e o mouse!',
    icon: '🖥️',
    color: '#0078D4',
    colorLight: '#E3F2FD',
    tasks: 6,
    xpMax: 90
  },
  {
    id: 'word',
    title: 'Word',
    description: 'Escreva seu primeiro texto e aprenda a salvar documentos!',
    icon: '📝',
    color: '#2B579A',
    colorLight: '#E8EEF7',
    tasks: 6,
    xpMax: 90
  },
  {
    id: 'excel',
    title: 'Excel',
    description: 'Descubra como usar planilhas e organizar informações!',
    icon: '📊',
    color: '#217346',
    colorLight: '#E8F5E9',
    tasks: 6,
    xpMax: 90
  },
  {
    id: 'browser',
    title: 'Navegador Web',
    description: 'Explore a internet e aprenda a pesquisar com segurança!',
    icon: '🌐',
    color: '#FF6B35',
    colorLight: '#FFF3EE',
    tasks: 6,
    xpMax: 90
  }
];

/** Achievement definitions */
const ACHIEVEMENTS = [
  { id: 'first_task',        icon: '🌟', name: 'Primeira Vez',        desc: 'Completou a primeira tarefa' },
  { id: 'on_fire',           icon: '🔥', name: 'Em Chamas',           desc: '3 acertos seguidos sem erro' },
  { id: 'windows_complete',  icon: '💾', name: 'Guardião de Arquivos', desc: 'Concluiu módulo Windows' },
  { id: 'word_complete',     icon: '✍️',  name: 'Escritor',            desc: 'Concluiu módulo Word' },
  { id: 'excel_complete',    icon: '📊', name: 'Analista',             desc: 'Concluiu módulo Excel' },
  { id: 'browser_complete',  icon: '🌐', name: 'Explorador Digital',   desc: 'Concluiu módulo Navegador' },
  { id: 'all_complete',      icon: '🏆', name: 'Mestre do Computador', desc: '100% de progresso' }
];

/**
 * Renders the dashboard into the given container.
 * @param {HTMLElement} container
 * @param {import('../scripts/state.js').StateManager} state
 */
export function renderDashboard(container, state) {
  const user         = state.get('user');
  const progress     = state.get('progress');
  const levelInfo    = state.getUserLevel();
  const achievements = user.achievements || [];
  const allUnlocked  = ['windows', 'word', 'excel', 'browser'].every(id => progress[id]?.status !== 'locked');

  // Build module cards HTML
  const moduleCards = MODULES.map(mod => buildModuleCard(mod, progress[mod.id], levelInfo)).join('');

  // Build achievements HTML
  const achievementItems = ACHIEVEMENTS.map(ach => {
    const unlocked = achievements.includes(ach.id);
    return `
      <div class="achievement${unlocked ? ' achievement--unlocked' : ' achievement--locked'}"
           aria-label="${ach.name}: ${unlocked ? 'desbloqueada' : 'bloqueada'}">
        <span class="achievement__icon" aria-hidden="true">${ach.icon}</span>
        <div class="achievement__info">
          <span class="achievement__name">${ach.name}</span>
          <span class="achievement__desc">${ach.desc}</span>
        </div>
        ${unlocked ? '' : '<span aria-hidden="true" style="font-size:18px;opacity:.4">🔒</span>'}
      </div>
    `;
  }).join('');

  // XP ring SVG
  const xpRingSVG = buildXPRing(levelInfo);

  container.innerHTML = `
    <div class="dashboard view page-enter">
      <!-- Hero Section -->
      <header class="dashboard__hero" aria-label="Seu perfil">
        <div class="dashboard__hero-avatar" aria-hidden="true">${user.avatar || '🐱'}</div>

        <div class="dashboard__hero-content">
          <h1 class="dashboard__hero-greeting">Olá, ${escapeHtml(user.name || 'Explorador')}! 👋</h1>
          <p class="dashboard__hero-sub">Pronto para aprender mais hoje?</p>

          <div class="dashboard__hero-stats" aria-label="Suas estatísticas">
            <div class="dashboard__stat">
              <span class="dashboard__stat-value">⭐ ${user.totalXP || 0}</span>
              <span class="dashboard__stat-label">Estrelas</span>
            </div>
            <div class="dashboard__stat">
              <span class="dashboard__stat-value">${countCompleted(progress)}/24</span>
              <span class="dashboard__stat-label">Tarefas</span>
            </div>
            <div class="dashboard__stat">
              <span class="dashboard__stat-value">${countCompletedModules(progress)}/4</span>
              <span class="dashboard__stat-label">Módulos</span>
            </div>
          </div>
        </div>

        <div class="dashboard__hero-xp" aria-label="Nível ${levelInfo.level}: ${levelInfo.title}">
          ${xpRingSVG}
        </div>
      </header>

      <!-- Module Grid -->
      <section aria-labelledby="modules-heading">
        <h2 class="dashboard__section-heading" id="modules-heading">
          🎯 Módulos de Aprendizado
        </h2>
        <div class="module-grid anim-stagger" role="list">
          ${moduleCards}
        </div>
      </section>

      <!-- Achievements -->
      <section aria-labelledby="achievements-heading" style="margin-top:var(--space-2)">
        <h2 class="dashboard__section-heading" id="achievements-heading">
          🏅 Conquistas
        </h2>
        <div class="achievements-grid anim-stagger">
          ${achievementItems}
        </div>
      </section>

      <!-- Unlock All -->
      <div style="margin-top:var(--space-6);text-align:center">
        <button id="btn-unlock-all" class="btn btn--ghost btn--sm" style="color:var(--color-text-secondary);border-color:var(--color-border)">
          ${allUnlocked ? '🔒 Bloquear todos os módulos' : '🔓 Desbloquear todos os módulos'}
        </button>
      </div>
    </div>
  `;

  // Attach click handlers for module cards
  container.querySelectorAll('[data-module-id]').forEach(card => {
    const id = card.dataset.moduleId;
    const modProgress = progress[id];

    card.addEventListener('click', () => handleModuleClick(id, modProgress?.status));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleModuleClick(id, modProgress?.status);
      }
    });
  });

  // Toggle lock/unlock all modules
  document.getElementById('btn-unlock-all')?.addEventListener('click', () => {
    const currentlyAllUnlocked = ['windows', 'word', 'excel', 'browser'].every(
      id => state.get(`progress.${id}.status`) !== 'locked'
    );

    if (currentlyAllUnlocked) {
      // Lock all modules that are not completed (keep completed ones as-is)
      const updates = {};
      ['word', 'excel', 'browser'].forEach(id => {
        if (state.get(`progress.${id}.status`) !== 'completed') {
          updates[id] = { status: 'locked' };
        }
      });
      state.setState({ progress: updates });
    } else {
      // Unlock all locked modules
      const updates = {};
      ['windows', 'word', 'excel', 'browser'].forEach(id => {
        if (state.get(`progress.${id}.status`) === 'locked') {
          updates[id] = { status: 'available' };
        }
      });
      state.setState({ progress: updates });
    }

    renderDashboard(container, state);
  });
}

/**
 * Builds a single module card HTML string.
 * @param {object} mod
 * @param {object} progress
 * @param {object} levelInfo
 * @returns {string}
 */
function buildModuleCard(mod, progress, levelInfo) {
  const status    = progress?.status || 'locked';
  const isLocked  = status === 'locked';
  const completed = progress?.completedTasks?.length || 0;
  const xpEarned  = progress?.xpEarned || 0;
  const pct       = Math.round((completed / mod.tasks) * 100);

  const statusLabels = {
    locked:      '🔒 Bloqueado',
    available:   '▶️ Disponível',
    'in-progress': '⏳ Em andamento',
    completed:   '✅ Concluído'
  };

  const progressBar = status !== 'locked' ? `
    <div class="progress-bar" style="margin-top:var(--space-3)">
      <div class="progress-bar__track">
        <div class="progress-bar__fill${status === 'completed' ? ' progress-bar__fill--success' : ''}"
             style="width:${pct}%"></div>
      </div>
      <div class="progress-bar__label">
        <span>${completed}/${mod.tasks} tarefas</span>
        <span>⭐ ${xpEarned}/${mod.xpMax}</span>
      </div>
    </div>
  ` : '';

  return `
    <article
      class="card module-card${isLocked ? ' card--locked' : ' card--interactive'}"
      role="listitem"
      ${!isLocked ? `tabindex="0" data-module-id="${mod.id}" aria-label="${mod.title}: ${statusLabels[status]}"` : `aria-label="${mod.title}: Bloqueado"`}
    >
      <div class="module-card__cover" style="background:linear-gradient(135deg,${mod.color}22 0%,${mod.color}11 100%)">
        <span class="module-card__icon" aria-hidden="true">${mod.icon}</span>
        ${isLocked ? '<div class="module-card__lock-overlay" aria-hidden="true">🔒</div>' : ''}
      </div>

      <div class="module-card__body">
        <h3 class="module-card__title">${mod.title}</h3>
        <p class="module-card__desc">${mod.description}</p>

        <div class="module-card__meta">
          <span class="module-card__status module-card__status--${status}" aria-hidden="true">
            ${statusLabels[status]}
          </span>
          ${status === 'completed' ? '<span aria-hidden="true" style="font-size:24px">🎉</span>' : ''}
        </div>

        ${progressBar}
      </div>
    </article>
  `;
}

/**
 * Builds the SVG XP level ring.
 * @param {{ level: number, title: string, progress: number }} levelInfo
 * @returns {string} HTML string
 */
function buildXPRing(levelInfo) {
  const radius      = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset  = circumference * (1 - levelInfo.progress / 100);

  return `
    <div class="xp-orb">
      <div class="xp-ring" aria-hidden="true">
        <svg width="80" height="80" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="${radius}" stroke="rgba(255,255,255,.2)" stroke-width="7" fill="none"/>
          <circle
            cx="40" cy="40" r="${radius}"
            stroke="white"
            stroke-width="7"
            fill="none"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${dashOffset}"
            stroke-linecap="round"
            style="transform:rotate(-90deg);transform-origin:center;transition:stroke-dashoffset 1s ease"
          />
        </svg>
        <div class="xp-ring__label">
          <span class="xp-ring__level" style="color:white">Nv ${levelInfo.level}</span>
          <span class="xp-ring__sublabel" style="color:rgba(255,255,255,.7)">${levelInfo.title}</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Handles module card click/selection.
 * @param {string} id
 * @param {string} status
 */
function handleModuleClick(id, status) {
  if (status === 'locked') return;
  router.navigate(`/module/${id}`);
}

/**
 * Counts total completed tasks across all modules.
 * @param {object} progress
 * @returns {number}
 */
function countCompleted(progress) {
  return Object.values(progress).reduce((sum, mod) => sum + (mod.completedTasks?.length || 0), 0);
}

/**
 * Counts number of completed modules.
 * @param {object} progress
 * @returns {number}
 */
function countCompletedModules(progress) {
  return Object.values(progress).filter(m => m.status === 'completed').length;
}

/**
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
