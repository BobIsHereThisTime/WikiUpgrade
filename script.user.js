// ==UserScript==
// @name         MapleRoyals Wiki - EXP/HP ratio
// @namespace    https://wiki.royals.ms/
// @version      1.0
// @description  Shows a colour-coded EXP/HP ratio on monster cards and monster pages
// @match        https://wiki.royals.ms/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // Change the limits here. Below 0.12 red, below 0.16 yellow,
  // below 0.20 green, 0.20 and up glows.
  function tierFor(ratio) {
    if (ratio < 0.12) return 'red';
    if (ratio < 0.16) return 'yellow';
    if (ratio < 0.20) return 'green';
    return 'glow';
  }

  const style = document.createElement('style');
  style.textContent = `
    .mr-ratio {
      display: inline-block;
      border-radius: 9999px;
      font-weight: 700;
    }
    .mr-ratio--card {
      margin-top: 4px;
      padding: 1px 8px;
      font-size: 13px;
    }
    .mr-ratio--detail {
      padding: 1px 10px;
    }
    .mr-ratio[data-tier="red"]    { background: #dc2626; color: #fff; }
    .mr-ratio[data-tier="yellow"] { background: #facc15; color: #111; }
    .mr-ratio[data-tier="green"]  { background: #16a34a; color: #fff; }
    .mr-ratio[data-tier="glow"]   { background: #c026d3; color: #fff; }
    [data-mr-tier="glow"] {
      border-color: #e879f9 !important;
      animation: mr-pulse 1s ease-in-out infinite alternate;
    }
    @keyframes mr-pulse {
      from { box-shadow: 0 0 4px 1px #e879f9; }
      to   { box-shadow: 0 0 18px 6px #22d3ee; }
    }
  `;
  document.head.appendChild(style);

  const toNumber = (s) => Number(s.trim().replace(/[,.]/g, ''));

  function getRatioInfo(exp, hp) {
    // Colour by the rounded value, so the colour always matches the number shown.
    const ratio = (exp / hp).toFixed(2);
    const tier = tierFor(Number(ratio));
    return { ratio, tier, star: tier === 'glow' ? '★ ' : '' };
  }

  function updateCards() {
    document.querySelectorAll('a[href^="/monsters/"]').forEach((card) => {
      const stats = card.querySelector('p');
      const match = stats && stats.textContent.match(/HP\s*([\d,.]+).*?EXP\s*([\d,.]+)/);
      let badge = card.querySelector('.mr-ratio--card');
      const hp = match ? toNumber(match[1]) : 0;

      if (!hp) {
        if (badge) badge.remove();
        if (card.dataset.mrTier) delete card.dataset.mrTier;
        return;
      }

      const { ratio, tier, star } = getRatioInfo(toNumber(match[2]), hp);
      const label = `${star}EXP/HP ${ratio}`;

      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'mr-ratio mr-ratio--card';
        stats.after(badge);
      }
      // Write only on change, so the observer below does not loop on our own edits.
      if (badge.textContent !== label) badge.textContent = label;
      if (badge.dataset.tier !== tier) badge.dataset.tier = tier;
      if (card.dataset.mrTier !== tier) card.dataset.mrTier = tier;
    });
  }

  function removeMonsterPage() {
    document.querySelectorAll('.mr-detail-row').forEach((el) => el.remove());
    document.querySelectorAll('[data-mr-tier]:not(a[href^="/monsters/"])').forEach((el) => {
      delete el.dataset.mrTier;
    });
  }

  function updateMonsterPage() {
    if (!/^\/monsters\/\d+\/?$/.test(location.pathname)) return removeMonsterPage();

    const terms = [...document.querySelectorAll('main dl dt')];
    const hpTerm = terms.find((dt) => dt.textContent.trim() === 'HP');
    const expTerm = terms.find((dt) => dt.textContent.trim() === 'EXP');
    if (!hpTerm || !expTerm) return removeMonsterPage();

    const hp = toNumber(hpTerm.nextElementSibling.textContent);
    const exp = toNumber(expTerm.nextElementSibling.textContent);
    if (!hp || Number.isNaN(exp)) return removeMonsterPage();

    const { ratio, tier, star } = getRatioInfo(exp, hp);
    const label = `${star}${ratio}`;

    const expRow = expTerm.parentElement;
    let row = document.querySelector('.mr-detail-row');
    if (!row) {
      row = document.createElement('div');
      row.className = 'mr-detail-row flex justify-between';
      row.innerHTML = '<dt class="text-gray-500 dark:text-gray-400">EXP/HP</dt><dd><span class="mr-ratio mr-ratio--detail"></span></dd>';
    }
    // Write only on change, so the observer below does not loop on our own edits.
    if (expRow.nextElementSibling !== row) expRow.after(row);

    const badge = row.querySelector('.mr-ratio--detail');
    if (badge.textContent !== label) badge.textContent = label;
    if (badge.dataset.tier !== tier) badge.dataset.tier = tier;

    const panel = expRow.closest('dl').parentElement;
    if (panel.dataset.mrTier !== tier) panel.dataset.mrTier = tier;
  }

  function update() {
    updateCards();
    updateMonsterPage();
  }

  // The site redraws cards and switches between pages without reloading.
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });

  update();
})();
