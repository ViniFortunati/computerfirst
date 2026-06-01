/**
 * @file app.js
 * @description Application bootstrap. Initialises all subsystems,
 *              registers routes, and handles the loading sequence.
 * @module ComputerFirst/App
 * @version 1.0.0
 */

import { state }      from './state.js';
import { events, EVENTS } from './events.js';
import { router }     from './router.js';
import { toast, modal, hint, confetti, contextBar, speak } from './ui.js';

// ─── Module loaders (dynamic import for code-splitting feel) ───────────────
import { renderDashboard }  from '../modules/dashboard.js';
import { renderOnboarding } from '../modules/onboarding.js';
import { WindowsSimulator } from '../modules/windows-sim.js';
import { WordSimulator }    from '../modules/word-sim.js';
import { ExcelSimulator }   from '../modules/excel-sim.js';
import { BrowserSimulator } from '../modules/browser-sim.js';

// ─── Constants ────────────────────────────────────────────────────────────
const LOAD_DURATION = 1200; // ms for the loading screen animation

/**
 * Bootstraps the entire ComputerFirst application.
 */
async function init() {
  // 1. Hydrate persisted state (keeps saved progress across reloads)
  state.hydrate();

  // 2. Initialize UI subsystems
  toast.init();
  modal.init();
  hint.init();
  confetti.init();
  contextBar.init();

  // 3. Animate loading bar
  const loadBar = document.querySelector('.loading-screen__bar-fill');
  if (loadBar) {
    setTimeout(() => { loadBar.style.width = '60%'; }, 100);
    setTimeout(() => { loadBar.style.width = '90%'; }, 500);
    setTimeout(() => { loadBar.style.width = '100%'; }, 900);
  }

  // 4. Register routes
  const viewContainer = document.getElementById('view-container');

  router
    .register('/', () => {
      contextBar.hide();
      const onboardingDone = state.get('onboardingComplete');
      if (!onboardingDone) {
        renderOnboarding(viewContainer);
      } else {
        renderDashboard(viewContainer, state);
      }
    })
    .register('/onboarding', () => {
      contextBar.hide();
      renderOnboarding(viewContainer);
    })
    .register('/dashboard', () => {
      contextBar.hide();
      renderDashboard(viewContainer, state);
    })
    .register('/module/:id', ({ id }) => {
      loadModule(id, viewContainer);
    });

  // 5. Wire up persistent UI buttons
  document.getElementById('btn-home')?.addEventListener('click', () => {
    router.navigate('/dashboard');
  });

  document.getElementById('btn-settings')?.addEventListener('click', () => {
    showSettingsModal();
  });

  // 6. Hide loading screen and start router
  setTimeout(() => {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.add('fade-out');
      loadingScreen.addEventListener('transitionend', () => {
        loadingScreen.remove();
      }, { once: true });
    }
    router.init(viewContainer);
  }, LOAD_DURATION);
}

/**
 * Loads a simulator module by ID.
 * @param {string} id - Module identifier
 * @param {HTMLElement} container
 */
function loadModule(id, container) {
  const status = state.get(`progress.${id}.status`);

  if (!status || status === 'locked') {
    toast.show('Este módulo ainda está bloqueado! Complete o anterior primeiro.', 'warning');
    router.navigate('/dashboard');
    return;
  }

  // Import and render the appropriate simulator
  const simulators = {
    windows: WindowsSimulator,
    word:    WordSimulator,
    excel:   ExcelSimulator,
    browser: BrowserSimulator
  };

  const SimClass = simulators[id];
  if (!SimClass) {
    toast.show('Módulo não encontrado.', 'warning');
    router.navigate('/dashboard');
    return;
  }

  const sim = new SimClass();
  sim.mount(container);
}

/**
 * Shows the settings modal.
 */
function showSettingsModal() {
  const settings = state.get('settings');
  const user = state.get('user');

  modal.open(`
    <div class="modal__header">
      <span class="modal__emoji">⚙️</span>
      <h2 class="modal__title">Configurações</h2>
    </div>
    <div class="modal__body">
      <div style="display:flex;flex-direction:column;gap:var(--space-4)">

        <label style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-4)">
          <span style="font-size:var(--text-md);font-weight:var(--weight-semibold)">🔊 Sons</span>
          <button
            id="toggle-sound"
            class="btn btn--sm ${settings.soundEnabled ? 'btn--primary' : 'btn--secondary'}"
            aria-pressed="${settings.soundEnabled}"
          >${settings.soundEnabled ? 'Ligado' : 'Desligado'}</button>
        </label>

        <label style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-4)">
          <span style="font-size:var(--text-md);font-weight:var(--weight-semibold)">🗣️ Voz</span>
          <button
            id="toggle-voice"
            class="btn btn--sm ${settings.voiceEnabled ? 'btn--primary' : 'btn--secondary'}"
            aria-pressed="${settings.voiceEnabled}"
          >${settings.voiceEnabled ? 'Ligada' : 'Desligada'}</button>
        </label>

        <label style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-4)">
          <span style="font-size:var(--text-md);font-weight:var(--weight-semibold)">✨ Animações</span>
          <button
            id="toggle-anim"
            class="btn btn--sm ${settings.animationsEnabled ? 'btn--primary' : 'btn--secondary'}"
            aria-pressed="${settings.animationsEnabled}"
          >${settings.animationsEnabled ? 'Ligadas' : 'Desligadas'}</button>
        </label>

        <div style="border-top:1px solid var(--color-border);padding-top:var(--space-4)">
          <p style="font-size:var(--text-sm);color:var(--color-text-secondary);margin-bottom:var(--space-3)">
            Progresso total: <strong>${user.totalXP} ⭐</strong>
          </p>
          <button id="btn-reset-progress" class="btn btn--danger btn--sm">
            🗑️ Apagar progresso
          </button>
        </div>
      </div>
    </div>
    <div class="modal__actions">
      <button class="btn btn--primary w-full" id="modal-close-btn">Fechar</button>
    </div>
  `);

  document.getElementById('modal-close-btn')?.addEventListener('click', () => modal.close());

  document.getElementById('toggle-sound')?.addEventListener('click', (e) => {
    const next = !state.get('settings.soundEnabled');
    state.setState({ settings: { soundEnabled: next } });
    e.target.textContent    = next ? 'Ligado' : 'Desligado';
    e.target.className      = `btn btn--sm ${next ? 'btn--primary' : 'btn--secondary'}`;
    e.target.ariaPressed    = String(next);
  });

  document.getElementById('toggle-voice')?.addEventListener('click', (e) => {
    const next = !state.get('settings.voiceEnabled');
    state.setState({ settings: { voiceEnabled: next } });
    e.target.textContent = next ? 'Ligada' : 'Desligada';
    e.target.className   = `btn btn--sm ${next ? 'btn--primary' : 'btn--secondary'}`;
    e.target.ariaPressed = String(next);
    if (next) speak('Voz ativada!');
    else speechSynthesis.cancel();
  });

  document.getElementById('toggle-anim')?.addEventListener('click', (e) => {
    const next = !state.get('settings.animationsEnabled');
    state.setState({ settings: { animationsEnabled: next } });
    e.target.textContent = next ? 'Ligadas' : 'Desligadas';
    e.target.className   = `btn btn--sm ${next ? 'btn--primary' : 'btn--secondary'}`;
    e.target.ariaPressed = String(next);
  });

  document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
    if (confirm('Tem certeza? Todo o seu progresso será apagado.')) {
      state.reset();
      modal.close();
      toast.show('Progresso apagado. Começando do zero!', 'warning');
      setTimeout(() => router.navigate('/'), 800);
    }
  });
}

// ─── Start ────────────────────────────────────────────────────────────────
init().catch(err => {
  console.error('[App] Fatal initialization error:', err);
  document.getElementById('loading-screen')?.remove();
  document.getElementById('view-container').innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:16px;padding:24px;text-align:center">
      <span style="font-size:64px">😔</span>
      <h1 style="font-size:24px;color:#0F172A">Algo deu errado</h1>
      <p style="color:#64748B">Por favor, recarregue a página para tentar novamente.</p>
      <button onclick="location.reload()" style="background:#4F6EF7;color:white;padding:12px 24px;border-radius:12px;border:none;font-size:16px;cursor:pointer">
        Recarregar
      </button>
    </div>
  `;
});
