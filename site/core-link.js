// Shareable link to the @core layer of the coverage map.
// An address ending in #core turns on the @core filter (on load and on hashchange) and scrolls to the map;
// a click on @core writes #core into the address, any other filter removes it.
(function () {
  'use strict';

  var HASH = '#core';

  function bind(filterButtons, coverageHeading) {
    var coreBtn = filterButtons.filter(function (b) { return b.getAttribute('data-filter') === 'core'; })[0];
    if (!coreBtn) throw new Error('core-link: filter button data-filter="core" not found');
    if (!coverageHeading) throw new Error('core-link: coverage heading not found');

    function addressWithoutHash() {
      return window.location.pathname + window.location.search;
    }

    // replaceState changes the address without firing hashchange and without a new history entry.
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isCore = btn === coreBtn;
        if (isCore && window.location.hash !== HASH) {
          history.replaceState(null, '', addressWithoutHash() + HASH);
        } else if (!isCore && window.location.hash === HASH) {
          history.replaceState(null, '', addressWithoutHash());
        }
      });
    });

    function applyHash() {
      if (window.location.hash !== HASH) return;
      coreBtn.click();
      coverageHeading.closest('section').scrollIntoView();
    }

    window.addEventListener('hashchange', applyHash);
    applyHash();
  }

  window.CoreLink = { bind: bind };
})();
