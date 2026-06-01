/**
 * @file onboarding.js
 * @description Three-screen first-run onboarding flow.
 *              Collects user name and avatar, then transitions to dashboard.
 * @module ComputerFirst/Onboarding
 * @version 1.0.0
 */

import { state } from '../scripts/state.js';
import { router } from '../scripts/router.js';
import { confetti } from '../scripts/ui.js';

/** Avatar options available at setup */
const AVATARS = ['🐱', '🐶', '🐸', '🦊', '🐼', '🦁', '🐯', '🐨', '🐧', '🦋'];

/** Onboarding step definitions */
const STEPS = [
  {
    id: 'welcome',
    illustration: '🖥️',
    title: 'Bem-vindo ao ComputerFirst!',
    body: 'Aqui você vai aprender a usar o computador de um jeito divertido e fácil. Vamos começar?',
    cta: 'Vamos lá! 🚀'
  },
  {
    id: 'name',
    illustration: '👋',
    title: 'Qual é o seu nome?',
    body: 'Escreva seu nome abaixo para que possamos te chamar corretamente.',
    cta: 'Próximo →',
    hasNameInput: true
  },
  {
    id: 'avatar',
    illustration: null, // shown dynamically
    title: 'Escolha seu personagem!',
    body: 'Clique no personagem que mais combina com você.',
    cta: 'Começar a aprender! 🎉',
    hasAvatarPicker: true
  }
];

/**
 * Renders the onboarding flow into the given container.
 * @param {HTMLElement} container
 */
export function renderOnboarding(container) {
  let currentStep = 0;
  let userName    = state.get('user.name') || '';
  let userAvatar  = state.get('user.avatar') || AVATARS[0];

  /**
   * Renders a given step index.
   * @param {number} index
   * @param {'right'|'left'} [direction='right']
   */
  function renderStep(index, direction = 'right') {
    const step = STEPS[index];
    const isLast = index === STEPS.length - 1;

    const dots = STEPS.map((_, i) => {
      let cls = 'onboarding__step-dot';
      if (i < index) cls += ' onboarding__step-dot--done';
      else if (i === index) cls += ' onboarding__step-dot--active';
      return `<span class="${cls}" aria-hidden="true"></span>`;
    }).join('');

    let extraContent = '';

    if (step.hasNameInput) {
      extraContent = `
        <input
          type="text"
          id="onboarding-name-input"
          class="onboarding__name-input"
          placeholder="Digite seu nome aqui..."
          value="${escapeHtml(userName)}"
          maxlength="30"
          aria-label="Seu nome"
          autocomplete="given-name"
          spellcheck="false"
        />
      `;
    }

    if (step.hasAvatarPicker) {
      const avatarBtns = AVATARS.map(emoji => `
        <button
          class="onboarding__avatar-btn${emoji === userAvatar ? ' selected' : ''}"
          data-avatar="${emoji}"
          aria-label="Personagem ${emoji}"
          aria-pressed="${emoji === userAvatar}"
          type="button"
        >${emoji}</button>
      `).join('');
      extraContent = `<div class="onboarding__avatar-grid" role="group" aria-label="Escolha seu personagem">${avatarBtns}</div>`;
    }

    const illustration = step.illustration
      ? `<span class="onboarding__illustration" aria-hidden="true">${step.illustration}</span>`
      : `<span class="onboarding__illustration" aria-hidden="true" id="preview-avatar">${userAvatar}</span>`;

    container.innerHTML = `
      <section class="onboarding view page-enter-${direction}" aria-label="Configuração inicial">
        <!-- Decorative circles -->
        <div aria-hidden="true" style="position:absolute;top:-80px;left:-80px;width:300px;height:300px;border-radius:50%;background:rgba(79,110,247,.07);pointer-events:none"></div>
        <div aria-hidden="true" style="position:absolute;bottom:-100px;right:-60px;width:400px;height:400px;border-radius:50%;background:rgba(34,197,94,.05);pointer-events:none"></div>

        <div class="onboarding__card">
          <div class="onboarding__step-dots" role="list" aria-label="Passo ${index + 1} de ${STEPS.length}">
            ${dots}
          </div>

          ${illustration}

          <h1 class="onboarding__title">${step.title}</h1>
          <p class="onboarding__body">${step.body}</p>

          ${extraContent}

          <button
            id="onboarding-cta"
            class="btn btn--primary btn--xl w-full"
            type="button"
            ${step.hasNameInput && !userName ? 'disabled' : ''}
          >${step.cta}</button>

          ${index > 0 ? `
            <button id="onboarding-back" class="btn btn--ghost" style="margin-top:var(--space-3)" type="button">
              ← Voltar
            </button>
          ` : ''}
        </div>
      </section>
    `;

    // ─── Event Listeners ──────────────────────────────────────────

    // Name input
    const nameInput = document.getElementById('onboarding-name-input');
    const ctaBtn    = document.getElementById('onboarding-cta');

    if (nameInput) {
      nameInput.addEventListener('input', (e) => {
        userName = e.target.value.trim();
        ctaBtn.disabled = !userName;
      });

      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && userName) ctaBtn.click();
      });

      // Auto-focus the input
      requestAnimationFrame(() => nameInput.focus());
    }

    // Avatar picker
    if (step.hasAvatarPicker) {
      const previewAvatar = document.getElementById('preview-avatar');
      container.querySelectorAll('.onboarding__avatar-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          userAvatar = btn.dataset.avatar;
          if (previewAvatar) previewAvatar.textContent = userAvatar;

          container.querySelectorAll('.onboarding__avatar-btn').forEach(b => {
            b.classList.toggle('selected', b.dataset.avatar === userAvatar);
            b.setAttribute('aria-pressed', String(b.dataset.avatar === userAvatar));
          });
        });
      });
    }

    // CTA button
    ctaBtn?.addEventListener('click', () => handleNext(index));

    // Back button
    document.getElementById('onboarding-back')?.addEventListener('click', () => {
      renderStep(index - 1, 'left');
    });
  }

  /**
   * Handles progression to the next step or final completion.
   * @param {number} index
   */
  function handleNext(index) {
    const step = STEPS[index];
    const isLast = index === STEPS.length - 1;

    // Validate name step
    if (step.hasNameInput) {
      const inputEl = document.getElementById('onboarding-name-input');
      userName = inputEl?.value.trim() || '';
      if (!userName) return;
    }

    if (isLast) {
      completeOnboarding();
    } else {
      renderStep(index + 1, 'right');
    }
  }

  /**
   * Saves user profile and transitions to the dashboard.
   */
  function completeOnboarding() {
    // Save user data
    state.setState({
      user: {
        name: userName,
        avatar: userAvatar,
        createdAt: new Date().toISOString()
      },
      onboardingComplete: true
    });

    // Check and unlock first achievement
    state.unlockAchievement('first_task');

    // Celebration!
    confetti.fullscreen(80);

    // Show a warm welcome screen briefly before navigating
    container.innerHTML = `
      <section class="onboarding view" aria-live="polite">
        <div class="onboarding__card" style="text-align:center">
          <span style="font-size:80px;display:block;margin-bottom:var(--space-4);animation:bounceIn var(--transition-bounce)">${userAvatar}</span>
          <h1 class="onboarding__title">Olá, ${escapeHtml(userName)}! 👋</h1>
          <p class="onboarding__body">Tudo pronto para começar sua aventura!</p>
          <div class="anim-pulse" style="margin-top:var(--space-5)">
            <div style="display:flex;gap:var(--space-2);justify-content:center">
              <div style="width:10px;height:10px;border-radius:50%;background:var(--color-primary);animation:loadingDot 1.4s ease-in-out 0s infinite both"></div>
              <div style="width:10px;height:10px;border-radius:50%;background:var(--color-primary);animation:loadingDot 1.4s ease-in-out 0.2s infinite both"></div>
              <div style="width:10px;height:10px;border-radius:50%;background:var(--color-primary);animation:loadingDot 1.4s ease-in-out 0.4s infinite both"></div>
            </div>
          </div>
        </div>
      </section>
    `;

    setTimeout(() => router.navigate('/dashboard'), 1800);
  }

  // Start at step 0
  renderStep(0);
}

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
