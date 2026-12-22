(function () {
  "use strict";
  if (window.__EML_REPORT_LOADED__) return;
  window.__EML_REPORT_LOADED__ = true;
  var LOGKEY = "__study_eml_log_v1";
  var SUBJECT = "思想政治理论";
  var RECIPIENTS = "1719215144@qq.com,lyhkarlisgodaurora@outlook.com";
  var origSet = Storage.prototype.setItem;

  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function readLog() { try { return JSON.parse(localStorage.getItem(LOGKEY) || "{}") || {}; } catch (e) { return {}; } }
  function writeLog(o) { try { origSet.call(localStorage, LOGKEY, JSON.stringify(o)); } catch (e) { } }
  function isNoise(k) { return /(^__)|(hw|hand|image|img|fcans|text|autosave|backup)/i.test(k); }
  function kindOf(k) {
    var s = String(k).toLowerCase();
    if (/mcq/.test(s)) return "选择题";
    if (/judge/.test(s)) return "判断题";
    if (/fill/.test(s)) return "填空题";
    if (/self/.test(s)) return "自评题";
    if (/\/ck|_ck|ck:/.test(s)) return "本页自测";
    if (/seen/.test(s)) return "阅读标记";
    if (/wrong/.test(s)) return "错题本";
    if (/vbook/.test(s)) return "生词本";
    if (/quiz/.test(s)) return "本节自测";
    if (/prob/.test(s)) return "练习题";
    if (/q660/.test(s)) return "660题";
    if (/marks/.test(s)) return "章节标记";
    if (/mistake|reasons/.test(s)) return "错因/复习";
    if (/srs/.test(s)) return "间隔复习";
    if (/tasks|plan/.test(s)) return "学习任务";
    if (/answer|record|done/.test(s)) return "答题记录";
    return "";
  }
  function chapterTitle(k) {
    var M = window.MANIFEST || [], no = String(k).toLowerCase();
    for (var i = 0; i < M.length; i++) {
      var id = String(M[i].id || "").toLowerCase();
      if (id && no.indexOf(id) >= 0) return M[i].title || M[i].id;
    }
    return "";
  }
  function labelOf(k) {
    var t = chapterTitle(k), kind = kindOf(k);
    if (t && kind) return t + " · " + kind;
    if (t) return t;
    if (kind) return kind;
    return String(k).replace(/^[a-z]+_/i, "");
  }
  Storage.prototype.setItem = function (k, v) {
    origSet.call(this, k, v);
    try {
      if (k === LOGKEY || isNoise(k) || String(k).indexOf("__") === 0) return;
      var log = readLog(), d = today();
      if (!log[d]) log[d] = {};
      if (!log[d][k]) log[d][k] = { n: 0, last: 0 };
      log[d][k].n++; log[d][k].last = Date.now();
      writeLog(log);
    } catch (e) { }
  };

  function reportData() {
    var day = readLog()[today()] || {};
    var grouped = {}, rows = [], total = 0;
    Object.keys(day).forEach(function (k) {
      var lab = labelOf(k), n = day[k].n || 0;
      if (!n) return;
      total += n;
      if (!grouped[lab]) grouped[lab] = { label: lab, count: 0, last: 0 };
      grouped[lab].count += n; grouped[lab].last = Math.max(grouped[lab].last, day[k].last || 0);
    });
    Object.keys(grouped).forEach(function (k) { rows.push(grouped[k]); });
    rows.sort(function (a, b) { return b.count - a.count; });
    return { subject: SUBJECT, date: today(), site: document.title || location.hostname, url: location.href, totals: { events: total, rows: rows.length }, modules: rows, records: day, generatedAt: new Date().toISOString() };
  }
  function reportText(d) {
    var L = ["科目：" + (d.subject || SUBJECT), d.site, "日期：" + d.date, "", "今日记录次数合计：" + d.totals.events];
    if (!d.modules.length) { L.push("今日暂无做题/学习记录。"); return L.join("\n"); }
    d.modules.forEach(function (r) { L.push("- " + r.label + "：" + r.count + " 次"); });
    return L.join("\n");
  }
  function makeChart(d) {
    return new Promise(function (resolve) {
      try {
        var rows = d.modules || [], W = 1100, top = 110, rowH = 32, H = Math.max(420, top + Math.min(rows.length, 28) * rowH + 50);
        var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        var c = cv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#1f5c8b"; c.font = "bold 32px sans-serif"; c.fillText(SUBJECT + " 今日学习统计", 36, 48);
        c.fillStyle = "#334"; c.font = "18px sans-serif"; c.fillText((d.site || "") + " · " + d.date + " · 记录 " + d.totals.events + " 次", 36, 78);
        if (!rows.length) { c.fillStyle = "#666"; c.font = "22px sans-serif"; c.fillText("今日暂无学习记录", 36, 150); }
        var max = Math.max.apply(null, rows.map(function (r) { return r.count; }).concat([1]));
        rows.slice(0, 28).forEach(function (r, i) {
          var y = top + i * rowH;
          c.fillStyle = i % 2 ? "#fff" : "#f6f9fc"; c.fillRect(28, y, W - 56, rowH - 2);
          var lab = String(r.label || ""); if (lab.length > 34) lab = lab.slice(0, 33) + "…";
          c.fillStyle = "#233"; c.font = "15px sans-serif"; c.fillText(lab, 36, y + 21);
          var bw = Math.max(2, Math.round((W - 470) * r.count / max));
          c.fillStyle = "#4f8fbf"; c.fillRect(560, y + 8, bw, 14);
          c.fillStyle = "#233"; c.fillText(String(r.count), 560 + bw + 8, y + 21);
        });
        cv.toBlob(function (blob) { resolve(blob ? new File([blob], "学习统计图表-" + d.date + ".png", { type: "image/png" }) : null); }, "image/png");
      } catch (e) { resolve(null); }
    });
  }
  function b64u(s) { return btoa(unescape(encodeURIComponent(String(s)))); }
  function wrap(b) { return String(b).replace(/(.{76})/g, "$1\r\n"); }
  function fileB64(f) { return new Promise(function (res) { if (!f) return res(""); var r = new FileReader(); r.onload = function () { var s = String(r.result || ""); res(s.indexOf(",") >= 0 ? s.split(",")[1] : s); }; r.onerror = function () { res(""); }; r.readAsDataURL(f); }); }
  function download(f) { if (!f) return; var a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function makeEML() {
    var d = reportData();
    return makeChart(d).then(function (chart) {
      var json = JSON.stringify(d, null, 2);
      var jf = new File([json], SUBJECT + "-学习做题记录-" + d.date + ".json", { type: "application/json" });
      var text = reportText(d), html = '<!doctype html><html><body><h2>' + SUBJECT + ' 今日学习统计</h2><pre style="white-space:pre-wrap">' + text.replace(/&/g, "&amp;").replace(/</g, "&lt;") + '</pre><p>图表和 JSON 做题记录见附件。</p></body></html>';
      return Promise.all([fileB64(jf), fileB64(chart)]).then(function (a) {
        var jb = a[0], cb = a[1], b1 = "----=_Mix_" + Date.now(), b2 = "----=_Alt_" + Date.now();
        var sub = SUBJECT + " 学习统计（图表+JSON） " + d.date, L = [];
        L.push("To: " + RECIPIENTS.replace(/,/g, ", "));
        L.push("Subject: =?UTF-8?B?" + b64u(sub) + "?=");
        L.push("MIME-Version: 1.0"); L.push('Content-Type: multipart/mixed; boundary="' + b1 + '"'); L.push("");
        L.push("--" + b1); L.push('Content-Type: multipart/alternative; boundary="' + b2 + '"'); L.push("");
        L.push("--" + b2); L.push("Content-Type: text/plain; charset=UTF-8"); L.push("Content-Transfer-Encoding: base64"); L.push(""); L.push(wrap(b64u(text)));
        L.push("--" + b2); L.push("Content-Type: text/html; charset=UTF-8"); L.push("Content-Transfer-Encoding: base64"); L.push(""); L.push(wrap(b64u(html))); L.push("--" + b2 + "--");
        L.push("--" + b1); L.push('Content-Type: image/png; name="chart.png"'); L.push("Content-Transfer-Encoding: base64"); L.push('Content-Disposition: attachment; filename="study-chart-' + d.date + '.png"'); L.push(""); L.push(wrap(cb));
        L.push("--" + b1); L.push('Content-Type: application/json; name="records.json"'); L.push("Content-Transfer-Encoding: base64"); L.push('Content-Disposition: attachment; filename="study-records-' + d.date + '.json"'); L.push(""); L.push(wrap(jb));
        L.push("--" + b1 + "--"); L.push("");
        var eml = new File([L.join("\r\n") + "\r\n"], SUBJECT + "-学习统计-" + d.date + ".eml", { type: "message/rfc822" });
        download(eml);
        alert("已生成邮件草稿 .eml：双击打开后确认收件人，点击发送即可（含图表和 JSON 附件）。");
      });
    });
  }
  function addUI() {
    if (document.getElementById("emlReportFab")) return;
    var box = document.createElement("div"); box.id = "emlReportFab";
    box.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:9998;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end";
    var b = document.createElement("button"); b.textContent = "📨 思想政治理论报告(.eml)"; b.style.cssText = "background:#1f5c8b;color:#fff;border:0;border-radius:20px;padding:8px 12px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.2);cursor:pointer";
    b.onclick = makeEML;
    var j = document.createElement("button"); j.textContent = "📥 JSON"; j.style.cssText = "background:#fff;color:#1f5c8b;border:1px solid #1f5c8b;border-radius:20px;padding:8px 10px;font-size:13px;cursor:pointer";
    j.onclick = function () { var d = reportData(); download(new File([JSON.stringify(d, null, 2)], "学习做题记录-" + d.date + ".json", { type: "application/json" })); };
    box.appendChild(b); box.appendChild(j); document.body.appendChild(box);
    var top = document.createElement("div"); top.id = "emlReportTop";
    top.style.cssText = "margin:10px 0;padding:10px 12px;border:1px solid #cfe0f0;border-radius:10px;background:#f4f9ff;display:flex;align-items:center;gap:8px;flex-wrap:wrap";
    top.innerHTML = '<b style="color:#1f5c8b">📨 思想政治理论学习报告：</b><span style="font-size:13px;color:#456">生成当天统计图表和 JSON 的 .eml 邮件草稿，打开后点击发送即可。</span>';
    var tb = document.createElement("button"); tb.textContent = "生成 .eml 邮件草稿"; tb.style.cssText = "margin-left:auto;background:#1f5c8b;color:#fff;border:0;border-radius:16px;padding:6px 12px;font-size:13px;cursor:pointer"; tb.onclick = makeEML;
    var tj = document.createElement("button"); tj.textContent = "下载 JSON"; tj.style.cssText = "background:#fff;color:#1f5c8b;border:1px solid #1f5c8b;border-radius:16px;padding:6px 10px;font-size:13px;cursor:pointer"; tj.onclick = j.onclick;
    top.appendChild(tb); top.appendChild(tj);
    var wrap = document.querySelector(".wrap, main, #main, .container") || document.body;
    if (wrap.firstChild) wrap.insertBefore(top, wrap.firstChild); else wrap.appendChild(top);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addUI); else addUI();
})();
