(function () {
  "use strict";
  if (window.__EML_REPORT_LOADED__) return;
  window.__EML_REPORT_LOADED__ = true;
  var LOGKEY = "__study_eml_log_v1";
  var RETENTION_DAYS = 14;
  var SUBJECT = "思想政治理论";
  var RECIPIENTS = "1719215144@qq.com,lyhkarlisgodaurora@outlook.com";
  var origSet = Storage.prototype.setItem;

  function today() { var d = new Date(); function p(n) { return n < 10 ? "0" + n : "" + n; } return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function dayOf(ts) { var d = new Date(ts || Date.now()); function p(n) { return n < 10 ? "0" + n : "" + n; } return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function readLog() { try { return JSON.parse(localStorage.getItem(LOGKEY) || "{}") || {}; } catch (e) { return {}; } }
  function pruneLog(log) {
    try {
      var now = new Date(); now.setHours(0, 0, 0, 0);
      var cutoff = new Date(now.getTime()); cutoff.setDate(cutoff.getDate() - (RETENTION_DAYS - 1));
      Object.keys(log || {}).forEach(function (k) {
        var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(k);
        if (!m) return;
        var dt = new Date(+m[1], +m[2] - 1, +m[3]);
        if (dt.getTime() < cutoff.getTime()) delete log[k];
      });
    } catch (e) { }
    return log;
  }
  function writeLog(o) { try { pruneLog(o); origSet.call(localStorage, LOGKEY, JSON.stringify(o)); } catch (e) { } }
  function isNoise(k) { return /(^__)|(hw|hand|image|img|text|autobak|autosave|backup|theme|auth|login|token|session|user|visitor|password|pref|setting|ui|font|zoom|manifest|sidebar|streak|kpstats|srs|wrong|seen|tasks|plan|remind|passed|exambest)/i.test(k); }
  function isAnswerKey(k) { return /^pol_(quiz|prob)(:|$)/i.test(String(k)); }
  function kindOf(k) {
    var s = String(k).toLowerCase();
    if (/mcq/.test(s)) return "选择题";
    if (/judge/.test(s)) return "判断题";
    if (/fill/.test(s)) return "填空题";
    if (/self/.test(s)) return "自评题";
    if (/(^|_)(ck|cp)(:|$)/.test(s)) return "本页自测";
    if (/(^|_)fcans$/.test(s)) return "抽认卡";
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
    var no = String(k || "").toLowerCase();
    var mm = /ch\d+[a-z]?/.exec(no), cid = mm ? mm[0] : "";
    var C = window.CHAPTERS || {};
    if (cid && C[cid]) return C[cid].title || C[cid].name || C[cid].id || "";
    if (C[no]) return C[no].title || C[no].name || C[no].id || "";
    var M = (window.MANIFEST || []).slice().sort(function (a, b) { return String(b.id || "").length - String(a.id || "").length; });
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
  function parseJson(x) { try { return JSON.parse(x); } catch (e) { return null; } }
  function compactVal(v) {
    if (v == null) return "";
    if (typeof v === "object") { try { return JSON.stringify(v).slice(0, 140); } catch (e) { return ""; } }
    return String(v).slice(0, 100);
  }
  function diffDetails(oldRaw, newRaw) {
    var o = parseJson(oldRaw), n = parseJson(newRaw), out = [];
    if (n && typeof n === "object" && !Array.isArray(n)) {
      if (o && typeof o === "object" && !Array.isArray(o)) {
        Object.keys(n).forEach(function (sub) {
          if (JSON.stringify(o[sub]) !== JSON.stringify(n[sub])) out.push({ qid: sub, old: compactVal(o[sub]), value: compactVal(n[sub]) });
        });
      } else {
        Object.keys(n).forEach(function (sub) { out.push({ qid: sub, old: "", value: compactVal(n[sub]) }); });
      }
      if (out.length) return out;
    }
    out.push({ qid: "", old: compactVal(o), value: compactVal(n) });
    return out;
  }
  function qMap() {
    if (window.__EML_QUESTIONS) return window.__EML_QUESTIONS;
    var m = {};
    try {
      if (window.CHAPTERS) {
        Object.keys(window.CHAPTERS).forEach(function (cid) {
          var ch = window.CHAPTERS[cid];
          ["mcq", "judge", "fill", "short", "calc", "term"].forEach(function (k) {
            (ch[k] || []).forEach(function (q) { if (q && q.id) m[q.id] = { kind: k, text: q.q || q.term || "" }; });
          });
          (ch.modules || []).forEach(function (mod) {
            (mod.slides || []).forEach(function (sl) {
              if (sl.check) m[cid + "_s" + mod.i + "_" + sl.i] = { kind: sl.check.kind || "mcq", text: sl.check.q || sl.title || "" };
            });
          });
        });
      }
    } catch (e) { }
    window.__EML_QUESTIONS = m; return m;
  }
  Storage.prototype.setItem = function (k, v) {
    var oldRaw = null; try { oldRaw = this.getItem(k); } catch (e) { }
    origSet.call(this, k, v);
    try {
      if (k === LOGKEY || !isAnswerKey(k) || String(k).indexOf("__") === 0) return;
      var log = readLog(), d = today();
      if (!log[d]) log[d] = {};
      if (!log[d][k]) log[d][k] = { n: 0, last: 0, details: [] };
      if (!log[d][k].details) log[d][k].details = [];
      log[d][k].n++; log[d][k].last = Date.now();
      var bits = diffDetails(oldRaw, v);
      for (var i = 0; i < bits.length; i++) { bits[i].ts = Date.now(); log[d][k].details.push(bits[i]); }
      if (log[d][k].details.length > 300) log[d][k].details = log[d][k].details.slice(-300);
      writeLog(log);
    } catch (e) { }
  };

  function reportData() {
    var rawLog = pruneLog(readLog()); var rawDay = rawLog[today()] || {};
    var day = {};
    Object.keys(rawDay).forEach(function (k) { if (isAnswerKey(k)) day[k] = rawDay[k]; });
    var grouped = {}, rows = [], total = 0, details = [], qm = qMap();
    Object.keys(day).forEach(function (k) {
      var lab = labelOf(k), n = day[k].n || 0;
      if (!n) return;
      total += n;
      if (!grouped[lab]) grouped[lab] = { label: lab, count: 0, last: 0 };
      grouped[lab].count += n; grouped[lab].last = Math.max(grouped[lab].last, day[k].last || 0);
      var arr = (day[k].details || []).filter(function (x) { return x && x.ts && dayOf(x.ts) === today(); });
      if (!arr.length && day[k].last && dayOf(day[k].last) === today()) arr = [{ qid: "", old: "", value: "", ts: day[k].last }];
      arr.forEach(function (x) {
        var qid = x.qid || "";
        var info = qid && qm[qid] ? qm[qid] : null;
        var ct = chapterTitle(qid || k) || chapterTitle(k) || "";
        var no = qid ? ((qid.match(/(\d+)(?!.*\d)/) || [])[1] || "") : "";
        details.push({
          chapter: ct, module: lab, kind: kindOf(k) || (info && info.kind) || "",
          qid: qid, no: no, text: info ? info.text : "",
          value: x.value || "", ts: x.ts
        });
      });
    });
    details.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    var uniq = {}, uq = 0; details.forEach(function (x) { var uk = (x.qid || (x.chapter + "|" + x.module + "|" + x.value)); if (!uniq[uk]) { uniq[uk] = 1; uq++; } });
    Object.keys(grouped).forEach(function (k) { rows.push(grouped[k]); });
    rows.sort(function (a, b) { return b.count - a.count; });
    return { subject: SUBJECT, date: today(), site: document.title || location.hostname, url: location.href, totals: { events: total, questions: uq, rows: rows.length, details: details.length }, modules: rows, details: details, records: day, generatedAt: new Date().toISOString() };
  }
  function detailLine(d) {
    var chapter = d.chapter ? "[" + d.chapter + "] " : "";
    var no = d.no ? "第" + d.no + "题" : "";
    var qid = d.qid ? "（" + d.qid + "）" : "";
    var kind = d.kind ? d.kind + " · " : "";
    var text = d.text ? "：" + String(d.text).slice(0, 90) : "";
    var val = d.value ? " → 记录：" + String(d.value).slice(0, 80) : "";
    return "- " + chapter + (d.module || "") + " · " + kind + no + qid + text + val;
  }
  function reportText(d) {
    var L = ["科目：" + (d.subject || SUBJECT), d.site, "日期：" + d.date, "", "今日答题记录（仅统计实际作答，不含任务/错题本/间隔复习/备份等系统写入）", "作答次数合计：" + d.totals.events + "（去重题目：" + (d.totals.questions || 0) + " 题）"];
    if (!d.modules.length) { L.push("今日暂无答题记录。"); return L.join("\n"); }
    L.push("模块统计：");
    d.modules.forEach(function (r) { L.push("- " + r.label + "：" + r.count + " 次"); });
    if (d.details && d.details.length) {
      L.push("", "今日详细答题记录（同题多次作答合并显示）：");
      var groups = {}, order = [];
      d.details.slice(-300).forEach(function (x) {
        var key = x.qid || (x.module + "|" + x.value);
        if (!groups[key]) { groups[key] = { x: x, n: 0, ok: 0, bad: 0, last: "" }; order.push(key); }
        var g = groups[key]; g.n++;
        var v = parseJson(x.value), hasOk = v && typeof v === "object" && (typeof v.ok === "boolean" || typeof v.ok === "number");
        if (hasOk) { if (v.ok === true || v.ok === 1) g.ok++; else g.bad++; }
        if (v && typeof v === "object") { if (v.last != null) g.last = String(v.last); else if (v.a != null) g.last = String(v.a); }
      });
      order.forEach(function (key) {
        var g = groups[key], x = g.x;
        var chapter = x.chapter ? "[" + x.chapter + "] " : "";
        var no = x.no ? "第" + x.no + "题" : "";
        var qid = x.qid ? "（" + x.qid + "）" : "";
        var kind = x.kind ? x.kind + " · " : "";
        var text = x.text ? "：" + String(x.text).slice(0, 90) : "";
        var res = g.n + "次作答";
        if (g.ok + g.bad > 0) res += "（对" + g.ok + "次/错" + g.bad + "次）";
        if (g.last) res += "，最后一次：" + g.last;
        L.push("- " + chapter + (x.module || "") + " · " + kind + no + qid + text + "：" + res);
      });
    }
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
        cv.toBlob(function (blob) { resolve(blob ? new File([blob], SUBJECT + "-学习统计图表-" + d.date + ".png", { type: "image/png" }) : null); }, "image/png");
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
        var sub = SUBJECT + "学习统计（图表+JSON） " + d.date, L = [];
        L.push("To: " + RECIPIENTS.replace(/,/g, ", "));
        L.push("Subject: =?UTF-8?B?" + b64u(sub) + "?=");
        L.push("MIME-Version: 1.0"); L.push("X-Unsent: 1"); L.push('Content-Type: multipart/mixed; boundary="' + b1 + '"'); L.push("");
        L.push("--" + b1); L.push('Content-Type: multipart/alternative; boundary="' + b2 + '"'); L.push("");
        L.push("--" + b2); L.push("Content-Type: text/plain; charset=UTF-8"); L.push("Content-Transfer-Encoding: base64"); L.push(""); L.push(wrap(b64u(text)));
        L.push("--" + b2); L.push("Content-Type: text/html; charset=UTF-8"); L.push("Content-Transfer-Encoding: base64"); L.push(""); L.push(wrap(b64u(html))); L.push("--" + b2 + "--");
        L.push("--" + b1); L.push('Content-Type: image/png; name="chart.png"'); L.push("Content-Transfer-Encoding: base64"); L.push('Content-Disposition: attachment; filename="politics-chart-' + d.date + '.png"'); L.push(""); L.push(wrap(cb));
        L.push("--" + b1); L.push('Content-Type: application/json; name="records.json"'); L.push("Content-Transfer-Encoding: base64"); L.push('Content-Disposition: attachment; filename="politics-records-' + d.date + '.json"'); L.push(""); L.push(wrap(jb));
        L.push("--" + b1 + "--"); L.push("");
        var eml = new File([L.join("\r\n") + "\r\n"], SUBJECT + "-学习统计-" + d.date + ".eml", { type: "message/rfc822" });
        download(eml);
        alert("已生成邮件草稿 .eml：已添加 X-Unsent 草稿标记；若 Outlook/Thunderbird 仍以只读方式打开，请选择“编辑为新邮件/Edit as New Message”后再发送。");
      });
    });
  }
  function addUI() {
    if (document.getElementById("emlReportFab")) return;
    var box = document.createElement("div"); box.id = "emlReportFab";
    box.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:9998;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end";
    var b = document.createElement("button"); b.textContent = "📨 " + SUBJECT + " 报告(.eml)"; b.style.cssText = "background:#1f5c8b;color:#fff;border:0;border-radius:20px;padding:8px 12px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.2);cursor:pointer";
    b.onclick = makeEML;
    var j = document.createElement("button"); j.textContent = "📥 JSON"; j.style.cssText = "background:#fff;color:#1f5c8b;border:1px solid #1f5c8b;border-radius:20px;padding:8px 10px;font-size:13px;cursor:pointer";
    j.onclick = function () { var d = reportData(); download(new File([JSON.stringify(d, null, 2)], SUBJECT + "-学习做题记录-" + d.date + ".json", { type: "application/json" })); };
    box.appendChild(b); box.appendChild(j); document.body.appendChild(box);
    var top = document.createElement("div"); top.id = "emlReportTop";
    top.style.cssText = "margin:10px 0;padding:10px 12px;border:1px solid #cfe0f0;border-radius:10px;background:#f4f9ff;display:flex;align-items:center;gap:8px;flex-wrap:wrap";
    top.innerHTML = '<b style="color:#1f5c8b">📨 ' + SUBJECT + ' 学习报告：</b><span style="font-size:13px;color:#456">生成当天统计图表、详细题目记录 JSON 和 .eml 邮件草稿（本地保留最近14天）；打开后如为只读，请用“编辑为新邮件”后再发送。</span>';
    var tb = document.createElement("button"); tb.textContent = "生成 .eml 邮件草稿"; tb.style.cssText = "margin-left:auto;background:#1f5c8b;color:#fff;border:0;border-radius:16px;padding:6px 12px;font-size:13px;cursor:pointer"; tb.onclick = makeEML;
    var tj = document.createElement("button"); tj.textContent = "下载 JSON"; tj.style.cssText = "background:#fff;color:#1f5c8b;border:1px solid #1f5c8b;border-radius:16px;padding:6px 10px;font-size:13px;cursor:pointer"; tj.onclick = j.onclick;
    top.appendChild(tb); top.appendChild(tj);
    var wrap = document.querySelector(".wrap, main, #main, .container") || document.body;
    if (wrap.firstChild) wrap.insertBefore(top, wrap.firstChild); else wrap.appendChild(top);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addUI); else addUI();
})();
