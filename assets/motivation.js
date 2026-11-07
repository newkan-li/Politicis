(function () {
  var STAGES = {
    "思想家": ["立志", "流亡", "写作", "质疑", "坚持", "传播", "传承"],
    "政治家": ["立志", "挫折", "坚持", "转机", "攻坚", "胜利", "传承"]
  };
  var HISTORY = {
    q1000: { kind: "思想家", name: "马克思", msgs: [
      "马克思少年时立下为人类工作的志向。",
      "他因政治迫害多次流亡。",
      "他在伦敦大英博物馆长期读书。",
      "他写作《资本论》历时数十年。",
      "贫困与疾病没有让他停笔。",
      "《资本论》第一卷出版。",
      "他的思想影响世界。"
    ] },
    mayuan: { kind: "思想家", name: "恩格斯", msgs: [
      "恩格斯少年时关心社会问题。",
      "他到曼彻斯特经商，同时调查工人生活。",
      "他写出《英国工人阶级状况》。",
      "他与马克思长期合作。",
      "马克思去世后，他整理遗稿。",
      "他坚持传播科学社会主义。",
      "他成为马克思最重要的合作者。"
    ] },
    mzt: { kind: "政治家", name: "毛泽东", msgs: [
      "毛泽东少年时爱读书，关心国家命运。",
      "他深入农村调查研究。",
      "他领导秋收起义，转向农村。",
      "长征途中，他坚持北上。",
      "抗战中，他写出《论持久战》。",
      "1949年，他领导建立新中国。",
      "他的实践影响中国道路。"
    ] },
    mind: { kind: "政治家", name: "邓小平", msgs: [
      "邓小平少年赴法勤工俭学。",
      "他在革命与建设中多次起落。",
      "他坚持实事求是。",
      "1978年，他推动改革开放。",
      "他提出“一国两制”。",
      "他推动中国与世界接轨。",
      "他的改革影响深远。"
    ] }
  };
  var DEFAULT_HISTORY = { kind: "思想家", name: "马克思", msgs: HISTORY.q1000.msgs };
  var TH = [0, 18, 36, 54, 72, 86, 100];
  var refs = null;

  function chapterId() { return (document.body && document.body.dataset.chapter) || ""; }
  function chapterMeta() {
    var cid = chapterId();
    return (window.MANIFEST || []).filter(function (m) { return m.id === cid; })[0] || null;
  }
  function progress() {
    var cid = chapterId(), meta = chapterMeta();
    var mk = (window.MathApp && MathApp.marks) ? MathApp.marks() : {};
    var prob = (window.MathApp && MathApp.jget) ? MathApp.jget("prob", {}) : {};
    var quiz = (window.MathApp && MathApp.jget) ? MathApp.jget("quiz", {}) : {};
    var keys = Object.keys(window.LESSONS || {}).filter(function (k) { return k.indexOf(cid + "_s") === 0; });
    if (!keys.length) {
      var n0 = meta ? meta.nsec : 0, d0 = 0;
      for (var j = 0; j < n0; j++) if ((mk[cid + "_s" + j] || {}).read) d0++;
      return { done: d0, total: n0, pct: n0 ? Math.round(d0 * 100 / n0) : 0 };
    }
    var done = 0;
    keys.forEach(function (k) {
      var L = window.LESSONS[k] || {};
      var ok = (mk[k] || {}).read;
      if (!ok && (L.problems || []).some(function (p) { return prob[L.id + ":" + p.n]; })) ok = true;
      if (!ok && (L.quiz || []).some(function (q, qi) { return quiz[L.id + "_q" + qi]; })) ok = true;
      if (ok) done++;
    });
    return { done: done, total: keys.length, pct: Math.round(done * 100 / keys.length) };
  }
  function currentSection() {
    var secs = document.querySelectorAll("#chapter section.sec");
    var cur = null;
    for (var i = 0; i < secs.length; i++) if (secs[i].getBoundingClientRect().top <= 88) cur = secs[i];
    if (!cur && secs.length) cur = secs[0];
    if (!cur) return "";
    var L = (window.LESSONS || {})[cur.id];
    if (L && L.title) return L.title;
    var h = cur.querySelector("h2");
    return h ? (h.firstChild && h.firstChild.nodeValue || h.textContent || "").trim() : "";
  }
  function update() {
    if (!refs) return;
    var cid = chapterId(), h = HISTORY[cid] || DEFAULT_HISTORY;
    var stages = STAGES[h.kind] || STAGES["政治家"];
    var p = progress(), idx = 0;
    for (var i = 0; i < TH.length; i++) if (p.pct >= TH[i]) idx = i;
    var stage = stages[Math.min(idx, stages.length - 1)];
    var msg = h.msgs[Math.min(idx, h.msgs.length - 1)] || "";
    var full = msg + (p.pct < 100 ? " 不要放弃，下一关就在前面。" : " 你已通关，继续下一章！");
    refs.sec.textContent = currentSection() || chapterId();
    refs.stage.textContent = h.kind + " " + h.name + " · " + stage;
    refs.pct.textContent = p.pct + "%";
    refs.bar.style.width = p.pct + "%";
    refs.msg.setAttribute("data-full", full);
    var t = refs.msg.querySelector(".pm-msg-t");
    if (t) t.textContent = full; else refs.msg.textContent = full;
  }
  var raf = null;
  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = null; update(); });
  }
  function style() {
    if (document.getElementById("pol-motiv-style")) return;
    var st = document.createElement("style");
    st.id = "pol-motiv-style";
    st.textContent = '' +
      'body.has-motiv .wrap{padding-top:78px}' +
      '.pol-motiv{position:fixed;top:0;left:0;right:0;z-index:940;display:flex;align-items:center;gap:10px;padding:8px 16px;box-sizing:border-box;background:rgba(255,255,255,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid rgba(164,38,44,.16);box-shadow:0 4px 18px rgba(60,20,25,.07);font-size:12.5px;color:#a4262c}' +
      '.pm-flag{font-size:14px;flex-shrink:0}.pm-sec{font-weight:700;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:0}' +
      '.pm-stage{background:rgba(164,38,44,.07);border:1px solid rgba(164,38,44,.2);border-radius:12px;padding:1px 8px;font-weight:700;max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:1;min-width:0}' +
      '.pm-bar{flex:1;min-width:90px;height:8px;background:#efe1e1;border-radius:6px;overflow:hidden}.pm-bar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d48686,#a4262c);transition:width .3s}' +
      '.pm-pct{font-weight:800;min-width:38px;text-align:right;font-variant-numeric:tabular-nums;flex-shrink:0}' +
      '.pm-msg{position:relative;max-width:330px;font-size:11.5px;color:#6b5200;background:#fff8e8;border:1px solid #f0d9a8;border-radius:6px;padding:3px 7px;cursor:help;flex-shrink:1;min-width:0}' +
      '.pm-msg-t{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.pm-msg::after{content:attr(data-full);display:none;position:absolute;top:calc(100% + 8px);right:0;width:min(520px,78vw);padding:9px 11px;background:#fffdf5;border:1px solid #e8c979;border-radius:8px;box-shadow:0 8px 26px rgba(60,20,25,.18);color:#5b4700;font-size:12px;line-height:1.7;white-space:normal;word-break:break-word;z-index:1000;pointer-events:none}' +
      '.pm-msg:hover::after{display:block}' +
      'body.has-motiv .sidebar{top:68px;max-height:calc(100vh - 80px)}' +
      'body.has-motiv #chapter .sec,body.has-motiv #chapter h3.lh,body.has-motiv #chapter h4.lh2,body.has-motiv #chapter h5.lh3{scroll-margin-top:78px}' +
      'html[data-theme="dark"] .pol-motiv{background:rgba(19,27,40,.88);border-bottom-color:#2c3a4a}' +
      'html[data-theme="dark"] .pm-stage{background:#22303d;border-color:#33475a;color:#a8c6e0}' +
      'html[data-theme="dark"] .pm-bar{background:#263545}' +
      'html[data-theme="dark"] .pm-msg{background:#2a2618;border-color:#4a4326;color:#e0c060}' +
      'html[data-theme="dark"] .pm-msg::after{background:#322c1b;border-color:#6a5a2c;color:#f0cf70}' +
      '@media(max-width:1100px){.pm-sec{max-width:190px}.pm-stage{max-width:240px}.pm-msg{max-width:240px}}' +
      '@media(max-width:900px){.pol-motiv{padding:6px 10px;gap:7px}.pm-sec{max-width:140px;font-size:12px}.pm-stage{max-width:190px;font-size:11.5px}.pm-msg{display:none}body.has-motiv .wrap{padding-top:66px}body.has-motiv .sidebar{position:static;top:auto;max-height:none}body.has-motiv #chapter .sec,body.has-motiv #chapter h3.lh,body.has-motiv #chapter h4.lh2,body.has-motiv #chapter h5.lh3{scroll-margin-top:66px}}' +
      '@media print{.pol-motiv{display:none!important}body.has-motiv .wrap{padding-top:18px!important}}';
    document.head.appendChild(st);
  }
  function create() {
    if (!document.body || document.body.dataset.page !== "chapter") return;
    style();
    var bar = document.createElement("div");
    bar.className = "pol-motiv";
    bar.innerHTML = '<span class="pm-flag">🚩</span><span class="pm-sec">本章</span>' +
      '<span class="pm-stage">历史人物 · 阶段</span><div class="pm-bar"><i></i></div>' +
      '<span class="pm-pct">0%</span><div class="pm-msg" data-full=""><span class="pm-msg-t">正在加载鼓励故事…</span></div>';
    document.body.insertBefore(bar, document.body.firstChild);
    document.body.classList.add("has-motiv");
    refs = {
      sec: bar.querySelector(".pm-sec"), stage: bar.querySelector(".pm-stage"),
      pct: bar.querySelector(".pm-pct"), bar: bar.querySelector(".pm-bar>i"),
      msg: bar.querySelector(".pm-msg")
    };
    document.addEventListener("click", schedule, true);
    document.addEventListener("change", schedule, true);
    window.addEventListener("load", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    setTimeout(schedule, 700);
    update();
  }
  document.addEventListener("DOMContentLoaded", create);
  window.PolMotiv = { update: update };
})();
