/**
 * @file browser-sim.js
 * @description Web Browser simulator — Module 4.
 *              Teaches: clicking the address bar, typing a URL and pressing
 *              Enter, observing loading animation, clicking Back,
 *              and opening a new tab.
 * @module ComputerFirst/BrowserSimulator
 * @version 1.0.0
 */

import { engine } from '../scripts/engine.js';
import { state }  from '../scripts/state.js';

/** Module identifier */
const MODULE_ID = 'browser';

/** Simulated page data */
const PAGES = {
  home: {
    url: 'nova-aba',
    title: 'Nova aba',
    favicon: '🌐',
    type: 'homepage'
  },
  search: {
    url: 'www.busca.com/resultados?q=computador',
    title: 'computador - Busca',
    favicon: '🔍',
    type: 'search',
    query: 'computador'
  },
  wiki: {
    url: 'www.saberalgo.com/computador',
    title: 'O que é um computador? - SaberAlgo',
    favicon: '📚',
    type: 'article'
  }
};

/** Simulator state */
const simState = {
  tabs: [{ id: 0, ...PAGES.home }],
  activeTab: 0,
  history: ['home'],
  historyIndex: 0,
  loading: false
};

const TASKS = [

  // ────────────────────────────────────────────────────────────────
  // Task 1 — Click on the address bar
  // ────────────────────────────────────────────────────────────────
  {
    id:          'browser-01-click-bar',
    moduleId:    MODULE_ID,
    order:       1,
    title:       'Clicar na barra de endereços',
    instruction: '🖱️ Clique na barra de endereços (onde está o endereço do site)',
    hint:        'Procure a barra comprida com o endereço do site no topo do navegador e clique nela!',
    type:        'click',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      resetSimState();
      buildBrowserApp(container, { instruction: this.instruction, highlightAddressBar: true });

      container.querySelector('.browser-addressbar')?.addEventListener('click', () => {
        const input = container.querySelector('.browser-addressbar__input');
        input?.select();
        container.querySelector('.browser-addressbar')?.classList.add('focused');
        eng.evaluateInput({ type: 'click', target: 'address-bar' });
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'address-bar',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 2 — Type a URL and press Enter
  // ────────────────────────────────────────────────────────────────
  {
    id:          'browser-02-navigate',
    moduleId:    MODULE_ID,
    order:       2,
    title:       'Navegar para um site',
    instruction: '⌨️ Clique na barra de endereços, digite "www.busca.com" e pressione ENTER',
    hint:        'Clique na barra comprida no topo, apague o que tem lá e escreva "www.busca.com", depois pressione ENTER!',
    type:        'keyboard-input',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      buildBrowserApp(container, { instruction: this.instruction, highlightAddressBar: true, page: 'home' });
      const input = container.querySelector('.browser-addressbar__input');
      const bar   = container.querySelector('.browser-addressbar');

      bar?.addEventListener('click', () => {
        bar.classList.add('focused');
        input?.select();
        input?.focus();
      });

      input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const url = input.value.trim();
          if (url.length > 3) {
            bar.classList.remove('focused');
            eng.evaluateInput({ type: 'navigate', url });
          }
        }
      });

      container.querySelector('.browser-addressbar__go')?.addEventListener('click', () => {
        const url = input?.value.trim() || '';
        if (url.length > 3) eng.evaluateInput({ type: 'navigate', url });
      });
    },

    validate: (input) => input.type === 'navigate' && input.url?.length > 3,
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 3 — Observe the loading animation
  // ────────────────────────────────────────────────────────────────
  {
    id:          'browser-03-loading',
    moduleId:    MODULE_ID,
    order:       3,
    title:       'A página está carregando',
    instruction: '⏳ Observe a barra de carregamento e aguarde a página abrir',
    hint:        'Quando você navega para um site, uma barrinha aparece no topo do navegador. Aguarde ela completar!',
    type:        'simulation',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      buildBrowserApp(container, { instruction: this.instruction, page: 'search', showLoadingBar: true, url: 'www.busca.com' });
      // Automatically simulate loading then pass
      simulatePageLoad(container, 'search', () => {
        eng.evaluateInput({ type: 'page-loaded', page: 'search' });
      });
    },

    validate: (input) => input.type === 'page-loaded',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 4 — Click the Back button
  // ────────────────────────────────────────────────────────────────
  {
    id:          'browser-04-back',
    moduleId:    MODULE_ID,
    order:       4,
    title:       'Botão Voltar',
    instruction: '◀ Clique no botão de VOLTAR (←) para ir à página anterior',
    hint:        'O botão "←" fica no canto esquerdo do navegador. Clique nele para voltar!',
    type:        'click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      buildBrowserApp(container, {
        instruction: this.instruction,
        page: 'search',
        url: 'www.busca.com',
        backEnabled: true,
        highlightBack: true
      });

      container.querySelector('#btn-back')?.addEventListener('click', () => {
        eng.evaluateInput({ type: 'click', target: 'back-btn' });
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'back-btn',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 5 — Open a new tab
  // ────────────────────────────────────────────────────────────────
  {
    id:          'browser-05-new-tab',
    moduleId:    MODULE_ID,
    order:       5,
    title:       'Abrir nova aba',
    instruction: '➕ Clique no botão "+" para abrir uma nova aba',
    hint:        'Procure o pequeno botão "+" ao lado das abas no topo do navegador e clique nele!',
    type:        'click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      buildBrowserApp(container, {
        instruction: this.instruction,
        page: 'home',
        url: 'nova-aba',
        tabs: [{ id: 0, ...PAGES.home }],
        highlightNewTab: true
      });

      container.querySelector('#btn-new-tab')?.addEventListener('click', () => {
        addNewTab(container);
        eng.evaluateInput({ type: 'click', target: 'new-tab' });
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'new-tab',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 6 — Click a search result
  // ────────────────────────────────────────────────────────────────
  {
    id:          'browser-06-click-result',
    moduleId:    MODULE_ID,
    order:       6,
    title:       'Clicar em um resultado',
    instruction: '🖱️ Clique em um dos resultados de busca para abrir o site',
    hint:        'Os resultados aparecem em azul na página. Clique em qualquer um deles para acessar o site!',
    type:        'click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      buildBrowserApp(container, {
        instruction: this.instruction,
        page:        'search',
        url:         'www.busca.com/resultados?q=computador',
        backEnabled: true
      });

      container.querySelectorAll('.browser-result__title').forEach(link => {
        link.classList.add('task-highlight');
        link.style.cursor = 'pointer';
        link.addEventListener('click', () => {
          const input   = container.querySelector('.browser-addressbar__input');
          if (input) input.value = 'www.saberalgo.com/computador';
          const content = container.querySelector('#browser-page-content');
          if (content) content.innerHTML = `
            <div style="padding:32px;max-width:600px">
              <h1 style="font-size:22px;margin-bottom:16px;font-weight:600">O que é um computador?</h1>
              <p style="color:#444;line-height:1.8;font-size:15px">Um computador é uma máquina eletrônica programável que recebe, armazena, processa e exibe informações. Os principais componentes são: monitor, teclado, mouse e a unidade central de processamento (CPU).</p>
            </div>
          `;
          eng.evaluateInput({ type: 'click', target: 'search-result' });
        });
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'search-result',
    onError: () => {},
    onHint:  () => {}
  }
];

// ═══════════════════════════════════════════════════════════════════════
// BrowserSimulator class
// ═══════════════════════════════════════════════════════════════════════

/**
 * @class BrowserSimulator
 * @description Mounts the Web Browser learning module.
 */
export class BrowserSimulator {
  mount(container) {
    resetSimState();

    container.innerHTML = `
      <div class="sim-shell view page-enter">
        <div class="sim-shell__instruction">
          <div class="instruction-panel">
            <div class="instruction-panel__avatar" aria-hidden="true">🤖</div>
            <span id="task-instruction">Carregando...</span>
            <button id="btn-speak-instruction" class="btn btn--ghost btn--sm" aria-label="Ouvir instrução novamente" title="Ouvir instrução" style="min-width:36px;padding:var(--space-1);margin-left:auto;flex-shrink:0;font-size:18px;line-height:1">🔊</button>
          </div>
        </div>
        <div class="sim-shell__workspace" id="sim-workspace"></div>
        <div class="sim-shell__footer">
          <button id="btn-hint" class="btn btn--secondary btn--sm">💡 Dica</button>
          <button id="btn-reset-task" class="btn btn--ghost btn--sm">🔄 Recomeçar</button>
          <button id="btn-prev-task" class="btn btn--ghost btn--sm" aria-label="Tarefa anterior">⬅️ Anterior</button>
          <button id="btn-restart-module" class="btn btn--ghost btn--sm" aria-label="Recomeçar do início">🔁 Do início</button>
        </div>
      </div>
    `;

    container.querySelector('#btn-hint')?.addEventListener('click', () => engine.triggerHint());
    container.querySelector('#btn-reset-task')?.addEventListener('click', () => engine.resetTask());
    container.querySelector('#btn-prev-task')?.addEventListener('click', () => engine.previousTask());
    container.querySelector('#btn-restart-module')?.addEventListener('click', () => engine.restartModule());

    const workspace = container.querySelector('#sim-workspace');
    engine.loadModule(MODULE_ID, TASKS, workspace);
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Builder helpers
// ═══════════════════════════════════════════════════════════════════════

/**
 * Builds the browser application UI.
 * @param {HTMLElement} container
 * @param {object} opts
 */
function buildBrowserApp(container, {
  instruction = '',
  page = 'home',
  url = '',
  tabs = null,
  backEnabled = false,
  highlightAddressBar = false,
  highlightBack = false,
  highlightNewTab = false,
  showLoadingBar = false
} = {}) {
  const instr = document.getElementById('task-instruction');
  if (instr && instruction) instr.textContent = instruction;
  const currentTabs = tabs || [{ id: 0, ...PAGES.home }];
  const displayUrl  = url || PAGES[page]?.url || '';

  const tabsHtml = currentTabs.map((tab, i) => `
    <button
      class="browser-tab${i === 0 ? ' active' : ''}"
      role="tab"
      aria-selected="${i === 0}"
      aria-label="${tab.title || 'Nova aba'}"
      data-tab-id="${tab.id}"
    >
      <span class="browser-tab__favicon" aria-hidden="true">${tab.favicon || '🌐'}</span>
      <span class="browser-tab__title">${escapeHtml(tab.title || 'Nova aba')}</span>
      ${currentTabs.length > 1 ? `<span class="browser-tab__close" aria-label="Fechar aba" role="button">×</span>` : ''}
    </button>
  `).join('');

  const pageContent = buildPageContent(page, url);

  container.innerHTML = `
    <div class="simulator-wrapper" style="width:100%;max-width:860px">
      <div class="simulator-title-bar" aria-hidden="true">
        <span class="simulator-title-bar__dot simulator-title-bar__dot--red"></span>
        <span class="simulator-title-bar__dot simulator-title-bar__dot--yellow"></span>
        <span class="simulator-title-bar__dot simulator-title-bar__dot--green"></span>
        <span class="simulator-title-bar__title">Navegador Web</span>
      </div>

      <div class="browser-app" role="application" aria-label="Navegador Web">
        <!-- Tabs -->
        <div class="browser-tabs" role="tablist" aria-label="Abas do navegador">
          ${tabsHtml}
          <button
            id="btn-new-tab"
            class="browser-tab browser-tab--new${highlightNewTab ? ' task-highlight' : ''}"
            role="button"
            aria-label="Abrir nova aba"
            title="Nova aba"
          >+</button>
        </div>

        <!-- Nav bar -->
        <nav class="browser-navbar" aria-label="Barra de navegação">
          <button
            id="btn-back"
            class="browser-nav-btn${highlightBack ? ' task-highlight' : ''}"
            aria-label="Voltar"
            title="Voltar"
            ${backEnabled ? '' : 'disabled aria-disabled="true"'}
          >←</button>
          <button
            id="btn-forward"
            class="browser-nav-btn"
            aria-label="Avançar"
            title="Avançar"
            disabled
            aria-disabled="true"
          >→</button>
          <button
            id="btn-reload"
            class="browser-nav-btn"
            aria-label="Recarregar"
            title="Recarregar"
          >↻</button>

          <div class="browser-addressbar${highlightAddressBar ? ' task-highlight' : ''}" role="search">
            <span class="browser-addressbar__lock" aria-hidden="true">🔒</span>
            <input
              type="text"
              class="browser-addressbar__input"
              value="${escapeHtml(displayUrl)}"
              aria-label="Barra de endereços"
              autocomplete="off"
              spellcheck="false"
            />
            <button class="browser-addressbar__go" aria-label="Ir para o endereço">→</button>
          </div>

          <button class="browser-nav-btn" aria-label="Menu do navegador" tabindex="-1">⋮</button>
        </nav>

        <!-- Content area -->
        <div class="browser-content" role="main" aria-label="Conteúdo da página">
          ${showLoadingBar ? '<div id="loading-bar" class="browser-loading-bar" style="width:0%" role="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>' : ''}
          <div id="browser-page-content" class="browser-page-content">
            ${pageContent}
          </div>
        </div>
      </div>
    </div>
  `;

  // Address bar focus behavior
  const addressInput = container.querySelector('.browser-addressbar__input');
  const addressBar   = container.querySelector('.browser-addressbar');

  addressInput?.addEventListener('focus', () => addressBar?.classList.add('focused'));
  addressInput?.addEventListener('blur',  () => addressBar?.classList.remove('focused'));
}

/**
 * Builds page content HTML based on page type.
 * @param {string} page
 * @param {string} url
 * @returns {string}
 */
function buildPageContent(page, url) {
  switch (page) {
    case 'home':
      return `
        <div class="browser-homepage">
          <div class="browser-homepage__logo" aria-hidden="true">🌐</div>
          <h1 class="browser-homepage__title" aria-label="BuscaFácil">BuscaFácil</h1>
          <p style="color:var(--color-text-secondary);font-size:var(--text-md);margin-bottom:var(--space-5)">
            Pesquise na internet com segurança
          </p>
          <div style="width:100%;max-width:480px">
            <div class="browser-page__search-bar">
              <span class="browser-page__search-logo" aria-hidden="true">🔍</span>
              <span class="browser-page__search-text" style="color:var(--color-text-muted)">Pesquisar...</span>
            </div>
          </div>
          <div class="browser-homepage__links">
            <a href="#" style="color:var(--color-primary);font-size:13px" tabindex="-1">Gmail</a>
            <a href="#" style="color:var(--color-primary);font-size:13px" tabindex="-1">YouTube</a>
            <a href="#" style="color:var(--color-primary);font-size:13px" tabindex="-1">Notícias</a>
          </div>
        </div>
      `;

    case 'search':
      return `
        <div class="browser-page">
          <div class="browser-page__search-bar" style="margin-bottom:var(--space-5)">
            <span class="browser-page__search-logo" aria-hidden="true">🔍</span>
            <span class="browser-page__search-text">computador</span>
          </div>
          <p style="font-size:var(--text-sm);color:var(--color-text-muted);margin-bottom:var(--space-5)">
            Sobre 4.200.000 resultados (0,42 segundos)
          </p>

          <div class="browser-result">
            <div class="browser-result__url">www.saberalgo.com › computador</div>
            <div class="browser-result__title" role="link" tabindex="-1">O que é um computador? Guia completo para iniciantes</div>
            <div class="browser-result__desc">Um computador é uma máquina eletrônica capaz de processar informações. Ele é composto por monitor, teclado, mouse e CPU. Aprenda tudo sobre computadores aqui!</div>
          </div>

          <div class="browser-result">
            <div class="browser-result__url">www.aprendertech.com.br › basico</div>
            <div class="browser-result__title" role="link" tabindex="-1">Como usar um computador do zero — AprenderTech</div>
            <div class="browser-result__desc">Guia passo a passo para quem nunca usou um computador. Mouse, teclado, área de trabalho e muito mais. Comece agora gratuitamente!</div>
          </div>

          <div class="browser-result">
            <div class="browser-result__url">www.infopedia.br › historia</div>
            <div class="browser-result__title" role="link" tabindex="-1">História do computador — InfoPedia</div>
            <div class="browser-result__desc">Conheça a fascinante história dos computadores, desde os primeiros modelos gigantes até os modernos notebooks e smartphones.</div>
          </div>
        </div>
      `;

    case 'loading':
      return `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:200px;gap:var(--space-4)">
          <div style="display:flex;gap:var(--space-2)">
            <div style="width:12px;height:12px;border-radius:50%;background:var(--color-primary);animation:loadingDot 1.4s ease-in-out 0s infinite both"></div>
            <div style="width:12px;height:12px;border-radius:50%;background:var(--color-primary);animation:loadingDot 1.4s ease-in-out 0.2s infinite both"></div>
            <div style="width:12px;height:12px;border-radius:50%;background:var(--color-primary);animation:loadingDot 1.4s ease-in-out 0.4s infinite both"></div>
          </div>
          <p style="color:var(--color-text-secondary)">Abrindo o site...</p>
        </div>
      `;

    default:
      return `<div class="browser-homepage"><p>Página não encontrada</p></div>`;
  }
}

/**
 * Animates a page load sequence (loading bar + content reveal).
 * @param {HTMLElement} container
 * @param {string} page - Page to load
 * @param {Function} onComplete
 */
function simulatePageLoad(container, page, onComplete) {
  const bar = container.querySelector('#loading-bar');
  const content = container.querySelector('#browser-page-content');

  // Show loading content
  if (content) content.innerHTML = buildPageContent('loading', '');

  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 20 + 5;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);

      if (bar) {
        bar.style.width = '100%';
        bar.setAttribute('aria-valuenow', '100');
      }

      setTimeout(() => {
        bar?.remove();
        if (content) {
          content.innerHTML = buildPageContent(page, '');
          content.style.animation = 'fadeIn var(--transition-base)';
        }
        onComplete();
      }, 400);
    } else {
      if (bar) {
        bar.style.width = `${progress}%`;
        bar.setAttribute('aria-valuenow', String(Math.round(progress)));
      }
    }
  }, 120);
}

/**
 * Adds a new tab to the tab bar visually.
 * @param {HTMLElement} container
 */
function addNewTab(container) {
  const tabList = container.querySelector('.browser-tabs');
  if (!tabList) return;

  const newBtn = tabList.querySelector('#btn-new-tab');

  const tab = document.createElement('button');
  tab.className = 'browser-tab active';
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-selected', 'true');
  tab.setAttribute('aria-label', 'Nova aba');
  tab.innerHTML = `
    <span class="browser-tab__favicon" aria-hidden="true">🌐</span>
    <span class="browser-tab__title">Nova aba</span>
    <span class="browser-tab__close" aria-label="Fechar" role="button">×</span>
  `;

  // Deactivate other tabs
  tabList.querySelectorAll('.browser-tab:not(#btn-new-tab)').forEach(t => {
    t.classList.remove('active');
    t.setAttribute('aria-selected', 'false');
  });

  tabList.insertBefore(tab, newBtn);

  // Update page content to homepage
  const content = container.querySelector('#browser-page-content');
  if (content) {
    content.innerHTML = buildPageContent('home', '');
  }

  const addressInput = container.querySelector('.browser-addressbar__input');
  if (addressInput) addressInput.value = 'nova-aba';
}

/**
 * Resets the simulator state to defaults.
 */
function resetSimState() {
  simState.tabs         = [{ id: 0, ...PAGES.home }];
  simState.activeTab    = 0;
  simState.history      = ['home'];
  simState.historyIndex = 0;
  simState.loading      = false;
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
