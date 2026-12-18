/*
 * PlanRoad Tools — 셀러 마진 계산기 UI 스크립트
 * 계산 로직은 calc-core.js(window.MarginCore)에 있다.
 */
(function () {
  'use strict';

  var Core = window.MarginCore;
  var STORAGE_KEY = 'planroad-margin-calc-v1';
  var $ = function (id) { return document.getElementById(id); };
  var el = {};

  var state = {
    domestic: null,
    overseas: null
  };
  var rocketAutoAdded = 0;

  /* ------------------------------ 포맷 ------------------------------ */

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString('ko-KR');
  }

  function fmtWon(n) {
    var v = Math.round(Number(n) || 0);
    var sign = v < 0 ? '-' : '';
    return sign + Math.abs(v).toLocaleString('ko-KR') + '원';
  }

  function fmtUsd(n) {
    var v = Number(n) || 0;
    var sign = v < 0 ? '-' : '';
    return sign + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtPct(n, digits) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return v.toFixed(digits === undefined ? 1 : digits) + '%';
  }

  function fmtRate(n) {
    // 7.8 -> "7.8", 4.98 -> "4.98", 6 -> "6"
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

  /* ------------------------- 숫자 입력 포맷팅 ------------------------- */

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
        elInput.value = d > 0 ? '0' : '0';
        return;
      }
      var v = Core.num(elInput.value, 0);
      elInput.value = d > 0 ? fmtPlain(v, Math.min(d, countDecimals(v))) : fmtInt(v);
    });
  }

  function countDecimals(v) {
    var s = String(v);
    var i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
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
      el[id].value = fmtInt(v);
    }
  }

  /* ----------------------------- 탭 ----------------------------- */

  function activateTab(tab) {
    if (tab !== 'overseas') tab = 'domestic';
    var tabs = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === tab;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
    }
    if (el.panelDomestic) el.panelDomestic.hidden = tab !== 'domestic';
    if (el.panelOverseas) el.panelOverseas.hidden = tab !== 'overseas';
  }

  function initTabs() {
    var tabs = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        activateTab(this.getAttribute('data-tab'));
      });
      tabs[i].addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        var next = this.getAttribute('data-tab') === 'domestic' ? 'overseas' : 'domestic';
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
    var applyHash = function () {
      if (location.hash === '#overseas-calc') activateTab('overseas');
      else if (location.hash === '#domestic-calc' || location.hash === '#calculator') activateTab('domestic');
    };
    window.addEventListener('hashchange', applyHash);
    if (location.hash === '#overseas-calc') activateTab('overseas');
    else if (location.hash === '#domestic-calc') activateTab('domestic');
  }

  /* -------------------------- 국내 계산기 -------------------------- */

  function populateCategories(marketId, selectedIndex) {
    var market = Core.DOMESTIC_MARKETS[marketId] || Core.DOMESTIC_MARKETS.custom;
    el.dCategory.innerHTML = '';
    market.categories.forEach(function (cat, idx) {
      var opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = cat.label;
      el.dCategory.appendChild(opt);
    });
    var hasCats = market.categories.length > 0;
    el.dCategoryField.hidden = !hasCats;
    var idx = hasCats ? Math.min(Math.max(selectedIndex || 0, 0), market.categories.length - 1) : 0;
    el.dCategory.value = String(idx);
    return market;
  }

  function applyMarketPreset(marketId, categoryIndex, keepFeeOverride) {
    var market = populateCategories(marketId, categoryIndex);
    el.dMarket.value = marketId;
    el.dMarketNote.textContent = market.hint;
    el.dForm.dataset.feeCap = String(market.feeCap || 0);

    var idx = parseInt(el.dCategory.value || '0', 10);
    var cat = market.categories.length ? market.categories[idx] : null;
    if (!keepFeeOverride) {
      setNum('dFeeRate', cat ? cat.rate : market.feeRate, 3);
      setNum('dFeeFixed', cat && cat.fixed !== undefined ? cat.fixed : market.fixedFee, 0);
      el.dFeeVat.checked = !!market.feeVatSeparate;
    }
    renderFeeVatHint();
  }

  function renderFeeVatHint() {
    if (!el.dFeeVatHint) return;
    el.dFeeVatHint.textContent = el.dFeeVat.checked
      ? '수수료율에 부가세 10%를 더해 계산합니다 (쿠팡·크림 등 VAT 별도 표기 마켓).'
      : '표시된 수수료율을 VAT 포함으로 그대로 적용합니다.';
  }

  function readDomesticForm() {
    return {
      marketId: el.dMarket.value,
      salePrice: getNum('dSale'),
      cost: getNum('dCost'),
      buyerShipping: getNum('dBuyerShip'),
      sellerShipping: getNum('dSellerShip'),
      adCost: getNum('dAd'),
      otherCost: getNum('dOther'),
      feeRate: getNum('dFeeRate'),
      fixedFee: getNum('dFeeFixed'),
      feeVatSeparate: el.dFeeVat.checked,
      feeCap: Core.num(el.dForm.dataset.feeCap, 0),
      taxType: el.dTaxType.value,
      simplifiedValueRate: Core.num(el.dValueRate.value, 15)
    };
  }

  function profitBadge(netProfit, marginRate) {
    if (netProfit < 0) return { text: '손실', cls: 'badge--bad' };
    if (marginRate >= 20) return { text: '고마진', cls: 'badge--good' };
    if (marginRate >= 8) return { text: '양호', cls: 'badge--good' };
    return { text: '박리다매', cls: 'badge--warn' };
  }

  function renderDomestic() {
    var raw = readDomesticForm();
    var res = Core.calcDomestic(raw);
    state.domestic = raw;

    // 큰 숫자 + 배지
    el.dNet.textContent = fmtWon(res.netProfit);
    el.dNet.classList.toggle('is-negative', res.netProfit < 0);
    el.dNet.classList.toggle('is-positive', res.netProfit >= 0);
    var badge = profitBadge(res.netProfit, res.marginRate);
    el.dProfitBadge.textContent = badge.text;
    el.dProfitBadge.className = 'badge ' + badge.cls;

    if (raw.salePrice > 0) {
      el.dNetSub.textContent = '판매가 ' + fmtWon(raw.salePrice) + ' 기준 · 마진율 ' + fmtPct(res.marginRate);
    } else {
      el.dNetSub.textContent = '판매가를 입력하면 실시간으로 계산됩니다.';
    }

    el.dMargin.textContent = fmtPct(res.marginRate);
    el.dRoi.textContent = raw.cost + raw.sellerShipping + raw.otherCost + raw.adCost > 0 ? fmtPct(res.roi) : '—';

    if (!res.breakEvenAvailable) {
      el.dBep.textContent = '계산 불가';
      el.dBepSub.textContent = '수수료율이 너무 높아 판매가를 올려도 손익분기가 되지 않습니다.';
    } else if (res.breakEvenPrice === 0) {
      el.dBep.textContent = '0원';
      el.dBepSub.textContent = '입력한 비용만으로는 손실이 없어 판매 즉시 이익입니다.';
    } else {
      el.dBep.textContent = fmtWon(res.breakEvenPrice);
      var gap = res.breakEvenGap;
      if (gap > 0) el.dBepSub.textContent = '현재 판매가보다 ' + fmtWon(gap) + ' 낮아도 본전 (' + fmtPct(res.breakEvenGapPct) + ' 여유)';
      else if (gap < 0) el.dBepSub.textContent = '손익분기까지 ' + fmtWon(-gap) + ' 부족합니다.';
      else el.dBepSub.textContent = '현재 판매가가 손익분기점입니다.';
    }

    // 상세 내역
    el.dRevenue.textContent = fmtWon(res.grossRevenue);
    el.dFee.textContent = fmtWon(res.feeTotal);
    el.dFeeFormula.textContent =
      fmtRate(raw.feeRate) + '%' +
      (raw.fixedFee > 0 ? ' + ' + fmtInt(raw.fixedFee) + '원' : '') +
      (raw.feeVatSeparate ? ' (VAT 별도)' : ' (VAT 포함)') +
      ' · 공급가 ' + fmtWon(res.feeExVat) + (res.feeVat > 0.5 ? ' + VAT ' + fmtWon(res.feeVat) : '');
    el.dVat.textContent = fmtWon(res.vat) + (res.vat < 0 ? ' (환급·이월)' : '');
    if (raw.taxType === 'simplified') {
      el.dVatFormula.textContent = '공급대가 × 부가가치율 ' + fmtRate(raw.simplifiedValueRate) + '% × 10% − 매입액 0.5%';
    } else {
      el.dVatFormula.textContent = '매출세액 − 매입세액(원가·수수료·광고)';
    }
    el.dCostOut.textContent = fmtWon(raw.cost);
    el.dSellerShipOut.textContent = fmtWon(raw.sellerShipping);
    el.dAdOut.textContent = fmtWon(raw.adCost);
    el.dOtherOut.textContent = fmtWon(raw.otherCost);
    el.dCapNote.hidden = !res.feeCapped;
    if (res.feeCapped) {
      el.dCapNote.textContent = '수수료 상한(VAT 포함 최대 300,000원)이 적용되었습니다.';
    }

    renderComparison(raw);
    saveState();
  }

  function feeLabelForRow(row) {
    var s = fmtRate(row.feeRate) + '%';
    if (row.fixedFee > 0) s += ' + ' + fmtInt(row.fixedFee) + '원';
    s += row.feeVatSeparate ? ' · VAT 별도' : ' · VAT 포함';
    return s;
  }

  function renderComparison(raw) {
    if (!el.compareBody) return;
    var rows = Core.compareDomesticMarkets(raw);
    var maxProfit = -Infinity;
    rows.forEach(function (r) { if (r.netProfit > maxProfit) maxProfit = r.netProfit; });

    var html = '';
    rows.forEach(function (row) {
      var selected = row.id === raw.marketId;
      var best = row.netProfit === maxProfit && rows.length > 1 && maxProfit > -Infinity;
      var sub = feeLabelForRow(row) + (row.extraOtherCost ? ' · 물류비 ' + fmtInt(row.extraOtherCost) + '원 가정' : '');
      html +=
        '<tr class="' + (selected ? 'is-selected' : '') + '">' +
          '<th scope="row">' +
            '<span class="mk-name">' + row.name + (best ? ' <span class="best-tag">수익 1위</span>' : '') + '</span>' +
            '<span class="mk-sub">' + sub + '</span>' +
          '</th>' +
          '<td data-label="수수료율">' + fmtRate(row.feeRate) + '%</td>' +
          '<td data-label="예상 수수료">' + fmtWon(row.feeTotal) + '</td>' +
          '<td data-label="예상 부가세">' + fmtWon(row.vat) + '</td>' +
          '<td data-label="예상 순이익" class="' + (row.netProfit >= 0 ? 'text-pos' : 'text-neg') + '"><strong>' + fmtWon(row.netProfit) + '</strong></td>' +
          '<td data-label="마진율">' + fmtPct(row.marginRate) + '</td>' +
          '<td class="col-action"><button type="button" class="btn-mini" data-apply-market="' + row.id + '">적용</button></td>' +
        '</tr>';
    });
    el.compareBody.innerHTML = html;

    if (el.compareBasis) {
      var b = [];
      b.push('판매가 ' + fmtWon(raw.salePrice));
      b.push('매입가 ' + fmtWon(raw.cost));
      b.push('셀러 배송비 ' + fmtWon(raw.sellerShipping));
      if (raw.buyerShipping > 0) b.push('구매자 배송비 ' + fmtWon(raw.buyerShipping));
      if (raw.adCost > 0) b.push('광고비 ' + fmtWon(raw.adCost));
      b.push(raw.taxType === 'simplified' ? '간이과세자(부가가치율 ' + fmtRate(raw.simplifiedValueRate) + '%)' : '일반과세자');
      el.compareBasis.textContent = b.join(' · ') + ' 기준';
    }
  }

  function onCompareClick(e) {
    var btn = e.target.closest ? e.target.closest('[data-apply-market]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-apply-market');
    var currentOther = getNum('dOther');
    if (id === 'rocket') {
      if (el.dMarket.value !== 'rocket') {
        setNum('dOther', currentOther + 1900, 0);
        rocketAutoAdded = 1900;
      }
      applyMarketPreset('rocket', 0, false);
    } else {
      if (rocketAutoAdded > 0) {
        setNum('dOther', Math.max(0, currentOther - rocketAutoAdded), 0);
        rocketAutoAdded = 0;
      }
      applyMarketPreset(id, 0, false);
    }
    if (el.dTaxType.value !== 'general') el.dTaxType.value = 'general';
    el.dValueRow.hidden = true;
    renderDomestic();
    if (el.calculator) el.calculator.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function initDomestic() {
    el.dMarket.addEventListener('change', function () {
      applyMarketPreset(this.value, 0, false);
      renderDomestic();
    });
    el.dCategory.addEventListener('change', function () {
      var market = Core.DOMESTIC_MARKETS[el.dMarket.value];
      var cat = market && market.categories[parseInt(this.value, 10)];
      if (cat) {
        setNum('dFeeRate', cat.rate, 3);
        setNum('dFeeFixed', cat.fixed !== undefined ? cat.fixed : market.fixedFee, 0);
      }
      renderDomestic();
    });
    el.dFeeVat.addEventListener('change', function () { renderFeeVatHint(); renderDomestic(); });
    el.dTaxType.addEventListener('change', function () {
      el.dValueRow.hidden = this.value !== 'simplified';
      renderDomestic();
    });

    var inputs = ['dSale', 'dCost', 'dBuyerShip', 'dSellerShip', 'dAd', 'dOther', 'dFeeRate', 'dFeeFixed'];
    inputs.forEach(function (id) {
      el[id].addEventListener('input', renderDomestic);
    });
    el.dValueRate.addEventListener('change', renderDomestic);

    el.dReset.addEventListener('click', function () {
      resetDomesticDefaults();
      renderDomestic();
    });

    el.compareBody.addEventListener('click', onCompareClick);

    // 예시 버튼
    var exampleBtns = document.querySelectorAll('[data-d-example]');
    for (var i = 0; i < exampleBtns.length; i++) {
      exampleBtns[i].addEventListener('click', function () {
        var key = this.getAttribute('data-d-example');
        var ex = DOMESTIC_EXAMPLES[key];
        if (!ex) return;
        rocketAutoAdded = 0;
        setNum('dSale', ex.sale); setNum('dCost', ex.cost);
        setNum('dBuyerShip', ex.buyerShip); setNum('dSellerShip', ex.sellerShip);
        setNum('dAd', ex.ad); setNum('dOther', ex.other);
        el.dTaxType.value = ex.taxType || 'general';
        el.dValueRow.hidden = el.dTaxType.value !== 'simplified';
        if (ex.valueRate) el.dValueRate.value = String(ex.valueRate);
        applyMarketPreset(ex.market, ex.categoryIndex || 0, false);
        renderDomestic();
      });
    }
  }

  var DOMESTIC_DEFAULTS = {
    market: 'coupang', categoryIndex: 0,
    sale: 33000, cost: 20000, buyerShip: 0, sellerShip: 3000, ad: 0, other: 0,
    taxType: 'general', valueRate: '15'
  };

  var DOMESTIC_EXAMPLES = {
    'coupang-apparel': { market: 'coupang', categoryIndex: 4, sale: 39000, cost: 21000, buyerShip: 0, sellerShip: 3000, ad: 1500, other: 500, taxType: 'general' },
    'naver-living': { market: 'naver', categoryIndex: 0, sale: 19900, cost: 9500, buyerShip: 0, sellerShip: 3000, ad: 0, other: 500, taxType: 'general' },
    'kream-sneakers': { market: 'kream', categoryIndex: 0, sale: 150000, cost: 110000, buyerShip: 0, sellerShip: 3500, ad: 0, other: 0, taxType: 'general' },
    'ohouse-furniture': { market: 'ohouse', categoryIndex: 0, sale: 129000, cost: 70000, buyerShip: 0, sellerShip: 8000, ad: 5000, other: 2000, taxType: 'general' }
  };

  function resetDomesticDefaults() {
    rocketAutoAdded = 0;
    setNum('dSale', DOMESTIC_DEFAULTS.sale);
    setNum('dCost', DOMESTIC_DEFAULTS.cost);
    setNum('dBuyerShip', DOMESTIC_DEFAULTS.buyerShip);
    setNum('dSellerShip', DOMESTIC_DEFAULTS.sellerShip);
    setNum('dAd', DOMESTIC_DEFAULTS.ad);
    setNum('dOther', DOMESTIC_DEFAULTS.other);
    el.dTaxType.value = DOMESTIC_DEFAULTS.taxType;
    el.dValueRow.hidden = true;
    el.dValueRate.value = DOMESTIC_DEFAULTS.valueRate;
    applyMarketPreset(DOMESTIC_DEFAULTS.market, DOMESTIC_DEFAULTS.categoryIndex, false);
  }

  /* ------------------------- 해외·디지털 계산기 ------------------------- */

  function applyOverseasPreset(platformId) {
    var pf = Core.OVERSEAS_PLATFORMS[platformId] || Core.OVERSEAS_PLATFORMS.custom;
    el.oPlatform.value = platformId;
    el.oPlatformNote.textContent = pf.hint;
    setNum('oFeeRate', pf.feeRate, 3);
    setNum('oFeeFixed', pf.fixedFee, 2);
  }

  function readOverseasForm() {
    return {
      platformId: el.oPlatform.value,
      salePrice: getNum('oSale'),
      costUSD: getNum('oCost'),
      otherUSD: getNum('oOther'),
      feeRate: getNum('oFeeRate'),
      fixedFee: getNum('oFeeFixed'),
      fx: getNum('oFx'),
      payoneerMode: el.oPayoneerMode.value,
      payoneerRate: getNum('oPayoneerRate')
    };
  }

  function renderOverseas() {
    var raw = readOverseasForm();
    var res = Core.calcOverseas(raw);
    state.overseas = raw;

    el.oNetKrw.textContent = fmtWon(res.netKRW);
    el.oNetKrw.classList.toggle('is-negative', res.netKRW < 0);
    el.oNetKrw.classList.toggle('is-positive', res.netKRW >= 0);
    el.oNetSub.textContent = raw.salePrice > 0
      ? '최종 ' + fmtUsd(res.netUSD) + ' · 실수령률 ' + fmtPct(res.netRate) + ' · 환율 ' + fmtPlain(raw.fx, 2) + '원/$'
      : '판매가를 입력하면 실시간으로 계산됩니다.';

    el.oNetRate.textContent = fmtPct(res.netRate);
    el.oTotalFeeRate.textContent = fmtPct(res.totalFeeRate);
    el.oNetUsd.textContent = fmtUsd(res.netUSD);
    el.oStatPayoneer.textContent = fmtUsd(res.payoneerFee);
    el.oProfitKrw.textContent = fmtWon(res.profitKRW);
    el.oProfitKrw.classList.toggle('is-negative', res.profitKRW < 0);
    el.oProfitLabel.textContent = raw.costUSD + raw.otherUSD > 0
      ? '원가·기타 비용 반영 순이익'
      : '원가·기타 비용 반영 순이익 (원가 0)';

    el.oBdSale.textContent = fmtUsd(res.salePrice);
    el.oBdPlatform.textContent = fmtUsd(res.platformFee);
    el.oBdPlatformNote.textContent =
      fmtRate(raw.feeRate) + '%' + (raw.fixedFee > 0 ? ' + ' + fmtUsd(raw.fixedFee) : '');
    el.oBdAfter.textContent = fmtUsd(res.afterPlatform);
    el.oBdPayoneer.textContent = modeLabel(raw);
    el.oBdPayoneerVal.textContent = fmtUsd(res.payoneerFee);
    el.oBdNetUsd.textContent = fmtUsd(res.netUSD);
    el.oBdGrossKrw.textContent = fmtWon(res.grossKRW);
    el.oBdNetKrw.textContent = fmtWon(res.netKRW);
    el.oBdProfit.textContent = fmtWon(res.profitKRW);

    // 2단계 출금 선택 시 요율 입력 비활성화 + 비교 안내
    var twoStep = raw.payoneerMode === 'twoStep';
    el.oPayoneerRate.disabled = twoStep;
    el.oPayoneerRateWrap.classList.toggle('is-disabled', twoStep);
    if (el.oPayoneerModeHint) {
      if (twoStep) {
        el.oPayoneerModeHint.textContent = 'USD 잔액 → KRW 전환 0.5% + 원화 출금 $1.50. 한 번에 출금(' + fmtRate(raw.payoneerRate) + '%)보다 약 ' + fmtUsd(res.payoneerThreshold || 0) + ' 초과 금액에서 유리합니다.';
      } else {
        el.oPayoneerModeHint.textContent = '원화 계좌로 한 번에 출금(환전 포함). 공식 안내 범위는 1.2~4%이며 계정의 실제 요율을 입력하세요.';
      }
    }

    saveState();
  }

  function modeLabel(raw) {
    if (raw.payoneerMode === 'twoStep') return '환전 0.5% + 출금 $1.50';
    return '환율 포함 출금 ' + fmtRate(raw.payoneerRate) + '%';
  }

  var OVERSEAS_DEFAULTS = { platform: 'gumroad', sale: 4.99, cost: 0, other: 0, fx: 1341.8, mode: 'direct', payoneerRate: 1.2 };

  var OVERSEAS_EXAMPLES = {
    gumroad: { platform: 'gumroad', sale: 4.99, cost: 0, other: 0 },
    etsy: { platform: 'etsy', sale: 24.99, cost: 0, other: 0 },
    ebay: { platform: 'ebay', sale: 49.99, cost: 0, other: 0 },
    adobe: { platform: 'adobe-image', sale: 9.99, cost: 0, other: 0 }
  };

  function resetOverseasDefaults() {
    setNum('oSale', OVERSEAS_DEFAULTS.sale, 2);
    setNum('oCost', OVERSEAS_DEFAULTS.cost, 2);
    setNum('oOther', OVERSEAS_DEFAULTS.other, 2);
    setNum('oFx', OVERSEAS_DEFAULTS.fx, 2);
    setNum('oPayoneerRate', OVERSEAS_DEFAULTS.payoneerRate, 2);
    el.oPayoneerMode.value = OVERSEAS_DEFAULTS.mode;
    applyOverseasPreset(OVERSEAS_DEFAULTS.platform);
  }

  function initOverseas() {
    el.oPlatform.addEventListener('change', function () {
      applyOverseasPreset(this.value);
      renderOverseas();
    });
    var ids = ['oSale', 'oCost', 'oOther', 'oFeeRate', 'oFeeFixed', 'oFx', 'oPayoneerRate'];
    ids.forEach(function (id) { el[id].addEventListener('input', renderOverseas); });
    el.oPayoneerMode.addEventListener('change', renderOverseas);
    el.oReset.addEventListener('click', function () { resetOverseasDefaults(); renderOverseas(); });

    var exampleBtns = document.querySelectorAll('[data-o-example]');
    for (var i = 0; i < exampleBtns.length; i++) {
      exampleBtns[i].addEventListener('click', function () {
        var ex = OVERSEAS_EXAMPLES[this.getAttribute('data-o-example')];
        if (!ex) return;
        setNum('oSale', ex.sale, 2);
        setNum('oCost', ex.cost, 2);
        setNum('oOther', ex.other, 2);
        applyOverseasPreset(ex.platform);
        renderOverseas();
      });
    }
  }

  /* --------------------------- 저장 / 복원 --------------------------- */

  function saveState() {
    try {
      var d = readDomesticForm();
      var o = readOverseasForm();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 1,
        domestic: {
          market: d.marketId,
          categoryIndex: parseInt(el.dCategory.value || '0', 10),
          sale: d.salePrice, cost: d.cost, buyerShip: d.buyerShipping, sellerShip: d.sellerShipping,
          ad: d.adCost, other: d.otherCost,
          feeRate: d.feeRate, feeFixed: d.fixedFee, feeVat: d.feeVatSeparate,
          taxType: d.taxType, valueRate: d.simplifiedValueRate
        },
        overseas: {
          platform: o.platformId, sale: o.salePrice, cost: o.costUSD, other: o.otherUSD,
          feeRate: o.feeRate, feeFixed: o.fixedFee, fx: o.fx,
          mode: o.payoneerMode, payoneerRate: o.payoneerRate
        }
      }));
    } catch (err) { /* localStorage 사용 불가 환경 무시 */ }
  }

  function restoreState() {
    var saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (err) { saved = null; }

    if (saved && saved.v === 1 && saved.domestic) {
      var d = saved.domestic;
      setNum('dSale', d.sale); setNum('dCost', d.cost);
      setNum('dBuyerShip', d.buyerShip); setNum('dSellerShip', d.sellerShip);
      setNum('dAd', d.ad); setNum('dOther', d.other);
      el.dTaxType.value = d.taxType === 'simplified' ? 'simplified' : 'general';
      el.dValueRow.hidden = el.dTaxType.value !== 'simplified';
      el.dValueRate.value = String(d.valueRate || 15);
      applyMarketPreset(d.market || 'coupang', d.categoryIndex || 0, true);
      // 사용자가 조정한 수수료 값을 그대로 복원
      setNum('dFeeRate', d.feeRate !== undefined ? d.feeRate : 0, 3);
      setNum('dFeeFixed', d.feeFixed !== undefined ? d.feeFixed : 0, 0);
      el.dFeeVat.checked = !!d.feeVat;
      renderFeeVatHint();
    } else {
      resetDomesticDefaults();
    }

    if (saved && saved.v === 1 && saved.overseas) {
      var o = saved.overseas;
      setNum('oSale', o.sale, 2); setNum('oCost', o.cost, 2); setNum('oOther', o.other, 2);
      setNum('oFx', o.fx, 2); setNum('oPayoneerRate', o.payoneerRate, 2);
      el.oPayoneerMode.value = o.mode === 'twoStep' ? 'twoStep' : 'direct';
      applyOverseasPreset(o.platform || 'gumroad');
      setNum('oFeeRate', o.feeRate !== undefined ? o.feeRate : 0, 3);
      setNum('oFeeFixed', o.feeFixed !== undefined ? o.feeFixed : 0, 2);
    } else {
      resetOverseasDefaults();
    }
  }

  /* ------------------------------ 초기화 ------------------------------ */

  function cacheEls() {
    // 탭
    el.panelDomestic = $('panel-domestic');
    el.panelOverseas = $('panel-overseas');
    el.calculator = $('calculator');
    // 국내
    el.dForm = $('domestic-form');
    el.dMarket = $('d-market');
    el.dCategoryField = $('d-category-field');
    el.dCategory = $('d-category');
    el.dMarketNote = $('d-market-note');
    el.dSale = $('d-sale'); el.dCost = $('d-cost');
    el.dBuyerShip = $('d-buyer-ship'); el.dSellerShip = $('d-seller-ship');
    el.dAd = $('d-ad'); el.dOther = $('d-other');
    el.dFeeRate = $('d-fee-rate'); el.dFeeFixed = $('d-fee-fixed');
    el.dFeeVat = $('d-fee-vat'); el.dFeeVatHint = $('d-fee-vat-hint');
    el.dTaxType = $('d-tax-type'); el.dValueRow = $('d-value-row'); el.dValueRate = $('d-value-rate');
    el.dReset = $('d-reset');
    el.dNet = $('d-net'); el.dNetSub = $('d-net-sub');
    el.dProfitBadge = $('d-profit-badge');
    el.dMargin = $('d-margin'); el.dRoi = $('d-roi');
    el.dBep = $('d-bep'); el.dBepSub = $('d-bep-sub');
    el.dRevenue = $('d-revenue'); el.dFee = $('d-fee'); el.dFeeFormula = $('d-fee-formula');
    el.dVat = $('d-vat'); el.dVatFormula = $('d-vat-formula');
    el.dCostOut = $('d-cost-out'); el.dSellerShipOut = $('d-seller-ship-out');
    el.dAdOut = $('d-ad-out'); el.dOtherOut = $('d-other-out');
    el.dCapNote = $('d-cap-note');
    el.compareBody = $('compare-body');
    el.compareBasis = $('compare-basis');
    // 해외
    el.oPlatform = $('o-platform'); el.oPlatformNote = $('o-platform-note');
    el.oSale = $('o-sale'); el.oCost = $('o-cost'); el.oOther = $('o-other');
    el.oFeeRate = $('o-fee-rate'); el.oFeeFixed = $('o-fee-fixed'); el.oFx = $('o-fx');
    el.oPayoneerMode = $('o-payoneer-mode'); el.oPayoneerRate = $('o-payoneer-rate');
    el.oPayoneerRateWrap = $('o-payoneer-rate-wrap'); el.oPayoneerModeHint = $('o-payoneer-mode-hint');
    el.oPayoneerNote = $('o-payoneer-note');
    el.oReset = $('o-reset');
    el.oNetKrw = $('o-net-krw'); el.oNetSub = $('o-net-sub');
    el.oNetRate = $('o-net-rate'); el.oTotalFeeRate = $('o-total-fee-rate');
    el.oNetUsd = $('o-net-usd'); el.oStatPayoneer = $('o-stat-payoneer');
    el.oProfitKrw = $('o-profit-krw'); el.oProfitLabel = $('o-profit-label');
    el.oBdSale = $('o-bd-sale'); el.oBdPlatform = $('o-bd-platform'); el.oBdPlatformNote = $('o-bd-platform-note');
    el.oBdAfter = $('o-bd-after'); el.oBdPayoneer = $('o-bd-payoneer'); el.oBdPayoneerVal = $('o-bd-payoneer-val');
    el.oBdNetUsd = $('o-bd-net-usd'); el.oBdGrossKrw = $('o-bd-gross-krw'); el.oBdNetKrw = $('o-bd-net-krw');
    el.oBdProfit = $('o-bd-profit');
  }

  function fillSelect(select, items) {
    // items: [{value,label}]
    select.innerHTML = '';
    items.forEach(function (it) {
      var opt = document.createElement('option');
      opt.value = it.value; opt.textContent = it.label;
      select.appendChild(opt);
    });
  }

  function buildStaticSelects() {
    var marketItems = Core.DOMESTIC_MARKET_ORDER.map(function (id) {
      return { value: id, label: Core.DOMESTIC_MARKETS[id].name };
    });
    fillSelect(el.dMarket, marketItems);

    var pfItems = Core.OVERSEAS_PLATFORM_ORDER.map(function (id) {
      return { value: id, label: Core.OVERSEAS_PLATFORMS[id].name };
    });
    fillSelect(el.oPlatform, pfItems);

    if (el.oPayoneerNote) el.oPayoneerNote.textContent = Core.PAYONEER_NOTICE;
  }

  function initNumericInputs() {
    attachNumeric(el.dSale, 0); attachNumeric(el.dCost, 0);
    attachNumeric(el.dBuyerShip, 0); attachNumeric(el.dSellerShip, 0);
    attachNumeric(el.dAd, 0); attachNumeric(el.dOther, 0);
    attachNumeric(el.dFeeRate, 3); attachNumeric(el.dFeeFixed, 0);

    attachNumeric(el.oSale, 2); attachNumeric(el.oCost, 2); attachNumeric(el.oOther, 2);
    attachNumeric(el.oFeeRate, 3); attachNumeric(el.oFeeFixed, 2);
    attachNumeric(el.oFx, 2); attachNumeric(el.oPayoneerRate, 2);
  }

  function init() {
    if (!Core) { console.error('MarginCore 가 로드되지 않았습니다.'); return; }
    cacheEls();
    buildStaticSelects();
    initTabs();
    initNumericInputs();
    initDomestic();
    initOverseas();
    restoreState();
    renderDomestic();
    renderOverseas();
    activateTab(location.hash === '#overseas-calc' ? 'overseas' : 'domestic');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
