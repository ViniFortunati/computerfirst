/**
 * @file word-sim.js
 * @description Word Processor simulator — Module 2.
 *              Teaches: clicking in a document, typing text, pressing Enter,
 *              using Backspace, and saving a file.
 * @module ComputerFirst/WordSimulator
 * @version 1.0.0
 */

import { engine } from '../scripts/engine.js';
import { state }  from '../scripts/state.js';

/** Module identifier */
const MODULE_ID = 'word';

/** Tracks shared simulator state between tasks */
const simState = {
  docContent: '',
  userName:   ''
};

/**
 * Task definitions for the Word simulator.
 */
const TASKS = [

  // ────────────────────────────────────────────────────────────────
  // Task 1 — Click inside the document
  // ────────────────────────────────────────────────────────────────
  {
    id:          'word-01-click',
    moduleId:    MODULE_ID,
    order:       1,
    title:       'Clique no documento',
    instruction: '🖱️ Clique dentro da área branca do documento para começar a escrever',
    hint:        'Clique no espaço branco grande no centro da tela — é lá que você vai escrever!',
    type:        'click',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      simState.userName = state.get('user.name') || 'Aluno';
      buildWordApp(container, {
        instruction: this.instruction,
        content:     '',
        activeArea:  true,
        highlightDoc: true
      });

      const docArea = container.querySelector('.word-doc-area');
      docArea?.addEventListener('click', () => {
        eng.evaluateInput({ type: 'click', target: 'doc-area' });
      }, { once: true });
    },

    validate: (input) => input.type === 'click' && input.target === 'doc-area',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 2 — Type your name
  // ────────────────────────────────────────────────────────────────
  {
    id:          'word-02-type',
    moduleId:    MODULE_ID,
    order:       2,
    title:       'Digite seu nome',
    instruction: '⌨️ Digite o seu nome usando o teclado',
    hint:        'Use o teclado para escrever seu nome. Cada tecla que você pressionar vai aparecer no documento!',
    type:        'keyboard-input',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      buildWordApp(container, {
        instruction: this.instruction,
        content:    '',
        focusDoc:   true,
        statusText: 'Clique no documento e comece a digitar!'
      });

      const docArea = container.querySelector('.word-doc-area');
      if (!docArea) return;

      docArea.focus();

      docArea.addEventListener('input', () => {
        const text = docArea.textContent || '';
        simState.docContent = text;
        updateWordCount(container, text);
        if (text.trim().length >= 2) {
          eng.evaluateInput({ type: 'keyboard-input', value: text });
        }
      });
    },

    validate: (input) => input.type === 'keyboard-input' && input.value?.trim().length >= 2,
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 3 — Press Enter for new line
  // ────────────────────────────────────────────────────────────────
  {
    id:          'word-03-enter',
    moduleId:    MODULE_ID,
    order:       3,
    title:       'Pressione Enter',
    instruction: '↩️ Pressione a tecla ENTER para ir para a próxima linha',
    hint:        'Procure a tecla ENTER no seu teclado — ela é grande e fica do lado direito. Pressione uma vez!',
    type:        'keyboard-input',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      buildWordApp(container, {
        instruction: this.instruction,
        content:    simState.docContent || 'Meu texto',
        focusDoc:   true,
        highlightKey: 'Enter'
      });

      const docArea = container.querySelector('.word-doc-area');
      if (!docArea) return;

      docArea.focus();
      // Place cursor at end
      const range = document.createRange();
      range.selectNodeContents(docArea);
      range.collapse(false);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);

      docArea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          simState.docContent = docArea.textContent || '';
          eng.evaluateInput({ type: 'key', key: 'Enter' });
        }
      });
    },

    validate: (input) => input.type === 'key' && input.key === 'Enter',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 4 — Press Backspace to delete
  // ────────────────────────────────────────────────────────────────
  {
    id:          'word-04-backspace',
    moduleId:    MODULE_ID,
    order:       4,
    title:       'Apagar com Backspace',
    instruction: '⌫ Pressione a tecla BACKSPACE para apagar a última letra',
    hint:        'Procure a tecla que diz "⌫ Backspace" ou "Delete" no teclado — fica no canto superior direito. Pressione uma vez!',
    type:        'keyboard-input',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      const initialContent = (simState.docContent || 'Meu nome é ') + 'X';
      buildWordApp(container, {
        instruction: this.instruction,
        content:    initialContent,
        focusDoc:   true,
        highlightKey: 'Backspace',
        statusText: 'Apague a letra X no final!'
      });

      const docArea = container.querySelector('.word-doc-area');
      if (!docArea) return;
      docArea.focus();

      // Place cursor at end
      const range = document.createRange();
      range.selectNodeContents(docArea);
      range.collapse(false);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);

      docArea.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace') {
          simState.docContent = docArea.textContent?.slice(0, -1) || '';
          eng.evaluateInput({ type: 'key', key: 'Backspace' });
        }
      });
    },

    validate: (input) => input.type === 'key' && input.key === 'Backspace',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 5 — Click Save
  // ────────────────────────────────────────────────────────────────
  {
    id:          'word-05-save',
    moduleId:    MODULE_ID,
    order:       5,
    title:       'Salvar o documento',
    instruction: '💾 Clique no botão "Salvar" para salvar seu documento',
    hint:        'Procure o botão azul "Salvar" na barra de ferramentas, lá em cima, e clique nele!',
    type:        'click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      buildWordApp(container, {
        instruction:   this.instruction,
        content:       simState.docContent || 'Meu primeiro texto!',
        showSaveBtn:   true,
        highlightSave: true
      });

      const saveBtn = container.querySelector('#word-save-btn');
      saveBtn?.addEventListener('click', () => {
        // Show save dialog
        showSaveDialog(container, () => {
          eng.evaluateInput({ type: 'click', target: 'save' });
        });
      });

      // Also Ctrl+S
      document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
          e.preventDefault();
          showSaveDialog(container, () => {
            eng.evaluateInput({ type: 'click', target: 'save' });
          });
        }
      }, { once: true });
    },

    validate: (input) => input.type === 'click' && input.target === 'save',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 6 — Apply bold formatting
  // ────────────────────────────────────────────────────────────────
  {
    id:          'word-06-bold',
    moduleId:    MODULE_ID,
    order:       6,
    title:       'Aplicar negrito',
    instruction: '🅱️ Clique no botão "N" na barra de ferramentas para deixar o texto em negrito',
    hint:        'O botão "N" fica na barra de ferramentas no topo. Clique nele para destacar o texto!',
    type:        'click',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      buildWordApp(container, {
        instruction:  this.instruction,
        content:      simState.docContent || 'Meu primeiro documento',
        highlightBold: true
      });

      container.querySelector('#word-bold-btn')?.addEventListener('click', () => {
        const btn = container.querySelector('#word-bold-btn');
        btn?.classList.add('active');
        const docArea = container.querySelector('.word-doc-area');
        if (docArea) docArea.style.fontWeight = 'bold';
        eng.evaluateInput({ type: 'click', target: 'bold' });
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'bold',
    onError: () => {},
    onHint:  () => {}
  }
];

// ═══════════════════════════════════════════════════════════════════════
// WordSimulator class
// ═══════════════════════════════════════════════════════════════════════

/**
 * @class WordSimulator
 * @description Mounts the Word Processor learning module.
 */
export class WordSimulator {
  /**
   * @param {HTMLElement} container
   */
  mount(container) {
    // Reset simState for fresh start
    simState.docContent = '';
    simState.userName   = state.get('user.name') || 'Aluno';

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
 * Builds and injects the full Word application UI.
 * @param {HTMLElement} container - The workspace container
 * @param {object} opts
 */
function buildWordApp(container, {
  instruction = '',
  content = '',
  activeArea = false,
  highlightDoc = false,
  focusDoc = false,
  showSaveBtn = false,
  highlightSave = false,
  highlightKey = null,
  highlightBold = false,
  statusText = null
}) {
  // Update instruction panel
  const instr = document.getElementById('task-instruction');
  if (instr && instruction) instr.textContent = instruction;

  const keyHintHtml = highlightKey ? `
    <div style="margin-top:var(--space-3);display:flex;justify-content:center">
      <kbd style="background:#222;color:white;padding:var(--space-2) var(--space-4);border-radius:var(--radius-sm);font-family:var(--font-mono);font-size:var(--text-lg);box-shadow:0 3px 0 #000">${highlightKey === 'Enter' ? '↩ Enter' : '⌫ Backspace'}</kbd>
    </div>
  ` : '';

  container.innerHTML = `
    <div class="simulator-wrapper" style="width:100%;max-width:800px">
      <div class="simulator-title-bar" aria-hidden="true">
        <span class="simulator-title-bar__dot simulator-title-bar__dot--red"></span>
        <span class="simulator-title-bar__dot simulator-title-bar__dot--yellow"></span>
        <span class="simulator-title-bar__dot simulator-title-bar__dot--green"></span>
        <span class="simulator-title-bar__title">Documento1.docx — Word</span>
      </div>

      <div class="word-app" role="application" aria-label="Word processador de texto">
        <!-- Toolbar -->
        <div class="word-toolbar" role="toolbar" aria-label="Barra de ferramentas">
          <div class="word-toolbar__group">
            <select class="word-toolbar__select" aria-label="Fonte" tabindex="-1">
              <option>Times New Roman</option>
              <option>Arial</option>
              <option>Calibri</option>
            </select>
            <select class="word-toolbar__select" aria-label="Tamanho" tabindex="-1">
              <option>12</option>
              <option>14</option>
              <option>16</option>
            </select>
          </div>
          <div class="word-toolbar__group">
            <button
              id="word-bold-btn"
              class="word-toolbar__btn${highlightBold ? ' task-highlight' : ''}"
              title="Negrito"
              ${highlightBold ? 'aria-label="Negrito"' : 'tabindex="-1" aria-hidden="true"'}
            ><strong>N</strong></button>
            <button class="word-toolbar__btn" title="Itálico" tabindex="-1" aria-hidden="true"><em>I</em></button>
            <button class="word-toolbar__btn" title="Sublinhado" tabindex="-1" aria-hidden="true"><u>S</u></button>
          </div>
          <div class="word-toolbar__group">
            <button class="word-toolbar__btn" title="Alinhar à esquerda" tabindex="-1" aria-hidden="true">≡</button>
            <button class="word-toolbar__btn" title="Centralizar" tabindex="-1" aria-hidden="true">☰</button>
          </div>

          <button
            id="word-save-btn"
            class="word-toolbar__save-btn${highlightSave ? ' task-highlight' : ''}"
            ${highlightSave ? '' : 'tabindex="-1" aria-hidden="true"'}
            aria-label="Salvar documento"
          >
            💾 Salvar
          </button>
        </div>

        <div class="word-ruler" aria-hidden="true"></div>

        <!-- Document Canvas -->
        <div class="word-canvas" aria-label="Área do documento">
          <div class="word-page" role="document">
            <div
              id="word-doc-area"
              class="word-doc-area${highlightDoc ? ' task-highlight' : ''}"
              contenteditable="${focusDoc ? 'true' : 'false'}"
              role="${focusDoc ? 'textbox' : 'document'}"
              aria-label="Área de texto do documento"
              aria-multiline="true"
              spellcheck="false"
              data-placeholder="Clique aqui para começar a escrever..."
            >${escapeHtml(content)}<span class="word-cursor" aria-hidden="true"></span></div>
          </div>
        </div>

        ${keyHintHtml}

        <!-- Status bar -->
        <div class="word-statusbar" role="status" aria-live="polite">
          <span id="word-count">Palavras: ${countWords(content)}</span>
          <span>|</span>
          <span id="word-chars">Caracteres: ${content.length}</span>
          <span>|</span>
          <span>${statusText || 'Pronto'}</span>
        </div>
      </div>
    </div>
  `;

  if (focusDoc) {
    requestAnimationFrame(() => {
      const docArea = container.querySelector('.word-doc-area');
      docArea?.focus();
    });
  }
}

/**
 * Shows the save dialog overlay.
 * @param {HTMLElement} container
 * @param {Function} onConfirm
 */
function showSaveDialog(container, onConfirm) {
  const wrapper = container.querySelector('.simulator-wrapper');
  if (!wrapper) return;

  const overlay = document.createElement('div');
  overlay.className = 'word-save-dialog';
  overlay.innerHTML = `
    <div class="word-save-dialog__box" role="dialog" aria-modal="true" aria-labelledby="save-dialog-title">
      <span style="font-size:48px;display:block;margin-bottom:var(--space-3)" aria-hidden="true">💾</span>
      <h2 id="save-dialog-title" style="font-family:var(--font-display);font-size:var(--text-xl);margin-bottom:var(--space-2)">Salvar documento?</h2>
      <p style="color:var(--color-text-secondary);margin-bottom:var(--space-5)">Seu documento será salvo como <strong>Meu Documento.docx</strong></p>
      <div style="display:flex;flex-direction:column;gap:var(--space-3)">
        <button id="save-confirm" class="btn btn--primary btn--lg w-full">💾 Salvar</button>
        <button id="save-cancel"  class="btn btn--ghost w-full">Cancelar</button>
      </div>
    </div>
  `;

  wrapper.style.position = 'relative';
  wrapper.appendChild(overlay);

  overlay.querySelector('#save-confirm')?.addEventListener('click', () => {
    overlay.remove();
    onConfirm();
  });

  overlay.querySelector('#save-cancel')?.addEventListener('click', () => {
    overlay.remove();
  });

  // Focus confirm button
  requestAnimationFrame(() => overlay.querySelector('#save-confirm')?.focus());
}

/**
 * Updates the word and character count in the status bar.
 * @param {HTMLElement} container
 * @param {string} text
 */
function updateWordCount(container, text) {
  const wc = container.querySelector('#word-count');
  const cc = container.querySelector('#word-chars');
  if (wc) wc.textContent = `Palavras: ${countWords(text)}`;
  if (cc) cc.textContent = `Caracteres: ${text.length}`;
}

/**
 * Counts words in a string.
 * @param {string} text
 * @returns {number}
 */
function countWords(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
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
