/* CekTautan — Logika UI, Navigasi Tab, Kuis, Checklist, Riwayat & PWA */
(function () {
  'use strict';

  const Analyzer = window.CekTautanAnalyzer;
  const QuizBank = window.CekTautanQuizData || [];

  const STORAGE_KEYS = {
    HISTORY: 'cektautan_history_v1',
    QUIZ_HIGHSCORE: 'cektautan_quiz_highscore_v1',
    CHECKLIST: 'cektautan_checklist_v1'
  };

  const MAX_HISTORY_ITEMS = 30;
  const GAUGE_CIRCUMFERENCE = 2 * Math.PI * 66; // r = 66 => ~414.69

  /* ==================== UTILITAS DOM & PENYIMPANAN ==================== */
  function $(id) {
    return document.getElementById(id);
  }

  function safeReadStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Abaikan jika storage penuh / mode privat ketat
    }
  }

  function showToast(message) {
    const region = $('toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    region.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, 2800);
  }

  function formatDateId(isoString) {
    try {
      const d = new Date(isoString);
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(d);
    } catch (e) {
      return isoString;
    }
  }

  /* ==================== NAVIGASI 4 TAB ==================== */
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  const tabPanels = {
    analyze: $('panel-analyze'),
    quiz: $('panel-quiz'),
    guide: $('panel-guide'),
    history: $('panel-history')
  };

  function switchTab(targetName) {
    tabButtons.forEach((btn) => {
      const isMatch = btn.dataset.tab === targetName;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    Object.entries(tabPanels).forEach(([name, panel]) => {
      if (!panel) return;
      const isMatch = name === targetName;
      panel.hidden = !isMatch;
      panel.classList.toggle('is-active', isMatch);
    });
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });

    btn.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const nextIdx = (idx + delta + tabButtons.length) % tabButtons.length;
      tabButtons[nextIdx].focus();
      switchTab(tabButtons[nextIdx].dataset.tab);
    });
  });

  /* ==================== TAB 1: ANALISIS URL ==================== */
  const urlInput = $('url-input');
  const analyzerForm = $('analyzer-form');
  const btnPaste = $('btn-paste');
  const btnToggleExamples = $('btn-toggle-examples');
  const btnClear = $('btn-clear');
  const presetDrawer = $('preset-drawer');
  const presetButtonsWrap = $('preset-buttons');
  const inputError = $('input-error');
  const extractedBanner = $('extracted-banner');
  const extractedText = $('extracted-text');
  const extractedChips = $('extracted-url-chips');
  const resultsWrap = $('analysis-results');

  let currentExtractedUrls = [];
  let currentSelectedIndex = 0;

  function renderPresetButtons() {
    if (!presetButtonsWrap || !Analyzer) return;
    presetButtonsWrap.textContent = '';
    Analyzer.PRESET_EXAMPLES.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-chip';

      const dot = document.createElement('span');
      dot.className = `chip-dot ${preset.id}`;
      dot.setAttribute('aria-hidden', 'true');

      const txt = document.createElement('span');
      txt.textContent = preset.label;

      btn.appendChild(dot);
      btn.appendChild(txt);

      btn.addEventListener('click', () => {
        urlInput.value = preset.text;
        presetDrawer.hidden = true;
        btnToggleExamples.setAttribute('aria-expanded', 'false');
        runAnalysisFromInput({ saveToHistory: true });
      });

      presetButtonsWrap.appendChild(btn);
    });
  }

  function clearError() {
    inputError.hidden = true;
    inputError.textContent = '';
  }

  function showError(msg) {
    inputError.textContent = msg;
    inputError.hidden = false;
  }

  function renderAnatomyStrip(anatomy) {
    const strip = $('anatomy-strip');
    strip.textContent = '';

    function appendToken(text, className) {
      if (!text) return;
      const span = document.createElement('span');
      span.className = className;
      span.textContent = text;
      strip.appendChild(span);
    }

    if (anatomy.isDangerousScheme) {
      appendToken(`${anatomy.protocol}:`, 'tok-userinfo');
      appendToken(anatomy.path, 'tok-path');
      return;
    }

    if (!anatomy.protocolOmitted) {
      appendToken(`${anatomy.protocol}://`, 'tok-proto');
    }

    if (anatomy.hasAtSymbol && anatomy.userInfo) {
      appendToken(`${anatomy.userInfo}@`, 'tok-userinfo');
    }

    if (anatomy.subdomain) {
      appendToken(`${anatomy.subdomain}.`, 'tok-sub');
    }

    appendToken(anatomy.mainDomain, 'tok-domain');

    if (anatomy.port) {
      appendToken(`:${anatomy.port}`, 'tok-userinfo');
    }

    if (anatomy.path && anatomy.path !== '/') {
      appendToken(anatomy.path, 'tok-path');
    } else if (anatomy.path === '/') {
      appendToken('/', 'tok-path');
    }

    if (anatomy.query) {
      appendToken(anatomy.query, 'tok-query');
    }

    if (anatomy.hash) {
      appendToken(anatomy.hash, 'tok-proto');
    }
  }

  function renderFlagsList(listEl, items, type) {
    listEl.textContent = '';
    if (!items || items.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'flag-item is-empty';
      emptyLi.textContent =
        type === 'red'
          ? 'Tidak ditemukan tanda bahaya (Red Flag) dari pemeriksaan pola.'
          : 'Tidak ada indikator keamanan wajar yang terpenuhi.';
      listEl.appendChild(emptyLi);
      return;
    }

    items.forEach((item) => {
      const li = document.createElement('li');
      li.className = `flag-item ${type === 'red' ? 'is-red' : 'is-green'}`;

      const top = document.createElement('div');
      top.className = 'flag-top';

      const nameEl = document.createElement('span');
      nameEl.className = 'flag-name';
      nameEl.textContent = item.title;

      const weightEl = document.createElement('span');
      weightEl.className = `flag-weight ${type === 'green' ? 'safe' : ''}`;
      weightEl.textContent = type === 'red' ? `+${item.weight}` : 'Wajar';

      top.appendChild(nameEl);
      top.appendChild(weightEl);

      const descEl = document.createElement('p');
      descEl.className = 'flag-desc';
      descEl.textContent = item.detail;

      li.appendChild(top);
      li.appendChild(descEl);
      listEl.appendChild(li);
    });
  }

  function renderAnalysisResult(result) {
    if (!result || !result.valid) {
      resultsWrap.hidden = true;
      showError(result ? result.error : 'Tautan tidak dapat dianalisis.');
      return;
    }

    clearError();
    resultsWrap.hidden = false;

    // a. Meteran Skor Risiko
    const scoreCard = $('score-card');
    scoreCard.className = `card score-card level-${result.level}`;

    const gaugeProgress = $('gauge-progress');
    const offset = GAUGE_CIRCUMFERENCE * (1 - result.score / 100);
    const strokeColors = {
      safe: '#10b981',
      warning: '#f59e0b',
      danger: '#f43f5e'
    };
    gaugeProgress.style.strokeDasharray = String(GAUGE_CIRCUMFERENCE);
    gaugeProgress.style.strokeDashoffset = String(offset);
    gaugeProgress.style.stroke = strokeColors[result.level] || '#22d3ee';

    const scoreNumber = $('score-number');
    scoreNumber.textContent = String(result.score);
    scoreNumber.className = `score-number text-${result.level === 'warning' ? 'warn' : result.level}`;

    const riskBadge = $('risk-badge');
    riskBadge.textContent = result.label;
    riskBadge.className = `risk-badge ${result.level}`;

    $('risk-summary').textContent = result.summary;
    $('analyzed-url-preview').textContent = result.rawInput;

    // b. Pembedahan Anatomi URL
    const a = result.anatomy;
    renderAnatomyStrip(a);

    const userInfoAlert = $('anatomy-userinfo-alert');
    if (a.hasAtSymbol && a.userInfo) {
      $('anatomy-userinfo-value').textContent = `${a.userInfo}@`;
      userInfoAlert.hidden = false;
    } else {
      userInfoAlert.hidden = true;
    }

    $('part-protocol').textContent = a.protocolOmitted
      ? 'Tidak tertulis (diasumsikan HTTPS)'
      : `${a.protocol}${a.isDangerousScheme ? ':' : '://'}`;

    $('part-subdomain').textContent = a.subdomain || '(Tidak ada)';
    $('part-domain').textContent = a.port ? `${a.mainDomain}:${a.port}` : a.mainDomain;
    $('part-tld').textContent = a.tld || '(Tidak ada)';
    $('part-path').textContent = a.path || '/';

    const queryWrap = $('part-query');
    queryWrap.textContent = '';
    if (a.queryParams && a.queryParams.length > 0) {
      const list = document.createElement('div');
      list.className = 'query-param-list';
      a.queryParams.forEach((qp) => {
        const row = document.createElement('div');
        row.className = 'query-param-row';
        const k = document.createElement('span');
        k.className = 'qp-key';
        k.textContent = `${qp.key}=`;
        const v = document.createElement('span');
        v.className = 'qp-val';
        v.textContent = qp.value || '(kosong)';
        row.appendChild(k);
        row.appendChild(v);
        list.appendChild(row);
      });
      queryWrap.appendChild(list);
    } else if (a.query) {
      queryWrap.textContent = a.query;
    } else {
      queryWrap.textContent = '(Tidak ada parameter query)';
    }

    // c. Daftar Temuan
    $('red-flags-count').textContent = String(result.redFlags.length);
    $('green-flags-count').textContent = String(result.greenFlags.length);
    renderFlagsList($('red-flags-list'), result.redFlags, 'red');
    renderFlagsList($('green-flags-list'), result.greenFlags, 'green');

    // e & f. Saran Tindakan & VirusTotal
    const adviceCard = $('advice-card');
    adviceCard.className = `card advice-card level-${result.level}`;
    $('advice-title').textContent = result.advice.title;

    const stepsList = $('advice-steps');
    stepsList.textContent = '';
    result.advice.steps.forEach((step) => {
      const li = document.createElement('li');
      li.textContent = step;
      stepsList.appendChild(li);
    });

    $('btn-virustotal').href = result.virusTotalUrl;
    $('analysis-disclaimer').textContent = result.disclaimer;
  }

  function renderExtractedBanner(urls, selectedIdx, extractedFromMessage) {
    if (!extractedFromMessage && urls.length <= 1) {
      extractedBanner.hidden = true;
      extractedChips.textContent = '';
      return;
    }

    extractedBanner.hidden = false;
    extractedText.textContent =
      urls.length > 1
        ? `Ditemukan ${urls.length} tautan di dalam teks pesan. Pilih yang ingin dibedah:`
        : 'Tautan berhasil diekstrak otomatis dari teks pesan:';

    extractedChips.textContent = '';
    urls.forEach((u, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `url-switch-chip url-mono ${idx === selectedIdx ? 'is-selected' : ''}`;
      chip.textContent = Analyzer.defangUrl(u);
      chip.addEventListener('click', () => {
        currentSelectedIndex = idx;
        renderExtractedBanner(currentExtractedUrls, idx, true);
        const res = Analyzer.analyzeUrl(u);
        renderAnalysisResult(res);
        if (res.valid) saveHistoryEntry(res);
      });
      extractedChips.appendChild(chip);
    });
  }

  function runAnalysisFromInput(options = { saveToHistory: true }) {
    const raw = urlInput.value.trim();
    if (!raw) {
      resultsWrap.hidden = true;
      extractedBanner.hidden = true;
      showError('Silakan tempel tautan atau isi pesan WhatsApp/SMS terlebih dahulu.');
      return;
    }

    const extracted = Analyzer.extractUrlsFromText(raw);
    currentExtractedUrls = extracted.urls;
    currentSelectedIndex = 0;

    if (currentExtractedUrls.length === 0) {
      resultsWrap.hidden = true;
      extractedBanner.hidden = true;
      showError('Tidak ditemukan tautan yang dapat dikenali dari teks tersebut.');
      return;
    }

    renderExtractedBanner(currentExtractedUrls, 0, extracted.extractedFromMessage);
    const targetUrl = currentExtractedUrls[0];
    const result = Analyzer.analyzeUrl(targetUrl);
    renderAnalysisResult(result);

    if (result.valid && options.saveToHistory) {
      saveHistoryEntry(result);
    }
  }

  analyzerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    runAnalysisFromInput({ saveToHistory: true });
  });

  urlInput.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runAnalysisFromInput({ saveToHistory: true });
    }
  });

  btnPaste.addEventListener('click', async () => {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      urlInput.focus();
      showToast('Browser memblokir akses clipboard otomatis. Tekan Ctrl+V atau tempel manual di kotak input.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        showToast('Clipboard kosong.');
        return;
      }
      urlInput.value = text;
      runAnalysisFromInput({ saveToHistory: true });
    } catch (e) {
      urlInput.focus();
      showToast('Izin tempel clipboard ditolak. Silakan tempel manual (Ctrl+V / tahan lama).');
    }
  });

  btnToggleExamples.addEventListener('click', () => {
    const willOpen = presetDrawer.hidden;
    presetDrawer.hidden = !willOpen;
    btnToggleExamples.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  });

  btnClear.addEventListener('click', () => {
    urlInput.value = '';
    clearError();
    extractedBanner.hidden = true;
    resultsWrap.hidden = true;
    urlInput.focus();
  });

  /* ==================== TAB 2: LATIHAN OTAK (KUIS) ==================== */
  const quizState = {
    deck: [],
    index: 0,
    score: 0,
    correctCount: 0,
    answeredCount: 0,
    streak: 0,
    bestStreak: 0,
    highScore: Number(safeReadStorage(STORAGE_KEYS.QUIZ_HIGHSCORE, 0)) || 0,
    answeredCurrent: false
  };

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function updateQuizStatsUI() {
    const total = quizState.deck.length || 1;
    const displayIndex = Math.min(quizState.index + 1, total);
    $('quiz-progress').textContent = `${displayIndex} / ${total}`;
    $('quiz-score').textContent = String(quizState.score);
    const acc = quizState.answeredCount > 0
      ? Math.round((quizState.correctCount / quizState.answeredCount) * 100)
      : 0;
    $('quiz-accuracy').textContent = `${acc}%`;
    $('quiz-streak').textContent = String(quizState.streak);
    $('quiz-highscore').textContent = String(quizState.highScore);
  }

  function renderCurrentQuestion() {
    const stage = $('quiz-stage');
    const summary = $('quiz-summary');

    if (quizState.index >= quizState.deck.length) {
      stage.hidden = true;
      summary.hidden = false;
      renderQuizSummary();
      return;
    }

    stage.hidden = false;
    summary.hidden = true;
    quizState.answeredCurrent = false;

    const q = quizState.deck[quizState.index];
    const chBadge = $('quiz-channel-badge');
    chBadge.textContent = q.channel;
    chBadge.className = 'channel-badge';
    if (q.channel === 'WhatsApp') chBadge.classList.add('ch-wa');
    else if (q.channel === 'SMS') chBadge.classList.add('ch-sms');
    else chBadge.classList.add('ch-email');

    $('quiz-sender').textContent = `Dari: ${q.sender}`;
    $('quiz-subject').textContent = q.subject;
    $('quiz-message').textContent = q.message;
    $('quiz-url').textContent = q.url;

    const btnSafe = $('btn-choice-safe');
    const btnPhish = $('btn-choice-phishing');
    btnSafe.disabled = false;
    btnPhish.disabled = false;
    btnSafe.classList.remove('is-picked-correct', 'is-picked-wrong');
    btnPhish.classList.remove('is-picked-correct', 'is-picked-wrong');

    $('quiz-feedback').hidden = true;
    updateQuizStatsUI();
  }

  function handleQuizAnswer(choice) {
    if (quizState.answeredCurrent) return;
    const q = quizState.deck[quizState.index];
    if (!q) return;

    quizState.answeredCurrent = true;
    quizState.answeredCount += 1;

    const isCorrect = choice === q.answer;
    if (isCorrect) {
      quizState.correctCount += 1;
      quizState.streak += 1;
      quizState.bestStreak = Math.max(quizState.bestStreak, quizState.streak);
      const streakBonus = Math.min((quizState.streak - 1) * 5, 25);
      quizState.score += 100 + streakBonus;
    } else {
      quizState.streak = 0;
    }

    if (quizState.score > quizState.highScore) {
      quizState.highScore = quizState.score;
      safeWriteStorage(STORAGE_KEYS.QUIZ_HIGHSCORE, quizState.highScore);
    }

    const btnSafe = $('btn-choice-safe');
    const btnPhish = $('btn-choice-phishing');
    btnSafe.disabled = true;
    btnPhish.disabled = true;

    const pickedBtn = choice === 'safe' ? btnSafe : btnPhish;
    pickedBtn.classList.add(isCorrect ? 'is-picked-correct' : 'is-picked-wrong');

    const feedbackBox = $('quiz-feedback');
    feedbackBox.hidden = false;
    feedbackBox.className = `quiz-feedback ${isCorrect ? 'is-correct' : 'is-wrong'}`;

    const verdictEl = $('feedback-verdict');
    verdictEl.textContent = isCorrect
      ? `Benar! Ini memang tautan ${q.answer === 'safe' ? 'AMAN' : 'PHISHING'}.`
      : `Kurang Tepat — Tautan ini sebenarnya ${q.answer === 'safe' ? 'AMAN' : 'PHISHING'}.`;
    verdictEl.className = `feedback-verdict ${isCorrect ? 'text-safe' : 'text-danger'}`;

    $('feedback-technique').textContent = q.technique;
    $('feedback-highlight').textContent = q.highlightPart;
    $('feedback-explanation').textContent = q.explanation;

    $('btn-quiz-next').textContent =
      quizState.index + 1 >= quizState.deck.length ? 'Lihat Hasil Akhir' : 'Soal Berikutnya';

    updateQuizStatsUI();
  }

  function renderQuizSummary() {
    const total = quizState.deck.length || 1;
    const acc = Math.round((quizState.correctCount / total) * 100);

    let rank = 'Pemula Waspada';
    let desc = 'Terus berlatih membaca domain utama dan ekstensi file agar makin jeli.';
    if (acc >= 90) {
      rank = 'Detektif Siber Elit';
      desc = 'Insting keamanan Anda sangat tajam terhadap jebakan typosquatting, spoofing, dan APK palsu!';
    } else if (acc >= 70) {
      rank = 'Pengamat Siber Andal';
      desc = 'Anda sudah mengenali sebagian besar pola penipuan. Periksa kembali kasus yang terlewat.';
    }

    $('summary-rank').textContent = rank;
    $('summary-desc').textContent = desc;
    $('summary-final-score').textContent = String(quizState.score);
    $('summary-correct-count').textContent = `${quizState.correctCount} / ${total}`;
    $('summary-final-accuracy').textContent = `${acc}%`;
    $('summary-best-streak').textContent = String(quizState.bestStreak);
  }

  function startQuiz() {
    quizState.deck = shuffleArray(QuizBank);
    quizState.index = 0;
    quizState.score = 0;
    quizState.correctCount = 0;
    quizState.answeredCount = 0;
    quizState.streak = 0;
    quizState.bestStreak = 0;
    renderCurrentQuestion();
  }

  $('btn-choice-safe').addEventListener('click', () => handleQuizAnswer('safe'));
  $('btn-choice-phishing').addEventListener('click', () => handleQuizAnswer('phishing'));

  $('btn-quiz-next').addEventListener('click', () => {
    quizState.index += 1;
    renderCurrentQuestion();
  });

  $('btn-quiz-inspect').addEventListener('click', () => {
    const q = quizState.deck[quizState.index];
    if (!q) return;
    urlInput.value = q.url;
    switchTab('analyze');
    runAnalysisFromInput({ saveToHistory: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('btn-quiz-restart').addEventListener('click', startQuiz);

  /* ==================== TAB 3: PANDUAN DARURAT CHECKLIST ==================== */
  const checklistBoxes = Array.from(document.querySelectorAll('.checklist-cb'));

  function updateChecklistProgress() {
    const total = checklistBoxes.length;
    const checkedCount = checklistBoxes.filter((cb) => cb.checked).length;
    $('checklist-progress-text').textContent = `${checkedCount} / ${total} selesai`;
    $('checklist-progress-fill').style.width = `${Math.round((checkedCount / total) * 100)}%`;
  }

  function loadChecklistState() {
    const saved = safeReadStorage(STORAGE_KEYS.CHECKLIST, {});
    checklistBoxes.forEach((cb) => {
      const isChecked = Boolean(saved[cb.dataset.step]);
      cb.checked = isChecked;
      cb.closest('.checklist-item').classList.toggle('is-checked', isChecked);
    });
    updateChecklistProgress();
  }

  function saveChecklistState() {
    const state = {};
    checklistBoxes.forEach((cb) => {
      state[cb.dataset.step] = cb.checked;
    });
    safeWriteStorage(STORAGE_KEYS.CHECKLIST, state);
  }

  checklistBoxes.forEach((cb) => {
    cb.addEventListener('change', () => {
      cb.closest('.checklist-item').classList.toggle('is-checked', cb.checked);
      saveChecklistState();
      updateChecklistProgress();
    });
  });

  $('btn-reset-checklist').addEventListener('click', () => {
    checklistBoxes.forEach((cb) => {
      cb.checked = false;
      cb.closest('.checklist-item').classList.remove('is-checked');
    });
    saveChecklistState();
    updateChecklistProgress();
    showToast('Checklist darurat direset.');
  });

  /* ==================== TAB 4: RIWAYAT (MAX 30 ITEM) ==================== */
  const historyListEl = $('history-list');
  const historyEmptyEl = $('history-empty');
  const historyBadgeEl = $('history-count-badge');
  const btnClearHistory = $('btn-clear-history');
  const historyConfirmBox = $('history-confirm-box');
  const btnConfirmClear = $('btn-confirm-clear');
  const btnCancelClear = $('btn-cancel-clear');

  function getHistory() {
    const items = safeReadStorage(STORAGE_KEYS.HISTORY, []);
    return Array.isArray(items) ? items : [];
  }

  function saveHistoryEntry(analysisResult) {
    const existing = getHistory().filter((item) => item.rawUrl !== analysisResult.rawInput);
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      rawUrl: analysisResult.rawInput,
      defangedUrl: analysisResult.defangedUrl,
      score: analysisResult.score,
      level: analysisResult.level,
      label: analysisResult.label
    };
    const updated = [entry, ...existing].slice(0, MAX_HISTORY_ITEMS);
    safeWriteStorage(STORAGE_KEYS.HISTORY, updated);
    renderHistoryList();
  }

  function renderHistoryList() {
    const items = getHistory();
    historyBadgeEl.textContent = String(items.length);
    btnClearHistory.disabled = items.length === 0;
    historyConfirmBox.hidden = true;

    historyListEl.textContent = '';

    if (items.length === 0) {
      historyEmptyEl.hidden = false;
      return;
    }

    historyEmptyEl.hidden = true;

    items.forEach((item) => {
      const li = document.createElement('li');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item';

      const top = document.createElement('div');
      top.className = 'history-top';

      const dateEl = document.createElement('span');
      dateEl.className = 'history-date';
      dateEl.textContent = formatDateId(item.timestamp);

      const metaRight = document.createElement('div');
      metaRight.className = 'history-meta-right';

      const pill = document.createElement('span');
      pill.className = `history-score-pill ${item.level}`;
      pill.textContent = `Skor ${item.score} — ${item.label}`;

      metaRight.appendChild(pill);
      top.appendChild(dateEl);
      top.appendChild(metaRight);

      const urlCode = document.createElement('code');
      urlCode.className = 'history-url url-mono';
      urlCode.textContent = item.defangedUrl || Analyzer.defangUrl(item.rawUrl);

      const hint = document.createElement('span');
      hint.className = 'history-action-hint';
      hint.textContent = 'Klik untuk melihat ulang pembedahan detail';

      btn.appendChild(top);
      btn.appendChild(urlCode);
      btn.appendChild(hint);

      btn.addEventListener('click', () => {
        urlInput.value = item.rawUrl;
        switchTab('analyze');
        runAnalysisFromInput({ saveToHistory: false });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      li.appendChild(btn);
      historyListEl.appendChild(li);
    });
  }

  btnClearHistory.addEventListener('click', () => {
    if (getHistory().length === 0) return;
    historyConfirmBox.hidden = false;
  });

  btnCancelClear.addEventListener('click', () => {
    historyConfirmBox.hidden = true;
  });

  btnConfirmClear.addEventListener('click', () => {
    safeWriteStorage(STORAGE_KEYS.HISTORY, []);
    historyConfirmBox.hidden = true;
    renderHistoryList();
    showToast('Seluruh riwayat pemindaian telah dihapus.');
  });

  /* ==================== PWA SERVICE WORKER & INSTALL PROMPT ==================== */
  let deferredInstallPrompt = null;
  const btnInstallPwa = $('btn-install-pwa');

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (btnInstallPwa) {
      btnInstallPwa.hidden = false;
    }
  });

  if (btnInstallPwa) {
    btnInstallPwa.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch (e) {
        // Abaikan
      }
      deferredInstallPrompt = null;
      btnInstallPwa.hidden = true;
    });
  }

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (btnInstallPwa) {
      btnInstallPwa.hidden = true;
    }
    showToast('CekTautan berhasil dipasang sebagai aplikasi!');
  });

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Pendaftaran SW gagal diam-diam jika tidak didukung
      });
    });
  }

  /* ==================== INISIALISASI ==================== */
  renderPresetButtons();
  startQuiz();
  loadChecklistState();
  renderHistoryList();
})();
