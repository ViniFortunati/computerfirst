/**
 * @file windows-sim.js
 * @description Windows Desktop simulator — Module 1.
 *              Teaches: mouse click, double-click, right-click context menu,
 *              icon renaming, and drag-and-drop file movement.
 * @module ComputerFirst/WindowsSimulator
 * @version 1.0.0
 */

import { engine }  from '../scripts/engine.js';
import { state }   from '../scripts/state.js';
import { toast }   from '../scripts/ui.js';

/** Module identifier */
const MODULE_ID = 'windows';

/**
 * Task definitions for the Windows simulator.
 * Each task: render(container, engine) sets up the DOM and wires events.
 * validate(input) checks if the user did the right thing.
 */
const TASKS = [
  // ────────────────────────────────────────────────────────────────
  // Task 1 — Single click on Recycle Bin
  // ────────────────────────────────────────────────────────────────
  {
    id:          'win-01-click',
    moduleId:    MODULE_ID,
    order:       1,
    title:       'Clique no ícone',
    instruction: '🖱️ Clique UMA VEZ na Lixeira para selecioná-la',
    hint:        'Procure o ícone da Lixeira na área de trabalho e clique nele UMA VEZ com o botão esquerdo do mouse.',
    type:        'click',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      container.innerHTML = buildSimShell(
        `🖱️ Clique UMA VEZ na Lixeira para selecioná-la`,
        buildDesktop({
          icons: [
            { id: 'recycle-bin', emoji: '🗑️', label: 'Lixeira',        highlight: true },
            { id: 'documents',   emoji: '📁', label: 'Meus Documentos', highlight: false },
            { id: 'computer',    emoji: '💻', label: 'Meu Computador',  highlight: false }
          ]
        })
      );

      // Single click listener
      container.querySelector('[data-icon="recycle-bin"]')?.addEventListener('click', () => {
        eng.evaluateInput({ type: 'click', target: 'recycle-bin' });
      });

      // Provide wrong-click feedback on other icons
      container.querySelectorAll('[data-icon]:not([data-icon="recycle-bin"])').forEach(icon => {
        icon.addEventListener('click', () => {
          icon.classList.add('anim-shake');
          icon.addEventListener('animationend', () => icon.classList.remove('anim-shake'), { once: true });
          eng.evaluateInput({ type: 'click', target: icon.dataset.icon }); // will fail
        });
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'recycle-bin',
    onError:  () => {},
    onHint:   () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 2 — Double-click to open My Documents
  // ────────────────────────────────────────────────────────────────
  {
    id:          'win-02-double-click',
    moduleId:    MODULE_ID,
    order:       2,
    title:       'Clique duplo para abrir',
    instruction: '🖱️🖱️ Dê um CLIQUE DUPLO em "Meus Documentos" para abri-lo',
    hint:        'Clique DUAS VEZES rapidamente em "Meus Documentos". Dois cliques rápidos!',
    type:        'double-click',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      container.innerHTML = buildSimShell(
        `🖱️🖱️ Dê um CLIQUE DUPLO em "Meus Documentos" para abri-lo`,
        buildDesktop({
          icons: [
            { id: 'recycle-bin', emoji: '🗑️', label: 'Lixeira',        highlight: false },
            { id: 'documents',   emoji: '📁', label: 'Meus Documentos', highlight: true },
            { id: 'computer',    emoji: '💻', label: 'Meu Computador',  highlight: false }
          ]
        })
      );

      let clickTimer = null;
      const docIcon = container.querySelector('[data-icon="documents"]');

      docIcon?.addEventListener('click', () => {
        if (clickTimer) {
          // Second click within 500ms = double click
          clearTimeout(clickTimer);
          clickTimer = null;
          eng.evaluateInput({ type: 'double-click', target: 'documents' });
        } else {
          // First click — wiggle gently to hint
          clickTimer = setTimeout(() => {
            clickTimer = null;
            docIcon.classList.add('anim-wiggle');
            docIcon.addEventListener('animationend', () => docIcon.classList.remove('anim-wiggle'), { once: true });
          }, 500);
        }
      });
    },

    validate: (input) => input.type === 'double-click' && input.target === 'documents',
    onError:  () => {},
    onHint:   () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 3 — Right-click desktop → New Folder
  // ────────────────────────────────────────────────────────────────
  {
    id:          'win-03-right-click',
    moduleId:    MODULE_ID,
    order:       3,
    title:       'Menu com botão direito',
    instruction: '🖱️ Clique com o BOTÃO DIREITO na área de trabalho e selecione "Nova Pasta"',
    hint:        'Clique com o botão DIREITO do mouse em um lugar vazio da área de trabalho. Vai aparecer um menu!',
    type:        'right-click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      container.innerHTML = buildSimShell(
        `🖱️ Clique com o BOTÃO DIREITO na área de trabalho e selecione "Nova Pasta"`,
        buildDesktop({
          icons: [
            { id: 'recycle-bin', emoji: '🗑️', label: 'Lixeira',        highlight: false },
            { id: 'documents',   emoji: '📁', label: 'Meus Documentos', highlight: false },
            { id: 'computer',    emoji: '💻', label: 'Meu Computador',  highlight: false }
          ],
          showRightClickHint: true
        })
      );

      const desktop = container.querySelector('.win-desktop__icons');
      let menuEl = null;

      desktop?.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Remove existing menu
        menuEl?.remove();

        menuEl = buildContextMenu([
          { icon: '📁', label: 'Nova Pasta',   action: 'new-folder' },
          { icon: '📄', label: 'Novo Arquivo',  action: 'new-file' },
          { separator: true },
          { icon: '🖼️', label: 'Personalizar', action: 'personalize' }
        ]);

        // Position relative to the desktop element (where menu is appended)
        const desktopEl = container.querySelector('.win-desktop');
        const desktopRect = (desktopEl || container).getBoundingClientRect();

        // Calculate position and clamp so menu never goes off-screen
        let x = e.clientX - desktopRect.left;
        let y = e.clientY - desktopRect.top;

        // Append first (hidden) so we can measure menu size
        menuEl.style.visibility = 'hidden';
        (desktopEl || container).appendChild(menuEl);

        const menuW = menuEl.offsetWidth  || 180;
        const menuH = menuEl.offsetHeight || 150;

        // Clamp within desktop bounds with 8px margin
        x = Math.min(x, desktopRect.width  - menuW - 8);
        y = Math.min(y, desktopRect.height - menuH - 8);
        x = Math.max(x, 8);
        y = Math.max(y, 8);

        menuEl.style.left       = `${x}px`;
        menuEl.style.top        = `${y}px`;
        menuEl.style.visibility = 'visible';

        // Listen for item clicks
        menuEl.querySelectorAll('[data-action]').forEach(item => {
          item.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const action = item.dataset.action;
            menuEl?.remove();
            eng.evaluateInput({ type: 'right-click-menu', target: action });
          });
        });
      });

      // Click anywhere else closes menu
      container.addEventListener('click', () => menuEl?.remove());
    },

    validate: (input) => input.type === 'right-click-menu' && input.target === 'new-folder',
    onError:  () => {},
    onHint:   () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 4 — Rename a folder (double-click its label)
  // ────────────────────────────────────────────────────────────────
  {
    id:          'win-04-rename',
    moduleId:    MODULE_ID,
    order:       4,
    title:       'Renomear pasta',
    instruction: '✏️ Clique DUAS VEZES no nome da "Nova Pasta" para renomeá-la',
    hint:        'Clique duas vezes RAPIDAMENTE no texto que diz "Nova Pasta" para editá-lo. Depois escreva um nome novo!',
    type:        'double-click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      container.innerHTML = buildSimShell(
        `✏️ Clique DUAS VEZES no nome da "Nova Pasta" para renomeá-la`,
        buildDesktop({
          icons: [
            { id: 'recycle-bin', emoji: '🗑️', label: 'Lixeira',        highlight: false },
            { id: 'new-folder',  emoji: '📁', label: 'Nova Pasta',      highlight: true,  renameable: true },
            { id: 'documents',   emoji: '📁', label: 'Meus Documentos', highlight: false }
          ]
        })
      );

      const iconEl  = container.querySelector('[data-icon="new-folder"]');
      const labelEl = iconEl?.querySelector('.win-icon__label');

      // Native dblclick on the whole icon — larger, reliable target
      iconEl?.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        activateRename(labelEl, eng);
      });

      // Single click: gentle wiggle to hint user to double-click
      iconEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (labelEl?.contentEditable === 'true') return; // already editing
        iconEl.classList.add('anim-wiggle');
        iconEl.addEventListener('animationend', () => iconEl.classList.remove('anim-wiggle'), { once: true });
      });
    },

    validate: (input) => input.type === 'rename' && input.value?.trim().length > 0 && input.value !== 'Nova Pasta',
    onError:  () => {},
    onHint:   () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 5 — Drag file into folder
  // ────────────────────────────────────────────────────────────────
  {
    id:          'win-05-drag-drop',
    moduleId:    MODULE_ID,
    order:       5,
    title:       'Mover arquivo para pasta',
    instruction: '✊ ARRASTE o arquivo "Foto.jpg" para dentro da pasta "Documentos"',
    hint:        'Clique e SEGURE o arquivo "Foto.jpg", depois arraste-o até a pasta e solte!',
    type:        'drag-drop',
    difficulty:  'intermediate',
    xpReward:    15,

    render(container, eng) {
      container.innerHTML = buildSimShell(
        `✊ ARRASTE o arquivo "Foto.jpg" para dentro da pasta "Documentos"`,
        buildDesktop({
          icons: [
            { id: 'documents',  emoji: '📁', label: 'Documentos', highlight: false, dropZone: true },
            { id: 'photo-jpg',  emoji: '🖼️', label: 'Foto.jpg',   highlight: true,  draggable: true },
            { id: 'music-mp3',  emoji: '🎵', label: 'Música.mp3', highlight: false }
          ]
        })
      );

      setupDragDrop(container, eng);
    },

    validate: (input) => input.type === 'drag-drop' && input.source === 'photo-jpg' && input.target === 'documents',
    onError:  () => {},
    onHint:   () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 6 — Close a window
  // ────────────────────────────────────────────────────────────────
  {
    id:          'win-06-close-window',
    moduleId:    MODULE_ID,
    order:       6,
    title:       'Fechar uma janela',
    instruction: '✖️ Clique no botão X para fechar a janela aberta',
    hint:        'O botão X fica no canto superior direito da janela. Clique nele para fechá-la!',
    type:        'click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      container.innerHTML = buildSimShell(
        '✖️ Clique no botão X para fechar a janela aberta',
        buildDesktop({
          icons: [
            { id: 'recycle-bin', emoji: '🗑️', label: 'Lixeira',        highlight: false },
            { id: 'documents',   emoji: '📁', label: 'Meus Documentos', highlight: false },
            { id: 'computer',    emoji: '💻', label: 'Meu Computador',  highlight: false }
          ]
        })
      );

      const desktop = container.querySelector('.win-desktop');
      const windowEl = document.createElement('div');
      windowEl.className = 'win-window';
      windowEl.style.cssText = 'top:40px;left:50%;transform:translateX(-50%);width:300px';
      windowEl.innerHTML = `
        <div class="win-window__titlebar">
          <span>📁 Meus Documentos</span>
          <div class="win-window__controls">
            <button class="win-window__ctrl-btn" tabindex="-1" aria-hidden="true">&#x2013;</button>
            <button class="win-window__ctrl-btn" tabindex="-1" aria-hidden="true">&#x25A1;</button>
            <button class="win-window__ctrl-btn win-window__ctrl-btn--close task-highlight" id="win-close-btn" aria-label="Fechar janela">&#x2715;</button>
          </div>
        </div>
        <div class="win-window__body">
          <p style="color:var(--color-text-secondary);font-size:13px">Esta pasta está vazia.</p>
        </div>
      `;
      desktop?.appendChild(windowEl);

      windowEl.querySelector('#win-close-btn')?.addEventListener('click', () => {
        windowEl.style.transition = 'opacity 0.15s';
        windowEl.style.opacity = '0';
        setTimeout(() => windowEl.remove(), 150);
        eng.evaluateInput({ type: 'click', target: 'close-window' });
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'close-window',
    onError:  () => {},
    onHint:   () => {}
  }
];

// ═══════════════════════════════════════════════════════════════════════
// WindowsSimulator class
// ═══════════════════════════════════════════════════════════════════════

/**
 * @class WindowsSimulator
 * @description Mounts the Windows Desktop learning module.
 */
export class WindowsSimulator {
  /**
   * Mounts the simulator into the given container and starts the engine.
   * @param {HTMLElement} container
   */
  mount(container) {
    // Render the sim shell skeleton immediately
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
          <button id="btn-hint" class="btn btn--secondary btn--sm" aria-label="Pedir dica">
            💡 Dica
          </button>
          <button id="btn-reset-task" class="btn btn--ghost btn--sm" aria-label="Recomeçar tarefa">
            🔄 Recomeçar
          </button>
          <button id="btn-prev-task" class="btn btn--ghost btn--sm" aria-label="Tarefa anterior">
            ⬅️ Anterior
          </button>
          <button id="btn-restart-module" class="btn btn--ghost btn--sm" aria-label="Recomeçar do início">
            🔁 Do início
          </button>
        </div>
      </div>
    `;

    const workspace = container.querySelector('#sim-workspace');

    // Wire footer buttons
    container.querySelector('#btn-hint')?.addEventListener('click', () => engine.triggerHint());
    container.querySelector('#btn-reset-task')?.addEventListener('click', () => engine.resetTask());
    container.querySelector('#btn-prev-task')?.addEventListener('click', () => engine.previousTask());
    container.querySelector('#btn-restart-module')?.addEventListener('click', () => engine.restartModule());

    // Start the learning engine
    engine.loadModule(MODULE_ID, TASKS, workspace);
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Desktop builder helpers
// ═══════════════════════════════════════════════════════════════════════

/**
 * Builds the complete simulator shell HTML with title bar and desktop.
 * @param {string} instruction
 * @param {string} desktopHTML
 * @returns {string}
 */
function buildSimShell(instruction, desktopHTML) {
  // Update instruction panel if it exists in parent
  const instructionEl = document.getElementById('task-instruction');
  if (instructionEl) instructionEl.textContent = instruction;

  return `
    <div class="simulator-wrapper" style="width:100%;max-width:800px">
      <div class="simulator-title-bar" aria-hidden="true">
        <span class="simulator-title-bar__icon">⊞</span>
        <span class="simulator-title-bar__title">Área de Trabalho — Windows</span>
        <div class="simulator-title-bar__controls">
          <span class="simulator-title-bar__ctrl simulator-title-bar__ctrl--min" title="Minimizar">&#x2013;</span>
          <span class="simulator-title-bar__ctrl simulator-title-bar__ctrl--max" title="Maximizar">&#x25A1;</span>
          <span class="simulator-title-bar__ctrl simulator-title-bar__ctrl--close" title="Fechar">&#x2715;</span>
        </div>
      </div>
      ${desktopHTML}
    </div>
  `;
}

/**
 * Builds the Windows desktop HTML.
 * @param {{ icons: object[], showRightClickHint?: boolean }} opts
 * @returns {string}
 */
function buildDesktop({ icons, showRightClickHint }) {
  const iconHtml = icons.map(icon => `
    <div
      class="win-icon${icon.highlight ? ' task-highlight' : ''}"
      data-icon="${icon.id}"
      tabindex="0"
      role="button"
      aria-label="${icon.label}${icon.highlight ? ' (objetivo atual)' : ''}"
      ${icon.draggable ? 'draggable="true"' : ''}
      ${icon.dropZone ? 'data-drop-zone="true"' : ''}
    >
      <span class="win-icon__img" aria-hidden="true">${icon.emoji}</span>
      <span class="win-icon__label">${icon.label}</span>
    </div>
  `).join('');

  const hint = showRightClickHint
    ? `<div style="position:absolute;bottom:60px;left:50%;transform:translateX(-50%);color:rgba(255,255,255,.6);font-size:13px;text-align:center;pointer-events:none">
         Clique com o botão direito em uma área vazia
       </div>`
    : '';

  return `
    <div class="win-desktop" role="region" aria-label="Área de trabalho do Windows">
      <div class="win-desktop__icons" role="list" aria-label="Ícones da área de trabalho">
        ${iconHtml}
      </div>
      ${hint}
      <nav class="win-taskbar" aria-label="Barra de tarefas">
        <button class="win-taskbar__start" aria-label="Menu Iniciar" tabindex="-1">⊞</button>
        <div class="win-taskbar__apps" aria-hidden="true"></div>
        <div class="win-taskbar__tray" aria-hidden="true">
          <span>🔊</span>
          <span>📶</span>
          <span id="win-clock">${getCurrentTime()}</span>
        </div>
      </nav>
    </div>
  `;
}

/**
 * Builds a right-click context menu element.
 * @param {Array<{ icon: string, label: string, action: string }|{ separator: true }>} items
 * @returns {HTMLElement}
 */
function buildContextMenu(items) {
  const menu = document.createElement('div');
  menu.className = 'win-context-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Menu de contexto');

  items.forEach(item => {
    if (item.separator) {
      const sep = document.createElement('div');
      sep.className = 'win-context-menu__separator';
      sep.setAttribute('role', 'separator');
      menu.appendChild(sep);
      return;
    }

    const el = document.createElement('div');
    el.className = 'win-context-menu__item';
    el.setAttribute('role', 'menuitem');
    el.setAttribute('tabindex', '0');
    el.dataset.action = item.action;
    el.innerHTML = `<span class="win-context-menu__item-icon" aria-hidden="true">${item.icon}</span> ${item.label}`;
    menu.appendChild(el);
  });

  return menu;
}

/**
 * Activates inline rename on an icon label.
 * @param {HTMLElement} labelEl
 * @param {HTMLElement} container
 * @param {object} eng
 */
function activateRename(labelEl, eng) {
  if (!labelEl || labelEl.contentEditable === 'true') return; // guard: already editing

  const original = labelEl.textContent;
  labelEl.classList.add('editing');
  labelEl.contentEditable = 'true';
  labelEl.focus();

  // Select all text
  const range = document.createRange();
  range.selectNodeContents(labelEl);
  window.getSelection().removeAllRanges();
  window.getSelection().addRange(range);

  let committed = false;

  const commit = () => {
    if (committed) return; // guard: prevent double-commit (blur after Enter)
    committed = true;
    const newName = labelEl.textContent.trim();
    labelEl.contentEditable = 'false';
    labelEl.classList.remove('editing');
    eng.evaluateInput({ type: 'rename', target: 'new-folder', value: newName });
  };

  const cancel = () => {
    if (committed) return;
    committed = true;
    labelEl.textContent = original;
    labelEl.contentEditable = 'false';
    labelEl.classList.remove('editing');
  };

  labelEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
  });

  labelEl.addEventListener('blur', commit, { once: true });
}

/**
 * Sets up drag-and-drop interactions for task 5.
 * @param {HTMLElement} container
 * @param {object} eng
 */
function setupDragDrop(container, eng) {
  const draggable = container.querySelector('[draggable="true"]');
  const dropZone  = container.querySelector('[data-drop-zone="true"]');

  if (!draggable || !dropZone) return;

  let dragId = null;

  draggable.addEventListener('dragstart', (e) => {
    dragId = draggable.dataset.icon;
    draggable.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragId);
  });

  draggable.addEventListener('dragend', () => {
    draggable.classList.remove('dragging');
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    dropZone.classList.remove('drag-over');
    eng.evaluateInput({ type: 'drag-drop', source: sourceId, target: dropZone.dataset.icon });
  });

  // Touch/pointer fallback for tablets
  setupPointerDragFallback(draggable, dropZone, eng);
}

/**
 * Pointer-events based drag fallback for touch/tablet.
 * @param {HTMLElement} draggable
 * @param {HTMLElement} dropZone
 * @param {object} eng
 */
function setupPointerDragFallback(draggable, dropZone, eng) {
  let isDragging = false;
  let clone      = null;
  let startX, startY;

  draggable.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return; // native drag handles mouse
    startX = e.clientX;
    startY = e.clientY;
    isDragging = false;
  });

  draggable.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!isDragging && Math.hypot(dx, dy) > 8) {
      isDragging = true;
      clone = draggable.cloneNode(true);
      clone.style.cssText = `position:fixed;opacity:.75;pointer-events:none;z-index:999;transform:scale(1.1)`;
      document.body.appendChild(clone);
      draggable.style.opacity = '0.4';
    }

    if (isDragging && clone) {
      clone.style.left = `${e.clientX - 36}px`;
      clone.style.top  = `${e.clientY - 36}px`;

      const dzRect = dropZone.getBoundingClientRect();
      const over = e.clientX >= dzRect.left && e.clientX <= dzRect.right &&
                   e.clientY >= dzRect.top  && e.clientY <= dzRect.bottom;
      dropZone.classList.toggle('drag-over', over);
    }
  });

  draggable.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    clone?.remove();
    clone = null;
    draggable.style.opacity = '';
    dropZone.classList.remove('drag-over');

    if (!isDragging) return;
    isDragging = false;

    const dzRect = dropZone.getBoundingClientRect();
    const dropped = e.clientX >= dzRect.left && e.clientX <= dzRect.right &&
                    e.clientY >= dzRect.top  && e.clientY <= dzRect.bottom;

    if (dropped) {
      eng.evaluateInput({ type: 'drag-drop', source: draggable.dataset.icon, target: dropZone.dataset.icon });
    }
  });
}

/**
 * Returns current time as HH:MM string.
 * @returns {string}
 */
function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
