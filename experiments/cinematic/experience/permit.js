/*
 * The PERMIT chapter's page script (INT-2026-11-29-005). It draws; it decides nothing.
 * Every sentence comes from PermitModel.facts or PermitModel.feedback. A reload carries one
 * thing across, through PermitModel.resume: that the conditions changed. Whatever is in
 * storage, a reloaded page starts either at the beginning or suspended, never restored.
 */
(function () {
  'use strict';
  var P = window.PermitModel, sec = document.querySelector('[data-chapter="permit"]');
  if (!P || !sec) return;
  var KEY = 'cx-permit-actions', card = document.getElementById('permit-card'), acts = document.getElementById('permit-acts');
  var PRIMARY = { change: 1, test: 1, restrict: 1 };
  var chain = Array.prototype.slice.call(document.querySelectorAll('#permit-chain li'));

  var writeFailed = false, notice = '';                               // the notice always comes with the state, from PermitModel.reconcile
  function read() {
    var raw; try { raw = window.sessionStorage.getItem(KEY); } catch (e) { return { ok: false, why: 'cannot_read' }; }
    if (raw === null) return { ok: false, why: 'none' };
    try { var a = JSON.parse(raw); if (Array.isArray(a) && a.every(function (x) { return typeof x === 'string'; })) return { ok: true, steps: a }; } catch (e) { /* falls through */ }
    return { ok: false, why: 'unreadable' };
  }
  function keep(st) { try { window.sessionStorage.setItem(KEY, JSON.stringify(st.steps)); writeFailed = false; } catch (e) { writeFailed = true; } notice = writeFailed ? P.WRITE_FAILED : ''; }
  function settle(live) { var r = P.reconcile(read(), live, writeFailed); notice = r.notice; return r.state; }

  var state = settle(null);
  // a page brought back from the browser's back/forward cache is reconciled with storage like any other load, keeping what it knows only if nothing usable was saved
  window.addEventListener('pageshow', function (e) { if (e.persisted) { state = settle(state); render(''); } });

  var lastAct = 0, lastX = -99, lastY = -99;
  function render(did) {
    var f = P.facts(state); f['permit-did'] = did || ''; f['permit-rule'] = P.RULES; f['permit-notice'] = notice;
    Array.prototype.forEach.call(sec.querySelectorAll('[data-say]'), function (e) { var k = e.getAttribute('data-say'); if (k in f) e.textContent = f[k]; if (k.indexOf('permit-env-') === 0) e.hidden = !f[k]; });
    var reached = P.chainReached(state);
    chain.forEach(function (li, i) { var on = reached.indexOf(li.getAttribute('data-chain')) >= 0, last = on && i === reached.length - 1; li.className = on ? (last ? 'here' : 'done') : ''; if (last) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    sec.querySelector('[data-say="permit-did"]').hidden = !did;
    sec.querySelector('[data-say="permit-notice"]').hidden = !f['permit-notice'];
    card.setAttribute('data-permit', state.permit);
    while (acts.firstChild) acts.removeChild(acts.firstChild);
    P.offered(state).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-testid', 'permit-' + a); b.setAttribute('data-say', 'permit-action-' + a);
      b.textContent = f['permit-action-' + a]; if (!PRIMARY[a]) b.className = 'second';
      // After an action, focus never lands on the next action's button: a double-click or a held key must not take a
      // second decision (review C-01: a repeated press on 'test' restored the permit without a decision).
      b.addEventListener('click', function (e) {
        // focus lands on the group of next actions, not on a button: Tab reaches them, Enter on the group does nothing. A
        // second press within a moment is ignored, so a re-click under the pointer cannot take the next decision.
        var now = Date.now(); if (e.detail > 0 && now - lastAct < 700 && Math.abs(e.clientX - lastX) < 24 && Math.abs(e.clientY - lastY) < 24) return;   // a pointer press at the same place within 0.7 s of the last action is the same press, not a decision; a keyboard press has detail 0
        lastAct = now; lastX = e.clientX; lastY = e.clientY;
        var before = state; state = P.apply(state, a); keep(state); render(P.feedback(before, a, state)); acts.focus({ preventScroll: true }); });
      acts.appendChild(b);
    });
  }
  render('');
}());
