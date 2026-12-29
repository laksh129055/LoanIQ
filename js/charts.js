/* Crisp grayscale SVG charts and ledger visualizations (zero external chart libs) */
(function (global) {
  'use strict';

  function esc(v) {
    return global.LoanIQData.esc(v);
  }

  function renderBars(rows, opts) {
    opts = opts || {};
    var max = opts.max || Math.max.apply(null, rows.map(function (r) { return r.value; })) || 1;
    var showCutoff = typeof opts.cutoff === 'number';
    var cutoffPct = showCutoff ? Math.max(0, Math.min(100, (opts.cutoff / max) * 100)) : null;

    return (
      '<div class="metric-bars">' +
      rows.map(function (r) {
        var width = Math.max(0, Math.min(100, (r.value / max) * 100));
        var active = showCutoff && r.value >= opts.cutoff;
        return (
          '<div class="metric-bar-row" data-bar-label="' + esc(r.label) + '" data-bar-value="' + esc(r.display) + '">' +
          '<span class="metric-bar-label">' + esc(r.label) + '</span>' +
          '<span class="metric-bar-track">' +
          '<i class="metric-bar-fill' + (active ? ' is-above' : '') + '" style="width:' + width.toFixed(2) + '%"></i>' +
          (showCutoff ? '<em class="metric-bar-cut" style="left:' + cutoffPct.toFixed(2) + '%" aria-hidden="true"></em>' : '') +
          '</span>' +
          '<span class="metric-bar-val">' + esc(r.display) + '</span>' +
          '</div>'
        );
      }).join('') +
      '</div>'
    );
  }

  function renderDtiBoxPlot(quartiles) {
    var w = 640;
    var h = 216;
    var padL = 112;
    var padR = 32;
    var plotW = w - padL - padR;
    var minDomain = 0.05;
    var maxDomain = 0.65;

    function x(v) {
      return padL + ((v - minDomain) / (maxDomain - minDomain)) * plotW;
    }

    var ticks = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
    var grid = ticks.map(function (t) {
      var tx = x(t).toFixed(1);
      return (
        '<line x1="' + tx + '" y1="24" x2="' + tx + '" y2="168" stroke="var(--rule)" stroke-width="1" stroke-dasharray="2 4" />' +
        '<text x="' + tx + '" y="192" text-anchor="middle" fill="var(--ink-mute)" font-family="Archivo,sans-serif" font-size="11">' + t.toFixed(2) + '</text>'
      );
    }).join('');

    var rows = quartiles.map(function (q, idx) {
      var cy = idx === 0 ? 64 : 128;
      var xMin = x(q.min).toFixed(1);
      var xQ1 = x(q.q1).toFixed(1);
      var xMed = x(q.median).toFixed(1);
      var xQ3 = x(q.q3).toFixed(1);
      var xMax = x(q.max).toFixed(1);
      var boxW = (x(q.q3) - x(q.q1)).toFixed(1);
      var boxFill = idx === 0 ? 'var(--surface-alt)' : 'var(--ink)';
      var medStroke = idx === 0 ? 'var(--ink)' : 'var(--paper)';

      return (
        '<g class="boxplot-row">' +
        '<text x="0" y="' + (cy + 4) + '" fill="var(--ink)" font-family="Archivo,sans-serif" font-size="12" letter-spacing="0.06em">' + esc(q.outcome.toUpperCase()) + '</text>' +
        '<line x1="' + xMin + '" y1="' + cy + '" x2="' + xMax + '" y2="' + cy + '" stroke="var(--ink-mute)" stroke-width="1" />' +
        '<line x1="' + xMin + '" y1="' + (cy - 10) + '" x2="' + xMin + '" y2="' + (cy + 10) + '" stroke="var(--ink)" stroke-width="1" />' +
        '<line x1="' + xMax + '" y1="' + (cy - 10) + '" x2="' + xMax + '" y2="' + (cy + 10) + '" stroke="var(--ink)" stroke-width="1" />' +
        '<rect x="' + xQ1 + '" y="' + (cy - 18) + '" width="' + boxW + '" height="36" fill="' + boxFill + '" stroke="var(--ink)" stroke-width="1" />' +
        '<line x1="' + xMed + '" y1="' + (cy - 18) + '" x2="' + xMed + '" y2="' + (cy + 18) + '" stroke="' + medStroke + '" stroke-width="2" />' +
        '<text x="' + xMed + '" y="' + (cy - 26) + '" text-anchor="middle" fill="var(--ink-mute)" font-family="Archivo,sans-serif" font-size="10">MED ' + q.median.toFixed(2) + '</text>' +
        '</g>'
      );
    }).join('');

    return (
      '<svg class="svg-chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Debt-to-income quartile distribution comparing rejected and approved outcomes">' +
      grid +
      rows +
      '<line x1="' + padL + '" y1="168" x2="' + (w - padR) + '" y2="168" stroke="var(--ink)" stroke-width="1" />' +
      '</svg>'
    );
  }

  /* Signed log-odds contribution plot for live applicant breakdown */
  function renderContributions(terms) {
    var maxAbs = Math.max.apply(null, terms.map(function (t) { return Math.abs(t.value); })) || 1;
    maxAbs = Math.max(maxAbs, 1.2);

    return (
      '<div class="contrib-list" role="list">' +
      terms.map(function (t) {
        var positive = t.value >= 0;
        var pct = Math.min(48, (Math.abs(t.value) / maxAbs) * 48);
        var style = positive
          ? 'left:50%;width:' + pct.toFixed(2) + '%;'
          : 'right:50%;width:' + pct.toFixed(2) + '%;';
        var sign = t.value > 0 ? '+' : '';
        return (
          '<div class="contrib-row" role="listitem">' +
          '<span class="contrib-name">' + esc(t.label) + '</span>' +
          '<span class="contrib-track" aria-hidden="true">' +
          '<em class="contrib-zero"></em>' +
          '<i class="contrib-bar ' + (positive ? 'is-pos' : 'is-neg') + '" style="' + style + '"></i>' +
          '</span>' +
          '<span class="contrib-num">' + sign + t.value.toFixed(2) + '</span>' +
          '</div>'
        );
      }).join('') +
      '</div>'
    );
  }

  /* Real holdout threshold sensitivity SVG */
  function renderThresholdCurve(activeTh) {
    var w = 640;
    var h = 256;
    var padL = 48;
    var padR = 24;
    var padT = 48;
    var padB = 40;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;

    function x(th) {
      return padL + ((th - 0.1) / 0.8) * plotW;
    }
    function y(pct) {
      return padT + (1 - pct / 100) * plotH;
    }

    var ptsRec = [];
    var ptsPre = [];
    for (var i = 0; i <= 40; i++) {
      var t = 0.1 + (0.8 * i) / 40;
      var est = global.LoanIQData.estimateThresholdMetrics(t);
      ptsRec.push(x(t).toFixed(1) + ',' + y(est.recall).toFixed(1));
      ptsPre.push(x(t).toFixed(1) + ',' + y(est.precision).toFixed(1));
    }

    var cx = x(activeTh).toFixed(1);
    var cur = global.LoanIQData.estimateThresholdMetrics(activeTh);

    var yGrid = [25, 50, 75, 100].map(function (v) {
      var yy = y(v).toFixed(1);
      return (
        '<line x1="' + padL + '" y1="' + yy + '" x2="' + (w - padR) + '" y2="' + yy + '" stroke="var(--rule)" stroke-width="1" />' +
        '<text x="' + (padL - 8) + '" y="' + (parseFloat(yy) + 4) + '" text-anchor="end" fill="var(--ink-mute)" font-family="Archivo,sans-serif" font-size="10">' + v + '%</text>'
      );
    }).join('');

    var xTicks = [0.1, 0.3, 0.5, 0.7, 0.9].map(function (t) {
      return '<text x="' + x(t).toFixed(1) + '" y="' + (h - 12) + '" text-anchor="middle" fill="var(--ink-mute)" font-family="Archivo,sans-serif" font-size="10">' + t.toFixed(1) + '</text>';
    }).join('');

    return (
      '<svg class="svg-chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Real Logistic Regression holdout precision and recall trade-off across approval thresholds">' +
      yGrid +
      xTicks +
      '<line x1="' + padL + '" y1="' + (h - padB) + '" x2="' + (w - padR) + '" y2="' + (h - padB) + '" stroke="var(--ink)" stroke-width="1" />' +
      '<polyline fill="none" stroke="var(--ink)" stroke-width="1.5" points="' + ptsPre.join(' ') + '" />' +
      '<polyline fill="none" stroke="var(--ink-mute)" stroke-width="1.5" stroke-dasharray="5 4" points="' + ptsRec.join(' ') + '" />' +
      '<line x1="' + cx + '" y1="' + padT + '" x2="' + cx + '" y2="' + (h - padB) + '" stroke="var(--ink)" stroke-width="1" />' +
      '<rect x="' + (parseFloat(cx) - 4) + '" y="' + (y(cur.precision) - 4) + '" width="8" height="8" fill="var(--ink)" />' +
      '<rect x="' + (parseFloat(cx) - 4) + '" y="' + (y(cur.recall) - 4) + '" width="8" height="8" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.5" />' +
      '<line x1="' + padL + '" y1="16" x2="' + (padL + 24) + '" y2="16" stroke="var(--ink)" stroke-width="1.5" />' +
      '<rect x="' + (padL + 8) + '" y="12" width="8" height="8" fill="var(--ink)" />' +
      '<text x="' + (padL + 32) + '" y="20" fill="var(--ink)" font-family="Archivo,sans-serif" font-size="10" letter-spacing="0.06em">PRECISION</text>' +
      '<line x1="' + (padL + 132) + '" y1="16" x2="' + (padL + 156) + '" y2="16" stroke="var(--ink-mute)" stroke-width="1.5" stroke-dasharray="5 4" />' +
      '<rect x="' + (padL + 140) + '" y="12" width="8" height="8" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.5" />' +
      '<text x="' + (padL + 164) + '" y="20" fill="var(--ink-mute)" font-family="Archivo,sans-serif" font-size="10" letter-spacing="0.06em">RECALL</text>' +
      '</svg>'
    );
  }

  global.LoanIQCharts = {
    renderBars: renderBars,
    renderDtiBoxPlot: renderDtiBoxPlot,
    renderContributions: renderContributions,
    renderThresholdCurve: renderThresholdCurve
  };
})(window);
