(function () {
  var CONFIG = window.CONFIG || {};
  var dict = (window.I18N && window.I18N.dict) || (window.I18N_DICTS && window.I18N_DICTS.ko) || {};
  var formCopy = dict.form || {};
  var errors = formCopy.errors || {};

  var TRACK_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "gclid", "fbclid", "gbraid", "wbraid", "NaPm", "n_media", "n_query", "n_keyword", "n_rank", "n_ad", "n_ad_group", "n_keyword_id", "n_campaign_type", "n_contract"];

  function getSource() {
    try {
      var q = new URLSearchParams(location.search);
      var src = q.get("utm_source");
      var cmp = q.get("utm_campaign");
      if (src || cmp) sessionStorage.setItem("jy_src", [src || "-", cmp || "-"].join(" / "));
      return sessionStorage.getItem("jy_src") || (document.referrer ? "referrer: " + document.referrer : "직접 방문");
    } catch (e) {
      return "";
    }
  }
  getSource();

  function trackNaver(action) {
    if (!CONFIG.NAVER_WCS_ID || !window.wcs || typeof window.wcs.cnv !== "function" || typeof window.wcs_do !== "function") return;
    var _nasa = {};
    _nasa.cnv = window.wcs.cnv(action === "submit" ? "4" : "5", "0");
    window.wcs_do(_nasa);
  }

  if (CONFIG.NAVER_WCS_ID) {
    var wcsScript = document.createElement("script");
    wcsScript.src = "https://wcs.naver.net/wcslog.js";
    wcsScript.onload = function () {
      window.wcs_add = window.wcs_add || {};
      window.wcs_add.wa = CONFIG.NAVER_WCS_ID;
      if (window.wcs) {
        window.wcs.inflow();
        window.wcs_do({});
      }
    };
    document.head.appendChild(wcsScript);
  }

  function digits(v) {
    return String(v || "").replace(/\D/g, "");
  }

  function looksLikePhone(v) {
    var d = digits(v);
    return d.length >= 8 && d.length <= 15;
  }

  function looksLikeWechat(v) {
    var s = String(v || "").trim();
    if (!s || looksLikePhone(s)) return false;
    return /^[A-Za-z][-_A-Za-z0-9]{5,19}$/.test(s) || /^[\u4e00-\u9fffA-Za-z0-9._-]{2,32}$/.test(s);
  }

  function contactOk(contact, wechat) {
    var c = String(contact || "").trim();
    var w = String(wechat || "").trim();
    if (c && (looksLikePhone(c) || looksLikeWechat(c))) return true;
    if (!c && w && looksLikeWechat(w)) return true;
    return false;
  }

  function selectedCapital(form) {
    var checked = form.querySelector('input[name="capital"]:checked');
    if (checked) return checked.value;
    var select = form.querySelector('select[name="capital"]');
    return select ? select.value : "";
  }

  function capitalLabel(value) {
    var capitals = formCopy.capitals || [];
    for (var i = 0; i < capitals.length; i++) {
      if (capitals[i].value === value) return capitals[i].label;
    }
    return value;
  }

  function leadBlock(form) {
    var name = form.querySelector('[name="name"]');
    var contact = form.querySelector('[name="contact"]');
    var wechat = form.querySelector('[name="wechat"]');
    var agree = form.querySelector('[name="agree"]');
    if (!String(name && name.value || "").trim()) return { message: errors.name, focus: name };
    var contactVal = contact ? contact.value : "";
    var wechatVal = wechat ? wechat.value : "";
    if (!String(contactVal).trim() && !String(wechatVal).trim()) return { message: errors.contact, focus: contact };
    if (!contactOk(contactVal, wechatVal)) return { message: errors.contactInvalid, focus: contact };
    if (!selectedCapital(form)) {
      var capitalFocus = form.querySelector('input[name="capital"], select[name="capital"]');
      return { message: errors.capital, focus: capitalFocus };
    }
    if (!agree || !agree.checked) return { message: errors.agree, focus: agree };
    return null;
  }

  function showBlock(block, err) {
    if (err) err.textContent = block.message;
    if (block.focus && block.focus.focus) block.focus.focus();
  }

  function leadPayload(form, place) {
    var name = form.querySelector('[name="name"]');
    var contact = form.querySelector('[name="contact"]');
    var wechat = form.querySelector('[name="wechat"]');
    var capital = selectedCapital(form);
    var payload = {
      name: String(name && name.value || "").trim(),
      phone: String(contact && contact.value || "").trim(),
      contact: String(contact && contact.value || "").trim(),
      wechat: String(wechat && wechat.value || "").trim(),
      capital: capital,
      capitalLabel: capitalLabel(capital),
      service: CONFIG.SERVICE || "중국인 한국 법인설립",
      place: place || "",
      locale: (window.I18N && window.I18N.locale) || "ko",
      source: getSource(),
      page: location.href,
      userAgent: navigator.userAgent
    };
    try {
      var q = new URLSearchParams(location.search);
      TRACK_KEYS.forEach(function (key) {
        var val = q.get(key);
        if (val) payload[key] = val;
      });
    } catch (e) {}
    return payload;
  }

  function smsPost(path, data) {
    return fetch(String(CONFIG.SMS_API || "").replace(/\/$/, "") + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        return { status: res.status, body: j || {} };
      });
    });
  }

  function setupSms(form) {
    var enabled = !!CONFIG.REQUIRE_SMS_VERIFY;
    var boxWrap = form.querySelector("[data-sms]");
    var sendBtnEarly = form.querySelector(".sms-send");
    if (boxWrap) boxWrap.hidden = !enabled;
    if (sendBtnEarly) sendBtnEarly.hidden = !enabled;
    if (!enabled) {
      return {
        needed: function () { return false; },
        check: function () { return true; },
        token: function () { return ""; },
        notVerified: function () {},
        done: function () {}
      };
    }

    var phoneEl = form.querySelector('[name="contact"]');
    var sendBtn = form.querySelector(".sms-send");
    var box = form.querySelector(".sms-code");
    var codeEl = form.querySelector('[name="code"]');
    var checkBtn = form.querySelector(".sms-check");
    var timerEl = form.querySelector(".sms-timer");
    var noteEl = form.querySelector(".sms-note");
    var errEl = form.querySelector(".err");
    var sentPhone = "";
    var deadline = 0;
    var tick = null;
    var busy = false;
    var checking = false;
    var verified = false;
    var token = "";
    var tokenDeadline = 0;

    function note(text, kind) {
      if (!noteEl) return;
      noteEl.textContent = text || "";
      noteEl.className = "sms-note" + (kind ? " " + kind : "");
    }
    function draw() {
      var left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      var m = Math.floor(left / 60);
      var sec = left % 60;
      if (timerEl) timerEl.textContent = m + ":" + (sec < 10 ? "0" : "") + sec;
      if (left <= 0) {
        clearInterval(tick);
        tick = null;
        if (!verified) note(formCopy.smsExpired, "bad");
        if (sendBtn) sendBtn.disabled = false;
      }
    }
    function startTimer(seconds) {
      deadline = Date.now() + seconds * 1000;
      if (tick) clearInterval(tick);
      tick = setInterval(draw, 500);
      draw();
    }
    function unlock() {
      verified = false;
      token = "";
      tokenDeadline = 0;
      if (phoneEl) phoneEl.readOnly = false;
      if (codeEl) codeEl.readOnly = false;
      if (checkBtn) {
        checkBtn.disabled = false;
        checkBtn.hidden = false;
      }
      if (sendBtn) sendBtn.hidden = false;
    }
    function reset() {
      unlock();
      sentPhone = "";
      deadline = 0;
      if (tick) {
        clearInterval(tick);
        tick = null;
      }
      if (box) box.hidden = true;
      if (codeEl) codeEl.value = "";
      note("");
      if (sendBtn) {
        sendBtn.textContent = formCopy.smsSend;
        sendBtn.disabled = false;
      }
    }
    function expired() {
      return !sentPhone || Date.now() >= deadline;
    }
    function phoneRequired() {
      return looksLikePhone(phoneEl && phoneEl.value);
    }

    if (phoneEl) {
      phoneEl.addEventListener("input", function () {
        if (!verified && sentPhone && digits(phoneEl.value) !== sentPhone) reset();
        if (!phoneRequired()) note(formCopy.smsWechatSkip);
      });
    }
    if (sendBtn) {
      sendBtn.addEventListener("click", function () {
        if (busy || verified) return;
        var phone = String(phoneEl && phoneEl.value || "").trim();
        if (!looksLikePhone(phone)) {
          note(formCopy.smsNeedPhone, "bad");
          if (phoneEl) phoneEl.focus();
          return;
        }
        busy = true;
        sendBtn.disabled = true;
        var label = sendBtn.textContent;
        sendBtn.textContent = formCopy.smsSending;
        smsPost("/send-code", { phone: phone }).then(function (r) {
          busy = false;
          sendBtn.textContent = sentPhone ? formCopy.smsResend : label;
          if (r.status === 200 && r.body.ok === true) {
            sentPhone = digits(phone);
            if (box) box.hidden = false;
            if (codeEl) codeEl.value = "";
            if (checkBtn) checkBtn.disabled = false;
            sendBtn.textContent = formCopy.smsResend;
            sendBtn.disabled = true;
            note(formCopy.smsSent);
            startTimer(Number(r.body.expiresIn) || 180);
            setTimeout(function () {
              if (!verified && !expired() && sendBtn) sendBtn.disabled = false;
            }, 60000);
            if (codeEl) codeEl.focus();
          } else {
            sendBtn.disabled = false;
            note(r.body.message || formCopy.smsSendFail, "bad");
          }
        }).catch(function () {
          busy = false;
          sendBtn.disabled = false;
          sendBtn.textContent = sentPhone ? formCopy.smsResend : label;
          note(formCopy.smsSendFail, "bad");
        });
      });
    }
    function doCheck() {
      if (checking || verified) return;
      if (!sentPhone || digits(phoneEl.value) !== sentPhone) {
        note(formCopy.smsNeedSend, "bad");
        if (sendBtn) sendBtn.focus();
        return;
      }
      if (Date.now() >= deadline) {
        note(formCopy.smsExpired, "bad");
        return;
      }
      var code = digits(codeEl && codeEl.value);
      if (!/^\d{6}$/.test(code)) {
        note(formCopy.smsNeedCode, "bad");
        if (codeEl) codeEl.focus();
        return;
      }
      checking = true;
      if (checkBtn) checkBtn.disabled = true;
      smsPost("/verify-code", { phone: String(phoneEl.value || "").trim(), code: code }).then(function (r) {
        checking = false;
        if (r.status === 200 && r.body.ok === true && r.body.token) {
          verified = true;
          token = String(r.body.token);
          tokenDeadline = Date.now() + (Number(r.body.expiresIn) || 600) * 1000;
          if (tick) {
            clearInterval(tick);
            tick = null;
          }
          if (timerEl) timerEl.textContent = "";
          phoneEl.readOnly = true;
          if (codeEl) codeEl.readOnly = true;
          if (checkBtn) checkBtn.disabled = true;
          if (sendBtn) {
            sendBtn.disabled = true;
            sendBtn.hidden = true;
          }
          note(formCopy.smsOk, "good");
          if (errEl && errEl.textContent === errors.sms) errEl.textContent = "";
        } else {
          if (checkBtn) checkBtn.disabled = false;
          note(r.body.message || formCopy.smsCheckFail, "bad");
          if (r.body.reason === "too_many" || r.body.reason === "expired") {
            deadline = 0;
            if (tick) {
              clearInterval(tick);
              tick = null;
            }
            if (timerEl) timerEl.textContent = "0:00";
            if (sendBtn) {
              sendBtn.disabled = false;
              sendBtn.textContent = formCopy.smsResend;
            }
          }
          if (codeEl) codeEl.focus();
        }
      }).catch(function () {
        checking = false;
        if (checkBtn) checkBtn.disabled = false;
        note(formCopy.smsCheckFail, "bad");
      });
    }
    if (checkBtn) checkBtn.addEventListener("click", doCheck);
    if (codeEl) {
      codeEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          doCheck();
        }
      });
    }
    return {
      needed: phoneRequired,
      check: function (err) {
        if (!phoneRequired()) return true;
        if (verified && digits(phoneEl.value) === sentPhone && Date.now() < tokenDeadline && token) return true;
        if (verified) reset();
        if (err) err.textContent = errors.sms;
        if (box && !box.hidden && codeEl) codeEl.focus();
        else if (sendBtn) sendBtn.focus();
        return false;
      },
      token: function () { return token; },
      notVerified: function () { reset(); },
      done: function () { reset(); }
    };
  }

  function postLead(btn, payload, done) {
    if (btn) {
      btn.setAttribute("data-sending", "1");
      btn.disabled = true;
    }
    var endpoint = String(CONFIG.SUBMIT_URL || "").trim();
    function finish(ok) {
      if (btn) {
        if (ok) btn.setAttribute("data-sending", "done");
        else {
          btn.removeAttribute("data-sending");
          btn.disabled = false;
        }
      }
      if (done) done(!!ok);
    }
    if (!endpoint) {
      console.log("[demo] SUBMIT_URL is empty; lead was not sent.", payload);
      finish(true);
      return;
    }
    try {
      fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        body: new URLSearchParams(payload)
      }).then(function () { finish(true); }).catch(function () { finish(false); });
    } catch (e) {
      finish(false);
    }
  }

  function verifySubmit(btn, payload, done) {
    if (!CONFIG.REQUIRE_SMS_VERIFY) {
      postLead(btn, payload, done);
      return;
    }
    if (btn) {
      btn.setAttribute("data-sending", "1");
      btn.disabled = true;
    }
    function finish(ok, message, reason) {
      if (btn) {
        if (ok) btn.setAttribute("data-sending", "done");
        else {
          btn.removeAttribute("data-sending");
          btn.disabled = false;
        }
      }
      if (done) done(!!ok, message, reason);
    }
    smsPost("/verify-submit", payload).then(function (r) {
      finish(r.status === 200 && r.body.ok === true, r.body.message, r.body.reason);
    }).catch(function () { finish(false); });
  }

  function unlockSentButton(btn) {
    if (btn && btn.getAttribute("data-sending") === "done") {
      btn.removeAttribute("data-sending");
      btn.disabled = false;
    }
  }

  document.querySelectorAll(".js-phone").forEach(function (el) {
    el.addEventListener("click", function () { trackNaver("phone"); });
  });

  document.querySelectorAll(".quick-form").forEach(function (form) {
    var sendBtn = form.querySelector('button[type="submit"]');
    var sms = setupSms(form);
    function armAgain() {
      unlockSentButton(sendBtn);
      var err = form.querySelector(".err");
      if (err) err.textContent = "";
    }
    form.addEventListener("input", armAgain);
    form.addEventListener("change", armAgain);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (form.querySelector('[name="company"]') && form.querySelector('[name="company"]').value) return;
      if (sendBtn.getAttribute("data-sending") === "1" || sendBtn.getAttribute("data-sending") === "done") return;
      var err = form.querySelector(".err");
      var ready = form.querySelector(".ready");
      if (err) err.textContent = "";
      if (ready) ready.textContent = "";
      var block = leadBlock(form);
      if (block) {
        showBlock(block, err);
        return;
      }
      if (!sms.check(err)) return;
      trackNaver("submit");
      var label = sendBtn.textContent;
      sendBtn.textContent = formCopy.sending;
      var payload = leadPayload(form, form.getAttribute("data-place") || "");
      if (CONFIG.REQUIRE_SMS_VERIFY && sms.needed()) payload.token = sms.token();
      verifySubmit(sendBtn, payload, function (okSend, message, reason) {
        sendBtn.textContent = label;
        if (!okSend) {
          if (reason === "not_verified") sms.notVerified();
          if (err) err.textContent = message || formCopy.fail;
          return;
        }
        sms.done();
        if (ready) ready.textContent = formCopy.success;
        form.reset();
      });
    });
  });

  var sending = false;
  var modal = document.getElementById("consultModal");
  var dialog = modal ? modal.querySelector(".dialog") : null;
  var form = document.getElementById("consultForm");
  var err = document.getElementById("consultErr");
  var ok = document.getElementById("consultOk");
  var sendBtn = document.getElementById("consultSend");
  var consultSms = form ? setupSms(form) : null;
  var lastFocus = null;

  function focusables() {
    if (!dialog) return [];
    return Array.prototype.slice.call(dialog.querySelectorAll("button, input, select, summary, [href]")).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }
  function openConsult() {
    if (!modal) return;
    lastFocus = document.activeElement;
    if (err) err.textContent = "";
    if (ok) ok.hidden = true;
    if (form) form.hidden = false;
    var intro = document.getElementById("consultIntro");
    var title = document.getElementById("consultTitle");
    if (intro) intro.hidden = false;
    if (title) title.textContent = (dict.modal && dict.modal.title) || title.textContent;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    document.body.classList.add("modal-open");
    var nameEl = document.getElementById("q-name");
    if (nameEl) nameEl.focus();
  }
  function closeConsult() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll(".js-consult").forEach(function (b) {
    b.addEventListener("click", openConsult);
  });
  var closeBtn = document.getElementById("consultClose");
  if (closeBtn) closeBtn.addEventListener("click", closeConsult);
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeConsult();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (!modal || modal.hidden) return;
    if (e.key === "Escape") {
      closeConsult();
      return;
    }
    if (e.key !== "Tab") return;
    var nodes = focusables();
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  if (form && sendBtn) {
    function clearModalErr() { if (err) err.textContent = ""; }
    form.addEventListener("input", clearModalErr);
    form.addEventListener("change", clearModalErr);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (form.querySelector('[name="company"]') && form.querySelector('[name="company"]').value) return;
      if (sending || sendBtn.getAttribute("data-sending") === "1" || sendBtn.getAttribute("data-sending") === "done") return;
      if (err) err.textContent = "";
      var block = leadBlock(form);
      if (block) {
        showBlock(block, err);
        return;
      }
      if (consultSms && !consultSms.check(err)) return;
      trackNaver("submit");
      sending = true;
      sendBtn.textContent = formCopy.sending;
      var payload = leadPayload(form, "상담 모달");
      if (CONFIG.REQUIRE_SMS_VERIFY && consultSms && consultSms.needed()) payload.token = consultSms.token();
      verifySubmit(sendBtn, payload, function (okSend, message, reason) {
        if (!okSend) {
          sending = false;
          sendBtn.textContent = formCopy.submit;
          if (reason === "not_verified" && consultSms) consultSms.notVerified();
          if (err) err.textContent = message || formCopy.fail;
          return;
        }
        if (consultSms) consultSms.done();
        var title = document.getElementById("consultTitle");
        var intro = document.getElementById("consultIntro");
        if (title) title.textContent = dict.modal.successTitle;
        if (intro) intro.hidden = true;
        form.hidden = true;
        if (ok) {
          ok.hidden = false;
          ok.focus();
        }
      });
    });
  }
})();
