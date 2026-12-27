(function (global) {
  var dicts = global.I18N_DICTS || {};
  var config = global.CONFIG || {};

  function resolveLocale() {
    var requested = config.DEFAULT_LOCALE || "ko";
    try {
      var q = new URLSearchParams(location.search).get("lang");
      if (q) requested = q;
    } catch (e) {}
    var locales = config.LOCALES || {};
    if (locales[requested] && locales[requested].enabled && dicts[requested]) return requested;
    if (requested === "zh" && locales["zh-Hans"] && locales["zh-Hans"].enabled && dicts["zh-Hans"]) return "zh-Hans";
    return "ko";
  }

  function get(obj, path) {
    return String(path || "").split(".").reduce(function (acc, key) {
      return acc == null ? acc : acc[key];
    }, obj);
  }

  function applyText(root, dict) {
    root.querySelectorAll("[data-i18n]").forEach(function (el) {
      var value = get(dict, el.getAttribute("data-i18n"));
      if (typeof value === "string") el.textContent = value;
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var value = get(dict, el.getAttribute("data-i18n-placeholder"));
      if (typeof value === "string") el.setAttribute("placeholder", value);
    });
    root.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var value = get(dict, el.getAttribute("data-i18n-aria"));
      if (typeof value === "string") el.setAttribute("aria-label", value);
    });
    root.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var value = get(dict, el.getAttribute("data-i18n-alt"));
      if (typeof value === "string") el.setAttribute("alt", value);
    });
    root.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      var value = get(dict, el.getAttribute("data-i18n-title"));
      if (typeof value === "string") el.setAttribute("title", value);
    });
  }

  function fillHeroTitle(dict) {
    var h1 = document.getElementById("heroTitle");
    if (!h1 || !dict.hero || !dict.hero.titleLines) return;
    h1.textContent = "";
    dict.hero.titleLines.forEach(function (line) {
      var span = document.createElement("span");
      span.textContent = line;
      h1.appendChild(span);
    });
  }

  function fillCapitalOptions(dict) {
    var capitals = (dict.form && dict.form.capitals) || [];
    document.querySelectorAll("select[name='capital']").forEach(function (select) {
      var current = select.value;
      select.textContent = "";
      var placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = dict.form.capitalPlaceholder;
      select.appendChild(placeholder);
      capitals.forEach(function (item) {
        var option = document.createElement("option");
        option.value = item.value;
        option.textContent = item.label;
        select.appendChild(option);
      });
      if (current) select.value = current;
    });
    document.querySelectorAll("[data-capital-pills]").forEach(function (wrap) {
      var name = wrap.getAttribute("data-capital-pills");
      wrap.textContent = "";
      capitals.forEach(function (item) {
        var id = name + "-" + item.value;
        var label = document.createElement("label");
        label.className = "pill-opt";
        var input = document.createElement("input");
        input.type = "radio";
        input.name = "capital";
        input.value = item.value;
        input.id = id;
        var span = document.createElement("span");
        span.textContent = item.label;
        label.appendChild(input);
        label.appendChild(span);
        wrap.appendChild(label);
      });
    });
  }

  function iconSvg(name) {
    var icons = {
      flow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10"/><path d="M10 3l4 4-4 4"/><path d="M20 17H10"/><path d="M14 13l-4 4 4 4"/></svg>',
      visa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h4"/><path d="M7 13h10"/><circle cx="16" cy="9" r="1.4"/></svg>',
      chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h14v9H8l-3 3z"/></svg>',
      cost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M16 7H10a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H8"/></svg>'
    };
    return icons[name] || icons.flow;
  }

  function renderBenefits(dict) {
    var list = document.getElementById("benefitList");
    if (!list || !dict.benefits) return;
    list.textContent = "";
    dict.benefits.items.forEach(function (item) {
      var li = document.createElement("li");
      var ico = document.createElement("span");
      ico.className = "benefit-ico";
      ico.setAttribute("aria-hidden", "true");
      ico.innerHTML = iconSvg(item.icon);
      var strong = document.createElement("strong");
      String(item.title).split("\n").forEach(function (line, idx) {
        if (idx) strong.appendChild(document.createElement("br"));
        strong.appendChild(document.createTextNode(line));
      });
      li.appendChild(ico);
      li.appendChild(strong);
      list.appendChild(li);
    });
  }

  function renderScope(dict) {
    var list = document.getElementById("scopeList");
    if (!list || !dict.scope) return;
    list.textContent = "";
    dict.scope.items.forEach(function (item, idx) {
      var article = document.createElement("article");
      article.className = "sit-item";
      var top = document.createElement("div");
      top.className = "sit-top";
      var tag = document.createElement("span");
      tag.className = "sit-tag";
      tag.textContent = item.tag;
      top.appendChild(tag);
      var h3 = document.createElement("h3");
      h3.textContent = item.title;
      var p = document.createElement("p");
      p.textContent = item.body;
      var wm = document.createElement("span");
      wm.className = "sit-wm";
      wm.textContent = String(idx + 1).padStart(2, "0");
      article.appendChild(top);
      article.appendChild(h3);
      article.appendChild(p);
      article.appendChild(wm);
      list.appendChild(article);
    });
  }

  function renderProcess(dict) {
    var flow = document.getElementById("processFlow");
    if (!flow || !dict.process) return;
    flow.textContent = "";
    dict.process.steps.forEach(function (step, idx) {
      var wrap = document.createElement("div");
      wrap.className = "proc-step" + (idx === dict.process.steps.length - 1 ? " proc-last" : "");
      wrap.innerHTML =
        '<div class="proc-node"><small></small></div>' +
        '<div class="proc-card"><h3></h3><p></p></div>';
      wrap.querySelector("small").textContent = step.num;
      wrap.querySelector("h3").textContent = step.title;
      wrap.querySelector("p").textContent = step.body;
      flow.appendChild(wrap);
    });
  }

  function renderFaq(dict) {
    var list = document.getElementById("faqList");
    if (!list || !dict.faq) return;
    list.textContent = "";
    dict.faq.items.forEach(function (item) {
      var details = document.createElement("details");
      var summary = document.createElement("summary");
      summary.textContent = item.q;
      var p = document.createElement("p");
      p.textContent = item.a;
      details.appendChild(summary);
      details.appendChild(p);
      list.appendChild(details);
    });
  }

  function renderTrustPoints(dict) {
    var wrap = document.getElementById("trustPoints");
    if (!wrap || !dict.trust) return;
    wrap.textContent = "";
    dict.trust.points.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "sit-pro";
      var body = document.createElement("div");
      var h4 = document.createElement("h4");
      h4.textContent = item.title;
      var p = document.createElement("p");
      p.textContent = item.body;
      body.appendChild(h4);
      body.appendChild(p);
      row.appendChild(body);
      wrap.appendChild(row);
    });
  }

  function applyLocale(locale) {
    var dict = dicts[locale] || dicts.ko;
    if (!dict) return dict;
    var htmlLang = (config.LOCALES && config.LOCALES[locale] && config.LOCALES[locale].htmlLang) || dict.meta.lang || "ko";
    document.documentElement.lang = htmlLang;
    if (dict.meta) {
      if (dict.meta.title) document.title = dict.meta.title;
      var desc = document.querySelector('meta[name="description"]');
      if (desc && dict.meta.description) desc.setAttribute("content", dict.meta.description);
    }
    applyText(document, dict);
    fillHeroTitle(dict);
    fillCapitalOptions(dict);
    renderBenefits(dict);
    renderScope(dict);
    renderProcess(dict);
    renderFaq(dict);
    renderTrustPoints(dict);
    document.querySelectorAll("[data-locale]").forEach(function (el) {
      var code = el.getAttribute("data-locale");
      if (code === locale) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    global.I18N = {
      locale: locale,
      dict: dict,
      t: function (path) { return get(dict, path); }
    };
    return dict;
  }

  var locale = resolveLocale();
  applyLocale(locale);

  global.I18N_API = {
    applyLocale: applyLocale,
    resolveLocale: resolveLocale
  };
})(window);
