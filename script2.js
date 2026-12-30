// ==UserScript==
// @name         MapleRoyals Wiki - EXP/HP ratio (monster page)
// @namespace    https://wiki.royals.ms/
// @version      1.0
// @description  Adds a colour-coded EXP/HP row to the Stats box of a monster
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
    .mrd-ratio {
      display: inline-block;
      padding: 1px 10px;
      border-radius: 9999px;
      font-weight: 700;
    }
    .mrd-ratio[data-tier="red"]    { background: #dc2626; color: #fff; }
    .mrd-ratio[data-tier="yellow"] { background: #facc15; color: #111; }
    .mrd-ratio[data-tier="green"]  { background: #16a34a; color: #fff; }
    .mrd-ratio[data-tier="glow"]   { background: #c026d3; color: #fff; }
    [data-mrd-tier="glow"] {
      border-color: #e879f9 !important;
      animation: mrd-pulse 1s ease-in-out infinite alternate;
    }
    @keyframes mrd-pulse {
      from { box-shadow: 0 0 4px 1px #e879f9; }
      to   { box-shadow: 0 0 18px 6px #22d3ee; }
    }
  `;
  document.head.appendChild(style);

  const toNumber = (s) => Number(s.trim().replace(/[,.]/g, ''));

  function remove() {
    document.querySelectorAll('.mrd-row').forEach((el) => el.remove());
    document.querySelectorAll('[data-mrd-tier]').forEach((el) => delete el.dataset.mrdTier);
  }

  function update() {
    if (!/^\/monsters\/\d+\/?$/.test(location.pathname)) return remove();

    const terms = [...document.querySelectorAll('main dl dt')];
    const hpTerm = terms.find((dt) => dt.textContent.trim() === 'HP');
    const expTerm = terms.find((dt) => dt.textContent.trim() === 'EXP');
    if (!hpTerm || !expTerm) return remove();

    const hp = toNumber(hpTerm.nextElementSibling.textContent);
    const exp = toNumber(expTerm.nextElementSibling.textContent);
    if (!hp || Number.isNaN(exp)) return remove();

    // Colour by the rounded value, so the colour always matches the number shown.
    const ratio = (exp / hp).toFixed(2);
    const tier = tierFor(Number(ratio));
    const label = `${tier === 'glow' ? '★ ' : ''}${ratio}`;

    const expRow = expTerm.parentElement;
    let row = document.querySelector('.mrd-row');
    if (!row) {
      row = document.createElement('div');
      row.className = 'mrd-row flex justify-between';
      row.innerHTML = '<dt class="text-gray-500 dark:text-gray-400">EXP/HP</dt><dd><span class="mrd-ratio"></span></dd>';
    }
    // Write only on change, so the observer below does not loop on our own edits.
    if (expRow.nextElementSibling !== row) expRow.after(row);

    const badge = row.querySelector('.mrd-ratio');
    if (badge.textContent !== label) badge.textContent = label;
    if (badge.dataset.tier !== tier) badge.dataset.tier = tier;

    const panel = expRow.closest('dl').parentElement;
    if (panel.dataset.mrdTier !== tier) panel.dataset.mrdTier = tier;
  }

  // The site switches between pages without reloading.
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