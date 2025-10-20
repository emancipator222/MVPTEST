(() => {
  const DEFAULT_SYMBOL = "BINANCE:BTCUSDT";
  const DEFAULT_INTERVAL = "60";
  const STORAGE_KEY = "tvChart:lastSymbol";

  const symbolInput = document.getElementById("symbol-input");
  const applyButton = document.getElementById("apply-symbol");
  const intervalButtons = document.querySelectorAll("[data-interval]");
  const themeToggle = document.getElementById("theme-toggle");
  const statusMessage = document.getElementById("status-message");
  const errorMessage = document.getElementById("error-message");
  const chartContainer = document.getElementById("chart-container");
  const navLinks = document.querySelectorAll("[data-view-target]");
  const views = document.querySelectorAll(".view");

  const state = {
    symbol: loadStoredSymbol(),
    interval: DEFAULT_INTERVAL,
    theme: document.body.dataset.theme === "light" ? "light" : "dark",
    view: "chart",
  };

  let tvReady = false;
  const readyCallbacks = [];
  let pendingRefresh = false;

  function loadStoredSymbol() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && typeof saved === "string" ? saved : DEFAULT_SYMBOL;
    } catch (_) {
      return DEFAULT_SYMBOL;
    }
  }

  function persistSymbol(symbol) {
    try {
      localStorage.setItem(STORAGE_KEY, symbol);
    } catch (_) {
      // noop: storage might be unavailable in some environments
    }
  }

  function debounce(fn, delay) {
    let timerId;
    return (...args) => {
      clearTimeout(timerId);
      timerId = setTimeout(() => fn(...args), delay);
    };
  }

  const debouncedApplySymbol = debounce((value) => applySymbol(value, { fromDebounce: true }), 600);

  function validateSymbol(value) {
    return /^[a-z0-9:_-]+$/i.test(value.trim());
  }

  function setStatus(message, type = "ok") {
    statusMessage.textContent = message;
    statusMessage.style.color = type === "ok" ? "var(--success-color)" : "inherit";
  }

  function setError(message) {
    errorMessage.textContent = message || "";
  }

  function ensureTradingViewReady(callback) {
    if (tvReady) {
      callback();
      return;
    }
    readyCallbacks.push(callback);
  }

  function flushReadyCallbacks() {
    tvReady = true;
    while (readyCallbacks.length) {
      const cb = readyCallbacks.shift();
      try {
        cb();
      } catch (err) {
        console.error("Error running TradingView callback:", err);
      }
    }
  }

  function waitForTradingView() {
    if (window.TradingView && typeof window.TradingView.widget === "function") {
      flushReadyCallbacks();
    } else {
      setTimeout(waitForTradingView, 120);
    }
  }

  function resetChartContainer() {
    chartContainer.innerHTML = "";
    const widgetRoot = document.createElement("div");
    widgetRoot.id = "tv-widget";
    widgetRoot.style.width = "100%";
    widgetRoot.style.height = "100%";
    chartContainer.appendChild(widgetRoot);
    return widgetRoot.id;
  }

  function createWidget() {
    setError("");
    setStatus(`Carregando: ${state.symbol}`, "loading");

    const containerId = resetChartContainer();

    /* eslint-disable no-new */
    new window.TradingView.widget({
      symbol: state.symbol,
      interval: state.interval,
      theme: state.theme,
      container_id: containerId,
      autosize: true,
      locale: "en",
      timezone: "Etc/UTC",
      style: "1",
      studies: ["STD;SMA"],
      allow_symbol_change: false,
      details: false,
      hide_side_toolbar: false,
      hide_top_toolbar: false,
    });
    /* eslint-enable no-new */

    setStatus(`Carregado: ${state.symbol}`);
  }

  function refreshWidget() {
    if (state.view !== "chart") {
      pendingRefresh = true;
      return;
    }
    pendingRefresh = false;
    ensureTradingViewReady(createWidget);
  }

  function applySymbol(rawValue, { fromDebounce = false } = {}) {
    const candidate = rawValue.trim();
    if (!candidate) {
      setError("Informe um símbolo.");
      return;
    }
    if (!validateSymbol(candidate)) {
      setError("Símbolo inválido. Use EXCHANGE:TICKER.");
      return;
    }

    const newSymbol = candidate.toUpperCase();
    if (newSymbol === state.symbol && fromDebounce) {
      return;
    }

    state.symbol = newSymbol;
    persistSymbol(newSymbol);
    setError("");
    refreshWidget();
  }

  function setIntervalState(interval) {
    if (state.interval === interval) return;
    state.interval = interval;
    refreshWidget();
  }

  function setTheme(nextTheme) {
    if (state.theme === nextTheme) return;
    state.theme = nextTheme;
    document.body.dataset.theme = state.theme;
    updateThemeButtonLabel();
    refreshWidget();
  }

  function activateView(targetView) {
    if (state.view === targetView) return;

    state.view = targetView;

    navLinks.forEach((link) => {
      const isActive = link.dataset.viewTarget === targetView;
      link.classList.toggle("active", isActive);
      link.setAttribute("aria-pressed", String(isActive));
    });

    views.forEach((section) => {
      const isActive = section.dataset.view === targetView;
      section.classList.toggle("is-active", isActive);
      section.hidden = !isActive;
    });

    if (state.view === "chart") {
      if (pendingRefresh) {
        refreshWidget();
      } else {
        window.dispatchEvent(new Event("resize"));
      }
    }
  }

  function updateIntervalButtons() {
    intervalButtons.forEach((btn) => {
      const isActive = btn.dataset.interval === state.interval;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function updateThemeButtonLabel() {
    themeToggle.textContent = state.theme === "dark" ? "Modo Claro" : "Modo Escuro";
  }

  function bindEvents() {
    symbolInput.addEventListener("input", () => debouncedApplySymbol(symbolInput.value));
    symbolInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        applySymbol(symbolInput.value);
      }
    });

    applyButton.addEventListener("click", () => applySymbol(symbolInput.value));

    intervalButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        setIntervalState(btn.dataset.interval);
        updateIntervalButtons();
      });
    });

    themeToggle.addEventListener("click", () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      setTheme(nextTheme);
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        activateView(link.dataset.viewTarget);
      });
    });
  }

  function init() {
    symbolInput.value = state.symbol;
    symbolInput.focus();
    symbolInput.select();

    updateIntervalButtons();
    updateThemeButtonLabel();
    setStatus(`Carregando: ${state.symbol}`, "loading");
    bindEvents();

    navLinks.forEach((link) => {
      const isActive = link.dataset.viewTarget === state.view;
      link.classList.toggle("active", isActive);
      link.setAttribute("aria-pressed", String(isActive));
    });

    views.forEach((section) => {
      const isActive = section.dataset.view === state.view;
      section.classList.toggle("is-active", isActive);
      section.hidden = !isActive;
    });

    ensureTradingViewReady(createWidget);
    waitForTradingView();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
