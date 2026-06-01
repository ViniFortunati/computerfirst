/**
 * @file engine.js
 * @description Learning Engine — orchestrates task delivery, evaluation,
 *              feedback, XP rewards, and module progression.
 * @module ComputerFirst/Engine
 * @version 1.0.0
 */

import { state } from './state.js';
import { events, EVENTS } from './events.js';
import { toast, modal, hint, confetti, contextBar, speak } from './ui.js';

/** Errors before a hint is shown */
const HINT_THRESHOLD = 2;

/** Module display metadata */
const MODULE_META = {
  windows: { name: 'Windows',        icon: '🖥️' },
  word:    { name: 'Word',           icon: '📝' },
  excel:   { name: 'Excel',         icon: '📊' },
  browser: { name: 'Navegador Web', icon: '🌐' }
};

/**
 * @class LearningEngine
 * @description Core learning orchestrator. One instance per session.
 *              Loaded with a module definition (array of tasks), then
 *              steps the user through each task.
 */
class LearningEngine {
  constructor() {
    /** @private @type {string|null} */
    this._moduleId = null;
    /** @private @type {object[]} */
    this._tasks = [];
    /** @private @type {number} */
    this._currentIndex = 0;
    /** @private @type {number} */
    this._errorCount = 0;
    /** @private @type {boolean} */
    this._hintShown = false;
    /** @private @type {Function|null} */
    this._currentCleanup = null;
  }

  // ─── Public API ───────────────────────────────────────────────────

  /**
   * Loads a module and renders its first incomplete task.
   * @param {string} moduleId
   * @param {object[]} tasks - Array of Task objects
   * @param {HTMLElement} container - The simulator container element
   */
  loadModule(moduleId, tasks, container) {
    this._moduleId = moduleId;
    this._tasks    = tasks;
    this._container = container;

    // Find first incomplete task
    const completed = state.get(`progress.${moduleId}.completedTasks`) || [];
    this._currentIndex = tasks.findIndex(t => !completed.includes(t.id));
    if (this._currentIndex === -1) this._currentIndex = tasks.length - 1;

    this._errorCount = 0;
    this._hintShown  = false;

    // Update context bar
    const meta = MODULE_META[moduleId] || { name: moduleId, icon: '💻' };
    contextBar.show({
      moduleName: `${meta.icon} ${meta.name}`,
      taskLabel:  `Tarefa ${this._currentIndex + 1} de ${tasks.length}`,
      xp: state.get('user.totalXP')
    });
    contextBar.setProgress(tasks.length, completed.length, this._currentIndex);

    state.setState({ session: {
      currentModule: moduleId,
      currentTask: tasks[this._currentIndex]?.id,
      startedAt: new Date().toISOString(),
      errorCount: 0
    }});

    events.emit(EVENTS.TASK_START, { moduleId, taskId: tasks[this._currentIndex]?.id });
    this._renderCurrentTask();
  }

  /**
   * Called by simulator when user performs an interaction.
   * @param {{ type: string, target?: string, value?: * }} input
   */
  evaluateInput(input) {
    const task = this._currentTask();
    if (!task) return;

    let isValid = false;
    try {
      isValid = task.validate(input);
    } catch (err) {
      console.error('[Engine] validate() error:', err);
    }

    if (isValid) {
      this._handleSuccess(task);
    } else {
      this._handleError(task);
    }
  }

  /**
   * Manually triggers the hint for the current task.
   */
  triggerHint() {
    const task = this._currentTask();
    if (!task?.hint) return;
    hint.show(task.hint);
    this._hintShown = true;
    events.emit(EVENTS.TASK_HINT, { taskId: task.id });
  }

  /**
   * Resets the current task to its initial state.
   */
  resetTask() {
    this._errorCount = 0;
    this._hintShown  = false;
    hint.hide();
    this._renderCurrentTask();
  }

  /**
   * Goes back to the previous task (for practice — does not undo XP).
   */
  previousTask() {
    if (this._currentIndex <= 0) {
      toast.show('Esta é a primeira tarefa! 😊', 'info', 2000);
      return;
    }
    this._currentIndex--;
    this._errorCount = 0;
    this._hintShown  = false;
    hint.hide();

    const completed = state.get(`progress.${this._moduleId}.completedTasks`) || [];
    contextBar.setProgress(this._tasks.length, completed.length, this._currentIndex);
    const bar = document.getElementById('ctx-task-label');
    if (bar) bar.textContent = `Tarefa ${this._currentIndex + 1} de ${this._tasks.length}`;

    state.setState({ session: { currentTask: this._tasks[this._currentIndex].id } });
    this._renderCurrentTask();
  }

  /**
   * Restarts the entire module from task 1, resetting all progress and XP.
   */
  restartModule() {
    const earned    = state.get(`progress.${this._moduleId}.xpEarned`) || 0;
    const currentXP = state.get('user.totalXP') || 0;

    state.setState({
      progress: {
        [this._moduleId]: {
          completedTasks: [],
          xpEarned: 0,
          status: 'in-progress'
        }
      },
      user: { totalXP: Math.max(0, currentXP - earned) }
    });

    this._currentIndex = 0;
    this._errorCount   = 0;
    this._hintShown    = false;
    hint.hide();

    contextBar.setProgress(this._tasks.length, 0, 0);
    contextBar.setXP(state.get('user.totalXP'));
    const bar = document.getElementById('ctx-task-label');
    if (bar) bar.textContent = `Tarefa 1 de ${this._tasks.length}`;

    state.setState({ session: { currentTask: this._tasks[0].id, successStreak: 0 } });
    toast.show('Recomeçando do início! 💪', 'info', 2000);
    this._renderCurrentTask();
  }

  /**
   * Returns current progress summary.
   * @returns {{ completed: number, total: number, xpEarned: number }}
   */
  getProgress() {
    const completed = state.get(`progress.${this._moduleId}.completedTasks`) || [];
    return {
      completed: completed.length,
      total:     this._tasks.length,
      xpEarned:  state.get(`progress.${this._moduleId}.xpEarned`) || 0
    };
  }

  // ─── Private ──────────────────────────────────────────────────────

  /** @private */
  _currentTask() {
    return this._tasks[this._currentIndex] || null;
  }

  /** @private */
  _renderCurrentTask() {
    const task = this._currentTask();
    if (!task || !this._container) return;

    // Run cleanup from previous task if any
    if (this._currentCleanup) {
      try { this._currentCleanup(); }
      catch (err) { console.error('[Engine] cleanup error:', err); }
      this._currentCleanup = null;
    }

    try {
      const cleanup = task.render(this._container, this);
      if (typeof cleanup === 'function') this._currentCleanup = cleanup;
    } catch (err) {
      console.error(`[Engine] render() error for task ${task.id}:`, err);
    }

    // Wire repeat-speak button and auto-read instruction once DOM settles
    setTimeout(() => {
      speak(task.instruction);
      const speakBtn = document.getElementById('btn-speak-instruction');
      if (speakBtn) speakBtn.onclick = () => speak(task.instruction);
    }, 400);
  }

  /** @private */
  _handleSuccess(task) {
    // Capture error count BEFORE resetting (needed for streak achievement)
    const hadErrors = this._errorCount > 0;

    // Reset error tracking
    this._errorCount = 0;
    this._hintShown  = false;
    hint.hide();
    state.resetErrorCount();

    // Award XP
    state.completeTask(this._moduleId, task.id, task.xpReward);
    contextBar.setXP(state.get('user.totalXP'));

    // Check level up
    const levelInfo = state.getUserLevel();
    this._checkLevelUp(levelInfo);

    // Show XP toast
    toast.showXP(task.xpReward);

    // Check achievements
    this._checkAchievements(task, hadErrors);

    // Task-specific celebration
    events.emit(EVENTS.TASK_COMPLETE, { taskId: task.id, moduleId: this._moduleId });

    // Advance to next task with delay for celebration feel
    setTimeout(() => {
      this._advanceTask();
    }, 900);
  }

  /** @private */
  _handleError(task) {
    this._errorCount++;
    state.recordError();
    state.setState({
      progress: { [this._moduleId]: { attempts: (state.get(`progress.${this._moduleId}.attempts`) || 0) + 1 }}
    });

    events.emit(EVENTS.TASK_ERROR, { taskId: task.id, attemptCount: this._errorCount });

    // Show hint after threshold
    if (this._errorCount >= HINT_THRESHOLD && !this._hintShown) {
      this.triggerHint();
    }

    // Call task's own error handler
    try { task.onError?.(this._errorCount); }
    catch (err) { console.error('[Engine] onError handler error:', err); }
  }

  /** @private */
  _advanceTask() {
    const completedCount = (state.get(`progress.${this._moduleId}.completedTasks`) || []).length;

    // Check if all tasks done
    if (completedCount >= this._tasks.length) {
      this._completeModule();
      return;
    }

    // Move to next incomplete task
    const completed = state.get(`progress.${this._moduleId}.completedTasks`) || [];
    const nextIndex = this._tasks.findIndex(t => !completed.includes(t.id));

    if (nextIndex === -1) {
      this._completeModule();
      return;
    }

    this._currentIndex = nextIndex;
    this._errorCount   = 0;
    this._hintShown    = false;
    hint.hide();

    // Update context bar
    contextBar.setProgress(this._tasks.length, completedCount, nextIndex);
    const bar = document.getElementById('ctx-task-label');
    if (bar) bar.textContent = `Tarefa ${nextIndex + 1} de ${this._tasks.length}`;

    state.setState({ session: { currentTask: this._tasks[nextIndex].id } });
    events.emit(EVENTS.TASK_START, { moduleId: this._moduleId, taskId: this._tasks[nextIndex].id });

    this._renderCurrentTask();
  }

  /** @private */
  _completeModule() {
    state.completeModule(this._moduleId);

    // Unlock module-specific achievement
    state.unlockAchievement(`${this._moduleId}_complete`);

    // Check if all modules are now complete
    const allDone = ['windows', 'word', 'excel', 'browser'].every(
      id => state.get(`progress.${id}.status`) === 'completed'
    );
    if (allDone) {
      state.unlockAchievement('all_complete');
      setTimeout(() => toast.show('🏆 Conquista: Mestre do Computador! 100% completo!', 'success', 4000), 2000);
    }

    confetti.fullscreen();

    const meta = MODULE_META[this._moduleId] || { name: this._moduleId, icon: '💻' };
    const progress = this.getProgress();

    // Show celebration modal
    setTimeout(() => {
      modal.open(`
        <div class="modal__header">
          <span class="modal__emoji">🏆</span>
          <h2 class="modal__title">Módulo Concluído!</h2>
          <p class="modal__subtitle">
            Você completou o módulo <strong>${meta.name}</strong> e ganhou
            <strong>${progress.xpEarned} estrelas</strong>!
          </p>
        </div>
        <div class="modal__body">
          <div class="achievement achievement--unlocked" style="margin-bottom:var(--space-4)">
            <span class="achievement__icon">${meta.icon}</span>
            <div class="achievement__info">
              <span class="achievement__name">${meta.name} Dominado!</span>
              <span class="achievement__desc">Todas as tarefas concluídas com sucesso</span>
            </div>
          </div>
        </div>
        <div class="modal__actions">
          <button class="btn btn--primary btn--lg w-full" id="modal-continue-btn">
            Continuar aprendendo 🚀
          </button>
          <button class="btn btn--ghost w-full" id="modal-home-btn">
            Voltar ao início
          </button>
        </div>
      `);

      document.getElementById('modal-continue-btn')?.addEventListener('click', () => {
        modal.close();
        // Navigate to next available module or dashboard
        const nextModule = this._getNextAvailableModule();
        if (nextModule) {
          window.location.hash = `/module/${nextModule}`;
        } else {
          window.location.hash = '/';
        }
      });

      document.getElementById('modal-home-btn')?.addEventListener('click', () => {
        modal.close();
        window.location.hash = '/';
      });
    }, 800);
  }

  /** @private */
  _getNextAvailableModule() {
    const order = ['windows', 'word', 'excel', 'browser'];
    return order.find(id => {
      const status = state.get(`progress.${id}.status`);
      return status === 'available' || status === 'in-progress';
    }) || null;
  }

  /** @private */
  _checkLevelUp(levelInfo) {
    const prevXP = state.get('user.totalXP') - (this._currentTask()?.xpReward || 0);
    const prev = this._getLevelForXP(prevXP);
    if (levelInfo.level > prev) {
      setTimeout(() => {
        toast.show(`🎉 Nível ${levelInfo.level} — ${levelInfo.title}!`, 'success', 4000);
        events.emit(EVENTS.LEVEL_UP, levelInfo);
      }, 1200);
    }
  }

  /** @private */
  _getLevelForXP(xp) {
    if (xp >= 800) return 5;
    if (xp >= 500) return 4;
    if (xp >= 250) return 3;
    if (xp >= 100) return 2;
    return 1;
  }

  /** @private */
  _checkAchievements(task, hadErrors = false) {
    const achievements = state.get('user.achievements') || [];
    const completedTasks = state.get(`progress.${this._moduleId}.completedTasks`) || [];

    // Primeira Vez — fires when the very first task in the first module is completed
    const totalCompleted = ['windows', 'word', 'excel', 'browser'].reduce(
      (sum, id) => sum + ((state.get(`progress.${id}.completedTasks`) || []).length), 0
    );
    if (!achievements.includes('first_task') && totalCompleted === 1) {
      state.unlockAchievement('first_task');
      setTimeout(() => toast.show('🌟 Conquista desbloqueada: Primeira Vez!', 'success', 3500), 1500);
    }

    // Em Chamas — 3 tasks completed in a row without any error attempts
    if (!hadErrors) {
      const streak = (state.get('session.successStreak') || 0) + 1;
      state.setState({ session: { successStreak: streak } }, false);
      if (streak >= 3 && !achievements.includes('on_fire')) {
        state.unlockAchievement('on_fire');
        setTimeout(() => toast.show('🔥 Conquista: Em Chamas! 3 acertos seguidos!', 'xp', 3500), 1500);
      }
    } else {
      state.setState({ session: { successStreak: 0 } }, false);
    }
  }
}

export const engine = new LearningEngine();
