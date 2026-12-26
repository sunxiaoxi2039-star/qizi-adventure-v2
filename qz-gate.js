/* qz-gate.js — 大人门:按住 3 秒,再答一道两位数加法。通过才执行 onPass。
   挡五岁孩子用的(家长页、清进度),不是密码。经典脚本,file:// 也能用。 */
(function () {
  "use strict";
  var HOLD_MS = 3000;
  function T(s) { return window.QZLANG ? QZLANG.t(s) : s; }

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }
  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  /* 两个两位数,个位都不是 0(免得太好算) */
  function question() {
    var a, b;
    do { a = rand(13, 89); b = rand(13, 89); } while (a % 10 === 0 || b % 10 === 0);
    return { a: a, b: b, sum: a + b };
  }

  function open(onPass) {
    if (document.getElementById("qzGate")) return;
    var mask = el("div", "position:fixed;inset:0;z-index:200;background:rgba(40,30,15,.6);display:flex;" +
      "align-items:center;justify-content:center;padding:16px;overflow:auto;" +
      "font-family:'PingFang SC','Microsoft YaHei',system-ui,sans-serif;");
    mask.id = "qzGate";
    mask.setAttribute("role", "dialog");
    var box = el("div", "position:relative;width:100%;max-width:340px;background:#FBF9F4;border-radius:24px;" +
      "padding:22px 18px 18px;text-align:center;color:#5a4326;box-shadow:0 16px 44px rgba(60,40,10,.35);margin:auto;");
    mask.appendChild(box);

    var keyHandler = null, timer = null, raf = 0;
    function close() {
      if (timer) clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
      if (keyHandler) document.removeEventListener("keydown", keyHandler);
      mask.remove();
    }
    function xButton() {
      var x = el("button", "position:absolute;right:8px;top:8px;width:44px;height:44px;border:none;border-radius:50%;" +
        "background:#F1EADB;color:#8a6a3a;font-size:18px;cursor:pointer;", "✕");
      x.type = "button";
      x.id = "qzGateClose";
      x.setAttribute("aria-label", T("取消"));
      x.onclick = close;
      return x;
    }

    /* 第一步:按住 3 秒 */
    function stepHold() {
      box.innerHTML = "";
      box.appendChild(xButton());
      box.appendChild(el("div", "font-size:19px;font-weight:800;color:#B5651D;margin:6px 34px 6px;", T("🔒 给大人的门")));
      box.appendChild(el("div", "font-size:15px;line-height:1.5;margin-bottom:16px;", T("请大人按住下面的圆钮 3 秒")));
      var btn = el("button", "width:132px;height:132px;border-radius:50%;border:none;cursor:pointer;padding:9px;" +
        "background:conic-gradient(#77B77A 0deg,#EADFC8 0deg);touch-action:none;user-select:none;" +
        "-webkit-user-select:none;-webkit-touch-callout:none;");
      btn.type = "button";
      btn.id = "qzGateHold";
      var inner = el("span", "display:flex;width:100%;height:100%;border-radius:50%;background:#FFF7E8;" +
        "align-items:center;justify-content:center;font-size:19px;font-weight:800;color:#7a5a2a;pointer-events:none;", T("按住"));
      btn.appendChild(inner);
      box.appendChild(btn);

      var start = 0;
      function paint() {
        if (!start) return;
        var p = Math.min(1, (Date.now() - start) / HOLD_MS);
        btn.style.background = "conic-gradient(#77B77A " + (p * 360) + "deg,#EADFC8 " + (p * 360) + "deg)";
        raf = requestAnimationFrame(paint);
      }
      function stop() {
        start = 0;
        if (timer) { clearTimeout(timer); timer = null; }
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        btn.style.background = "conic-gradient(#77B77A 0deg,#EADFC8 0deg)";
      }
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        stop();
        start = Date.now();
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
        timer = setTimeout(function () { stop(); stepSum(); }, HOLD_MS);
        paint();
      });
      btn.addEventListener("pointerup", stop);
      btn.addEventListener("pointercancel", stop);
      btn.addEventListener("lostpointercapture", stop);
      btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    }

    /* 第二步:两位数加法 */
    var wrong = 0;
    function stepSum(note) {
      var q = question(), typed = "";
      box.innerHTML = "";
      box.appendChild(xButton());
      box.appendChild(el("div", "font-size:15px;margin:8px 34px 4px;", note || T("再算一道题")));
      var qEl = el("div", "font-size:30px;font-weight:800;margin:4px 0;color:#2D2B28;", q.a + " + " + q.b + " = ?");
      qEl.id = "qzGateQ";
      box.appendChild(qEl);
      var out = el("div", "height:44px;line-height:44px;font-size:26px;font-weight:800;background:#fff;border:2px solid #EADFC8;" +
        "border-radius:12px;margin:6px auto 10px;max-width:200px;", "");
      out.id = "qzGateOut";
      box.appendChild(out);
      var pad = el("div", "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:240px;margin:0 auto;");
      function press(k) {
        if (k === "⌫") typed = typed.slice(0, -1);
        else if (k === "✓") {
          if (!typed) return;
          if (+typed === q.sum) { close(); onPass(); return; }
          if (++wrong >= 3) { close(); return; }
          if (keyHandler) document.removeEventListener("keydown", keyHandler);
          stepSum(T("不对哦，换一道"));
          return;
        } else if (typed.length < 3) typed += k;
        out.textContent = typed;
      }
      /* 只认「在这个键上按下去」的点:长按 3 秒后松手那一下会落在刚冒出来的键上,不能算 */
      var armed = null;
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].forEach(function (k) {
        var b = el("button", "height:50px;border:none;border-radius:14px;font-size:22px;font-weight:800;cursor:pointer;" +
          "background:" + (k === "✓" ? "#77B77A" : "#fff") + ";color:" + (k === "✓" ? "#fff" : "#5a4326") +
          ";box-shadow:0 2px 0 #EFE4CC,0 3px 8px rgba(120,80,20,.12);", k);
        b.type = "button";
        b.setAttribute("data-k", k);
        b.addEventListener("pointerdown", function () { armed = k; });
        b.onclick = function (e) { if (e.detail !== 0 && armed !== k) return; armed = null; press(k); };
        pad.appendChild(b);
      });
      box.appendChild(pad);
      keyHandler = function (e) {
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === "Backspace") press("⌫");
        else if (e.key === "Enter") press("✓");
        else if (e.key === "Escape") close();
      };
      document.addEventListener("keydown", keyHandler);
    }

    var downOnMask = false;
    mask.addEventListener("pointerdown", function (e) { downOnMask = e.target === mask; });
    mask.addEventListener("click", function (e) { if (e.target === mask && downOnMask) close(); });
    document.body.appendChild(mask);
    stepHold();
  }

  /* 页面里的对话框:试玩页跑在沙盒里,浏览器自带的 alert / confirm / prompt 会被直接吞掉 */
  function dialog(opts, done) {
    if (document.getElementById("qzDlg")) return;
    var mask = el("div", "position:fixed;inset:0;z-index:210;background:rgba(40,30,15,.6);display:flex;" +
      "align-items:center;justify-content:center;padding:16px;overflow:auto;" +
      "font-family:'PingFang SC','Microsoft YaHei',system-ui,sans-serif;");
    mask.id = "qzDlg";
    mask.setAttribute("role", "dialog");
    var box = el("div", "width:100%;max-width:340px;background:#FBF9F4;border-radius:22px;padding:20px 18px 16px;" +
      "color:#5a4326;box-shadow:0 16px 44px rgba(60,40,10,.35);margin:auto;");
    box.appendChild(el("div", "white-space:pre-line;font-size:16px;line-height:1.6;margin-bottom:14px;", opts.text));
    var input = null;
    if (opts.input != null) {
      input = el("input", "width:100%;box-sizing:border-box;font-size:17px;padding:10px;border:2px solid #EADFC8;" +
        "border-radius:12px;margin-bottom:12px;background:#fff;color:#2D2B28;");
      input.value = opts.input;
      box.appendChild(input);
    }
    var row = el("div", "display:flex;gap:10px;justify-content:flex-end;");
    function close(value) { mask.remove(); if (done) done(value); }
    function button(label, bg, fg, value) {
      var b = el("button", "border:none;border-radius:999px;padding:10px 22px;font-size:16px;font-weight:800;cursor:pointer;" +
        "font-family:inherit;background:" + bg + ";color:" + fg + ";", label);
      b.type = "button";
      b.onclick = function () { close(value()); };
      row.appendChild(b);
      return b;
    }
    if (opts.cancel) button(T("取消"), "#F1EADB", "#8a6a3a", function () { return input ? null : false; }).setAttribute("data-no", "");
    var ok = button(T("好的"), "#77B77A", "#fff", function () { return input ? input.value : true; });
    ok.setAttribute("data-ok", "");
    box.appendChild(row);
    mask.appendChild(box);
    document.body.appendChild(mask);
    if (input) {
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") ok.click(); });
      try { input.focus(); input.select(); } catch (e) {}
    }
  }

  window.QZGate = {
    open: open,
    confirm: function (text, done) { dialog({ text: text, cancel: true }, done); },
    prompt: function (text, def, done) { dialog({ text: text, cancel: true, input: def || "" }, done); },
    alert: function (text, done) { dialog({ text: text }, done); }
  };
})();
