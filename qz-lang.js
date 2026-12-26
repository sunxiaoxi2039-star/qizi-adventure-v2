/* qz-lang.js — 界面语言的唯一入口(zh / de / en)。经典脚本,file:// 也能用。
   定语言的顺序:网址 ?lang= > 上次的选择 > 第一次来且还没有进度时,德语浏览器直接德文 > 中文。
   译文三处来源,按这个顺序查:配音清单里的 tr(声画同源) → i18n_ui.js 词条 → 词条模板。
   模板:键里写 {0}{1},用来接引擎临时拼出来的句子(里面嵌的那段再递归翻一次)。
   只翻界面上的字,不改课程数据,也不改配音(配音仍按中文原句找)。 */
(function () {
  "use strict";
  var LANGS = { zh: "zh-CN", de: "de", en: "en" };
  var KEY = "qz_lang";
  /* 汉字,外加中文标点和全角符号(德/英页面里也不该留着「：」「（」) */
  var CJK = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function urlLang() {
    var m = /[?&]lang=([^&#]*)/i.exec(location.search);
    var l = m ? m[1].toLowerCase().slice(0, 2) : "";   /* de-DE、zh-CN 也认 */
    return LANGS.hasOwnProperty(l) ? l : null;
  }

  var fromUrl = urlLang(), saved = read(KEY), auto = null;
  if (!LANGS.hasOwnProperty(saved)) saved = null;
  if (!fromUrl && !saved) {
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    /* 只照顾第一次来的德语浏览器;已经有进度的人(一直看中文)不动 */
    if (/^de(-|_|$)/i.test(nav) && !read("qz2_prog")) auto = "de";
  }
  var cur = fromUrl || saved || auto || "zh";
  if (fromUrl || auto) write(KEY, cur);

  /* ---------- 翻译 ---------- */
  var manifestMap = null, templates = null;
  function fromManifest(zh, lang) {
    if (!manifestMap) {
      var lines = window.VOICE_MANIFEST && window.VOICE_MANIFEST.lines;
      if (!lines) return null;
      manifestMap = Object.create(null);
      Object.keys(lines).forEach(function (k) { var o = lines[k]; if (o.lang === "zh") manifestMap[o.text] = o; });
    }
    var l = manifestMap[zh];
    return (l && l.tr && l.tr[lang] && l.tr[lang].text) || null;
  }
  function getTemplates() {
    if (templates) return templates;
    var d = window.QZ_T2;
    if (!d) return [];
    templates = Object.keys(d).filter(function (k) { return /\{\d\}/.test(k); }).map(function (k) {
      var parts = k.split(/\{(\d)\}/), re = "^", order = [];
      for (var i = 0; i < parts.length; i++) {
        if (i % 2) { order.push(+parts[i]); re += "([\\s\\S]+?)"; }
        else re += parts[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      return { key: k, re: new RegExp(re + "$"), order: order, weight: k.replace(/\{\d\}/g, "").length };
    }).sort(function (a, b) { return b.weight - a.weight; });   /* 固定字多的模板先试 */
    return templates;
  }
  function lookup(zh, lang, depth) {
    var r = fromManifest(zh, lang);
    if (r) return r;
    var e = window.QZ_T2 && window.QZ_T2[zh];
    if (e && e[lang]) return e[lang];
    if (depth > 2) return null;
    var list = getTemplates();
    for (var i = 0; i < list.length; i++) {
      var m = list[i].re.exec(zh);
      if (!m) continue;
      var out = window.QZ_T2[list[i].key][lang];
      if (!out) continue;
      var vals = {};
      for (var j = 0; j < list[i].order.length; j++) {
        var s = m[j + 1];
        var tr = CJK.test(s) ? lookup(s, lang, depth + 1) : null;
        vals[list[i].order[j]] = tr != null ? tr : s;
      }
      return out.replace(/\{(\d)\}/g, function (_, n) { return vals[n] != null ? vals[n] : ""; })
        .replace(/([.!?…])\s*!/g, "$1");   /* 嵌进来的句子自带句号时,别叠成「.!」 */
    }
    return null;
  }
  /* 中文原句 → 当前语言;查不到就原样返回(不带汉字的字符串原样) */
  function t(zh, lang) {
    lang = lang || cur;
    if (zh == null || lang === "zh") return zh;
    var s = String(zh);
    if (!CJK.test(s)) return s;
    var r = lookup(s, lang, 0);
    return r == null ? s : r;
  }

  /* ---------- 静态页面文字 ---------- */
  var ATTRS = ["title", "alt", "aria-label", "placeholder", "content"];
  function applyText(n) {
    var zh = n.__zh;
    if (zh == null) { if (!CJK.test(n.nodeValue)) return; zh = n.__zh = n.nodeValue; }
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(zh);
    var v = m[1] + t(m[2]) + m[3];
    if (n.nodeValue !== v) n.nodeValue = v;
  }
  function applyAttrs(el) {
    if (!el.getAttribute) return;
    ATTRS.forEach(function (a) {
      var key = "__zh_" + a, zh = el[key];
      if (zh == null) { var v = el.getAttribute(a); if (v == null || !CJK.test(v)) return; zh = el[key] = v; }
      el.setAttribute(a, t(zh));
    });
  }
  /* 把 root 里写死的中文换成当前语言;中文原文记在节点上,来回切都对 */
  function applyDom(root) {
    root = root || document.body;
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) {
      var p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) continue;
      if (p.closest && p.closest("[data-no-i18n]")) continue;
      nodes.push(n);
    }
    nodes.forEach(applyText);
    applyAttrs(root);
    var sel = ATTRS.map(function (a) { return "[" + a + "]"; }).join(",");
    Array.prototype.forEach.call(root.querySelectorAll(sel), applyAttrs);
  }
  var zhTitle = null;
  function applyTitle() {
    if (zhTitle == null) zhTitle = document.title;
    document.title = t(zhTitle);
  }

  var subs = [];
  function set(l) {
    if (!LANGS.hasOwnProperty(l) || l === cur) return;
    cur = l;
    write(KEY, l);
    /* 网址里带着 ?lang= 时一起改掉,不然一刷新又跳回去 */
    if (urlLang()) {
      try { var u = new URL(location.href); u.searchParams.set("lang", l); history.replaceState(history.state, "", u.href); } catch (e) {}
    }
    document.documentElement.lang = LANGS[cur];
    applyTitle();
    subs.forEach(function (fn) { try { fn(l); } catch (e) { try { console.warn("[lang]", e); } catch (e2) {} } });
  }

  window.QZLANG = {
    get: function () { return cur; },
    set: set,
    t: t,
    has: function (s) { return CJK.test(String(s)); },
    applyDom: applyDom,
    applyTitle: applyTitle,
    on: function (fn) { subs.push(fn); }
  };
  document.documentElement.lang = LANGS[cur];
  applyTitle();
})();
