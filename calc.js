'use strict';

// (A) Region-locked SE mortgage rules: SFS 2026:226 & Skatteverket.
const LAW_META = Object.freeze({
  region: 'SE',
  taxYear: '2025-2026',
  effectiveFrom: '2026-04-01',
  reviewDue: '2027-01-01',
  authority: 'SFS 2026:226 & Skatteverket',
  officialUrl: 'https://data.riksdagen.se/dokument/sfs-2026-226.html'
});

const SE_AMORT_RULES = Object.freeze({
  ltvMidPct: 50,
  ltvHighPct: 70,
  purchaseCap: 90, extensionCap: 80, historicCap: 85,
  dtiLimitX100: 450, // 4.50x gross annual income
  taxRateLowPct: 30,
  taxRateHighPct: 21,
  taxCapPerBorrowerOre: 10000000 // 100,000.00 SEK in öre
});

function parseIsoDateUtc(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ts = Date.UTC(y, mo - 1, d);
  const check = new Date(ts);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return ts;
}

function isLawReviewOverdue(meta = LAW_META, now = new Date()) {
  const dueTs = parseIsoDateUtc(meta && meta.reviewDue);
  if (dueTs === null) return false;
  const todayTs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return todayTs > dueTs;
}

function addUtcMonths(ymIso, monthsToAdd) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ymIso ?? '').trim());
  const baseYear = m ? Number(m[1]) : 2026;
  const baseMonth = m ? Number(m[2]) : 1;
  const totalMonths = (baseYear * 12 + (baseMonth - 1)) + Math.max(0, Math.trunc(monthsToAdd));
  const y = Math.floor(totalMonths / 12);
  const mo = (totalMonths % 12) + 1;
  return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}`;
}

function currentUtcYearMonth(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function parseSekToOre(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(10000000000, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/[\s\u00A0krSEK]/gi, '').trim();
  if (!cleaned) return 0;
  const commas = (cleaned.match(/,/g) || []).length;
  const dots = (cleaned.match(/\./g) || []).length;
  let normalized = cleaned;
  if (commas >= 2 && dots === 0) {
    // e.g. "3,500,000" -> thousands commas
    normalized = cleaned.replaceAll(',', '');
  } else if (dots >= 2 && commas === 0) {
    // e.g. "3.500.000" -> thousands dots
    normalized = cleaned.replaceAll('.', '');
  } else if (commas === 1 && dots === 0) {
    // "500,000" (thousands) vs "125,50" (decimal)
    normalized = /,\d{3}$/.test(cleaned) ? cleaned.replace(',', '') : cleaned.replace(',', '.');
  } else if (dots === 1 && commas === 0) {
    // "500.000" (thousands) vs "125.50" (decimal)
    normalized = /\.\d{3}$/.test(cleaned) ? cleaned.replace('.', '') : cleaned;
  } else {
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    if (lastComma > lastDot) {
      normalized = cleaned.replaceAll('.', '').replace(',', '.');
    } else if (lastDot > lastComma) {
      normalized = cleaned.replaceAll(',', '');
    }
  }
  const val = Number.parseFloat(normalized);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(10000000000, Math.round(val * 100));
}

function parseRateToBps(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(2500, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/[%\s]/g, '').replace(',', '.').trim();
  if (!cleaned) return 0;
  const val = Number.parseFloat(cleaned);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(2500, Math.round(val * 100));
}

function computeAnnualTaxRefundOre(annualInterestOre, borrowers) {
  const count = borrowers === 2 ? 2 : 1;
  const capOre = count * SE_AMORT_RULES.taxCapPerBorrowerOre;
  const withinCapOre = Math.min(annualInterestOre, capOre);
  const aboveCapOre = Math.max(0, annualInterestOre - capOre);
  const refundLow = Math.round((withinCapOre * SE_AMORT_RULES.taxRateLowPct) / 100);
  const refundHigh = Math.round((aboveCapOre * SE_AMORT_RULES.taxRateHighPct) / 100);
  return {
    capOre,
    withinCapOre,
    aboveCapOre,
    annualTaxRefundOre: refundLow + refundHigh
  };
}

function rateForState(loanOre, propertyOre, grossIncomeOre, nyproduktionExempt, historic) {
  if (loanOre <= 0 || propertyOre <= 0) {
    return { ltvRatePct: 0, dtiRatePct: 0, totalPct: 0, basePct: 0, rawLtvRatePct: 0, rawDtiRatePct: 0 };
  }
  // Exact integer cross-multiplication avoids floating-point boundary drift at 50.0% / 70.0% / 4.50x.
  const isOver70 = loanOre * 100 > propertyOre * SE_AMORT_RULES.ltvHighPct;
  const isOver50 = loanOre * 100 > propertyOre * SE_AMORT_RULES.ltvMidPct;
  const ltvRatePct = isOver70 ? 2 : (isOver50 ? 1 : 0);

  const isOverDti = grossIncomeOre > 0
    ? (loanOre * 10 > grossIncomeOre * 45)
    : true;
  const dtiRatePct = historic && isOverDti ? 1 : 0;
  const basePct = ltvRatePct + dtiRatePct;

  return {
    ltvRatePct: nyproduktionExempt ? 0 : ltvRatePct,
    dtiRatePct: nyproduktionExempt ? 0 : dtiRatePct,
    totalPct: nyproduktionExempt ? 0 : basePct,
    basePct,
    rawLtvRatePct: ltvRatePct,
    rawDtiRatePct: dtiRatePct
  };
}

function simulateMilestones({
  propertyOre,
  loanOre,
  grossIncomeOre,
  extraMonthlyOre,
  nyproduktionExempt,
  startMonth,
  historic
}) {
  if (loanOre <= 0 || propertyOre <= 0) {
    return {
      monthsTo70: 0,
      monthsTo50: 0,
      dateTo70: null,
      dateTo50: null,
      fiveYearLoanOre: loanOre,
      fiveYearLtvPct: propertyOre > 0 ? (loanOre / propertyOre) * 100 : 0,
      fiveYearCheckpointDate: addUtcMonths(startMonth, 60)
    };
  }
  const target70Ore = Math.floor((propertyOre * 70) / 100);
  const target50Ore = Math.floor((propertyOre * 50) / 100);
  let bal = loanOre;
  let monthsTo70 = bal <= target70Ore ? 0 : null;
  let monthsTo50 = bal <= target50Ore ? 0 : null;
  let fiveYearLoanOre = bal;

  // Simulate month by month (up to 600 months = 50 years) respecting FI step-down rules.
  for (let m = 1; m <= 600; m++) {
    const exemptNow = nyproduktionExempt && m <= 60;
    const rates = rateForState(bal, propertyOre, grossIncomeOre, exemptNow, historic);
    // Mandatory amortization is calculated on the original loan base (amorteringsgrundande skuld),
    // while rate steps down when LTV crosses 70% / 50%.
    const mandatoryMonthly = Math.round((loanOre * rates.totalPct) / 1200);
    const stepPay = Math.min(bal, mandatoryMonthly + extraMonthlyOre);
    bal -= stepPay;
    if (m === 60) fiveYearLoanOre = bal;
    if (monthsTo70 === null && bal <= target70Ore) monthsTo70 = m;
    if (monthsTo50 === null && bal <= target50Ore) monthsTo50 = m;
    if (bal <= 0 || (monthsTo70 !== null && monthsTo50 !== null && m >= 60)) {
      if (m < 60 && bal <= 0) fiveYearLoanOre = 0;
      if (m >= 60) break;
    }
  }

  return {
    monthsTo70,
    monthsTo50,
    dateTo70: monthsTo70 === null ? null : addUtcMonths(startMonth, monthsTo70),
    dateTo50: monthsTo50 === null ? null : addUtcMonths(startMonth, monthsTo50),
    fiveYearLoanOre,
    fiveYearLtvPct: propertyOre > 0 ? (fiveYearLoanOre / propertyOre) * 100 : 0,
    fiveYearCheckpointDate: addUtcMonths(startMonth, 60)
  };
}

function calculateAmortization(rawInput = {}) {
  const propertyOre = Math.max(0, Math.round(rawInput.propertyOre ?? 0));
  const loanOre = Math.max(0, Math.round(rawInput.loanOre ?? 0));
  const grossIncomeOre = Math.max(0, Math.round(rawInput.grossIncomeOre ?? 0));
  const interestRateBps = Math.max(0, Math.min(2500, Math.round(rawInput.interestRateBps ?? 0)));
  const borrowers = rawInput.borrowers === 2 ? 2 : 1;
  const nyproduktionExempt = Boolean(rawInput.nyproduktionExempt);
  const extraMonthlyOre = Math.max(0, Math.round(rawInput.extraMonthlyOre ?? 0));
  const startMonth = rawInput.startMonth ?? currentUtcYearMonth();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startMonth) || startMonth < '2018-03' || startMonth > '2100-12') {
    return { invalidMonth: true };
  }

  const ltvPct = propertyOre > 0 ? (loanOre / propertyOre) * 100 : 0;
  const downPaymentOre = Math.max(0, propertyOre - loanOre);
  const downPaymentPct = propertyOre > 0 ? (downPaymentOre / propertyOre) * 100 : 0;
  const dtiRatio = grossIncomeOre > 0 ? (loanOre / grossIncomeOre) : (loanOre > 0 ? Infinity : 0);

  const historic = startMonth < LAW_META.effectiveFrom.slice(0,7);
  const capPct = historic ? SE_AMORT_RULES.historicCap
    : rawInput.loanType === 'extension' ? SE_AMORT_RULES.extensionCap : SE_AMORT_RULES.purchaseCap;
  const isOverCap = propertyOre > 0 && loanOre * 100 > propertyOre * capPct;
  const isOver70 = propertyOre > 0 && (loanOre * 100 > propertyOre * SE_AMORT_RULES.ltvHighPct);
  const isOver50 = propertyOre > 0 && (loanOre * 100 > propertyOre * SE_AMORT_RULES.ltvMidPct);
  const isOverDti = historic && loanOre > 0 && (grossIncomeOre > 0 ? (loanOre * 10 > grossIncomeOre * 45) : true);

  const rates = rateForState(loanOre, propertyOre, grossIncomeOre, nyproduktionExempt, historic);

  const monthlyMandatoryAmortOre = Math.round((loanOre * rates.totalPct) / 1200);
  const extraMonthlyAmortOre = Math.min(extraMonthlyOre, loanOre - monthlyMandatoryAmortOre);
  const monthlyTotalAmortOre = monthlyMandatoryAmortOre + extraMonthlyAmortOre;
  let annualMandatoryAmortOre = 0;
  let annualExtraAmortOre = 0;
  let interestBasis = 0;
  let balance = loanOre;
  // A final partial instalment settles the debt. No later interest or payment accrues.
  for (let month = 0; month < 12 && balance > 0; month++) {
    interestBasis += balance;
    const step = rateForState(balance, propertyOre, grossIncomeOre, nyproduktionExempt, historic);
    const principal = Math.min(balance, Math.round(loanOre * step.totalPct / 1200));
    const extra = Math.min(balance - principal, extraMonthlyOre);
    annualMandatoryAmortOre += principal;
    annualExtraAmortOre += extra;
    balance -= principal + extra;
  }
  const annualTotalAmortOre = annualMandatoryAmortOre + annualExtraAmortOre;
  const annualInterestOre = Math.round(interestBasis * interestRateBps / 120000);
  const monthlyInterestOre = Math.round(loanOre * interestRateBps / 120000);

  const taxInfo = computeAnnualTaxRefundOre(annualInterestOre, borrowers);
  const monthlyTaxRefundOre = Math.round(computeAnnualTaxRefundOre(monthlyInterestOre * 12, borrowers).annualTaxRefundOre / 12);

  // Exact integer conservation: monthlyNetOre + monthlyTaxRefundOre === monthlyGrossOre
  const monthlyGrossOre = monthlyTotalAmortOre + monthlyInterestOre;
  const monthlyNetOre = monthlyGrossOre - monthlyTaxRefundOre;

  const annualGrossOre = annualTotalAmortOre + annualInterestOre;
  const annualNetOre = annualGrossOre - taxInfo.annualTaxRefundOre;

  const milestones = simulateMilestones({
    propertyOre,
    loanOre,
    grossIncomeOre,
    extraMonthlyOre,
    nyproduktionExempt,
    startMonth,
    historic
  });

  return {
    propertyOre,
    loanOre,
    grossIncomeOre,
    interestRateBps,
    borrowers,
    nyproduktionExempt,
    extraMonthlyOre,
    startMonth,
    downPaymentOre,
    downPaymentPct,
    ltvPct,
    dtiRatio,
    isOverCap, capPct, historic,
    isOver70,
    isOver50,
    isOverDti,
    ltvRatePct: rates.ltvRatePct,
    dtiRatePct: rates.dtiRatePct,
    totalAmortRatePct: rates.totalPct,
    baseAmortRatePct: rates.basePct,
    rawLtvRatePct: rates.rawLtvRatePct,
    rawDtiRatePct: rates.rawDtiRatePct,
    monthlyMandatoryAmortOre,
    annualMandatoryAmortOre,
    extraMonthlyAmortOre,
    annualExtraAmortOre,
    monthlyTotalAmortOre,
    annualTotalAmortOre,
    monthlyInterestOre,
    annualInterestOre,
    taxCapOre: taxInfo.capOre,
    interestWithinCapOre: taxInfo.withinCapOre,
    interestAboveCapOre: taxInfo.aboveCapOre,
    monthlyTaxRefundOre,
    annualTaxRefundOre: taxInfo.annualTaxRefundOre,
    monthlyGrossOre,
    monthlyNetOre,
    annualGrossOre,
    annualNetOre,
    milestones
  };
}

const SEAmortCalc = Object.freeze({
  LAW_META,
  SE_AMORT_RULES,
  parseIsoDateUtc,
  isLawReviewOverdue,
  addUtcMonths,
  currentUtcYearMonth,
  parseSekToOre,
  parseRateToBps,
  computeAnnualTaxRefundOre,
  calculateAmortization
});

if (typeof window !== 'undefined') {
  window.SEAmortCalc = SEAmortCalc;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    LAW_META,
    SE_AMORT_RULES,
    parseIsoDateUtc,
    isLawReviewOverdue,
    addUtcMonths,
    currentUtcYearMonth,
    parseSekToOre,
    parseRateToBps,
    computeAnnualTaxRefundOre,
    calculateAmortization
  };
}
