// ==UserScript==
// @name         MapleRoyals Wiki - EXP/HP ratio
// @namespace    https://wiki.royals.ms/
// @version      1.0
// @description  Shows a colour-coded EXP/HP ratio on each monster card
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
      margin-top: 4px;
      padding: 1px 8px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 700;
    }
    .mr-ratio[data-tier="red"]    { background: #dc2626; color: #fff; }
    .mr-ratio[data-tier="yellow"] { background: #facc15; color: #111; }
    .mr-ratio[data-tier="green"]  { background: #16a34a; color: #fff; }
    .mr-ratio[data-tier="glow"]   { background: #c026d3; color: #fff; }
    a[data-mr-tier="glow"] {
      border-color: #e879f9 !important;
      animation: mr-pulse 1s ease-in-out infinite alternate;
    }
    @keyframes mr-pulse {
      from { box-shadow: 0 0 4px 1px #e879f9; }
      to   { box-shadow: 0 0 18px 6px #22d3ee; }
    }
  `;
  document.head.appendChild(style);

  const toNumber = (s) => Number(s.replace(/[,.]/g, ''));

  function update() {
    document.querySelectorAll('a[href^="/monsters/"]').forEach((card) => {
      const stats = card.querySelector('p');
      const match = stats && stats.textContent.match(/HP\s*([\d,.]+).*?EXP\s*([\d,.]+)/);
      let badge = card.querySelector('.mr-ratio');
      const hp = match ? toNumber(match[1]) : 0;

      if (!hp) {
        if (badge) badge.remove();
        if (card.dataset.mrTier) delete card.dataset.mrTier;
        return;
      }

      // Colour by the rounded value, so the colour always matches the number shown.
      const ratio = (toNumber(match[2]) / hp).toFixed(2);
      const tier = tierFor(Number(ratio));
      const label = `${tier === 'glow' ? '★ ' : ''}EXP/HP ${ratio}`;

      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'mr-ratio';
        stats.after(badge);
      }
      // Write only on change, so the observer below does not loop on our own edits.
      if (badge.textContent !== label) badge.textContent = label;
      if (badge.dataset.tier !== tier) badge.dataset.tier = tier;
      if (card.dataset.mrTier !== tier) card.dataset.mrTier = tier;
    });
  }

  // The site redraws cards on paging, searching and sorting without reloading.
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