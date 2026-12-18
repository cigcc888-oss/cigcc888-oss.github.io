/*
 * PlanRoad Tools — Creator & Seller Fee Calculator (English edition) UI script
 * Calculation logic lives in en-core.js (window.EnMarginCore).
 */
(function () {
  'use strict';

  var Core = window.EnMarginCore;
  var STORAGE_KEY = 'planroad-margin-calc-en-v1';
  var $ = function (id) { return document.getElementById(id); };
  var el = {};
  var state = { platform: null, kdp: null, fx: null };
  var TABS = ['platform', 'kdp', 'fx'];

  /* ------------------------------ Formatting ------------------------------ */

  function toNum(n) { return Number(n) || 0; }

  function fmtUsd(n) {
    var v = Math.round(toNum(n) * 100) / 100;
    if (v === 0) v = 0;
    var sign = v < 0 ? '-' : '';
    return sign + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtEur(n) {
    var v = Math.round(toNum(n) * 100) / 100;
    if (v === 0) v = 0;
    var sign = v < 0 ? '-' : '';
    return sign + '€' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtKrw(n) {
    var v = Math.round(toNum(n));
    if (v === 0) v = 0;
    var sign = v < 0 ? '-' : '';
    return sign + '₩' + Math.abs(v).toLocaleString('en-US');
  }

  function fmtMoney(n, ccy) {
    if (ccy === 'USD') return fmtUsd(n);
    if (ccy === 'EUR') return fmtEur(n);
    return fmtKrw(n);
  }

  function fmtPct(n, digits) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return v.toFixed(digits === undefined ? 1 : digits) + '%';
  }

  function fmtRate(n) {
    var v = Number(n) || 0;
    return (Math.round(v * 1000) / 1000).toString();
  }

  function fmtPlain(n, decimals) {
    var v = Number(n) || 0;
    var d = decimals === undefined ? 0 : decimals;
    var parts = v.toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function countDecimals(v) {
    var s = String(v);
    var i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
  }

  /* ------------------------- Numeric input formatting ------------------------- */

  function attachNumeric(elInput, decimals) {
    var d = decimals || 0;
    elInput.setAttribute('inputmode', d > 0 ? 'decimal' : 'numeric');

    elInput.addEventListener('input', function () {
      var raw = elInput.value.replace(/,/g, '').replace(/[^\d.]/g, '');
      if (d === 0) raw = raw.replace(/\./g, '');
      else {
        var pieces = raw.split('.');
        raw = pieces.shift() + (pieces.length ? '.' + pieces.join('').slice(0, d) : '');
      }
      if (raw === '') { elInput.value = ''; return; }
      if (raw === '.') { elInput.value = '0.'; return; }
      var parts = raw.split('.');
      var intPart = parts[0] === '' ? '0' : parts[0];
      intPart = intPart.replace(/^0+(?=\d)/, '');
      var out = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      if (parts.length > 1) out += '.' + parts[1];
      else if (raw.indexOf('.') !== -1 && d > 0) out += '.';
      elInput.value = out;
    });

    elInput.addEventListener('blur', function () {
      if (elInput.value === '' || elInput.value === '.') {
        elInput.value = '0';
        return;
      }
      var v = Core.num(elInput.value, 0);
      elInput.value = d > 0 ? fmtPlain(v, Math.min(d, countDecimals(v))) : fmtPlain(v, 0);
    });
  }

  function getNum(id) {
    return Core.num(el[id].value, 0);
  }

  function setNum(id, v, decimals) {
    var d = decimals || 0;
    if (v === '' || v === null || v === undefined) { el[id].value = ''; return; }
    if (d === 2) {
      el[id].value = fmtPlain(Number(v), 2);
    } else if (d > 0) {
      el[id].value = fmtPlain(Number(v), Math.min(d, Math.max(0, countDecimals(Number(v)))));
    } else {
      el[id].value = fmtPlain(Number(v), 0);
    }
  }

  /* ------------------------------ Tabs ------------------------------ */

  function activateTab(tab) {
    if (TABS.indexOf(tab) === -1) tab = 'platform';
    var tabs = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === tab;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
    }
    if (el.panelPlatform) el.panelPlatform.hidden = tab !== 'platform';
    if (el.panelKdp) el.panelKdp.hidden = tab !== 'kdp';
    if (el.panelFx) el.panelFx.hidden = tab !== 'fx';
  }

  function tabFromHash() {
    var h = location.hash;
    if (h === '#kdp' || h === '#kdp-calc') return 'kdp';
    if (h === '#payoneer' || h === '#payoneer-calc' || h === '#fx' || h === '#fx-calc') return 'fx';
    return 'platform';
  }

  function initTabs() {
    var tabs = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        activateTab(this.getAttribute('data-tab'));
      });
      tabs[i].addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        var idx = TABS.indexOf(this.getAttribute('data-tab'));
        var next = TABS[(idx + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
        activateTab(next);
        var target = document.querySelector('[data-tab="' + next + '"]');
        if (target) target.focus();
      });
    }
    var links = document.querySelectorAll('[data-goto-tab]');
    for (var j = 0; j < links.length; j++) {
      links[j].addEventListener('click', function () {
        activateTab(this.getAttribute('data-goto-tab'));
      });
    }
    window.addEventListener('hashchange', function () { activateTab(tabFromHash()); });
  }

  /* ------------------------ 1. Platform payout calculator ------------------------ */

  function platformNoteFor(id) {
    var pf = Core.PLATFORMS[id] || Core.PLATFORMS.gumroad;
    el.pPlatformNote.textContent = pf.hint;
  }

  function applyPlatformPreset(id) {
    var pf = Core.PLATFORMS[id] || Core.PLATFORMS.gumroad;
    el.pPlatform.value = pf.id;
    platformNoteFor(pf.id);
    setNum('pFeeRate', pf.feeRate, 3);
    setNum('pFeeFixed', pf.fixedFee, 2);
  }

  function readPlatformForm() {
    return {
      platformId: el.pPlatform.value,
      salePrice: getNum('pSale'),
      cost: getNum('pCost'),
      otherCost: getNum('pOther'),
      feeRate: getNum('pFeeRate'),
      fixedFee: getNum('pFeeFixed'),
      payoutMethod: el.pPayoutMethod.value,
      payoutRate: getNum('pPayoutRate'),
      fx: getNum('pFx')
    };
  }

  function platformBadge(res) {
    if (res.netUSD < 0) return { text: 'Loss', cls: 'badge--bad' };
    if (res.netRate >= 85) return { text: 'Low fees', cls: 'badge--good' };
    if (res.netRate >= 65) return { text: 'Standard', cls: 'badge--good' };
    return { text: 'High fees', cls: 'badge--warn' };
  }

  function payoutNote(raw) {
    if (raw.payoutMethod === 'twostep') return 'Balance conversion 0.5% + $1.50 withdrawal';
    if (raw.payoutMethod === 'none') return 'No Payoneer payout fee';
    return 'Direct withdrawal ' + fmtRate(raw.payoutRate) + '%';
  }

  function renderPlatform() {
    var raw = readPlatformForm();
    var res = Core.calcPlatform(raw);
    state.platform = raw;

    el.pNetKrw.textContent = fmtKrw(res.netKRW);
    el.pNetKrw.classList.toggle('is-negative', res.netUSD < 0);
    el.pNetKrw.classList.toggle('is-positive', res.netUSD >= 0);

    var badge = platformBadge(res);
    el.pBadge.textContent = badge.text;
    el.pBadge.className = 'badge ' + badge.cls;

    if (raw.salePrice > 0) {
      el.pNetSub.textContent = 'Net ' + fmtUsd(res.netUSD) + ' after fees · take-home ' + fmtPct(res.netRate) + ' · rate ' + fmtPlain(raw.fx, 2) + ' KRW/USD';
    } else {
      el.pNetSub.textContent = 'Enter a sale price to calculate your real take-home.';
    }

    el.pNetRate.textContent = fmtPct(res.netRate);
    el.pTotalFeeRate.textContent = fmtPct(res.totalFeeRate);
    el.pNetUsd.textContent = fmtUsd(res.netUSD);
    el.pPayoutFee.textContent = fmtUsd(res.payoutFee);

    el.pProfitUsd.textContent = fmtUsd(res.profitUSD);
    el.pProfitUsd.classList.toggle('is-negative', res.profitUSD < 0);
    el.pProfitKrw.textContent = fmtKrw(res.profitKRW);
    el.pProfitKrw.classList.toggle('is-negative', res.profitUSD < 0);
    el.pProfitLabel.textContent = raw.cost + raw.otherCost > 0
      ? 'Profit after product costs'
      : 'Profit after product costs (no cost entered)';
    el.pProfitSub.textContent = raw.salePrice > 0
      ? 'Profit margin ' + fmtPct(res.profitMargin) + ' of the sale price'
      : 'Add cost or other costs to include them in profit.';

    // breakdown
    el.pBdSale.textContent = fmtUsd(res.salePrice);
    el.pBdPlatformNote.textContent = fmtRate(raw.feeRate) + '%' + (raw.fixedFee > 0 ? ' + ' + fmtUsd(raw.fixedFee) : '');
    el.pBdPlatform.textContent = fmtUsd(res.platformFee);
    el.pBdAfter.textContent = fmtUsd(res.afterPlatform);
    el.pBdPayoutNote.textContent = payoutNote(raw);
    el.pBdPayout.textContent = fmtUsd(res.payoutFee);
    el.pBdNetUsd.textContent = fmtUsd(res.netUSD);
    el.pBdGrossKrw.textContent = fmtKrw(res.grossKRW);
    el.pBdNetKrw.textContent = fmtKrw(res.netKRW);
    el.pBdCost.textContent = fmtUsd(raw.cost + raw.otherCost);
    el.pBdProfitUsd.textContent = fmtUsd(res.profitUSD);
    el.pBdProfitKrw.textContent = fmtKrw(res.profitKRW);

    // payout rate input state
    var isDirect = raw.payoutMethod === 'direct';
    el.pPayoutRate.disabled = !isDirect;
    el.pPayoutRateWrap.classList.toggle('is-disabled', !isDirect);

    renderCompare(raw);
    saveState();
  }

  function feeLabel(rate, fixed) {
    return fmtRate(rate) + '%' + (fixed > 0 ? ' + ' + fmtUsd(fixed) : '');
  }

  function renderCompare(raw) {
    if (!el.compareBody) return;
    var rows = Core.comparePlatforms(raw);
    var maxProfit = -Infinity;
    rows.forEach(function (r) { if (r.profitUSD > maxProfit) maxProfit = r.profitUSD; });

    var html = '';
    rows.forEach(function (row) {
      var selected = row.id === raw.platformId;
      var best = row.profitUSD === maxProfit && rows.length > 1 && maxProfit > -Infinity;
      html +=
        '<tr class="' + (selected ? 'is-selected' : '') + '">' +
          '<th scope="row">' +
            '<span class="mk-name">' + row.name + (best ? ' <span class="best-tag">Best net</span>' : '') + '</span>' +
            '<span class="mk-sub">' + feeLabel(row.feeRate, row.fixedFee) + '</span>' +
          '</th>' +
          '<td data-label="Platform fee">' + fmtUsd(row.platformFee) + '</td>' +
          '<td data-label="Payout fee">' + fmtUsd(row.payoutFee) + '</td>' +
          '<td data-label="Net USD"><strong>' + fmtUsd(row.netUSD) + '</strong></td>' +
          '<td data-label="Net KRW"><strong>' + fmtKrw(row.netKRW) + '</strong></td>' +
          '<td data-label="Take-home">' + fmtPct(row.netRate) + '</td>' +
          '<td data-label="Profit" class="' + (row.profitUSD >= 0 ? 'text-pos' : 'text-neg') + '">' + fmtUsd(row.profitUSD) + '</td>' +
          '<td class="col-action"><button type="button" class="btn-mini" data-apply-platform="' + row.id + '">Apply</button></td>' +
        '</tr>';
    });
    el.compareBody.innerHTML = html;

    if (el.compareBasis) {
      var b = [];
      b.push('sale price ' + fmtUsd(raw.salePrice));
      b.push('cost ' + fmtUsd(raw.cost));
      if (raw.otherCost > 0) b.push('other costs ' + fmtUsd(raw.otherCost));
      b.push(payoutNote(raw));
      b.push('rate ' + fmtPlain(raw.fx, 2) + ' KRW/USD');
      el.compareBasis.textContent = 'Based on a ' + b.join(' · ') + '.';
    }
  }

  function onCompareClick(e) {
    var btn = e.target.closest ? e.target.closest('[data-apply-platform]') : null;
    if (!btn) return;
    applyPlatformPreset(btn.getAttribute('data-apply-platform'));
    renderPlatform();
    if (el.calculator) el.calculator.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  var PLATFORM_DEFAULTS = { platform: 'gumroad', sale: 4.99, cost: 0, other: 0, payoutMethod: 'direct', payoutRate: 1.2, fx: 1341.8 };

  var PLATFORM_EXAMPLES = {
    gumroad: { platform: 'gumroad', sale: 4.99, cost: 0, other: 0 },
    etsy: { platform: 'etsy-kr', sale: 24.99, cost: 0, other: 0 },
    ebay: { platform: 'ebay-kr', sale: 49.99, cost: 0, other: 0 },
    kdp: { platform: 'kdp-ebook70', sale: 5.99, cost: 0, other: 0.3 }
  };

  function resetPlatformDefaults() {
    setNum('pSale', PLATFORM_DEFAULTS.sale, 2);
    setNum('pCost', PLATFORM_DEFAULTS.cost, 2);
    setNum('pOther', PLATFORM_DEFAULTS.other, 2);
    el.pPayoutMethod.value = PLATFORM_DEFAULTS.payoutMethod;
    setNum('pPayoutRate', PLATFORM_DEFAULTS.payoutRate, 2);
    setNum('pFx', PLATFORM_DEFAULTS.fx, 2);
    applyPlatformPreset(PLATFORM_DEFAULTS.platform);
  }

  function initPlatform() {
    el.pPlatform.addEventListener('change', function () {
      applyPlatformPreset(this.value);
      renderPlatform();
    });
    el.pPayoutMethod.addEventListener('change', renderPlatform);
    var ids = ['pSale', 'pCost', 'pOther', 'pFeeRate', 'pFeeFixed', 'pPayoutRate', 'pFx'];
    ids.forEach(function (id) { el[id].addEventListener('input', renderPlatform); });
    el.pReset.addEventListener('click', function () { resetPlatformDefaults(); renderPlatform(); });
    el.compareBody.addEventListener('click', onCompareClick);

    var btns = document.querySelectorAll('[data-p-example]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var ex = PLATFORM_EXAMPLES[this.getAttribute('data-p-example')];
        if (!ex) return;
        el.pPayoutMethod.value = 'direct';
        setNum('pPayoutRate', PLATFORM_DEFAULTS.payoutRate, 2);
        setNum('pFx', PLATFORM_DEFAULTS.fx, 2);
        setNum('pSale', ex.sale, 2); setNum('pCost', ex.cost, 2); setNum('pOther', ex.other, 2);
        applyPlatformPreset(ex.platform);
        renderPlatform();
      });
    }
  }

  /* ------------------------ 2. Amazon KDP royalty calculator ------------------------ */

  function readKdpForm() {
    var inkTrim = (el.kInkTrim.value || 'black-regular').split('-');
    return {
      format: el.kFormat.value,
      listPrice: getNum('kList'),
      fileMB: getNum('kFile'),
      deliveryPerMB: getNum('kDelivery'),
      pages: getNum('kPages'),
      ink: inkTrim[0],
      trim: inkTrim[1],
      otherCost: getNum('kOther'),
      payoutMethod: el.kPayoutMethod.value,
      payoutRate: getNum('kPayoutRate'),
      fx: getNum('kFx')
    };
  }

  function updateKdpRows() {
    var fmt = el.kFormat.value;
    var isEbook70 = fmt === 'ebook70';
    var isPrint = fmt === 'paperback' || fmt === 'paperback_expanded';
    el.kEbookRow.hidden = !isEbook70;
    el.kPrintRow.hidden = !isPrint;
  }

  function renderKdp() {
    var raw = readKdpForm();
    var res = Core.calcKdp(raw);
    state.kdp = raw;

    el.kRoyalty.textContent = fmtUsd(res.royalty);
    el.kRoyalty.classList.toggle('is-negative', res.royalty < 0);
    el.kRoyalty.classList.toggle('is-positive', res.royalty >= 0);
    el.kBadge.textContent = Math.round(res.royaltyRate * 100) + '% royalty';

    if (raw.listPrice > 0) {
      el.kRoyaltySub.textContent = 'Effective royalty ' + fmtPct(res.effectiveRoyaltyRate) + ' of list price · take-home after payout ' + fmtUsd(res.netUSD);
    } else {
      el.kRoyaltySub.textContent = 'Enter a list price to calculate your royalty.';
    }

    el.kEffRate.textContent = fmtPct(res.effectiveRoyaltyRate);
    el.kCostPerSale.textContent = fmtUsd(res.costPerSale);
    el.kNetUsd.textContent = fmtUsd(res.netUSD);
    el.kNetKrw.textContent = fmtKrw(res.netKRW);
    el.kNetKrw.classList.toggle('is-negative', res.netUSD < 0);
    el.kProfitKrw.textContent = fmtKrw(res.netProfitKRW);
    el.kProfitKrw.classList.toggle('is-negative', res.netProfitUSD < 0);
    el.kProfitSub.textContent = res.netProfitUSD !== res.netUSD
      ? 'Royalty minus payout fee and ' + fmtUsd(raw.otherCost) + ' of other costs.'
      : 'Royalty minus payout fee. Add other costs to include them.';

    if (res.warning) {
      el.kWarning.hidden = false;
      el.kWarning.textContent = res.warning;
    } else {
      el.kWarning.hidden = true;
      el.kWarning.textContent = '';
    }

    // breakdown
    el.kBdList.textContent = fmtUsd(res.listPrice);
    el.kBdRate.textContent = (res.effectiveFormat !== res.format)
      ? '35% royalty (70% price band not met)'
      : (Math.round(res.royaltyRate * 100)) + '%' +
        (res.format === 'ebook70' || res.format === 'ebook35' ? ' royalty' : ' minus printing cost');
    el.kBdRoyalty.textContent = fmtUsd(res.royalty);
    if (res.printCost > 0) {
      el.kBdCostLabel.textContent = 'Printing cost (' + fmtPlain(raw.pages, 0) + ' pages, ' + raw.ink + ' ink, ' + raw.trim + ' trim)';
      el.kBdCost.textContent = fmtUsd(res.printCost);
    } else {
      el.kBdCostLabel.textContent = res.deliveryCost > 0
        ? 'Delivery cost (' + String(Number(raw.fileMB) || 0) + ' MB × ' + fmtUsd(raw.deliveryPerMB) + '/MB)'
        : 'Delivery / printing cost';
      el.kBdCost.textContent = fmtUsd(res.deliveryCost);
    }
    el.kBdFeeLabel.textContent = payoutNote(raw);
    el.kBdFee.textContent = fmtUsd(res.payoutFee);
    el.kBdNetUsd.textContent = fmtUsd(res.netUSD);
    el.kBdNetKrw.textContent = fmtKrw(res.netKRW);
    el.kBdOther.textContent = fmtUsd(raw.otherCost);
    el.kBdProfitKrw.textContent = fmtKrw(res.netProfitKRW);

    var isDirect = raw.payoutMethod === 'direct';
    el.kPayoutRate.disabled = !isDirect;
    el.kPayoutRateWrap.classList.toggle('is-disabled', !isDirect);

    saveState();
  }

  var KDP_DEFAULTS = { format: 'ebook70', list: 5.99, file: 2, delivery: 0.15, pages: 250, inkTrim: 'black-regular', other: 0, payoutMethod: 'direct', payoutRate: 1.2, fx: 1341.8 };

  var KDP_EXAMPLES = {
    'ebook-5-99': { format: 'ebook70', list: 5.99, file: 2, delivery: 0.15, pages: 250, inkTrim: 'black-regular', other: 0 },
    'ebook-9-99': { format: 'ebook70', list: 9.99, file: 1, delivery: 0.15, pages: 250, inkTrim: 'black-regular', other: 0 },
    'paperback': { format: 'paperback', list: 14.99, file: 2, delivery: 0.15, pages: 250, inkTrim: 'black-regular', other: 0 }
  };

  function resetKdpDefaults() {
    el.kFormat.value = KDP_DEFAULTS.format;
    setNum('kList', KDP_DEFAULTS.list, 2);
    setNum('kFile', KDP_DEFAULTS.file, 2);
    setNum('kDelivery', KDP_DEFAULTS.delivery, 2);
    setNum('kPages', KDP_DEFAULTS.pages, 0);
    el.kInkTrim.value = KDP_DEFAULTS.inkTrim;
    setNum('kOther', KDP_DEFAULTS.other, 2);
    el.kPayoutMethod.value = KDP_DEFAULTS.payoutMethod;
    setNum('kPayoutRate', KDP_DEFAULTS.payoutRate, 2);
    setNum('kFx', KDP_DEFAULTS.fx, 2);
    updateKdpRows();
  }

  function initKdp() {
    el.kFormat.addEventListener('change', function () { updateKdpRows(); renderKdp(); });
    el.kPayoutMethod.addEventListener('change', renderKdp);
    var ids = ['kList', 'kFile', 'kDelivery', 'kPages', 'kOther', 'kPayoutRate', 'kFx'];
    ids.forEach(function (id) { el[id].addEventListener('input', renderKdp); });
    el.kInkTrim.addEventListener('change', renderKdp);
    el.kReset.addEventListener('click', function () { resetKdpDefaults(); renderKdp(); });

    var btns = document.querySelectorAll('[data-k-example]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var ex = KDP_EXAMPLES[this.getAttribute('data-k-example')];
        if (!ex) return;
        el.kFormat.value = ex.format;
        setNum('kList', ex.list, 2);
        setNum('kFile', ex.file, 2);
        setNum('kDelivery', ex.delivery, 2);
        setNum('kPages', ex.pages, 0);
        el.kInkTrim.value = ex.inkTrim;
        setNum('kOther', ex.other, 2);
        el.kPayoutMethod.value = 'direct';
        setNum('kPayoutRate', KDP_DEFAULTS.payoutRate, 2);
        setNum('kFx', KDP_DEFAULTS.fx, 2);
        updateKdpRows();
        renderKdp();
      });
    }
  }

  /* ------------------------ 3. Payoneer FX & payout calculator ------------------------ */

  function applyFxMethodDefaults(method) {
    var m = Core.FX_METHODS[method];
    if (!m || method === 'custom') return;
    setNum('fFeeRate', m.feeRate, 3);
    setNum('fFeeFixed', m.fixedFee, 2);
  }

  function applyFxPairDefaults(pairId) {
    var pair = Core.FX_PAIRS[pairId] || Core.FX_PAIRS['usd-krw'];
    setNum('fRate', pair.rate, pair.decimals);
    var method = pair.id === 'eur-usd' ? 'convert' : 'direct';
    el.fMethod.value = method;
    applyFxMethodDefaults(method);
  }

  function readFxForm() {
    return {
      pair: el.fPair.value,
      amount: getNum('fAmount'),
      rate: getNum('fRate'),
      method: el.fMethod.value,
      feeRate: getNum('fFeeRate'),
      fixedFee: getNum('fFeeFixed')
    };
  }

  function fxMethodNote(raw) {
    if (raw.method === 'twostep') return 'Balance conversion 0.5% + $1.50 withdrawal';
    if (raw.method === 'convert') return 'Balance-to-balance conversion ' + fmtRate(raw.feeRate) + '%';
    if (raw.method === 'direct') return 'Direct withdrawal to local bank ' + fmtRate(raw.feeRate) + '%';
    return 'Custom fee ' + fmtRate(raw.feeRate) + '%' + (raw.fixedFee > 0 ? ' + ' + fmtUsd(raw.fixedFee) : '');
  }

  function renderFx() {
    var raw = readFxForm();
    var res = Core.calcFx(raw);
    state.fx = raw;
    var pair = Core.FX_PAIRS[res.pair];
    var rateDecimals = pair ? pair.decimals : 2;

    el.fReceived.textContent = fmtMoney(res.converted, res.to);
    el.fReceived.classList.toggle('is-negative', res.converted < 0);
    el.fReceived.classList.toggle('is-positive', res.converted >= 0);

    if (raw.amount > 0) {
      el.fReceivedSub.textContent = fmtMoney(res.amount, res.from) + ' → ' + fmtMoney(res.converted, res.to) +
        ' · rate ' + fmtPlain(res.rate, rateDecimals) + ' · total fee ' + fmtPct(res.effectiveFeeRate, 2);
    } else {
      el.fReceivedSub.textContent = 'Enter an amount to see what arrives after Payoneer fees.';
    }

    el.fEffFee.textContent = fmtPct(res.effectiveFeeRate, 2);
    el.fFee.textContent = fmtMoney(res.fee, res.from);
    el.fRateOut.textContent = fmtPlain(res.rate, rateDecimals);
    el.fNet.textContent = fmtMoney(res.net, res.from);

    // breakdown
    el.fBdAmount.textContent = fmtMoney(res.amount, res.from);
    el.fBdRate.textContent = '1 ' + res.from + ' = ' + fmtPlain(res.rate, rateDecimals) + ' ' + res.to;
    el.fBdGross.textContent = fmtMoney(res.grossConverted, res.to);
    el.fBdFeeLabel.textContent = fxMethodNote(raw);
    el.fBdFee.textContent = fmtMoney(res.fee, res.from);
    el.fBdNet.textContent = fmtMoney(res.net, res.from);
    el.fBdReceived.textContent = fmtMoney(res.converted, res.to);

    // comparison: direct withdrawal vs two-step (only for KRW payouts)
    var showCompare = res.to === 'KRW';
    el.fCompareWrap.hidden = !showCompare;
    if (showCompare) {
      var directLabel = raw.to === 'KRW' ? 'Direct bank withdrawal (1.2%)' : 'Direct bank withdrawal (1.2%)';
      el.fCompareBody.innerHTML =
        '<tr class="' + (raw.method === 'direct' ? 'is-selected' : '') + '">' +
          '<th scope="row"><span class="mk-name">' + directLabel + '</span><span class="mk-sub">All-in rate, range 1.2–4%</span></th>' +
          '<td data-label="Fee">' + fmtMoney(res.directFee, res.from) + '</td>' +
          '<td data-label="Net">' + fmtMoney(res.directNet, res.from) + '</td>' +
          '<td data-label="Received"><strong>' + fmtMoney(res.directConverted, res.to) + '</strong></td>' +
        '</tr>' +
        '<tr class="' + (raw.method === 'twostep' ? 'is-selected' : '') + '">' +
          '<th scope="row"><span class="mk-name">Convert 0.5% + $1.50 withdrawal</span><span class="mk-sub">Balance conversion, then bank withdrawal</span></th>' +
          '<td data-label="Fee">' + fmtMoney(res.twoFee, res.from) + '</td>' +
          '<td data-label="Net">' + fmtMoney(res.twoNet, res.from) + '</td>' +
          '<td data-label="Received"><strong>' + fmtMoney(res.twoConverted, res.to) + '</strong></td>' +
        '</tr>';
      el.fThresholdNote.textContent = 'Break-even: the 0.5% + $1.50 route is cheaper than a 1.2% direct withdrawal above ' + fmtUsd(res.threshold) + ' per payout.';
    }

    saveState();
  }

  var FX_DEFAULTS = { pair: 'usd-krw', amount: 500, rate: 1341.8, method: 'direct', feeRate: 1.2, fixedFee: 0 };

  function resetFxDefaults() {
    el.fPair.value = FX_DEFAULTS.pair;
    setNum('fAmount', FX_DEFAULTS.amount, 2);
    setNum('fRate', FX_DEFAULTS.rate, 2);
    el.fMethod.value = FX_DEFAULTS.method;
    setNum('fFeeRate', FX_DEFAULTS.feeRate, 3);
    setNum('fFeeFixed', FX_DEFAULTS.fixedFee, 2);
  }

  function initFx() {
    el.fPair.addEventListener('change', function () {
      applyFxPairDefaults(this.value);
      renderFx();
    });
    el.fMethod.addEventListener('change', function () {
      applyFxMethodDefaults(this.value);
      renderFx();
    });
    ['fAmount', 'fRate'].forEach(function (id) {
      el[id].addEventListener('input', function () { renderFx(); });
    });
    // editing a fee field manually switches the method to Custom
    ['fFeeRate', 'fFeeFixed'].forEach(function (id) {
      el[id].addEventListener('input', function () { el.fMethod.value = 'custom'; renderFx(); });
    });
    el.fReset.addEventListener('click', function () { resetFxDefaults(); renderFx(); });
  }

  /* --------------------------- Save / restore --------------------------- */

  function saveState() {
    try {
      var p = readPlatformForm();
      var k = readKdpForm();
      var f = readFxForm();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, platform: p, kdp: k, fx: f }));
    } catch (err) { /* ignore unavailable localStorage */ }
  }

  function restoreState() {
    var saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (err) { saved = null; }

    if (saved && saved.v === 1 && saved.platform) {
      var p = saved.platform;
      el.pPlatform.value = Core.PLATFORMS[p.platformId] ? p.platformId : 'gumroad';
      platformNoteFor(el.pPlatform.value);
      setNum('pSale', p.salePrice, 2); setNum('pCost', p.cost, 2); setNum('pOther', p.otherCost, 2);
      setNum('pFeeRate', p.feeRate, 3); setNum('pFeeFixed', p.fixedFee, 2);
      el.pPayoutMethod.value = p.payoutMethod === 'twostep' ? 'twostep' : p.payoutMethod === 'none' ? 'none' : 'direct';
      setNum('pPayoutRate', p.payoutRate, 2);
      setNum('pFx', p.fx, 2);
    } else {
      resetPlatformDefaults();
    }

    if (saved && saved.v === 1 && saved.kdp) {
      var k = saved.kdp;
      el.kFormat.value = Core.KDP_FORMATS[k.format] ? k.format : 'ebook70';
      setNum('kList', k.listPrice, 2); setNum('kFile', k.fileMB, 2); setNum('kDelivery', k.deliveryPerMB, 2);
      setNum('kPages', k.pages, 0);
      var it = (k.ink || 'black') + '-' + (k.trim || 'regular');
      el.kInkTrim.value = el.kInkTrim.querySelector('option[value="' + it + '"]') ? it : 'black-regular';
      setNum('kOther', k.otherCost, 2);
      el.kPayoutMethod.value = k.payoutMethod === 'twostep' ? 'twostep' : k.payoutMethod === 'none' ? 'none' : 'direct';
      setNum('kPayoutRate', k.payoutRate, 2);
      setNum('kFx', k.fx, 2);
      updateKdpRows();
    } else {
      resetKdpDefaults();
    }

    if (saved && saved.v === 1 && saved.fx) {
      var f = saved.fx;
      el.fPair.value = Core.FX_PAIRS[f.pair] ? f.pair : 'usd-krw';
      var pair = Core.FX_PAIRS[el.fPair.value];
      setNum('fAmount', f.amount, 2);
      setNum('fRate', f.rate, pair.decimals);
      el.fMethod.value = Core.FX_METHODS[f.method] ? f.method : 'direct';
      setNum('fFeeRate', f.feeRate, 3);
      setNum('fFeeFixed', f.fixedFee, 2);
    } else {
      resetFxDefaults();
    }
  }

  /* ------------------------------ Init ------------------------------ */

  function cacheEls() {
    el.calculator = $('calculator');
    el.panelPlatform = $('panel-platform');
    el.panelKdp = $('panel-kdp');
    el.panelFx = $('panel-fx');

    // platform
    el.pPlatform = $('p-platform'); el.pPlatformNote = $('p-platform-note');
    el.pSale = $('p-sale'); el.pCost = $('p-cost'); el.pOther = $('p-other');
    el.pFeeRate = $('p-fee-rate'); el.pFeeFixed = $('p-fee-fixed');
    el.pPayoutMethod = $('p-payout-method'); el.pPayoutRate = $('p-payout-rate'); el.pPayoutRateWrap = $('p-payout-rate-wrap');
    el.pFx = $('p-fx'); el.pReset = $('p-reset');
    el.pNetKrw = $('p-net-krw'); el.pNetSub = $('p-net-sub'); el.pBadge = $('p-badge');
    el.pNetRate = $('p-net-rate'); el.pTotalFeeRate = $('p-total-fee-rate');
    el.pNetUsd = $('p-net-usd'); el.pPayoutFee = $('p-stat-payout');
    el.pProfitUsd = $('p-profit-usd'); el.pProfitKrw = $('p-profit-krw');
    el.pProfitLabel = $('p-profit-label'); el.pProfitSub = $('p-profit-sub');
    el.pBdSale = $('p-bd-sale'); el.pBdPlatform = $('p-bd-platform'); el.pBdPlatformNote = $('p-bd-platform-note');
    el.pBdAfter = $('p-bd-after'); el.pBdPayout = $('p-bd-payout'); el.pBdPayoutNote = $('p-bd-payout-note');
    el.pBdNetUsd = $('p-bd-net-usd'); el.pBdGrossKrw = $('p-bd-gross-krw'); el.pBdNetKrw = $('p-bd-net-krw');
    el.pBdCost = $('p-bd-cost'); el.pBdProfitUsd = $('p-bd-profit-usd'); el.pBdProfitKrw = $('p-bd-profit-krw');
    el.compareBody = $('compare-body'); el.compareBasis = $('compare-basis');

    // KDP
    el.kFormat = $('k-format'); el.kEbookRow = $('k-ebook-row'); el.kPrintRow = $('k-print-row');
    el.kList = $('k-list'); el.kFile = $('k-file'); el.kDelivery = $('k-delivery');
    el.kPages = $('k-pages'); el.kInkTrim = $('k-ink-trim'); el.kOther = $('k-other');
    el.kPayoutMethod = $('k-payout-method'); el.kPayoutRate = $('k-payout-rate'); el.kPayoutRateWrap = $('k-payout-rate-wrap');
    el.kFx = $('k-fx'); el.kReset = $('k-reset');
    el.kRoyalty = $('k-royalty'); el.kRoyaltySub = $('k-royalty-sub'); el.kBadge = $('k-badge');
    el.kEffRate = $('k-eff-rate'); el.kCostPerSale = $('k-cost-per-sale');
    el.kNetUsd = $('k-net-usd'); el.kNetKrw = $('k-net-krw');
    el.kProfitKrw = $('k-profit-krw'); el.kProfitSub = $('k-profit-sub'); el.kWarning = $('k-warning');
    el.kBdList = $('k-bd-list'); el.kBdRate = $('k-bd-rate'); el.kBdRoyalty = $('k-bd-royalty');
    el.kBdCostLabel = $('k-bd-cost-label'); el.kBdCost = $('k-bd-cost');
    el.kBdFeeLabel = $('k-bd-fee-label'); el.kBdFee = $('k-bd-fee');
    el.kBdNetUsd = $('k-bd-net-usd'); el.kBdNetKrw = $('k-bd-net-krw');
    el.kBdOther = $('k-bd-other'); el.kBdProfitKrw = $('k-bd-profit-krw');

    // FX
    el.fPair = $('f-pair'); el.fAmount = $('f-amount'); el.fRate = $('f-rate');
    el.fMethod = $('f-method'); el.fFeeRate = $('f-fee-rate'); el.fFeeFixed = $('f-fee-fixed');
    el.fReset = $('f-reset');
    el.fReceived = $('f-received'); el.fReceivedSub = $('f-received-sub');
    el.fEffFee = $('f-eff-fee'); el.fFee = $('f-stat-fee'); el.fRateOut = $('f-rate-out'); el.fNet = $('f-net');
    el.fBdAmount = $('f-bd-amount'); el.fBdRate = $('f-bd-rate'); el.fBdGross = $('f-bd-gross');
    el.fBdFeeLabel = $('f-bd-fee-label'); el.fBdFee = $('f-bd-fee'); el.fBdNet = $('f-bd-net'); el.fBdReceived = $('f-bd-received');
    el.fCompareWrap = $('f-compare-wrap'); el.fCompareBody = $('f-compare-body'); el.fThresholdNote = $('f-threshold-note');
  }

  function fillSelect(select, items) {
    select.innerHTML = '';
    items.forEach(function (it) {
      var opt = document.createElement('option');
      opt.value = it.value; opt.textContent = it.label;
      select.appendChild(opt);
    });
  }

  function buildStaticSelects() {
    fillSelect(el.pPlatform, Core.PLATFORM_ORDER.map(function (id) {
      return { value: id, label: Core.PLATFORMS[id].name };
    }));
    fillSelect(el.kFormat, Core.KDP_FORMAT_ORDER.map(function (id) {
      return { value: id, label: Core.KDP_FORMATS[id].name };
    }));
    fillSelect(el.fPair, Core.FX_PAIR_ORDER.map(function (id) {
      return { value: id, label: Core.FX_PAIRS[id].label };
    }));
    fillSelect(el.fMethod, Core.FX_METHOD_ORDER.map(function (id) {
      return { value: id, label: Core.FX_METHODS[id].name };
    }));
  }

  function initNumericInputs() {
    attachNumeric(el.pSale, 2); attachNumeric(el.pCost, 2); attachNumeric(el.pOther, 2);
    attachNumeric(el.pFeeRate, 3); attachNumeric(el.pFeeFixed, 2);
    attachNumeric(el.pPayoutRate, 2); attachNumeric(el.pFx, 2);

    attachNumeric(el.kList, 2); attachNumeric(el.kFile, 2); attachNumeric(el.kDelivery, 2);
    attachNumeric(el.kPages, 0); attachNumeric(el.kOther, 2); attachNumeric(el.kPayoutRate, 2); attachNumeric(el.kFx, 2);

    attachNumeric(el.fAmount, 2); attachNumeric(el.fRate, 4); attachNumeric(el.fFeeRate, 3); attachNumeric(el.fFeeFixed, 2);
  }

  function init() {
    if (!Core) { console.error('EnMarginCore is not loaded.'); return; }
    cacheEls();
    buildStaticSelects();
    initTabs();
    initNumericInputs();
    initPlatform();
    initKdp();
    initFx();
    restoreState();
    renderPlatform();
    renderKdp();
    renderFx();
    activateTab(tabFromHash());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
