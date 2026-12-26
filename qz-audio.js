/* qz-audio.js — 全站只用一个声音元件、一个 AudioContext。经典脚本,file:// 也能用。
   iPhone 的 Safari 只让「在点击里启动过的那个声音元件」以后继续放声,新开的多半被拦,
   结果孩子只听得见第一句。所以:第一次 touchend / click 时(别用 pointerdown,Safari 不认)
   放一小段静音把它打开,之后每句只换 src 再放;音效用的 AudioContext 也在同一下打开。
   放不出来就安静,不报错。 */
(function () {
  "use strict";
  if (window.QZA) return;
  var el = null, ctx = null, unlocked = false, pending = null, silence = null;

  /* 0.05 秒静音 WAV(8k / 8bit / 单声道):拼一段有内容的,空数据有的浏览器不肯放 */
  function silentWav() {
    if (silence) return silence;
    var n = 400, s = "";
    function str(t) { s += t; }
    function num(v, bytes) { for (var i = 0; i < bytes; i++) s += String.fromCharCode((v >> (8 * i)) & 255); }
    str("RIFF"); num(36 + n, 4); str("WAVEfmt "); num(16, 4); num(1, 2); num(1, 2); num(8000, 4); num(8000, 4);
    num(1, 2); num(8, 2); str("data"); num(n, 4);
    for (var j = 0; j < n; j++) s += String.fromCharCode(128);
    silence = "data:audio/wav;base64," + btoa(s);
    return silence;
  }
  function element() {
    if (!el) { try { el = new Audio(); el.preload = "auto"; el.setAttribute("playsinline", ""); } catch (e) { el = null; } }
    return el;
  }
  function context() {
    if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (C) { try { ctx = new C(); } catch (e) {} } }
    return ctx;
  }
  function swallow(p) { if (p && p.then) p.then(null, function () {}); }
  function resume() { if (ctx && ctx.state !== "running") { try { swallow(ctx.resume()); } catch (e) {} } }

  /* 放一句:换 src 再放(上一句自然停掉)。返回那个元件,引擎靠它判断念完没有 */
  function play(src, volume) {
    var a = element();
    if (!a) return null;
    if (!unlocked) { pending = { src: src, volume: volume, at: Date.now() }; return a; }
    try {
      a.pause();
      a.src = src;
      a.volume = typeof volume === "number" ? volume : 1;   /* iPhone 上音量是只读的,设了也无妨 */
      swallow(a.play());
    } catch (e) {}
    return a;
  }
  function stop() { pending = null; if (el) { try { el.pause(); } catch (e) {} } }

  function unlock() {
    context(); resume();
    if (unlocked) return;
    var a = element();
    if (!a) return;
    /* 手指刚按下去时排着的那句(1.5 秒内)直接放它,否则放静音 */
    var w = pending && Date.now() - pending.at < 1500 ? pending : null;
    pending = null;
    try {
      a.src = w ? w.src : silentWav();
      a.volume = w && typeof w.volume === "number" ? w.volume : 1;
      unlocked = true;
      var p = a.play();
      if (p && p.then) p.then(null, function (err) { if (err && err.name === "NotAllowedError") unlocked = false; });
    } catch (e) { unlocked = false; }
  }
  /* 一直挂着:锁屏回来 AudioContext 会被挂起,下一下点按再叫醒 */
  ["touchend", "click", "mousedown", "keydown"].forEach(function (t) {
    window.addEventListener(t, unlock, { capture: true, passive: true });
  });

  window.QZA = { play: play, stop: stop, context: context, element: element, unlocked: function () { return unlocked; } };
})();
