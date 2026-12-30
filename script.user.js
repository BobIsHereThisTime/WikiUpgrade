// ==UserScript==
// @name         MapleRoyals Wiki - Upgrade
// @namespace    https://wiki.royals.ms/
// @version      1.0
// @description  Enhancements and quality-of-life features for wiki.royals.ms
// @match        https://wiki.royals.ms/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  //#region Config
  const CONFIG = {
    expHp: {
      // Below red -> red, below yellow -> yellow, below green -> green, otherwise glow.
      thresholds: {
        red: 0.12,
        yellow: 0.16,
        green: 0.20,
      },
      decimals: 2,
      glowPrefix: '★ ',
      cardLabelPrefix: 'EXP/HP ',
      detailLabel: 'EXP/HP',
      colors: {
        red: { bg: '#dc2626', text: '#fff' },
        yellow: { bg: '#facc15', text: '#111' },
        green: { bg: '#16a34a', text: '#fff' },
        glow: { bg: '#c026d3', text: '#fff', border: '#e879f9', shadowTo: '#22d3ee' },
      },
      pulseDuration: '1s',
      selectors: {
        card: 'a[href^="/monsters/"]',
        cardStats: 'p',
        detailTerms: 'main dl dt',
        cardBadge: '.mr-ratio--card',
        detailRow: '.mr-detail-row',
        detailBadge: '.mr-ratio--detail',
      },
      patterns: {
        monsterPage: /^\/monsters\/\d+\/?$/,
        cardStats: /HP\s*([\d,.]+).*?EXP\s*([\d,.]+)/,
      },
      classes: {
        badgeBase: 'mr-ratio',
        cardBadge: 'mr-ratio--card',
        detailBadge: 'mr-ratio--detail',
        detailRow: 'mr-detail-row flex justify-between',
        detailTerm: 'text-gray-500 dark:text-gray-400',
      },
      dataAttr: {
        tier: 'mrTier',
        tierCss: 'data-mr-tier',
      },
    },
  };
  //#endregion

  //#region Styles
  const { colors, pulseDuration, classes, dataAttr } = CONFIG.expHp;

  const style = document.createElement('style');
  style.textContent = `
    .${classes.badgeBase} {
      display: inline-block;
      border-radius: 9999px;
      font-weight: 700;
    }
    .${classes.cardBadge} {
      margin-top: 4px;
      padding: 1px 8px;
      font-size: 13px;
    }
    .${classes.detailBadge} {
      padding: 1px 10px;
    }
    .${classes.badgeBase}[data-tier="red"]    { background: ${colors.red.bg}; color: ${colors.red.text}; }
    .${classes.badgeBase}[data-tier="yellow"] { background: ${colors.yellow.bg}; color: ${colors.yellow.text}; }
    .${classes.badgeBase}[data-tier="green"]  { background: ${colors.green.bg}; color: ${colors.green.text}; }
    .${classes.badgeBase}[data-tier="glow"]   { background: ${colors.glow.bg}; color: ${colors.glow.text}; }
    [${dataAttr.tierCss}="glow"] {
      border-color: ${colors.glow.border} !important;
      animation: mr-pulse ${pulseDuration} ease-in-out infinite alternate;
    }
    @keyframes mr-pulse {
      from { box-shadow: 0 0 4px 1px ${colors.glow.border}; }
      to   { box-shadow: 0 0 18px 6px ${colors.glow.shadowTo}; }
    }
  `;
  document.head.appendChild(style);
  //#endregion

  //#region Helpers
  /** Parses a formatted numeric string (e.g. "1,234") into a Number. */
  const toNumber = (str) => Number(str.trim().replace(/[,.]/g, ''));

  /** Maps a numeric EXP/HP ratio to its configured tier name. */
  function tierFor(ratio) {
    const { red, yellow, green } = CONFIG.expHp.thresholds;
    if (ratio < red) return 'red';
    if (ratio < yellow) return 'yellow';
    if (ratio < green) return 'green';
    return 'glow';
  }

  /** Calculates the display ratio, tier, and optional prefix for EXP/HP. */
  function getRatioInfo(exp, hp) {
    // Colour by the rounded value so the colour always matches the number shown.
    const ratio = (exp / hp).toFixed(CONFIG.expHp.decimals);
    const tier = tierFor(Number(ratio));
    const star = tier === 'glow' ? CONFIG.expHp.glowPrefix : '';
    return { ratio, tier, star };
  }
  //#endregion

  //#region Feature: EXP/HP Ratio
  const { selectors, patterns } = CONFIG.expHp;

  /** Updates EXP/HP ratio badges on all monster cards currently in the DOM. */
  function updateMonsterCards() {
    document.querySelectorAll(selectors.card).forEach((card) => {
      const stats = card.querySelector(selectors.cardStats);
      const match = stats && stats.textContent.match(patterns.cardStats);
      let badge = card.querySelector(selectors.cardBadge);
      const hp = match ? toNumber(match[1]) : 0;

      if (!hp) {
        if (badge) badge.remove();
        if (card.dataset[dataAttr.tier]) delete card.dataset[dataAttr.tier];
        return;
      }

      const { ratio, tier, star } = getRatioInfo(toNumber(match[2]), hp);
      const label = `${star}${CONFIG.expHp.cardLabelPrefix}${ratio}`;

      if (!badge) {
        badge = document.createElement('span');
        badge.className = `${classes.badgeBase} ${classes.cardBadge}`;
        stats.after(badge);
      }

      // Write only on change so the observer does not loop on our own edits.
      if (badge.textContent !== label) badge.textContent = label;
      if (badge.dataset.tier !== tier) badge.dataset.tier = tier;
      if (card.dataset[dataAttr.tier] !== tier) card.dataset[dataAttr.tier] = tier;
    });
  }

  /** Removes the EXP/HP row and panel highlight when leaving a monster page. */
  function removeMonsterPageRatio() {
    document.querySelectorAll(selectors.detailRow).forEach((el) => el.remove());
    document.querySelectorAll(`[${dataAttr.tierCss}]:not(${selectors.card})`).forEach((el) => {
      delete el.dataset[dataAttr.tier];
    });
  }

  /** Updates the EXP/HP row inside the Stats box on an individual monster page. */
  function updateMonsterPageRatio() {
    if (!patterns.monsterPage.test(location.pathname)) return removeMonsterPageRatio();

    const terms = [...document.querySelectorAll(selectors.detailTerms)];
    const hpTerm = terms.find((dt) => dt.textContent.trim() === 'HP');
    const expTerm = terms.find((dt) => dt.textContent.trim() === 'EXP');
    if (!hpTerm || !expTerm) return removeMonsterPageRatio();

    const hp = toNumber(hpTerm.nextElementSibling.textContent);
    const exp = toNumber(expTerm.nextElementSibling.textContent);
    if (!hp || Number.isNaN(exp)) return removeMonsterPageRatio();

    const { ratio, tier, star } = getRatioInfo(exp, hp);
    const label = `${star}${ratio}`;

    const expRow = expTerm.parentElement;
    let row = document.querySelector(selectors.detailRow);
    if (!row) {
      row = document.createElement('div');
      row.className = classes.detailRow;
      row.innerHTML = `<dt class="${classes.detailTerm}">${CONFIG.expHp.detailLabel}</dt><dd><span class="${classes.badgeBase} ${classes.detailBadge}"></span></dd>`;
    }

    // Write only on change so the observer does not loop on our own edits.
    if (expRow.nextElementSibling !== row) expRow.after(row);

    const badge = row.querySelector(selectors.detailBadge);
    if (badge.textContent !== label) badge.textContent = label;
    if (badge.dataset.tier !== tier) badge.dataset.tier = tier;

    const panel = expRow.closest('dl').parentElement;
    if (panel.dataset[dataAttr.tier] !== tier) panel.dataset[dataAttr.tier] = tier;
  }
  //#endregion

  //#region Init & Observer
  function update() {
    updateMonsterCards();
    updateMonsterPageRatio();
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
  //#endregion
})();
