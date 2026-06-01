/**
 * @file excel-sim.js
 * @description Spreadsheet simulator — Module 3.
 *              Teaches: clicking a cell, typing and pressing Enter,
 *              Tab navigation, filling consecutive cells, and reading
 *              the formula bar coordinate display.
 * @module ComputerFirst/ExcelSimulator
 * @version 1.0.0
 */

import { engine } from '../scripts/engine.js';
import { state }  from '../scripts/state.js';

/** Module identifier */
const MODULE_ID = 'excel';

/** Grid dimensions */
const COLS = 8;
const ROWS = 8;
const COL_LETTERS = 'ABCDEFGHIJ'.split('');

/** Shared simulator state */
const simState = {
  selectedCell: null,   // { row, col } 1-indexed
  cellData:     {}      // { 'A1': '42', ... }
};

const TASKS = [

  // ────────────────────────────────────────────────────────────────
  // Task 1 — Click on cell A1
  // ────────────────────────────────────────────────────────────────
  {
    id:          'excel-01-click',
    moduleId:    MODULE_ID,
    order:       1,
    title:       'Selecionar uma célula',
    instruction: '🖱️ Clique na célula A1 (primeira célula, no canto superior esquerdo)',
    hint:        'A célula A1 fica no canto superior esquerdo da planilha, onde a coluna A encontra a linha 1!',
    type:        'click',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      simState.selectedCell = null;
      simState.cellData = {};
      buildExcelApp(container, { instruction: this.instruction, highlightCell: 'A1' });

      container.addEventListener('click', (e) => {
        const cell = e.target.closest('[data-cell]');
        if (!cell) return;
        const ref = cell.dataset.cell;
        selectCell(container, ref);
        if (ref === 'A1') {
          eng.evaluateInput({ type: 'click', target: 'A1' });
        } else {
          eng.evaluateInput({ type: 'click', target: ref });
        }
      });
    },

    validate: (input) => input.type === 'click' && input.target === 'A1',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 2 — Type a number and press Enter
  // ────────────────────────────────────────────────────────────────
  {
    id:          'excel-02-type',
    moduleId:    MODULE_ID,
    order:       2,
    title:       'Digitar na célula',
    instruction: '⌨️ Clique em A1, digite um número e pressione ENTER',
    hint:        'Clique na célula A1, escreva qualquer número com o teclado, e depois pressione ENTER!',
    type:        'keyboard-input',
    difficulty:  'intro',
    xpReward:    15,

    render(container, eng) {
      simState.selectedCell = { row: 1, col: 0 }; // A1
      buildExcelApp(container, { instruction: this.instruction, selectedCell: 'A1', preSelectA1: true });

      let typed = '';
      let entered = false;

      const handleKeydown = (e) => {
        if (!simState.selectedCell) return;

        if (e.key === 'Enter') {
          if (typed.length > 0) {
            const ref = getCellRef(simState.selectedCell);
            simState.cellData[ref] = typed;
            setCellValue(container, ref, typed);
            entered = true;
            document.removeEventListener('keydown', handleKeydown);
            eng.evaluateInput({ type: 'cell-enter', ref, value: typed });
          }
        } else if (e.key === 'Backspace') {
          typed = typed.slice(0, -1);
          updateFormulaBar(container, simState.selectedCell, typed);
        } else if (e.key.length === 1) {
          typed += e.key;
          updateFormulaBar(container, simState.selectedCell, typed);
        }
      };

      document.addEventListener('keydown', handleKeydown);
      // Focus container to capture keys
      container.setAttribute('tabindex', '0');
      container.focus();

      return () => document.removeEventListener('keydown', handleKeydown);
    },

    validate: (input) => input.type === 'cell-enter' && input.value?.trim().length > 0,
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 3 — Navigate to B1 with Tab
  // ────────────────────────────────────────────────────────────────
  {
    id:          'excel-03-tab',
    moduleId:    MODULE_ID,
    order:       3,
    title:       'Navegar com Tab',
    instruction: '⇥ Pressione a tecla TAB para ir para a célula B1',
    hint:        'A tecla TAB fica no lado esquerdo do teclado. Pressione ela uma vez para mover para a próxima célula!',
    type:        'keyboard-input',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      simState.selectedCell = { row: 1, col: 0 }; // A1
      buildExcelApp(container, {
        instruction: this.instruction,
        selectedCell: 'A1',
        cellData: { 'A1': simState.cellData['A1'] || '42' },
        highlightKey: 'Tab'
      });

      // Populate A1 from previous task
      if (simState.cellData['A1']) {
        setCellValue(container, 'A1', simState.cellData['A1']);
      }

      const handleKeydown = (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const next = getNextTabCell(simState.selectedCell);
          simState.selectedCell = next;
          const ref = getCellRef(next);
          selectCell(container, ref);
          if (ref === 'B1') {
            document.removeEventListener('keydown', handleKeydown);
            eng.evaluateInput({ type: 'key', key: 'Tab', to: 'B1' });
          }
        }
      };

      document.addEventListener('keydown', handleKeydown);
      container.setAttribute('tabindex', '0');
      container.focus();

      return () => document.removeEventListener('keydown', handleKeydown);
    },

    validate: (input) => input.type === 'key' && input.key === 'Tab' && input.to === 'B1',
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 4 — Fill 3 consecutive cells
  // ────────────────────────────────────────────────────────────────
  {
    id:          'excel-04-fill',
    moduleId:    MODULE_ID,
    order:       4,
    title:       'Preencher células',
    instruction: '📊 Preencha as células A2, B2 e C2 com qualquer número',
    hint:        'Clique em A2, escreva um número e pressione Tab ou Enter. Faça isso para B2 e C2 também!',
    type:        'keyboard-input',
    difficulty:  'basic',
    xpReward:    15,

    render(container, eng) {
      simState.selectedCell = { row: 2, col: 0 }; // A2
      const targets = ['A2', 'B2', 'C2'];
      const filled = new Set();
      let typed = ''; // buffer for what the user is currently typing

      buildExcelApp(container, {
        instruction: this.instruction,
        selectedCell: 'A2',
        cellData: simState.cellData,
        highlightRow: 2
      });

      const commitCurrent = () => {
        const ref = getCellRef(simState.selectedCell);
        if (targets.includes(ref) && typed.trim() && !filled.has(ref)) {
          filled.add(ref);
          simState.cellData[ref] = typed;
          setCellValue(container, ref, typed);
        }
        typed = '';
      };

      const handleInput = (e) => {
        if (!simState.selectedCell) return;

        if (e.key === 'Tab' || e.key === 'Enter') {
          e.preventDefault();
          commitCurrent();

          if (filled.size >= 3) {
            document.removeEventListener('keydown', handleInput);
            eng.evaluateInput({ type: 'fill-cells', cells: [...filled] });
            return;
          }

          const next = e.key === 'Tab'
            ? getNextTabCell(simState.selectedCell)
            : { row: simState.selectedCell.row + 1, col: simState.selectedCell.col };
          simState.selectedCell = next;
          selectCell(container, getCellRef(next));
          updateFormulaBar(container, next, '');
        } else if (e.key === 'Backspace') {
          typed = typed.slice(0, -1);
          updateFormulaBar(container, simState.selectedCell, typed);
        } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          typed += e.key;
          updateFormulaBar(container, simState.selectedCell, typed);
        }
      };

      // Click to select a different cell (commits current first)
      container.addEventListener('click', (e) => {
        const cell = e.target.closest('[data-cell]');
        if (!cell) return;
        commitCurrent();
        const ref = cell.dataset.cell;
        const [col, row] = parseCellRef(ref);
        simState.selectedCell = { row, col };
        selectCell(container, ref);
        typed = '';
        updateFormulaBar(container, simState.selectedCell, '');
      });

      document.addEventListener('keydown', handleInput);
      container.setAttribute('tabindex', '0');
      container.focus();

      return () => document.removeEventListener('keydown', handleInput);
    },

    validate: (input) => input.type === 'fill-cells' && input.cells?.length >= 3,
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 5 — Click a cell and observe formula bar
  // ────────────────────────────────────────────────────────────────
  {
    id:          'excel-05-formula-bar',
    moduleId:    MODULE_ID,
    order:       5,
    title:       'A barra de fórmulas',
    instruction: '🔍 Clique em qualquer célula com número e observe o endereço na barra de fórmulas',
    hint:        'Clique em uma célula que já tem um número. A barra no topo vai mostrar o endereço dela, como "A1" ou "B2"!',
    type:        'click',
    difficulty:  'intermediate',
    xpReward:    15,

    render(container, eng) {
      // Pre-fill some data for visual context
      const data = { ...simState.cellData };
      if (!data['A1']) data['A1'] = '10';
      if (!data['B1']) data['B1'] = '20';
      if (!data['C1']) data['C1'] = '30';

      buildExcelApp(container, { instruction: this.instruction, cellData: data, highlightFormulaBar: true });

      // Pre-render cell values
      Object.entries(data).forEach(([ref, val]) => setCellValue(container, ref, val));

      let clicked = false;
      container.addEventListener('click', (e) => {
        if (clicked) return;
        const cell = e.target.closest('[data-cell]');
        if (!cell) return;
        const ref = cell.dataset.cell;
        const value = data[ref];
        if (value) {
          clicked = true;
          selectCell(container, ref);
          eng.evaluateInput({ type: 'click-with-value', ref, value });
        } else {
          eng.evaluateInput({ type: 'click', ref }); // will fail — no value
        }
      });
    },

    validate: (input) => input.type === 'click-with-value' && input.value,
    onError: () => {},
    onHint:  () => {}
  },

  // ────────────────────────────────────────────────────────────────
  // Task 6 — Type a simple formula
  // ────────────────────────────────────────────────────────────────
  {
    id:          'excel-06-formula',
    moduleId:    MODULE_ID,
    order:       6,
    title:       'Digitar uma fórmula',
    instruction: '🧮 Clique em C1 e digite =A1+B1 para somar os dois valores',
    hint:        'Clique na célula C1, depois escreva =A1+B1 e pressione ENTER. O sinal = indica que é uma fórmula!',
    type:        'keyboard-input',
    difficulty:  'intermediate',
    xpReward:    15,

    render(container, eng) {
      const data = { 'A1': '10', 'B1': '20' };
      simState.selectedCell = { row: 1, col: 2 }; // C1

      buildExcelApp(container, {
        instruction:  this.instruction,
        selectedCell: 'C1',
        cellData:     data,
        highlightCell: 'C1'
      });

      Object.entries(data).forEach(([ref, val]) => setCellValue(container, ref, val));
      selectCell(container, 'C1');

      let typed = '';

      const handleKeydown = (e) => {
        if (!simState.selectedCell) return;

        if (e.key === 'Enter') {
          const formula = typed.trim();
          if (formula.startsWith('=')) {
            setCellValue(container, 'C1', '30');
            updateFormulaBar(container, simState.selectedCell, '30');
            document.removeEventListener('keydown', handleKeydown);
            eng.evaluateInput({ type: 'formula', ref: 'C1', formula });
          }
        } else if (e.key === 'Backspace') {
          typed = typed.slice(0, -1);
          updateFormulaBar(container, simState.selectedCell, typed);
        } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          typed += e.key;
          updateFormulaBar(container, simState.selectedCell, typed);
        }
      };

      document.addEventListener('keydown', handleKeydown);
      container.setAttribute('tabindex', '0');
      container.focus();

      return () => document.removeEventListener('keydown', handleKeydown);
    },

    validate: (input) => input.type === 'formula' && input.formula?.startsWith('='),
    onError: () => {},
    onHint:  () => {}
  }
];

// ═══════════════════════════════════════════════════════════════════════
// ExcelSimulator class
// ═══════════════════════════════════════════════════════════════════════

/**
 * @class ExcelSimulator
 * @description Mounts the Spreadsheet learning module.
 */
export class ExcelSimulator {
  mount(container) {
    simState.selectedCell = null;
    simState.cellData     = {};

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
 * Builds and injects the Excel application UI.
 * @param {HTMLElement} container
 * @param {object} opts
 */
function buildExcelApp(container, {
  instruction = '',
  selectedCell = null,
  cellData = {},
  highlightCell = null,
  highlightRow = null,
  highlightFormulaBar = false,
  preSelectA1 = false,
  highlightKey = null
} = {}) {
  const instr = document.getElementById('task-instruction');
  if (instr && instruction) instr.textContent = instruction;
  // Build column headers
  const colHeaders = COL_LETTERS.slice(0, COLS).map(l =>
    `<th class="header-row" scope="col" aria-label="Coluna ${l}">${l}</th>`
  ).join('');

  // Build rows
  const rows = Array.from({ length: ROWS }, (_, r) => {
    const rowNum = r + 1;
    const cells = COL_LETTERS.slice(0, COLS).map((l, c) => {
      const ref = `${l}${rowNum}`;
      const isHighlighted = highlightCell === ref || (highlightRow === rowNum);
      const isSelected    = selectedCell === ref;
      return `
        <td
          class="${isSelected ? 'selected' : ''}${isHighlighted ? ' task-highlight' : ''}"
          data-cell="${ref}"
          tabindex="${isSelected ? '0' : '-1'}"
          role="gridcell"
          aria-label="Célula ${ref}"
          aria-selected="${isSelected}"
        >${cellData[ref] ? escapeHtml(String(cellData[ref])) : ''}</td>
      `;
    }).join('');

    return `
      <tr>
        <th scope="row" aria-label="Linha ${rowNum}">${rowNum}</th>
        ${cells}
      </tr>
    `;
  }).join('');

  const keyHint = highlightKey ? `
    <div style="text-align:center;padding:var(--space-3);background:var(--color-warning-light);border-top:1px solid var(--color-warning)">
      <kbd style="background:#222;color:white;padding:var(--space-2) var(--space-4);border-radius:var(--radius-sm);font-size:var(--text-md);box-shadow:0 3px 0 #000">⇥ Tab</kbd>
      <span style="margin-left:var(--space-3);font-weight:var(--weight-semibold);color:var(--color-warning-dark)">pressione esta tecla</span>
    </div>
  ` : '';

  container.innerHTML = `
    <div class="simulator-wrapper" style="width:100%;max-width:860px">
      <div class="simulator-title-bar" aria-hidden="true">
        <span class="simulator-title-bar__dot simulator-title-bar__dot--red"></span>
        <span class="simulator-title-bar__dot simulator-title-bar__dot--yellow"></span>
        <span class="simulator-title-bar__dot simulator-title-bar__dot--green"></span>
        <span class="simulator-title-bar__title">Planilha1.xlsx — Excel</span>
      </div>

      <div class="excel-app" role="application" aria-label="Planilha Excel">
        <!-- Toolbar -->
        <div class="excel-toolbar" role="toolbar" aria-hidden="true">
          <span class="excel-toolbar__title">📊 Planilha1</span>
          <button class="excel-toolbar__btn" tabindex="-1">Arquivo</button>
          <button class="excel-toolbar__btn" tabindex="-1">Inserir</button>
          <button class="excel-toolbar__btn" tabindex="-1">Fórmulas</button>
        </div>

        <!-- Formula bar -->
        <div class="excel-formulabar${highlightFormulaBar ? ' task-highlight' : ''}" role="group" aria-label="Barra de fórmulas">
          <div class="excel-formulabar__cell" id="formula-cell-ref" aria-live="polite" aria-label="Referência da célula">
            ${selectedCell || ''}
          </div>
          <div class="excel-formulabar__fx" aria-hidden="true">fx</div>
          <div class="excel-formulabar__value" id="formula-value" aria-live="polite" aria-label="Valor da célula">
            ${selectedCell && cellData[selectedCell] ? escapeHtml(String(cellData[selectedCell])) : ''}
          </div>
        </div>

        <!-- Grid -->
        <div class="excel-grid-wrapper">
          <table class="excel-grid" role="grid" aria-label="Planilha" aria-rowcount="${ROWS}" aria-colcount="${COLS}">
            <thead>
              <tr>
                <th class="header-row" aria-hidden="true"></th>
                ${colHeaders}
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>

        ${keyHint}

        <!-- Status bar -->
        <div style="height:24px;background:#217346;display:flex;align-items:center;padding:0 var(--space-4);gap:var(--space-5)">
          <span style="font-size:11px;color:rgba(255,255,255,.8)" id="excel-status">Pronto</span>
          <span style="font-size:11px;color:rgba(255,255,255,.6);margin-left:auto">100%</span>
        </div>
      </div>
    </div>
  `;

  // Pre-populate cell data
  Object.entries(cellData).forEach(([ref, val]) => {
    if (val) setCellValue(container, ref, String(val));
  });

  // Pre-select if requested
  if (selectedCell) selectCell(container, selectedCell);
  if (preSelectA1)  selectCell(container, 'A1');
}

/**
 * Selects a cell visually and updates the formula bar.
 * @param {HTMLElement} container
 * @param {string} ref - e.g. 'A1'
 */
function selectCell(container, ref) {
  // Deselect previous
  container.querySelectorAll('.excel-grid td.selected').forEach(td => {
    td.classList.remove('selected');
    td.setAttribute('aria-selected', 'false');
    td.setAttribute('tabindex', '-1');
  });

  const td = container.querySelector(`[data-cell="${ref}"]`);
  if (!td) return;

  td.classList.add('selected');
  td.setAttribute('aria-selected', 'true');
  td.setAttribute('tabindex', '0');

  // Update formula bar
  const cellRefEl = container.querySelector('#formula-cell-ref');
  const valueEl   = container.querySelector('#formula-value');
  if (cellRefEl) cellRefEl.textContent = ref;
  if (valueEl)   valueEl.textContent   = td.textContent.trim();

  // Update status bar
  const status = container.querySelector('#excel-status');
  if (status) status.textContent = `Célula ${ref} selecionada`;
}

/**
 * Sets the text content of a cell.
 * @param {HTMLElement} container
 * @param {string} ref
 * @param {string} value
 */
function setCellValue(container, ref, value) {
  const td = container.querySelector(`[data-cell="${ref}"]`);
  if (td) td.textContent = value;
}

/**
 * Gets active input value for a cell (from textContent).
 * @param {HTMLElement} container
 * @param {string} ref
 * @returns {string}
 */
function getActiveInput(container, ref) {
  const td = container.querySelector(`[data-cell="${ref}"]`);
  return td?.textContent?.trim() || '';
}

/**
 * Updates the formula bar value display.
 * @param {HTMLElement} container
 * @param {{ row: number, col: number }} cellPos
 * @param {string} value
 */
function updateFormulaBar(container, cellPos, value) {
  const valueEl = container.querySelector('#formula-value');
  if (valueEl) valueEl.textContent = value;
}

/**
 * Returns the next cell position for Tab navigation.
 * @param {{ row: number, col: number }} current
 * @returns {{ row: number, col: number }}
 */
function getNextTabCell(current) {
  let { row, col } = current;
  col++;
  if (col >= COLS) { col = 0; row++; }
  if (row > ROWS) row = ROWS;
  return { row, col };
}

/**
 * Converts { row, col } to cell reference string like 'A1'.
 * @param {{ row: number, col: number }} pos
 * @returns {string}
 */
function getCellRef({ row, col }) {
  return `${COL_LETTERS[col] || 'A'}${row}`;
}

/**
 * Parses 'A1' → [colIndex, rowIndex] (0-based col, 1-based row).
 * @param {string} ref
 * @returns {[number, number]}
 */
function parseCellRef(ref) {
  const colLetter = ref[0];
  const row = parseInt(ref.slice(1), 10);
  const col = COL_LETTERS.indexOf(colLetter);
  return [col, row];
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
