/*
 * Part five's page script (INT-2026-11-29-005). It draws; it decides nothing.
 * Every sentence comes from GateModel.facts or GateModel.feedback. Nothing is stored: a
 * reload puts both sheets back on the desk.
 */
(function () {
  'use strict';
  var G = window.GateModel, sec = document.querySelector('[data-chapter="review"]');
  if (!G || !sec) return;
  var state = G.start(), PRIMARY = { stamp: 1 };

  var lastAct = 0, lastX = -99, lastY = -99;
  function render(did, id) {
    var f = G.facts(state); f['gate-did'] = did || '';
    Array.prototype.forEach.call(sec.querySelectorAll('[data-say^="gate-"]'), function (e) { var k = e.getAttribute('data-say'); if (k in f) e.textContent = f[k]; });
    sec.querySelector('[data-say="gate-did"]').hidden = !did;
    sec.querySelector('[data-say="gate-lesson"]').hidden = !f['gate-lesson'];
    sec.querySelector('[data-say="gate-record"]').hidden = !f['gate-record'];
    var done = G.done4(state); Array.prototype.forEach.call(sec.querySelectorAll('[data-tally]'), function (li) { li.classList.toggle('on', !!done[li.getAttribute('data-tally')]); });
    ['advice', 'charge'].forEach(function (sid) {
      var sheet = document.getElementById('gate-' + sid), acts = sheet.querySelector('.gate-acts');
      sheet.setAttribute('data-where', state[sid]); sheet.setAttribute('data-stamped', state.stamps[sid] > 0 ? 'true' : 'false');
      if (sid === id && did) { sheet.classList.remove('thud'); void sheet.offsetWidth; sheet.classList.add('thud'); }
      while (acts.firstChild) acts.removeChild(acts.firstChild);
      G.offered(state, sid).forEach(function (a) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-testid', 'gate-' + sid + '-' + a); b.setAttribute('data-say', 'gate-' + sid + '-action-' + a);
        b.textContent = f['gate-' + sid + '-action-' + a]; if (!PRIMARY[a]) b.className = 'second';
        // Focus goes to this sheet's group of next actions, not to a button, so a double-click or a held key takes no second action (review C-01).
        b.addEventListener('click', function (e) {
          var now = Date.now(); if (e.detail > 0 && now - lastAct < 700 && Math.abs(e.clientX - lastX) < 24 && Math.abs(e.clientY - lastY) < 24) return;   // a pointer press at the same place within 0.7 s of the last action is the same press, not a decision; a keyboard press has detail 0
          lastAct = now; lastX = e.clientX; lastY = e.clientY;
          var before = state; state = G.apply(state, sid, a); render(G.feedback(before, sid, a, state), sid); acts.focus({ preventScroll: true }); });
        acts.appendChild(b);
      });
    });
  }
  document.getElementById('gate-again').addEventListener('click', function () { state = G.start(); render('', null); });
  render('', null);
}());
