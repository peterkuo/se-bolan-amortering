'use strict';

(() => {
  const STORAGE_KEY = 'se-bolan-amortering.state.v1';
  const LANG_KEY = 'se-bolan-amortering.language';
  const SCHEMA_VERSION = 1;

  const PRESETS = {
    brf: {
      propertySek: 3500000,
      loanSek: 2800000,
      incomeSek: 600000,
      ratePct: 3.5,
      borrowers: 1,
      nyproduktionExempt: false,
      extraMonthlySek: 0
    },
    villa: {
      propertySek: 5000000,
      loanSek: 3250000,
      incomeSek: 900000,
      ratePct: 3.4,
      borrowers: 2,
      nyproduktionExempt: false,
      extraMonthlySek: 0
    },
    low: {
      propertySek: 4200000,
      loanSek: 1900000,
      incomeSek: 720000,
      ratePct: 3.2,
      borrowers: 2,
      nyproduktionExempt: false,
      extraMonthlySek: 1000
    }
  };

  const el = id => document.getElementById(id);
  const calc = window.SEAmortCalc;

  function defaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      activePreset: 'brf',
      propertySek: PRESETS.brf.propertySek,
      loanSek: PRESETS.brf.loanSek,
      incomeSek: PRESETS.brf.incomeSek,
      ratePct: PRESETS.brf.ratePct,
      borrowers: PRESETS.brf.borrowers,
      nyproduktionExempt: false,
      extraMonthlySek: 0,
      loanType: 'purchase',
      startMonth: calc.currentUtcYearMonth()
    };
  }

  function sanitizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    const clampInt = (v, max) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.min(max, Math.round(n)) : null;
    };
    const prop = clampInt(raw.propertySek, 100000000);
    const loan = clampInt(raw.loanSek, 100000000);
    const inc = clampInt(raw.incomeSek, 50000000);
    const extra = clampInt(raw.extraMonthlySek, 1000000);
    const rateNum = Number(raw.ratePct);
    return {
      schemaVersion: SCHEMA_VERSION,
      activePreset: typeof raw.activePreset === 'string' && PRESETS[raw.activePreset] ? raw.activePreset : '',
      propertySek: prop ?? base.propertySek,
      loanSek: loan ?? base.loanSek,
      incomeSek: inc ?? base.incomeSek,
      ratePct: Number.isFinite(rateNum) && rateNum >= 0 && rateNum <= 25 ? Math.round(rateNum * 100) / 100 : base.ratePct,
      borrowers: raw.borrowers === 2 ? 2 : 1,
      nyproduktionExempt: Boolean(raw.nyproduktionExempt),
      extraMonthlySek: extra ?? 0,
      loanType: raw.loanType === 'extension' ? 'extension' : 'purchase',
      drafts: raw.drafts && typeof raw.drafts === 'object' ? raw.drafts : {},
      startMonth: raw.startMonth ?? base.startMonth
    };
  }

  function parseHashParams() {
    const h = String(location.hash || '').replace(/^#/, '');
    if (!h) return null;
    const sp = new URLSearchParams(h);
    if (!sp.has('p') && !sp.has('l')) return null;
    return sanitizeState({
      propertySek: sp.get('p'),
      loanSek: sp.get('l'),
      incomeSek: sp.get('i'),
      ratePct: sp.get('r'),
      borrowers: Number(sp.get('b')) === 2 ? 2 : 1,
      nyproduktionExempt: sp.get('ny') === '1',
      extraMonthlySek: sp.get('e') || 0,
      loanType: sp.get('purpose'),
      startMonth: sp.get('m') ?? calc.currentUtcYearMonth()
    });
  }

  function encodeHash(st) {
    const sp = new URLSearchParams({
      p: String(st.propertySek),
      l: String(st.loanSek),
      i: String(st.incomeSek),
      r: String(st.ratePct),
      b: String(st.borrowers)
    });
    if (st.nyproduktionExempt) sp.set('ny', '1');
    if (st.extraMonthlySek > 0) sp.set('e', String(st.extraMonthlySek));
    sp.set('purpose', st.loanType);
    if (st.startMonth) sp.set('m', st.startMonth);
    return '#' + sp.toString();
  }

  function loadState() {
    const fromHash = parseHashParams();
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return sanitizeState(JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch {}
  }

  let state = loadState();
  let undoSnapshot = null;
  let toastTimer = 0;

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }

  function formatNumber(n, decimals = 0, lang = currentLang()) {
    const loc = lang === 'sv' ? 'sv-SE' : 'en-GB';
    try {
      return new Intl.NumberFormat(loc, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }).format(n);
    } catch {
      return decimals ? Number(n).toFixed(decimals) : String(Math.round(n));
    }
  }

  function formatSekFromOre(ore, lang = currentLang()) {
    const sek = Math.round(ore / 100);
    return `${formatNumber(sek, 0, lang)} kr`;
  }

  function formatInputInt(n, lang = currentLang()) {
    if (!n) return '0';
    return formatNumber(Math.round(n), 0, lang);
  }

  function formatRateInput(ratePct, lang = currentLang()) {
    const s = Number(ratePct).toFixed(2).replace(/\.?0+$/, '');
    return lang === 'sv' ? s.replace('.', ',') : s;
  }

  function showToast(message, options = {}) {
    if (!toast) return;
    clearTimeout(toastTimer);
    toastText.textContent = String(message ?? '');
    if (options.onUndo) {
      undoSnapshot = options.onUndo;
      toastUndo.hidden = false;
    } else {
      undoSnapshot = null;
      toastUndo.hidden = true;
    }
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
      undoSnapshot = null;
      toastUndo.hidden = true;
    }, options.onUndo ? 4500 : 1900);
  }

  toastUndo.onclick = () => {
    if (!undoSnapshot) return;
    const prev = undoSnapshot;
    undoSnapshot = null;
    toastUndo.hidden = true;
    state = sanitizeState(prev);
    saveState(state);
    syncInputsFromState();
    render();
    showToast(messages[currentLang()].restored);
  };

  function syncInputsFromState() {
    const lang = currentLang();
    el('propertyInput').value = formatInputInt(state.propertySek, lang);
    el('loanInput').value = formatInputInt(state.loanSek, lang);
    el('incomeInput').value = formatInputInt(state.incomeSek, lang);
    el('rateInput').value = formatRateInput(state.ratePct, lang);
    el('extraAmortInput').value = state.extraMonthlySek ? formatInputInt(state.extraMonthlySek, lang) : '';
    el('loanType').value = state.loanType;
    el('startMonthInput').value = state.startMonth;
    for (const id of ['propertyInput','loanInput','incomeInput','rateInput','extraAmortInput']) {
      if (Object.hasOwn(state.drafts || {}, id)) el(id).value = state.drafts[id];
    }
    el('nyproduktionCheck').checked = Boolean(state.nyproduktionExempt);
    el('borrower1Btn').classList.toggle('is-selected', state.borrowers === 1);
    el('borrower2Btn').classList.toggle('is-selected', state.borrowers === 2);
    el('borrower1Btn').setAttribute('aria-pressed', String(state.borrowers === 1));
    el('borrower2Btn').setAttribute('aria-pressed', String(state.borrowers === 2));
    el('presetBrfBtn').classList.toggle('is-active', state.activePreset === 'brf');
    el('presetVillaBtn').classList.toggle('is-active', state.activePreset === 'villa');
    el('presetLowBtn').classList.toggle('is-active', state.activePreset === 'low');
  }

  function render() {
    const lang = currentLang();
    const isSv = lang === 'sv';

    const res = calc.calculateAmortization({
      propertyOre: state.propertySek * 100,
      loanOre: state.loanSek * 100,
      grossIncomeOre: state.incomeSek * 100,
      interestRateBps: Math.round(state.ratePct * 100),
      borrowers: state.borrowers,
      nyproduktionExempt: state.nyproduktionExempt,
      extraMonthlyOre: state.extraMonthlySek * 100,
      loanType: state.loanType,
      startMonth: state.startMonth
    });

    // Review overdue yellow banner (R130/R196)
    const overdue = calc.isLawReviewOverdue(calc.LAW_META, new Date());
    el('lawReviewBanner').hidden = !overdue;

    const fields = ['propertyInput','loanInput','incomeInput','rateInput','extraAmortInput'];
    for (const id of fields) el(id).setAttribute('aria-invalid', String(Object.hasOwn(state.drafts || {}, id) || (id === 'propertyInput' && !state.propertySek)));
    el('startMonthInput').setAttribute('aria-invalid', String(!!res.invalidMonth));
    const invalid = Boolean(res.invalidMonth || !state.propertySek || Object.keys(state.drafts || {}).length);
    document.body.classList.toggle('missing-input', invalid);
    for (const id of ['printBtn','shareBtn','mobileShareBtn','tabResults','mobileToResultsBtn']) el(id).disabled = invalid;
    el('entryError').hidden = !invalid;
    if (invalid) {
      el('entryError').textContent = res.invalidMonth
        ? (isSv ? 'Välj lånemånad' : 'Select a loan month') + ' · 2018-03 – 2100-12'
        : (isSv ? 'Kontrollera markerade värden. Bostadsvärde måste vara positivt.' : 'Check highlighted fields. Property value must be positive.');
      return;
    }
    // Input hints
    const propHint = el('propertyHint');
    propHint.textContent = state.propertySek > 0
      ? (isSv
        ? `Kontantinsats: ${formatSekFromOre(res.downPaymentOre, lang)} (${formatNumber(res.downPaymentPct, 1, lang)}%)`
        : `Down payment: ${formatSekFromOre(res.downPaymentOre, lang)} (${formatNumber(res.downPaymentPct, 1, lang)}%)`)
      : '';

    const loanHint = el('loanHint');
    loanHint.className = 'field-hint tabular';
    el('capLabel').textContent = res.capPct + '%';
    el('capLabel').style.left = res.capPct + '%';
    document.querySelector('.tick-cap').style.left = res.capPct + '%';
    if (res.isOverCap) {
      loanHint.classList.add('is-danger');
      loanHint.textContent = isSv
        ? `Belåningsgrad ${formatNumber(res.ltvPct, 1, lang)}% överstiger bolånetak (${res.capPct}%)`
        : `LTV ${formatNumber(res.ltvPct, 1, lang)}% exceeds Sweden's ${res.capPct}% mortgage cap`;
    } else {
      loanHint.textContent = isSv
        ? `Belåningsgrad: ${formatNumber(res.ltvPct, 1, lang)}% · Krav: +${res.rawLtvRatePct}%`
        : `LTV: ${formatNumber(res.ltvPct, 1, lang)}% · Rule: +${res.rawLtvRatePct}%`;
    }

    const incHint = el('incomeHint');
    incHint.className = 'field-hint tabular';
    const dtiText = Number.isFinite(res.dtiRatio) ? `${formatNumber(res.dtiRatio, 2, lang)}×` : '∞';
    if (!res.historic) {
      incHint.textContent = (isSv ? 'Skuldkvot ' : 'DTI ') + dtiText + (isSv ? ' · Inget tillägg' : ' · No surcharge');
    } else if (res.isOverDti && res.loanOre > 0) {
      incHint.classList.add('is-warn');
      incHint.textContent = isSv
        ? `Skuldkvot ${dtiText} (> 4,5×) → +1% skärpt krav`
        : `DTI ${dtiText} (> 4.5×) → +1% extra amortization`;
    } else {
      incHint.textContent = isSv
        ? `Skuldkvot: ${dtiText} (gräns 4,5×)`
        : `DTI: ${dtiText} (threshold 4.5×)`;
    }

    const rateHint = el('rateHint');
    rateHint.textContent = isSv
      ? `30% avdrag upp till ${formatNumber(Math.round(res.taxCapOre / 100), 0, lang)} kr/år`
      : `30% relief up to ${formatNumber(Math.round(res.taxCapOre / 100), 0, lang)} SEK/yr`;

    // Hero & Strip
    const perYr = isSv ? '/ år' : '/ yr';
    el('heroAmortRate').textContent = `${res.totalAmortRatePct}% ${perYr}`;
    if (res.nyproduktionExempt) {
      el('heroRateFormula').textContent = isSv
        ? `Nyproduktion undantag (ordinarie ${res.baseAmortRatePct}%)`
        : `New-build exempt (standard ${res.baseAmortRatePct}%)`;
    } else {
      el('heroRateFormula').textContent = isSv
        ? `${res.ltvRatePct}% LTV + ${res.dtiRatePct}% skuldkvot · ${formatSekFromOre(res.monthlyMandatoryAmortOre, lang)}/mån`
        : `${res.ltvRatePct}% LTV + ${res.dtiRatePct}% DTI · ${formatSekFromOre(res.monthlyMandatoryAmortOre, lang)}/mo`;
    }

    el('heroNetMonthly').textContent = formatSekFromOre(res.monthlyNetOre, lang);
    el('heroGrossTax').textContent = isSv
      ? `Brutto ${formatSekFromOre(res.monthlyGrossOre, lang)} − ${formatSekFromOre(res.monthlyTaxRefundOre, lang)} skatt`
      : `Gross ${formatSekFromOre(res.monthlyGrossOre, lang)} − ${formatSekFromOre(res.monthlyTaxRefundOre, lang)} relief`;

    el('stripAmort').textContent = `${res.totalAmortRatePct}% · ${formatSekFromOre(res.monthlyTotalAmortOre, lang)}`;
    el('stripNet').textContent = formatSekFromOre(res.monthlyNetOre, lang);
    const stripBadge = el('stripBadge');
    stripBadge.textContent = `${formatNumber(res.ltvPct, 1, lang)}% · ${dtiText}`;
    stripBadge.className = 'status-pill tabular ' + (res.totalAmortRatePct >= 3 || res.isOverCap ? 'is-danger' : res.totalAmortRatePct === 2 ? 'is-warn' : 'is-ok');

    const capPill = el('capWarningPill');
    if (res.isOverCap) {
      capPill.hidden = false;
      capPill.textContent = isSv ? 'Över ' + res.capPct + '% bolånetak' : 'Above ' + res.capPct + '% cap';
    } else if (res.nyproduktionExempt) {
      capPill.hidden = false;
      capPill.textContent = isSv ? 'Nyproduktion 5 år' : 'New build 5-yr exempt';
    } else {
      capPill.hidden = true;
    }

    // Threshold meters
    const ltvWidth = Math.min(100, Math.max(0, res.ltvPct));
    const ltvFill = el('ltvFill');
    ltvFill.style.width = `${ltvWidth.toFixed(1)}%`;
    ltvFill.className = 'meter-fill ' + (res.isOverCap ? 'is-danger' : res.isOver70 ? 'is-warn' : '');
    el('ltvReading').textContent = `${formatNumber(res.ltvPct, 1, lang)}% · +${res.ltvRatePct}%`;

    const dtiWidth = Number.isFinite(res.dtiRatio) ? Math.min(100, Math.max(0, (res.dtiRatio / 6) * 100)) : 100;
    const dtiFill = el('dtiFill');
    dtiFill.style.width = `${dtiWidth.toFixed(1)}%`;
    dtiFill.className = 'meter-fill ' + (res.isOverDti && res.loanOre > 0 ? 'is-warn' : '');
    el('dtiReading').textContent = `${dtiText} · +${res.dtiRatePct}%`;

    // Breakdown table
    el('mMandatory').textContent = formatSekFromOre(res.monthlyMandatoryAmortOre, lang);
    el('aMandatory').textContent = formatSekFromOre(res.annualMandatoryAmortOre, lang);
    el('extraRow').hidden = res.extraMonthlyAmortOre <= 0;
    el('mExtra').textContent = formatSekFromOre(res.extraMonthlyAmortOre, lang);
    el('aExtra').textContent = formatSekFromOre(res.annualExtraAmortOre, lang);
    el('mInterest').textContent = formatSekFromOre(res.monthlyInterestOre, lang);
    el('aInterest').textContent = formatSekFromOre(res.annualInterestOre, lang);
    el('mTax').textContent = `−${formatSekFromOre(res.monthlyTaxRefundOre, lang)}`;
    el('aTax').textContent = `−${formatSekFromOre(res.annualTaxRefundOre, lang)}`;
    el('mNet').textContent = formatSekFromOre(res.monthlyNetOre, lang);
    el('aNet').textContent = formatSekFromOre(res.annualNetOre, lang);

    // Milestones
    const fmtMilestone = (months, dateStr) => {
      if (months === 0) return isSv ? 'Redan uppnådd' : 'Already reached';
      if (months === null) return isSv ? '> 50 år' : '> 50 yrs';
      const yrs = Math.floor(months / 12);
      const rem = months % 12;
      const dur = isSv
        ? (yrs ? `${yrs} år ${rem} mån` : `${rem} mån`)
        : (yrs ? `${yrs}y ${rem}m` : `${rem}m`);
      return `${dur} (${dateStr})`;
    };
    el('ms70Val').textContent = fmtMilestone(res.milestones.monthsTo70, res.milestones.dateTo70);
    el('ms50Val').textContent = fmtMilestone(res.milestones.monthsTo50, res.milestones.dateTo50);
    el('ms5yrVal').textContent = `${formatSekFromOre(res.milestones.fiveYearLoanOre, lang)} (${formatNumber(res.milestones.fiveYearLtvPct, 1, lang)}%)`;

    // Print meta
    el('printMeta').textContent = isSv
      ? `Bostad: ${formatSekFromOre(res.propertyOre, lang)} · Bolån: ${formatSekFromOre(res.loanOre, lang)} · Inkomst: ${formatSekFromOre(res.grossIncomeOre, lang)}/år · Ränta: ${formatRateInput(state.ratePct, lang)}%`
      : `Property: ${formatSekFromOre(res.propertyOre, lang)} · Loan: ${formatSekFromOre(res.loanOre, lang)} · Income: ${formatSekFromOre(res.grossIncomeOre, lang)}/yr · Rate: ${formatRateInput(state.ratePct, lang)}%`;
  }

  function translate() {
    const code = currentLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      el(id).setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key] !== undefined) node.textContent = t[key];
    }
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'se-bolan-amortering', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    syncInputsFromState();
    render();
  }

  function switchTab(tabName) {
    const isInputs = tabName === 'inputs';
    el('tabInputs').setAttribute('aria-selected', String(isInputs));
    el('tabResults').setAttribute('aria-selected', String(!isInputs));
    el('panelInputs').classList.toggle('is-active', isInputs);
    el('panelResults').classList.toggle('is-active', !isInputs);
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    const prev = { ...state };
    state = {
      ...state,
      activePreset: key,
      drafts: {},
      propertySek: p.propertySek,
      loanSek: p.loanSek,
      incomeSek: p.incomeSek,
      ratePct: p.ratePct,
      borrowers: p.borrowers,
      nyproduktionExempt: p.nyproduktionExempt,
      extraMonthlySek: p.extraMonthlySek
    };
    saveState(state);
    syncInputsFromState();
    render();
    showToast(messages[currentLang()].presetApplied, {onUndo: prev});
  }

  function bindInputs() {
    const onMoneyInput = (inputId, fieldKey) => {
      el(inputId).oninput = e => {
        const raw = e.target.value.trim();
        const limit = fieldKey === 'extraMonthlySek' ? 1000000 : fieldKey === 'incomeSek' ? 50000000 : 100000000;
        const valid = (inputId === 'extraAmortInput' && !raw) ||
          (/^(?:\d+|\d{1,3}(?:[ ,\u00a0\u202f.]\d{3})+)$/.test(raw) && Number(raw.replace(/\D/g, '')) <= limit);
        state.drafts = { ...state.drafts };
        if (!valid) {
          state.drafts[inputId] = raw;
          saveState(state);
          render();
          return;
        }
        delete state.drafts[inputId];
        const ore = calc.parseSekToOre(raw);
        state[fieldKey] = Math.round(ore / 100);
        state.activePreset = '';
        saveState(state);
        render();
      };
      el(inputId).onblur = () => syncInputsFromState();
    };

    onMoneyInput('propertyInput', 'propertySek');
    onMoneyInput('loanInput', 'loanSek');
    onMoneyInput('incomeInput', 'incomeSek');
    onMoneyInput('extraAmortInput', 'extraMonthlySek');

    el('rateInput').oninput = e => {
      state.drafts = { ...state.drafts };
      const raw = e.target.value.trim();
      if (!/^\d+(?:[.,]\d{1,2})?$/.test(raw) || Number(raw.replace(',', '.')) > 25) {
        state.drafts.rateInput = raw;
        saveState(state);
        render();
        return;
      }
      delete state.drafts.rateInput;
      const bps = calc.parseRateToBps(raw);
      state.ratePct = bps / 100;
      state.activePreset = '';
      saveState(state);
      render();
    };
    el('rateInput').onblur = () => syncInputsFromState();

    el('loanType').onchange = e => {
      state.loanType = e.target.value;
      saveState(state);
      render();
    };
    el('startMonthInput').oninput = e => {
      state.startMonth = e.target.value;
      saveState(state);
      render();
    };

    el('nyproduktionCheck').onchange = e => {
      state.nyproduktionExempt = e.target.checked;
      state.activePreset = '';
      saveState(state);
      render();
    };

    el('borrower1Btn').onclick = () => {
      state.borrowers = 1;
      state.activePreset = '';
      saveState(state);
      syncInputsFromState();
      render();
    };
    el('borrower2Btn').onclick = () => {
      state.borrowers = 2;
      state.activePreset = '';
      saveState(state);
      syncInputsFromState();
      render();
    };

    el('presetBrfBtn').onclick = () => applyPreset('brf');
    el('presetVillaBtn').onclick = () => applyPreset('villa');
    el('presetLowBtn').onclick = () => applyPreset('low');

    el('resetBtn').onclick = () => {
      const prev = { ...state };
      state = defaultState();
      saveState(state);
      syncInputsFromState();
      render();
      showToast(messages[currentLang()].resetDone, { onUndo: prev });
    };

    el('tabInputs').onclick = () => switchTab('inputs');
    el('tabResults').onclick = () => switchTab('results');
    el('mobileToResultsBtn').onclick = () => switchTab('results');
    el('printBtn').onclick = () => window.print();
  }

  async function shareScenario() {
    const lang = currentLang();
    const t = messages[lang];
    const res = calc.calculateAmortization({
      propertyOre: state.propertySek * 100,
      loanOre: state.loanSek * 100,
      grossIncomeOre: state.incomeSek * 100,
      interestRateBps: Math.round(state.ratePct * 100),
      borrowers: state.borrowers,
      nyproduktionExempt: state.nyproduktionExempt,
      extraMonthlyOre: state.extraMonthlySek * 100,
      loanType: state.loanType,
      startMonth: state.startMonth
    });
    const hash = encodeHash(state);
    const url = /^https?:$/.test(location.protocol)
      ? location.origin + location.pathname + hash
      : '';
    const line = lang === 'sv'
      ? `SE Amorteringskrav: ${res.totalAmortRatePct}% (${formatSekFromOre(res.monthlyMandatoryAmortOre, lang)}/mån) · Netto ${formatSekFromOre(res.monthlyNetOre, lang)}/mån · LTV ${formatNumber(res.ltvPct, 1, lang)}%`
      : `SE Amorteringskrav: ${res.totalAmortRatePct}% (${formatSekFromOre(res.monthlyMandatoryAmortOre, lang)}/mo) · Net ${formatSekFromOre(res.monthlyNetOre, lang)}/mo · LTV ${formatNumber(res.ltvPct, 1, lang)}%`;
    const context = state.startMonth + ' · ' + el('loanType').selectedOptions[0].textContent + ' · ' + res.capPct + '% · ';
    const summary = context + (url ? `${line} — ${url}` : line);

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title: t.appTitle, text: context + line, url } : { title: t.appTitle, text: context + line });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };

  window.addEventListener('languagechange', () => {
    if (!choice) translate();
  });

  el('help').onclick = () => dialog.showModal();
  el('shareBtn').onclick = shareScenario;
  el('mobileShareBtn').onclick = shareScenario;

  el('fatalRecoverBtn').onclick = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    state = defaultState();
    el('fatalBanner').hidden = true;
    syncInputsFromState();
    render();
  };

  window.addEventListener('error', () => {
    el('fatalBanner').hidden = false;
  });

  bindInputs();
  translate();
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
