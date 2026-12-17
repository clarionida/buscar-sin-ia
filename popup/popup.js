/* Buscar sin IA · Popup */
(async function () {
  'use strict';
  const CFG = globalThis.ARI_CONFIG;
  const U = globalThis.ARI;
  const $ = (id) => document.getElementById(id);
  const fmt = new Intl.NumberFormat(U.t('langCode'));

  let state = await U.loadState();
  let stats = await U.loadStats();
  let { installedAt } = await chrome.storage.local.get('installedAt');
  $('reviewGo').href = CFG.REVIEW_URL;

  function renderSettings() {
    for (const input of document.querySelectorAll('input[data-setting]')) {
      input.checked = state.settings[input.dataset.setting] === true;
    }
    const on = state.settings.enabled;
    document.body.classList.toggle('paused', !on);
    $('masterState').textContent = U.t(on ? 'masterOnDesc' : 'masterOffDesc');
  }

  // Avisos de donación y reseña: solo aquí, nunca dos a la vez, y con fechas
  // espaciadas (ver config.js). Se decide al abrir el popup y no cambia mientras está abierto.
  const openedAt = Date.now();
  let showDonation = U.donationDue(state, stats.total, openedAt);
  let showReview = !showDonation && U.reviewDue(state, stats.total, installedAt, openedAt);

  function renderStats() {
    $('total').textContent = fmt.format(stats.total);
    $('donatePrompt').hidden = !showDonation;
    if (showDonation) {
      // «Más de 200», «más de 500», «más de 1.200»…: redondeado hacia abajo.
      const shown = Math.max(CFG.DONATION_PROMPT_THRESHOLD, Math.floor(stats.total / 100) * 100);
      $('donateTitle').textContent = U.t('donatePromptTitle', [fmt.format(shown)]);
    }
    $('reviewPrompt').hidden = !showReview;
  }

  for (const input of document.querySelectorAll('input[data-setting]')) {
    input.addEventListener('change', async () => {
      state.settings = await U.updateSettings({ [input.dataset.setting]: input.checked });
      renderSettings();
    });
  }

  $('moreOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
    window.close();
  });

  async function answerDonation(answer) {
    showDonation = false;
    renderStats();
    await chrome.storage.sync.set(U.donationAnswer(answer, stats.total, Date.now()));
  }
  $('donateSupport').addEventListener('click', () => { answerDonation('support'); });
  $('donateLater').addEventListener('click', () => answerDonation('later'));
  $('donateDismiss').addEventListener('click', () => answerDonation('never'));

  async function answerReview(answer) {
    showReview = false;
    renderStats();
    await chrome.storage.sync.set(U.reviewAnswer(answer, installedAt, Date.now()));
  }
  $('reviewGo').addEventListener('click', () => { answerReview('done'); });
  $('reviewLater').addEventListener('click', () => answerReview('later'));
  $('reviewDone').addEventListener('click', () => answerReview('done'));

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area === 'local' && changes.stats) {
      stats = U.sanitizeStats(changes.stats.newValue);
      renderStats();
    }
    if (area === 'sync') {
      state = await U.loadState();
      renderSettings();
      renderStats();
    }
  });

  renderSettings();
  renderStats();
})();
