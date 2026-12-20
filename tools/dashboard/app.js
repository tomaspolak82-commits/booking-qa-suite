(function () {
  'use strict';

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var key in attrs) {
        if (key === 'className') node.className = attrs[key];
        else if (key === 'textContent') node.textContent = attrs[key];
        else node.setAttribute(key, attrs[key]);
      }
    }
    if (children) {
      for (var i = 0; i < children.length; i += 1) {
        if (children[i] != null) node.appendChild(children[i]);
      }
    }
    return node;
  }

  function formatDateCs(iso) {
    var d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('cs-CZ', {
      timeZone: 'Europe/Prague',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function loadDashboardData() {
    var embedded = document.getElementById('dashboard-data');
    if (embedded && embedded.textContent.trim()) {
      return Promise.resolve(JSON.parse(embedded.textContent));
    }
    return fetch('./data.json').then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + ' při načítání data.json');
      return res.json();
    });
  }

  function renderHeader(data) {
    var note = document.getElementById('local-note');
    note.textContent =
      'Testy běží lokálně proti izolované databázi, data k datu ' +
      formatDateCs(data.meta.lastFullRun.finishedAt) +
      ' (testovaná aplikace ' + data.meta.appName + ').';

    var pills = document.getElementById('meta-pills');
    var items = [
      { label: 'Poslední běh celé sady', val: data.meta.lastFullRun.runId },
      { label: 'Datum běhu', val: formatDateCs(data.meta.lastFullRun.finishedAt) },
      { label: 'Commit aplikace', val: data.meta.appCommitShort }
    ];
    items.forEach(function (item) {
      pills.appendChild(el('div', { className: 'meta-pill' }, [
        el('span', { className: 'meta-pill-label', textContent: item.label }),
        el('span', { className: 'meta-pill-val', textContent: item.val })
      ]));
    });
  }

  function renderKpis(data) {
    var k = data.kpi;
    var grid = document.getElementById('kpi-grid');
    var cards = [
      {
        label: 'Testy celkem (aktuálně)',
        value: String(k.currentTestsTotal),
        sub: k.smokeTests + ' @smoke · ' + k.coreTests + ' @core',
        cls: 'text-accent'
      },
      {
        label: 'Poslední běh celé sady',
        value: k.lastFullRunPassed + ' / ' + k.lastFullRunTotal,
        sub: 'prošlo · ' + k.lastFullRunFailed + ' pádů (známé chyby)',
        cls: 'text-pass'
      },
      {
        label: 'Pokrytí kritérií (AK)',
        value: k.criteriaCoveragePct + ' %',
        sub: k.criteriaClosed + ' / ' + k.criteriaTotal + ' uzavřeno · ' + k.criteriaDeferred + ' odloženo',
        cls: 'text-pass'
      },
      {
        label: 'Počet test casů',
        value: String(k.testCasesTotal),
        sub: k.testCasesWithTests + ' s testem · ' + (k.testCasesTotal - k.testCasesAutomated) + ' kontrola kódu',
        cls: ''
      },
      {
        label: 'Nalezené chyby aplikace',
        value: String(k.bugsTotal),
        sub: k.bugsMedium + ' středních · ' + k.bugsLow + ' nízkých',
        cls: 'text-fail'
      }
    ];

    cards.forEach(function (c) {
      grid.appendChild(el('article', { className: 'kpi-card' }, [
        el('span', { className: 'kpi-label', textContent: c.label }),
        el('span', { className: 'kpi-value ' + c.cls, textContent: c.value }),
        el('span', { className: 'kpi-sub', textContent: c.sub })
      ]));
    });
  }

  function renderTrend(data) {
    var runs = data.trend;
    var wrap = document.getElementById('trend-wrap');
    var readout = document.getElementById('trend-readout');
    var range = document.getElementById('trend-range');

    if (!runs || runs.length === 0) {
      wrap.textContent = 'Žádné běhy celé sady k zobrazení.';
      return;
    }

    range.textContent = 'Zobrazeno posledních ' + runs.length + ' běhů celé sady';

    var W = 760;
    var H = 220;
    var padL = 48;
    var padR = 18;
    var padT = 18;
    var padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var minPct = Math.min.apply(null, runs.map(function (r) { return r.passRatePct; }));
    // Fixed 90-100 % axis so small differences are not visually exaggerated;
    // widen it in steps of 10 only when a run drops below 90 %.
    var yMin = Math.min(90, Math.floor(minPct / 10) * 10);
    var yMax = 100;

    function xFor(i) {
      if (runs.length === 1) return padL + plotW / 2;
      return padL + (i / (runs.length - 1)) * plotW;
    }

    function yFor(pct) {
      return padT + ((yMax - pct) / (yMax - yMin)) * plotH;
    }

    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'trend-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Graf úspěšnosti posledních ' + runs.length + ' běhů celé sady v procentech');

    [yMin, (yMin + yMax) / 2, yMax].forEach(function (val) {
      var y = yFor(val);
      var line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', padL);
      line.setAttribute('x2', W - padR);
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      line.setAttribute('stroke', '#263249');
      line.setAttribute('stroke-dasharray', '4 4');
      svg.appendChild(line);

      var label = document.createElementNS(ns, 'text');
      label.setAttribute('x', padL - 8);
      label.setAttribute('y', y + 4);
      label.setAttribute('text-anchor', 'end');
      label.setAttribute('fill', '#94a3b8');
      label.setAttribute('font-size', '11');
      label.setAttribute('font-family', 'monospace');
      label.textContent = val.toFixed(0) + '%';
      svg.appendChild(label);
    });

    var pts = runs.map(function (r, i) {
      return xFor(i).toFixed(1) + ',' + yFor(r.passRatePct).toFixed(1);
    }).join(' ');

    var poly = document.createElementNS(ns, 'polyline');
    poly.setAttribute('fill', 'none');
    poly.setAttribute('stroke', '#38bdf8');
    poly.setAttribute('stroke-width', '2.5');
    poly.setAttribute('points', pts);
    svg.appendChild(poly);

    runs.forEach(function (r, i) {
      var cx = xFor(i);
      var cy = yFor(r.passRatePct);
      var circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', cx);
      circle.setAttribute('cy', cy);
      circle.setAttribute('r', '5');
      circle.setAttribute('fill', r.failed === 0 ? '#22c55e' : '#38bdf8');
      circle.setAttribute('stroke', '#090d16');
      circle.setAttribute('stroke-width', '2');
      circle.setAttribute('tabindex', '0');
      circle.setAttribute('role', 'button');
      circle.setAttribute(
        'aria-label',
        'Běh ' + r.runId + ': ' + r.passed + ' z ' + r.total + ' (' + r.passRatePct + ' %)'
      );

      function show() {
        readout.textContent =
          r.runId + ' · ' + formatDateCs(r.startedAt) + ' · ' +
          r.passed + '/' + r.total + ' prošlo (' + r.passRatePct + ' %), ' + r.failed + ' selhalo';
      }
      circle.addEventListener('mouseenter', show);
      circle.addEventListener('focus', show);
      circle.addEventListener('click', show);
      svg.appendChild(circle);
    });

    var firstLabel = document.createElementNS(ns, 'text');
    firstLabel.setAttribute('x', padL);
    firstLabel.setAttribute('y', H - 8);
    firstLabel.setAttribute('fill', '#94a3b8');
    firstLabel.setAttribute('font-size', '11');
    firstLabel.setAttribute('font-family', 'monospace');
    firstLabel.textContent = runs[0].startedAt.slice(0, 10);
    svg.appendChild(firstLabel);

    var lastLabel = document.createElementNS(ns, 'text');
    lastLabel.setAttribute('x', W - padR);
    lastLabel.setAttribute('y', H - 8);
    lastLabel.setAttribute('text-anchor', 'end');
    lastLabel.setAttribute('fill', '#94a3b8');
    lastLabel.setAttribute('font-size', '11');
    lastLabel.setAttribute('font-family', 'monospace');
    lastLabel.textContent = runs[runs.length - 1].startedAt.slice(0, 10);
    svg.appendChild(lastLabel);

    wrap.appendChild(svg);
  }

  function statusLabelCs(status) {
    if (status === 'passed') return 'prošlo';
    if (status === 'failed') return 'chyba aplikace';
    return 'odloženo';
  }

  function renderCoverageMap(data) {
    var container = document.getElementById('coverage-tree');
    var searchInput = document.getElementById('search-input');
    var statusEl = document.getElementById('search-status');
    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
    var activeFilter = 'all';

    function matchesFilterAndQuery(item, ak, test, q) {
      if (activeFilter === 'failed' && test.status !== 'failed') return false;
      if (activeFilter === 'core' && test.tiers.indexOf('core') === -1) return false;
      if (activeFilter === 'deferred') return false;
      if (!q) return true;
      var haystack = [
        item.id, item.title, ak.id, ak.label, ak.text,
        test.title, test.file, test.bugId || '', test.tc.join(' '), test.tiers.join(' ')
      ].join(' ').toLowerCase();
      return haystack.indexOf(q) !== -1;
    }

    function akMatches(item, ak, q) {
      if (activeFilter === 'deferred') {
        if (ak.status !== 'deferred') return false;
        if (!q) return true;
        return (item.id + ' ' + item.title + ' ' + ak.id + ' ' + ak.text).toLowerCase().indexOf(q) !== -1;
      }
      if (ak.tests.length === 0) {
        if (activeFilter !== 'all') return false;
        if (!q) return true;
        return (item.id + ' ' + item.title + ' ' + ak.id + ' ' + ak.text).toLowerCase().indexOf(q) !== -1;
      }
      return ak.tests.some(function (t) { return matchesFilterAndQuery(item, ak, t, q); });
    }

    function draw(forceExpand) {
      var q = searchInput.value.trim().toLowerCase();
      var autoExpand = forceExpand === true || q.length > 0 || activeFilter !== 'all';
      container.innerHTML = '';

      var shownStories = 0;
      var shownAks = 0;
      var shownTests = 0;

      data.coverageMap.forEach(function (areaGroup) {
        var matchingItems = [];
        areaGroup.items.forEach(function (item) {
          var matchingAks = item.criteria.filter(function (ak) { return akMatches(item, ak, q); });
          if (matchingAks.length > 0) matchingItems.push({ item: item, aks: matchingAks });
        });
        if (matchingItems.length === 0) return;

        var areaBlock = el('section', { className: 'area-block' });
        areaBlock.appendChild(el('div', { className: 'area-header' }, [
          el('h3', { className: 'area-title', textContent: areaGroup.area }),
          el('span', { className: 'area-stats', textContent: matchingItems.length + ' položek' })
        ]));

        var storyList = el('div', { className: 'story-list' });
        matchingItems.forEach(function (entry) {
          var item = entry.item;
          var aks = entry.aks;
          shownStories += 1;

          var storyEl = el('div', { className: 'story-item' });
          var akPanelId = 'panel-' + item.id;
          var expanded = autoExpand && forceExpand !== false;

          var toggleBtn = el('button', {
            type: 'button',
            className: 'tree-toggle',
            'aria-expanded': expanded ? 'true' : 'false',
            'aria-controls': akPanelId
          }, [
            el('span', { className: 'tree-left' }, [
              el('span', { className: 'chevron', textContent: '▶', 'aria-hidden': 'true' }),
              el('span', { className: 'id-chip status-' + item.status, textContent: item.id }),
              el('span', { className: 'story-name', textContent: item.title })
            ]),
            el('span', {
              className: 'tree-right',
              textContent: item.akClosed + '/' + item.akTotal + ' AK · ' + item.tcTotal + ' TC'
            })
          ]);

          var akPanel = el('div', { id: akPanelId, className: 'ak-panel' });
          if (!expanded) akPanel.hidden = true;

          toggleBtn.addEventListener('click', function () {
            var isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
            toggleBtn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
            akPanel.hidden = isOpen;
          });

          aks.forEach(function (ak) {
            shownAks += 1;
            var visibleTests = ak.tests.filter(function (t) { return matchesFilterAndQuery(item, ak, t, q); });
            if (activeFilter === 'all' && q && visibleTests.length === 0) visibleTests = ak.tests;
            shownTests += visibleTests.length;

            var akItem = el('div', { className: 'ak-item' });
            var testPanelId = 'panel-' + ak.id.replace('/', '-');
            var akExpanded = (q.length > 0 || activeFilter !== 'all' || forceExpand === true) && forceExpand !== false;

            var akBtn = el('button', {
              type: 'button',
              className: 'tree-toggle ak-toggle',
              'aria-expanded': akExpanded ? 'true' : 'false',
              'aria-controls': testPanelId
            }, [
              el('span', { className: 'tree-left' }, [
                el('span', { className: 'chevron', textContent: '▶', 'aria-hidden': 'true' }),
                el('span', { className: 'id-chip status-' + ak.status, textContent: ak.label }),
                el('span', { className: 'story-name', textContent: ak.text })
              ]),
              el('span', {
                className: 'tree-right',
                textContent: ak.status === 'deferred'
                  ? 'odloženo (ověřeno v jiné dávce)'
                  : visibleTests.length + ' testů · ' + statusLabelCs(ak.status)
              })
            ]);

            var testList = el('div', { id: testPanelId, className: 'test-list' });
            if (!akExpanded) testList.hidden = true;

            akBtn.addEventListener('click', function () {
              var isOpen = akBtn.getAttribute('aria-expanded') === 'true';
              akBtn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
              testList.hidden = isOpen;
            });

            if (visibleTests.length === 0) {
              testList.appendChild(el('div', {
                className: 'test-file',
                textContent: 'Žádný přímý test s tímto tagem (odložené AK).'
              }));
            } else {
              visibleTests.forEach(function (t) {
                var tagsWrap = el('span', { className: 'test-tags' });
                tagsWrap.appendChild(el('span', {
                  className: 'id-chip status-' + (t.status === 'passed' ? 'passed' : 'failed'),
                  textContent: t.status === 'passed' ? 'PASS' : 'FAIL'
                }));
                t.tc.forEach(function (tcId) {
                  tagsWrap.appendChild(el('span', { className: 'mini-tag', textContent: tcId }));
                });
                t.tiers.forEach(function (tier) {
                  tagsWrap.appendChild(el('span', {
                    className: 'mini-tag' + (tier === 'core' ? ' mini-tag-core' : ''),
                    textContent: '@' + tier
                  }));
                });
                if (t.bugId) {
                  tagsWrap.appendChild(el('a', {
                    className: 'id-chip status-failed',
                    href: '#bug-' + t.bugId,
                    textContent: t.bugId
                  }));
                }

                testList.appendChild(el('div', { className: 'test-row' }, [
                  el('div', { className: 'test-main' }, [
                    tagsWrap,
                    el('span', { textContent: t.title })
                  ]),
                  el('span', { className: 'test-file', textContent: t.file })
                ]));
              });
            }

            akItem.appendChild(akBtn);
            akItem.appendChild(testList);
            akPanel.appendChild(akItem);
          });

          storyEl.appendChild(toggleBtn);
          storyEl.appendChild(akPanel);
          storyList.appendChild(storyEl);
        });

        areaBlock.appendChild(storyList);
        container.appendChild(areaBlock);
      });

      statusEl.textContent =
        'Zobrazeno: ' + shownStories + ' položek · ' + shownAks + ' AK · ' + shownTests + ' vazeb na testy';
      if (shownStories === 0) {
        container.appendChild(el('p', {
          className: 'section-desc',
          textContent: 'Žádná položka neodpovídá zadanému filtru nebo hledání.'
        }));
      }
    }

    searchInput.addEventListener('input', function () { draw(null); });
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeFilter = btn.getAttribute('data-filter');
        filterButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        draw(null);
      });
    });

    document.getElementById('btn-expand-all').addEventListener('click', function () { draw(true); });
    document.getElementById('btn-collapse-all').addEventListener('click', function () { draw(false); });
    draw(false);
    window.CoreLink.bind(filterButtons, document.getElementById('coverage-heading'));
  }

  function renderBugs(data) {
    var grid = document.getElementById('bugs-grid');
    var repoBase = data.meta.suiteRepoUrl + '/blob/main/';

    data.bugs.forEach(function (bug) {
      var sevClass = bug.severity === 'nízká' ? 'bug-sev bug-sev-low' : 'bug-sev';
      var testListText = bug.tests.map(function (t) {
        return t.file + (t.failLine ? ':' + t.failLine : '');
      }).join(', ');

      grid.appendChild(el('article', { className: 'bug-card', id: 'bug-' + bug.id }, [
        el('div', { className: 'bug-head' }, [
          el('span', { className: 'bug-id', textContent: bug.id + ' · ' + bug.ak }),
          el('span', { className: sevClass, textContent: 'závažnost: ' + bug.severity })
        ]),
        el('h3', { className: 'bug-title', textContent: bug.title }),
        el('div', { className: 'bug-meta', textContent: 'Testy: ' + testListText }),
        el('a', {
          href: repoBase + bug.file,
          target: '_blank',
          rel: 'noopener noreferrer',
          textContent: 'Otevřít záznam ' + bug.id + ' na GitHubu →'
        })
      ]));
    });
  }

  function renderFooter(data) {
    document.getElementById('footer-source').textContent =
      'Čísla vygenerována skriptem tools/dashboard/build.mjs z reports/runs/, docs/coverage.md (' +
      data.meta.coverageGeneratedAt + '), docs/user-stories/, docs/test-cases/ a docs/bugs/.';
    document.getElementById('footer-repo-link').setAttribute('href', data.meta.suiteRepoUrl);
  }

  loadDashboardData()
    .then(function (data) {
      renderHeader(data);
      renderKpis(data);
      renderTrend(data);
      renderCoverageMap(data);
      renderBugs(data);
      renderFooter(data);
    })
    .catch(function (err) {
      document.getElementById('local-note').textContent = 'Chyba při načítání dat dashboardu: ' + err.message;
    });
})();
