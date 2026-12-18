/*
 * PlanRoad Tools — 셀러 마진 계산기 계산 엔진 (DOM 비의존 순수 함수)
 * 국내 마켓 마진 계산 / 해외·디지털 정산 계산
 * 브라우저에서는 window.MarginCore, Node 등에서는 module.exports 로 사용한다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MarginCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 수수료 데이터 (2026-12-18 공식 안내 기준 정리)
   * 요율은 수시로 바뀔 수 있으므로 화면에서 직접 수정할 수 있게 둔다.
   * ------------------------------------------------------------------ */

  var COUPANG_CATEGORIES = [
    { label: '생활용품·가전/디지털 (기본)', rate: 7.8 },
    { label: '뷰티', rate: 9.6 },
    { label: '출산/유아', rate: 10.0 },
    { label: '자동차용품', rate: 10.0 },
    { label: '패션의류·패션잡화', rate: 10.5 },
    { label: '식품', rate: 10.6 },
    { label: '가구/홈인테리어', rate: 10.8 },
    { label: '스포츠/레저용품', rate: 10.8 },
    { label: '주방용품', rate: 10.8 },
    { label: '문구/사무용품', rate: 10.8 },
    { label: '도서·음반', rate: 10.8 },
    { label: '완구/취미', rate: 10.8 },
    { label: '반려/애완용품', rate: 10.8 },
    { label: '쥬얼리(순금·골드바 등)', rate: 4.0 }
  ];

  var NAVER_CATEGORIES = [
    { label: '스마트스토어 · 영세 (연매출 3억 미만)', rate: 4.98 },
    { label: '스마트스토어 · 중소1 (3억~5억)', rate: 5.585 },
    { label: '스마트스토어 · 중소2 (5억~10억)', rate: 5.75 },
    { label: '스마트스토어 · 중소3 (10억~30억)', rate: 6.025 },
    { label: '스마트스토어 · 일반 (30억 이상)', rate: 6.63 },
    { label: '판매자 마케팅 링크 · 영세', rate: 2.98 },
    { label: '판매자 마케팅 링크 · 중소1', rate: 3.585 },
    { label: '판매자 마케팅 링크 · 일반', rate: 4.63 }
  ];

  var OHOUSE_CATEGORIES = [
    { label: '가구', rate: 17 },
    { label: '수납/정리', rate: 17 },
    { label: '패브릭', rate: 23 },
    { label: '생활용품', rate: 20 },
    { label: '홈데코/조명', rate: 20 },
    { label: 'DIY/공구', rate: 20 },
    { label: '주방', rate: 18 },
    { label: '반려동물', rate: 18 },
    { label: '디지털/PC', rate: 15 },
    { label: '캠핑/레저', rate: 15 },
    { label: '시공/서비스', rate: 15 },
    { label: '식품 (신선식품 13%)', rate: 15 },
    { label: '가전 (냉장고·세탁기·TV 등 9%)', rate: 12 },
    { label: '유아동 (유아동패브릭 18%)', rate: 15 },
    { label: '생필품 (16~20%)', rate: 16 }
  ];

  var KREAM_CATEGORIES = [
    { label: '일반 카테고리 · Level 1 (월 150만원 미만)', rate: 6.0, fixed: 2500 },
    { label: '일반 카테고리 · Level 2 (150만~800만원)', rate: 5.85, fixed: 2500 },
    { label: '일반 카테고리 · Level 3 (800만~2,000만원)', rate: 5.7, fixed: 2500 },
    { label: '일반 카테고리 · Level 4 (2,000만~6,000만원)', rate: 5.6, fixed: 2500 },
    { label: '일반 카테고리 · Level 5 (6,000만원 이상)', rate: 5.5, fixed: 2500 },
    { label: '프리미엄 카테고리 · Level 1', rate: 3.0, fixed: 20000 },
    { label: '프리미엄 카테고리 · Level 3', rate: 2.8, fixed: 20000 },
    { label: '프리미엄 카테고리 · Level 5', rate: 2.6, fixed: 20000 }
  ];

  var BUNJANG_CATEGORIES = [
    { label: '일반상점 (안전결제)', rate: 6 },
    { label: '프로상점 · 디지털/가전/차량', rate: 6 },
    { label: '프로상점 · 가방/신발/시계/주얼리/스포츠', rate: 8 },
    { label: '프로상점 · 의류/트레이딩카드/도서/기타', rate: 10 }
  ];

  var DOMESTIC_MARKETS = {
    coupang: {
      id: 'coupang',
      name: '쿠팡 마켓플레이스',
      shortName: '쿠팡',
      feeRate: 7.8,
      fixedFee: 0,
      feeVatSeparate: true,
      feeCap: 0,
      categories: COUPANG_CATEGORIES,
      hint: '카테고리별 4~10.9% · 수수료 VAT 별도. 월 매출(배송비 제외) 100만원 이상이면 월 55,000원(VAT 포함) 서비스 이용료가 별도로 붙습니다.'
    },
    rocket: {
      id: 'rocket',
      name: '쿠팡 로켓그로스',
      shortName: '로켓그로스',
      feeRate: 7.8,
      fixedFee: 0,
      feeVatSeparate: true,
      feeCap: 0,
      extraOtherCost: 1900,
      categories: COUPANG_CATEGORIES,
      hint: '판매수수료는 쿠팡 마켓플레이스와 동일(4~10.9%, VAT 별도)하고 입출고비·배송비가 따로 붙습니다. 소형 기준 약 1,900원(입출고 650원~ + 배송 1,250원~)부터 — “기타 비용”에 넣어 계산하세요.'
    },
    naver: {
      id: 'naver',
      name: '네이버 스마트스토어',
      shortName: '스마트스토어',
      feeRate: 4.98,
      fixedFee: 0,
      feeVatSeparate: false,
      feeCap: 0,
      categories: NAVER_CATEGORIES,
      hint: '네이버페이 주문관리 수수료(1.98~3.63%, VAT 포함) + 판매수수료(스마트스토어 3%, VAT 포함) 기준. 표에 넣은 값은 두 수수료를 합산한 VAT 포함 요율입니다.'
    },
    ohouse: {
      id: 'ohouse',
      name: '오늘의집',
      shortName: '오늘의집',
      feeRate: 17,
      fixedFee: 0,
      feeVatSeparate: false,
      feeCap: 0,
      categories: OHOUSE_CATEGORIES,
      hint: '2025-12-03부터 적용된 카테고리별 표준수수료율(9~23%) 기준. 입점계약서에서 별도 요율을 서면 합의한 경우 그 요율이 우선합니다.'
    },
    kream: {
      id: 'kream',
      name: '크림(KREAM)',
      shortName: '크림',
      feeRate: 6.0,
      fixedFee: 2500,
      feeVatSeparate: true,
      feeCap: 300000,
      categories: KREAM_CATEGORIES,
      hint: '2026-12-02 적용 등급 기준 Level 1: 기본 수수료 2,500원 + 6.0%(VAT 별도). 수수료(VAT 포함)는 최대 30만원까지 부과되며, 검수센터행 배송비는 판매자 부담입니다.'
    },
    bunjang: {
      id: 'bunjang',
      name: '번개장터',
      shortName: '번개장터',
      feeRate: 6,
      fixedFee: 0,
      feeVatSeparate: false,
      feeCap: 0,
      categories: BUNJANG_CATEGORIES,
      hint: '2025-09-17 이후 결제건부터 일반상점 안전결제 수수료 6%. 번개머니로 정산하면 상품금액의 2.5%를 추가 적립해 실효 부담이 낮아집니다. 프로상점은 카테고리별 6~10%(VAT 포함).'
    },
    custom: {
      id: 'custom',
      name: '직접 입력',
      shortName: '직접 입력',
      feeRate: 0,
      fixedFee: 0,
      feeVatSeparate: false,
      feeCap: 0,
      categories: [],
      hint: '수수료율·고정 수수료·부가세 별도 여부를 직접 입력하세요. 위탁판매 수수료, 자체 쇼핑몰 PG 수수료 등에도 쓸 수 있습니다.'
    }
  };

  var DOMESTIC_MARKET_ORDER = ['coupang', 'rocket', 'naver', 'ohouse', 'kream', 'bunjang', 'custom'];

  /* ------------------------------------------------------------------ *
   * 해외·디지털 플랫폼
   * ------------------------------------------------------------------ */

  var OVERSEAS_PLATFORMS = {
    gumroad: {
      id: 'gumroad',
      name: 'Gumroad (직접 링크 판매)',
      feeRate: 12.9,
      fixedFee: 0.8,
      hint: 'Gumroad 10% + $0.50, 여기에 카드 처리 수수료 2.9% + $0.30을 합친 값(12.9% + $0.80)입니다. 월 $20,000 초과 판매 시 Gumroad 몫이 5%로 내려갑니다.'
    },
    'gumroad-discover': {
      id: 'gumroad-discover',
      name: 'Gumroad (Discover 마켓 노출)',
      feeRate: 30,
      fixedFee: 0,
      hint: 'Gumroad.com 마켓(Discover)을 통해 새 고객이 구매하면 결제 처리까지 포함한 30% 정액 수수료가 적용됩니다.'
    },
    etsy: {
      id: 'etsy',
      name: 'Etsy (한국 계좌 · Payoneer)',
      feeRate: 13.0,
      fixedFee: 0.5,
      hint: '거래 수수료 6.5% + 한국 계좌 결제 처리 6.5% + 주문당 $0.30, 여기에 리스팅 $0.20을 합쳐 건당 $0.50으로 계산합니다. Offsite Ads(주문 금액의 12~15%)는 별도입니다.'
    },
    ebay: {
      id: 'ebay',
      name: 'eBay (한국 셀러 · 국제수수료 포함)',
      feeRate: 15.05,
      fixedFee: 0.4,
      hint: '대부분 카테고리 최종가치수수료 13.6% + 한국 등록 주소 국제수수료 1.45% + 주문당 $0.40($10 초과 주문 기준). $10 이하 주문은 건당 $0.30, 도서·영상 15.3% 등 카테고리 예외가 있습니다.'
    },
    'adobe-image': {
      id: 'adobe-image',
      name: 'Adobe Stock (사진·벡터·일러스트)',
      feeRate: 67,
      fixedFee: 0,
      hint: '고객이 지불한 라이선스 가격(넷 프라이스)의 33%가 로열티로 지급되므로, 플랫폼 몫은 67%입니다. “판매가”에는 고객 지불 가격(또는 라이선스 귀속 금액)을 넣으세요.'
    },
    'adobe-video': {
      id: 'adobe-video',
      name: 'Adobe Stock (영상)',
      feeRate: 65,
      fixedFee: 0,
      hint: '영상은 로열티 35% 지급 → 플랫폼 몫 65%입니다.'
    },
    custom: {
      id: 'custom',
      name: '직접 입력',
      feeRate: 0,
      fixedFee: 0,
      hint: '플랫폼 수수료율과 건당 고정 수수료를 직접 입력하세요.'
    }
  };

  var OVERSEAS_PLATFORM_ORDER = ['gumroad', 'gumroad-discover', 'etsy', 'ebay', 'adobe-image', 'adobe-video', 'custom'];

  var PAYONEER_NOTICE = 'Payoneer 원화 출금은 환전 포함 1.2~4%(공식 안내 범위)로, 계정의 실제 요율을 확인하세요. USD→KRW 잔액 전환(0.5%) 후 원화 출금($1.50)은 약 $214 초과 금액부터 유리합니다. 최근 12개월 수취 $6,000 미만이면 연회비 $29.95가 별도입니다.';

  /* ------------------------------------------------------------------ *
   * 유틸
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

  function roundWon(v) {
    return Math.round(v);
  }

  /* ------------------------------------------------------------------ *
   * 국내 마켓 마진 계산
   * ------------------------------------------------------------------ */

  function domesticCoreRaw(p) {
    var rate = nonNeg(p.feeRate) / 100;
    var m = p.feeVatSeparate ? 1.1 : 1; // 수수료에 부가세 10% 별도 가산 여부
    // 판매가가 0이면(아직 입력 전) 수수료를 부과하지 않는다.
    var feeExVat = p.salePrice > 0 ? p.salePrice * rate + p.fixedFee : 0;
    var feeTotal = feeExVat * m;
    var capped = false;

    if (p.feeCap > 0 && feeTotal > p.feeCap) {
      feeTotal = p.feeCap;
      feeExVat = feeTotal / 1.1;
      capped = true;
    }

    var grossRevenue = p.salePrice + p.buyerShipping;
    var outputVat;
    var inputVat;
    var vat;

    if (p.taxType === 'simplified') {
      var valueRate = nonNeg(p.simplifiedValueRate) / 100; // 예: 소매업 15%
      // 납부세액 = 공급대가 × 업종별 부가가치율 × 10% − 공제세액(매입액 × 0.5%)
      vat = Math.max(0, grossRevenue * valueRate * 0.10 - p.cost * 0.005);
      outputVat = grossRevenue * valueRate * 0.10;
      inputVat = p.cost * 0.005;
    } else {
      // 일반과세자: 납부세액 = 매출세액 − 매입세액
      // 수수료·광고비에 포함된 부가세는 적격 증빙 수취를 가정해 매입세액으로 반영
      outputVat = grossRevenue / 11;
      inputVat = p.cost / 11 + feeTotal / 11 + p.adCost / 11;
      vat = outputVat - inputVat;
    }

    var netProfit =
      grossRevenue - p.cost - p.sellerShipping - p.otherCost - p.adCost - feeTotal - vat;
    var investment = p.cost + p.sellerShipping + p.otherCost + p.adCost;
    var marginRate = p.salePrice > 0 ? (netProfit / p.salePrice) * 100 : 0;
    var roi = investment > 0 ? (netProfit / investment) * 100 : 0;

    return {
      salePrice: p.salePrice,
      grossRevenue: grossRevenue,
      feeBase: p.salePrice,
      feeExVat: feeExVat,
      feeVat: feeTotal - feeExVat,
      feeTotal: feeTotal,
      feeCapped: capped,
      outputVat: outputVat,
      inputVat: inputVat,
      vat: vat,
      cost: p.cost,
      sellerShipping: p.sellerShipping,
      otherCost: p.otherCost,
      adCost: p.adCost,
      totalCosts: p.cost + p.sellerShipping + p.otherCost + p.adCost + feeTotal + vat,
      netProfit: netProfit,
      investment: investment,
      marginRate: marginRate,
      roi: roi
    };
  }

  function normalizeDomesticInput(raw) {
    raw = raw || {};
    return {
      salePrice: nonNeg(raw.salePrice),
      cost: nonNeg(raw.cost),
      buyerShipping: nonNeg(raw.buyerShipping),
      sellerShipping: nonNeg(raw.sellerShipping),
      otherCost: nonNeg(raw.otherCost),
      adCost: nonNeg(raw.adCost),
      feeRate: nonNeg(raw.feeRate),
      fixedFee: nonNeg(raw.fixedFee),
      feeVatSeparate: !!raw.feeVatSeparate,
      feeCap: nonNeg(raw.feeCap),
      taxType: raw.taxType === 'simplified' ? 'simplified' : 'general',
      simplifiedValueRate: raw.simplifiedValueRate === undefined ? 15 : nonNeg(raw.simplifiedValueRate)
    };
  }

  /**
   * 손익분기 판매가: 순이익이 0 이상이 되는 가장 작은 정수 판매가(원).
   * 수수료 상한·간이과세 VAT 하한까지 그대로 반영하기 위해 이분 탐색을 쓴다.
   */
  function solveBreakEven(p) {
    var f0 = domesticCoreRaw(Object.assign({}, p, { salePrice: 0 })).netProfit;
    if (f0 >= 0) return 0;

    var lo = 0;
    var hi = Math.max(1000, p.salePrice, p.cost + p.sellerShipping + p.otherCost + p.adCost);
    var fhi = domesticCoreRaw(Object.assign({}, p, { salePrice: hi })).netProfit;
    var guard = 0;
    while (fhi < 0 && hi < 1e12 && guard < 40) {
      hi *= 2;
      fhi = domesticCoreRaw(Object.assign({}, p, { salePrice: hi })).netProfit;
      guard += 1;
    }
    if (fhi < 0) return null; // 수수료율이 100%를 넘는 등 구조적으로 흑자 불가

    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2;
      var fmid = domesticCoreRaw(Object.assign({}, p, { salePrice: mid })).netProfit;
      if (fmid >= 0) hi = mid;
      else lo = mid;
    }
    return Math.ceil(hi);
  }

  function calcDomestic(raw) {
    var p = normalizeDomesticInput(raw);
    var out = domesticCoreRaw(p);
    var bep = solveBreakEven(p);
    out.breakEvenPrice = bep;
    out.breakEvenAvailable = bep !== null;
    out.breakEvenGap = bep === null ? null : p.salePrice - bep;
    out.breakEvenGapPct = bep === null || p.salePrice <= 0 ? null : ((p.salePrice - bep) / p.salePrice) * 100;
    out.isProfit = out.netProfit >= 0;
    out.inputs = p;
    return out;
  }

  /**
   * 마켓 비교용: 마켓의 기본 프리셋(첫 번째 카테고리)으로 같은 입력값을 계산한다.
   */
  function buildMarketInput(rawInput, marketId) {
    var base = normalizeDomesticInput(rawInput);
    var m = DOMESTIC_MARKETS[marketId];
    if (!m) return base;
    var cat = (m.categories && m.categories.length) ? m.categories[0] : null;
    var copy = Object.assign({}, base);
    copy.feeRate = cat ? cat.rate : m.feeRate;
    copy.fixedFee = cat && cat.fixed !== undefined ? cat.fixed : m.fixedFee;
    copy.feeVatSeparate = !!m.feeVatSeparate;
    copy.feeCap = m.feeCap || 0;
    if (m.extraOtherCost) copy.otherCost = base.otherCost + m.extraOtherCost;
    return copy;
  }

  function compareDomesticMarkets(rawInput) {
    var ids = ['coupang', 'rocket', 'naver', 'ohouse', 'kream', 'bunjang'];
    return ids.map(function (id) {
      var m = DOMESTIC_MARKETS[id];
      var inp = buildMarketInput(rawInput, id);
      var res = calcDomestic(inp);
      return {
        id: id,
        name: m.name,
        shortName: m.shortName,
        feeRate: inp.feeRate,
        fixedFee: inp.fixedFee,
        feeVatSeparate: inp.feeVatSeparate,
        feeTotal: res.feeTotal,
        vat: res.vat,
        netProfit: res.netProfit,
        marginRate: res.marginRate,
        extraOtherCost: m.extraOtherCost || 0,
        feeCapped: res.feeCapped,
        isProfit: res.isProfit
      };
    });
  }

  /* ------------------------------------------------------------------ *
   * 해외·디지털 정산 계산
   * ------------------------------------------------------------------ */

  function calcOverseas(raw) {
    raw = raw || {};
    var salePrice = nonNeg(raw.salePrice);
    var costUSD = nonNeg(raw.costUSD);
    var otherUSD = nonNeg(raw.otherUSD);
    var feeRate = nonNeg(raw.feeRate);
    var fixedFee = nonNeg(raw.fixedFee);
    var fx = nonNeg(raw.fx);
    if (fx <= 0) fx = 0;
    var mode = raw.payoneerMode === 'twoStep' ? 'twoStep' : 'direct';
    var pRate = nonNeg(raw.payoneerRate);

    // 판매가가 0이면(아직 입력 전) 수수료를 부과하지 않는다.
    var platformFee = salePrice > 0 ? salePrice * (feeRate / 100) + fixedFee : 0;
    var afterPlatform = salePrice - platformFee;

    var payoneerFee = 0;
    var payoneerThreshold = null;
    if (afterPlatform > 0) {
      if (mode === 'twoStep') {
        payoneerFee = afterPlatform * 0.005 + 1.5; // USD→KRW 잔액 전환 0.5% + 원화 출금 $1.50
      } else {
        payoneerFee = afterPlatform * (pRate / 100);
      }
    }

    var netUSD = afterPlatform - payoneerFee;
    var grossKRW = salePrice * fx;
    var netKRW = netUSD * fx;
    var netRate = salePrice > 0 ? (netUSD / salePrice) * 100 : 0;
    var totalFeeRate = salePrice > 0 ? ((salePrice - netUSD) / salePrice) * 100 : 0;
    var profitUSD = netUSD - costUSD - otherUSD;
    var profitKRW = profitUSD * fx;

    // 한 번에 출금(1.2% 가정)과 2단계 출금(0.5% + $1.50)이 같아지는 금액
    if (pRate > 0.5) {
      payoneerThreshold = 1.5 / ((pRate - 0.5) / 100);
    }

    return {
      salePrice: salePrice,
      feeRate: feeRate,
      fixedFee: fixedFee,
      platformFee: platformFee,
      afterPlatform: afterPlatform,
      payoneerMode: mode,
      payoneerRate: pRate,
      payoneerFee: payoneerFee,
      netUSD: netUSD,
      netKRW: netKRW,
      grossKRW: grossKRW,
      fx: fx,
      netRate: netRate,
      totalFeeRate: totalFeeRate,
      costUSD: costUSD,
      otherUSD: otherUSD,
      profitUSD: profitUSD,
      profitKRW: profitKRW,
      payoneerThreshold: payoneerThreshold,
      isProfit: profitUSD >= 0
    };
  }

  function calcOverseasForPlatform(rawInput, platformId) {
    var pf = OVERSEAS_PLATFORMS[platformId];
    if (!pf) return calcOverseas(rawInput);
    return calcOverseas(
      Object.assign({}, rawInput, {
        feeRate: pf.feeRate,
        fixedFee: pf.fixedFee
      })
    );
  }

  return {
    DOMESTIC_MARKETS: DOMESTIC_MARKETS,
    DOMESTIC_MARKET_ORDER: DOMESTIC_MARKET_ORDER,
    OVERSEAS_PLATFORMS: OVERSEAS_PLATFORMS,
    OVERSEAS_PLATFORM_ORDER: OVERSEAS_PLATFORM_ORDER,
    PAYONEER_NOTICE: PAYONEER_NOTICE,
    calcDomestic: calcDomestic,
    compareDomesticMarkets: compareDomesticMarkets,
    buildMarketInput: buildMarketInput,
    calcOverseas: calcOverseas,
    calcOverseasForPlatform: calcOverseasForPlatform,
    roundWon: roundWon,
    num: num
  };
});
