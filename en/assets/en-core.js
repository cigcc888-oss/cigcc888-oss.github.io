/*
 * PlanRoad Tools — Creator & Seller Fee Calculator (English edition)
 * Pure calculation engine (no DOM dependencies).
 * Works as window.EnMarginCore in the browser and module.exports in Node.
 *
 * Fee data reviewed 2026-12-18 against each platform's official help/pricing pages.
 * Rates can change; every fee field in the UI is editable.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.EnMarginCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Platform fee presets (single sale, USD)
   * ------------------------------------------------------------------ */

  var PLATFORMS = {
    gumroad: {
      id: 'gumroad',
      name: 'Gumroad — Direct sales',
      shortName: 'Gumroad Direct',
      feeRate: 12.9,
      fixedFee: 0.8,
      hint: 'Gumroad charges 10% + $0.50 per direct sale, plus card processing of 2.9% + $0.30 — a combined 12.9% + $0.80. At $20,000 in paid sales in a calendar month, new direct sales drop to 5% + $0.50. Discover sales are 30% flat.'
    },
    'gumroad-discover': {
      id: 'gumroad-discover',
      name: 'Gumroad — Discover marketplace',
      shortName: 'Gumroad Discover',
      feeRate: 30,
      fixedFee: 0,
      hint: 'When a new customer finds and buys your product through Gumroad.com (Discover), a flat 30% fee applies. All payment processing is included.'
    },
    'etsy-kr': {
      id: 'etsy-kr',
      name: 'Etsy — South Korea payout account',
      shortName: 'Etsy (South Korea)',
      feeRate: 13.0,
      fixedFee: 0.5,
      hint: '6.5% transaction fee + Etsy Payments processing for a South Korea bank account (6.5% + $0.30 per order) + $0.20 listing fee per order = about 13% + $0.50. Offsite Ads (12–15%) are not included.'
    },
    'etsy-us': {
      id: 'etsy-us',
      name: 'Etsy — US payout account',
      shortName: 'Etsy (United States)',
      feeRate: 9.5,
      fixedFee: 0.45,
      hint: '6.5% transaction fee + Etsy Payments processing for a US bank account (3% + $0.25 per order) + $0.20 listing fee per order = about 9.5% + $0.45. Offsite Ads (12–15%) are not included.'
    },
    'ebay-kr': {
      id: 'ebay-kr',
      name: 'eBay — South Korea registered seller',
      shortName: 'eBay (South Korea)',
      feeRate: 15.05,
      fixedFee: 0.4,
      hint: 'Final value fee 13.6% (most categories) + international fee 1.45% for South Korea-registered sellers + $0.40 per order over $10 ($0.30 for orders of $10 or less). Books & Magazines are 15.3% + 1.45%.'
    },
    'ebay-us': {
      id: 'ebay-us',
      name: 'eBay — US registered seller',
      shortName: 'eBay (United States)',
      feeRate: 15.25,
      fixedFee: 0.4,
      hint: 'Final value fee 13.6% (most categories) + international fee 1.65% for US-registered sellers (waived when the order uses eBay International Shipping) + $0.40 per order over $10.'
    },
    'kdp-ebook70': {
      id: 'kdp-ebook70',
      name: 'Amazon KDP — eBook (70% royalty)',
      shortName: 'KDP eBook 70%',
      feeRate: 30,
      fixedFee: 0,
      hint: '70% royalty applies to list prices from $2.99 to $12.99 on Amazon.com (since July 7, 2026), less delivery cost ($0.15/MB on Amazon.com). Add the delivery cost to "Other cost per sale", or use the Amazon KDP Royalty tab for an exact calculation.'
    },
    'kdp-ebook35': {
      id: 'kdp-ebook35',
      name: 'Amazon KDP — eBook (35% royalty)',
      shortName: 'KDP eBook 35%',
      feeRate: 65,
      fixedFee: 0,
      hint: '35% royalty applies to list prices outside the 70% band and to sales outside the 70% territories. KDP keeps 65% of the list price.'
    },
    'kdp-paperback': {
      id: 'kdp-paperback',
      name: 'Amazon KDP — Paperback (60% royalty)',
      shortName: 'KDP Paperback',
      feeRate: 40,
      fixedFee: 0,
      hint: 'Paperback royalty on Amazon.com is 60% of list price for $9.99 and above (50% below $9.99), minus the printing cost. Enter the printing cost in "Other cost per sale", or use the Amazon KDP Royalty tab to calculate it automatically.'
    },
    custom: {
      id: 'custom',
      name: 'Custom platform',
      shortName: 'Custom',
      feeRate: 0,
      fixedFee: 0,
      hint: 'Enter your own platform fee rate and fixed fee per sale — works for Payhip, Lemon Squeezy, Shopify + Stripe, Fiverr, or any other payout.'
    }
  };

  var PLATFORM_ORDER = [
    'gumroad', 'gumroad-discover', 'etsy-kr', 'etsy-us', 'ebay-kr', 'ebay-us',
    'kdp-ebook70', 'kdp-ebook35', 'kdp-paperback', 'custom'
  ];

  var COMPARE_ORDER = ['gumroad', 'gumroad-discover', 'etsy-kr', 'etsy-us', 'ebay-kr', 'ebay-us'];

  var KDP_FORMATS = {
    ebook70: { id: 'ebook70', name: 'eBook — 70% royalty' },
    ebook35: { id: 'ebook35', name: 'eBook — 35% royalty' },
    paperback: { id: 'paperback', name: 'Paperback — Amazon (60% / 50%)' },
    paperback_expanded: { id: 'paperback_expanded', name: 'Paperback — Expanded Distribution (40%)' }
  };

  var KDP_FORMAT_ORDER = ['ebook70', 'ebook35', 'paperback', 'paperback_expanded'];

  var FX_PAIRS = {
    'usd-krw': { id: 'usd-krw', from: 'USD', to: 'KRW', rate: 1341.8, decimals: 2, label: 'USD → KRW' },
    'eur-usd': { id: 'eur-usd', from: 'EUR', to: 'USD', rate: 1.0737, decimals: 4, label: 'EUR → USD' },
    'eur-krw': { id: 'eur-krw', from: 'EUR', to: 'KRW', rate: 1440.7, decimals: 2, label: 'EUR → KRW' }
  };

  var FX_PAIR_ORDER = ['usd-krw', 'eur-usd', 'eur-krw'];

  var FX_METHODS = {
    direct: { id: 'direct', name: 'Withdraw to local bank (1.2%)', feeRate: 1.2, fixedFee: 0 },
    twostep: { id: 'twostep', name: 'Convert balance (0.5%) + withdraw to bank ($1.50)', feeRate: 0.5, fixedFee: 1.5 },
    convert: { id: 'convert', name: 'Convert balance only (0.5%)', feeRate: 0.5, fixedFee: 0 },
    custom: { id: 'custom', name: 'Custom fee' }
  };

  var FX_METHOD_ORDER = ['direct', 'twostep', 'convert', 'custom'];

  /* ------------------------------------------------------------------ *
   * Helpers
   * ------------------------------------------------------------------ */

  function num(v, fallback) {
    var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, '').trim());
    if (!isFinite(n)) return fallback === undefined ? 0 : fallback;
    return n;
  }

  function nonNeg(v) {
    var n = num(v, 0);
    return n > 0 ? n : 0;
  }

  function round2(v) {
    return Math.round((Number(v) || 0) * 100 + 1e-7) / 100;
  }

  function normalizePayout(raw) {
    var method = raw.payoutMethod === 'twostep' ? 'twostep' : raw.payoutMethod === 'none' ? 'none' : 'direct';
    return {
      method: method,
      rate: raw.payoutRate === undefined ? 1.2 : nonNeg(raw.payoutRate),
      fx: raw.fx === undefined ? 1341.8 : nonNeg(raw.fx)
    };
  }

  function payoutFeeFor(amount, payout) {
    if (amount <= 0) return 0;
    if (payout.method === 'twostep') return amount * 0.005 + 1.5;
    if (payout.method === 'none') return 0;
    return amount * (payout.rate / 100);
  }

  /* ------------------------------------------------------------------ *
   * 1. Platform payout (single sale, USD → net USD / KRW)
   * ------------------------------------------------------------------ */

  function calcPlatform(raw) {
    raw = raw || {};
    var salePrice = nonNeg(raw.salePrice);
    var cost = nonNeg(raw.cost);
    var otherCost = nonNeg(raw.otherCost);
    var feeRate = nonNeg(raw.feeRate);
    var fixedFee = nonNeg(raw.fixedFee);
    var payout = normalizePayout(raw);
    var fx = payout.fx;

    // No fee is taken until a sale price is entered.
    var platformFee = salePrice > 0 ? salePrice * (feeRate / 100) + fixedFee : 0;
    var afterPlatform = salePrice - platformFee;
    var payoutFee = payoutFeeFor(afterPlatform, payout);
    var netUSD = afterPlatform - payoutFee;
    var grossKRW = salePrice * fx;
    var netKRW = netUSD * fx;
    var netRate = salePrice > 0 ? (netUSD / salePrice) * 100 : 0;
    var totalFeeRate = salePrice > 0 ? ((salePrice - netUSD) / salePrice) * 100 : 0;
    var profitUSD = netUSD - cost - otherCost;
    var profitKRW = profitUSD * fx;
    var profitMargin = salePrice > 0 ? (profitUSD / salePrice) * 100 : 0;
    var threshold = payout.rate > 0.5 ? 1.5 / ((payout.rate - 0.5) / 100) : null;

    return {
      salePrice: salePrice,
      feeRate: feeRate,
      fixedFee: fixedFee,
      platformFee: platformFee,
      afterPlatform: afterPlatform,
      payoutMethod: payout.method,
      payoutRate: payout.rate,
      payoutFee: payoutFee,
      netUSD: netUSD,
      grossKRW: grossKRW,
      netKRW: netKRW,
      fx: fx,
      netRate: netRate,
      totalFeeRate: totalFeeRate,
      cost: cost,
      otherCost: otherCost,
      profitUSD: profitUSD,
      profitKRW: profitKRW,
      profitMargin: profitMargin,
      threshold: threshold,
      isProfit: profitUSD >= 0
    };
  }

  function comparePlatforms(raw) {
    raw = raw || {};
    return COMPARE_ORDER.map(function (id) {
      var pf = PLATFORMS[id];
      var res = calcPlatform(Object.assign({}, raw, { feeRate: pf.feeRate, fixedFee: pf.fixedFee }));
      return {
        id: id,
        name: pf.name,
        shortName: pf.shortName,
        feeRate: pf.feeRate,
        fixedFee: pf.fixedFee,
        platformFee: res.platformFee,
        payoutFee: res.payoutFee,
        netUSD: res.netUSD,
        netKRW: res.netKRW,
        netRate: res.netRate,
        totalFeeRate: res.totalFeeRate,
        profitUSD: res.profitUSD,
        profitKRW: res.profitKRW,
        profitMargin: res.profitMargin,
        isProfit: res.isProfit
      };
    });
  }

  /* ------------------------------------------------------------------ *
   * 2. Amazon KDP royalty (Amazon.com, USD list price, 2026 rates)
   * ------------------------------------------------------------------ */

  // KDP paperback printing cost, Amazon.com (USD).
  // Source: KDP "Paperback Printing Cost" help page (G201834340), checked 2026-12-18.
  function printingCost(pages, ink, trim) {
    var p = nonNeg(pages);
    var large = trim === 'large';
    var cost;
    if (ink === 'premium') {
      if (p <= 40) cost = large ? 4.2 : 3.6;
      else cost = 1.0 + p * (large ? 0.08 : 0.065);
    } else if (ink === 'standard') {
      cost = 1.0 + p * (large ? 0.0402 : 0.0255);
    } else {
      // black ink (cream or white paper)
      if (p <= 110) cost = large ? 2.84 : 2.3;
      else cost = 1.0 + p * (large ? 0.017 : 0.012);
    }
    return round2(cost);
  }

  function calcKdp(raw) {
    raw = raw || {};
    var format = KDP_FORMATS[raw.format] ? raw.format : 'ebook70';
    var listPrice = nonNeg(raw.listPrice);
    var fileMB = nonNeg(raw.fileMB);
    var deliveryPerMB = raw.deliveryPerMB === undefined ? 0.15 : nonNeg(raw.deliveryPerMB);
    var pages = nonNeg(raw.pages);
    var ink = raw.ink || 'black';
    var trim = raw.trim === 'large' ? 'large' : 'regular';
    var otherCost = nonNeg(raw.otherCost);
    var payout = normalizePayout(raw);
    var fx = payout.fx;

    var effectiveFormat = format;
    var royaltyRate = 0;
    var deliveryCost = 0;
    var printCost = 0;
    var royalty = 0;
    var warning = '';

    if (format === 'ebook70') {
      if (listPrice > 0 && (listPrice < 2.99 || listPrice > 12.99)) {
        effectiveFormat = 'ebook35';
        royaltyRate = 0.35;
        royalty = round2(listPrice * 0.35);
        warning = 'The 70% royalty band on Amazon.com is $2.99–$12.99 (since July 7, 2026). At this list price KDP pays the 35% royalty instead.';
      } else {
        royaltyRate = 0.70;
        deliveryCost = fileMB > 0 ? Math.max(0.01, round2(fileMB * deliveryPerMB)) : 0;
        royalty = round2(0.70 * (listPrice - deliveryCost));
      }
    } else if (format === 'ebook35') {
      royaltyRate = 0.35;
      royalty = round2(listPrice * 0.35);
    } else {
      if (format === 'paperback_expanded') {
        royaltyRate = 0.40;
      } else {
        royaltyRate = listPrice >= 9.99 ? 0.60 : 0.50;
        if (listPrice > 0 && listPrice < 9.99) {
          warning = 'On Amazon.com, paperbacks priced at $9.98 or less earn the 50% royalty rate; $9.99 or more earns 60%.';
        }
      }
      printCost = printingCost(pages, ink, trim);
      royalty = round2(royaltyRate * listPrice - printCost);
      if (ink === 'standard' && (pages < 72 || pages > 600)) {
        warning = (warning ? warning + ' ' : '') + 'KDP standard color ink is only available for 72–600 page books.';
      }
      if (listPrice > 0 && royalty < 0) {
        warning = (warning ? warning + ' ' : '') + 'This price is below KDP\'s minimum list price for this printing cost (the royalty would be negative).';
      }
    }

    var payoutFee = payoutFeeFor(royalty, payout);
    var netUSD = royalty - payoutFee;
    var netKRW = netUSD * fx;
    var effectiveRoyaltyRate = listPrice > 0 ? (royalty / listPrice) * 100 : 0;
    var takeHomeRate = listPrice > 0 ? (netUSD / listPrice) * 100 : 0;
    var netProfitUSD = netUSD - otherCost;
    var netProfitKRW = netProfitUSD * fx;

    return {
      format: format,
      effectiveFormat: effectiveFormat,
      listPrice: listPrice,
      royaltyRate: royaltyRate,
      deliveryCost: deliveryCost,
      printCost: printCost,
      costPerSale: deliveryCost + printCost,
      royalty: royalty,
      effectiveRoyaltyRate: effectiveRoyaltyRate,
      payoutMethod: payout.method,
      payoutRate: payout.rate,
      payoutFee: payoutFee,
      netUSD: netUSD,
      netKRW: netKRW,
      fx: fx,
      takeHomeRate: takeHomeRate,
      otherCost: otherCost,
      netProfitUSD: netProfitUSD,
      netProfitKRW: netProfitKRW,
      warning: warning,
      isProfit: netProfitUSD >= 0
    };
  }

  /* ------------------------------------------------------------------ *
   * 3. Payoneer FX & payout conversion
   * ------------------------------------------------------------------ */

  function calcFx(raw) {
    raw = raw || {};
    var amount = nonNeg(raw.amount);
    var pair = FX_PAIRS[raw.pair] || FX_PAIRS['usd-krw'];
    var rate = raw.rate === undefined || raw.rate === '' ? pair.rate : nonNeg(raw.rate);
    var feeRate = nonNeg(raw.feeRate);
    var fixedFee = nonNeg(raw.fixedFee);
    var method = FX_METHODS[raw.method] ? raw.method : 'custom';

    var fee = amount > 0 ? amount * (feeRate / 100) + fixedFee : 0;
    var net = amount - fee;
    var converted = net * rate;
    var grossConverted = amount * rate;
    var effectiveFeeRate = amount > 0 ? (fee / amount) * 100 : 0;

    // Comparison: direct bank withdrawal at 1.2% vs balance conversion 0.5% + $1.50 withdrawal
    var directRate = 1.2;
    var directFee = amount > 0 ? amount * (directRate / 100) : 0;
    var directNet = amount - directFee;
    var twoFee = amount > 0 ? amount * 0.005 + 1.5 : 0;
    var twoNet = amount - twoFee;
    var threshold = 1.5 / ((directRate - 0.5) / 100); // $214.29

    return {
      amount: amount,
      pair: pair.id,
      from: pair.from,
      to: pair.to,
      rate: rate,
      method: method,
      feeRate: feeRate,
      fixedFee: fixedFee,
      fee: fee,
      net: net,
      grossConverted: grossConverted,
      converted: converted,
      effectiveFeeRate: effectiveFeeRate,
      directRate: directRate,
      directFee: directFee,
      directNet: directNet,
      directConverted: directNet * rate,
      twoFee: twoFee,
      twoNet: twoNet,
      twoConverted: twoNet * rate,
      threshold: threshold
    };
  }

  return {
    PLATFORMS: PLATFORMS,
    PLATFORM_ORDER: PLATFORM_ORDER,
    COMPARE_ORDER: COMPARE_ORDER,
    KDP_FORMATS: KDP_FORMATS,
    KDP_FORMAT_ORDER: KDP_FORMAT_ORDER,
    FX_PAIRS: FX_PAIRS,
    FX_PAIR_ORDER: FX_PAIR_ORDER,
    FX_METHODS: FX_METHODS,
    FX_METHOD_ORDER: FX_METHOD_ORDER,
    num: num,
    round2: round2,
    printingCost: printingCost,
    calcPlatform: calcPlatform,
    comparePlatforms: comparePlatforms,
    calcKdp: calcKdp,
    calcFx: calcFx
  };
});
