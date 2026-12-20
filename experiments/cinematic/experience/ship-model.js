/*
 * The SHIP chapter's model (intent INT-2026-11-29-003, built FORMAL).
 * A row of compartments, a breach in one of them, doors between them. Whole numbers only, so
 * that a run always comes to rest. Pure: no DOM, no timers, no randomness.
 * Everything about this ship is invented. It is a picture of an idea, not naval architecture.
 *
 * Bow to stern: forepeak (a wall, no door: it never floods) | crate hold (the breach) |
 * drum hold | sack hold | crew quarters | engine room. Four doors, d1 to d4.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ShipModel = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var COMPARTMENTS = [
    { id: 'forepeak', label: 'forepeak', floods: false },
    { id: 'hold1', label: 'crate hold', floods: true },
    { id: 'hold2', label: 'drum hold', floods: true },
    { id: 'hold3', label: 'sack hold', floods: true },
    { id: 'quarters', label: 'crew quarters', floods: true },
    { id: 'engine', label: 'engine room', floods: true }
  ];
  var BARRIERS = [
    { id: 'd1', label: 'Door between the crate hold and the drum hold', from: 'hold1', to: 'hold2' },
    { id: 'd2', label: 'Door between the drum hold and the sack hold', from: 'hold2', to: 'hold3' },
    { id: 'd3', label: 'Door between the sack hold and the crew quarters', from: 'hold3', to: 'quarters' },
    { id: 'd4', label: 'Door between the crew quarters and the engine room', from: 'quarters', to: 'engine' }
  ];
  var CHAIN = ['hold1', 'hold2', 'hold3', 'quarters', 'engine'];   // the breach is in the first
  var FULL = 6000;          // water level at which a compartment is as full as the sea outside makes it
  var SILL = 1500;          // height of a door's sill
  var TICKS_PER_SECOND = 60;   // how fast the page plays a run. It changes no result: a run is counted in ticks

  function start(shutIds) {
    var shut = {}; (shutIds || []).forEach(function (id) { shut[id] = true; });
    return { level: [0, 0, 0, 0, 0], shut: shut, t: 0, settled: false };
  }
  // The breach lets in little at first and more as it tears: about six seconds to the first sill.
  function inflow(t) { return Math.min(45, 3 + Math.floor(t / 20)); }
  function tick(run) {
    var L = run.level, before = L.join(','), i;
    run.t++;
    L[0] += Math.min(inflow(run.t), FULL - L[0]);
    for (i = 0; i < BARRIERS.length; i++) {
      if (run.shut[BARRIERS[i].id]) continue;
      var hi = L[i] >= L[i + 1] ? i : i + 1, lo = hi === i ? i + 1 : i;
      if (L[hi] <= SILL) continue;
      var head = L[hi] - Math.max(L[lo], SILL);
      var q = Math.min(Math.floor(head / 2), Math.ceil(head / 6), 60, FULL - L[lo]);
      if (q > 0) { L[hi] -= q; L[lo] += q; }
    }
    run.settled = (L.join(',') === before);
    return run;
  }
  function shut(run, id) { run.shut[id] = true; run.settled = false; return run; }
  function open(run, id) { delete run.shut[id]; run.settled = false; return run; }
  function isSettled(run) { return !!run.settled; }
  function flooded(run) { return CHAIN.filter(function (id, i) { return run.level[i] > 0; }); }
  // Water has reached a door when it stands at the sill on either side of it.
  function reached(run, id) {
    var i = BARRIERS.map(function (b) { return b.id; }).indexOf(id);
    return i >= 0 && (run.level[i] >= SILL || run.level[i + 1] > 0);
  }
  function settle(shutIds) {
    var run = start(shutIds), guard = 0;
    while (!run.settled && guard++ < 200000) tick(run);
    return { flooded: flooded(run), reached: reachedDoors(run) };
  }
  function reachedDoors(run) { return BARRIERS.map(function (b) { return b.id; }).filter(function (id) { return reached(run, id); }); }

  function label(id) { for (var i = 0; i < COMPARTMENTS.length; i++) if (COMPARTMENTS[i].id === id) return COMPARTMENTS[i].label; return id; }
  function list(names) {
    if (!names.length) return '';
    if (names.length === 1) return names[0];
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* Every sentence in the SHIP chapter that depends on how the water came to rest.
     Each argument is a settled result, { flooded: [...] }, or null. */
  function describe(previousSettled, currentSettled) {
    var out = {};
    if (!currentSettled) return out;
    out['ship-doors'] = doors(currentSettled);
    var wet = CHAIN.filter(function (id) { return currentSettled.flooded.indexOf(id) >= 0; });
    var dry = CHAIN.filter(function (id) { return wet.indexOf(id) < 0; });
    var k = wet.length;
    out['ship-flooded'] = 'Water in: ' + list(wet.map(label)) + '.';
    out['ship-dry'] = (dry.length ? 'Dry: ' + list(dry.map(label)) + '. ' : 'Nothing aft of the breach is dry. ') + 'The forepeak has a wall where a door would be. It is dry whatever the doors do.';
    out['ship-headline'] = k <= 1 ? 'One compartment took on water. The breach went no further.'
      : k === 5 ? 'Five compartments took on water. It went everywhere it could.'
      : ['', '', 'Two', 'Three', 'Four'][k] + ' compartments took on water.';
    out['ship-count'] = String(k);
    var pk = previousSettled ? previousSettled.flooded.length : null;
    out['ship-compare'] = pk === null ? 'The water that got in is still in her.'
      : k < pk ? 'The same breach as last time. Fewer compartments took on water.'
      : k > pk ? 'The same breach as last time. More compartments took on water.'
      : 'The same breach as last time, and water in the same number of compartments.';
    out['ship-compartments'] = k === 1 ? 'compartment holds water' : 'compartments hold water';
    return out;
  }

  /* FEEDBACK on the doors, for the run that actually happened. A settled result may carry
     `shut`, the doors shut when the water came to rest. A shut door with water on one side
     only held. A shut door with water on both sides was shut after the water was through. */
  function doors(settled) {
    if (!settled || !settled.shut) return '';
    var wet = {}; settled.flooded.forEach(function (id) { wet[id] = true; });
    var held = [], late = [];
    BARRIERS.forEach(function (b) {
      if (settled.shut.indexOf(b.id) < 0) return;
      var name = 'the door between the ' + label(b.from) + ' and the ' + label(b.to);
      // a door is credited only if the water rose to its sill: `reached` lists the doors it got to
      var met = !settled.reached || settled.reached.indexOf(b.id) >= 0;
      if (wet[b.from] && !wet[b.to] && met) held.push(name); else if (wet[b.from] && wet[b.to]) late.push(name);
    });
    if (!settled.shut.length) return 'All doors were open when the water came to rest.';
    var t = [];
    if (held.length) t.push('The water reached ' + list(held) + ', which was shut, and went no further: nothing aft of it is wet.');
    if (late.length) t.push(cap(list(late)) + (late.length === 1 ? ' was' : ' were') + ' shut after the water was already through.');
    if (!t.length) t.push('The water did not rise to any shut door.');
    return t.join(' ');
  }

  /* The sentence shown while there is no settled result. phase is 'dry' or 'running';
     ranBefore says whether a run has already come to rest in this visit. */
  function phaseText(phase, ranBefore, shownAtOnce) {
    if (phase === 'running') return 'Water is moving. A door shut ahead of the water, and kept shut, keeps what is behind it dry.';
    if (phase === 'dry') return (ranBefore
      ? 'A fresh run, dry again, with the doors as you have set them. Press the button to let the sea in: the breach will open in the same place.'
      : 'Dry. When the sea is let in, a breach opens in the crate hold, below the waterline.')
      + (shownAtOnce ? ' Set the doors first: with reduced motion the run is shown at its end.' : '');
    return '';
  }

  // What the one button does next, in words.
  function actionLabel(phase, ranBefore) { return phase === 'running' ? 'Restart the flooding' : ranBefore ? 'Let the sea in again' : 'Let the sea in'; }

  return { COMPARTMENTS: COMPARTMENTS, BARRIERS: BARRIERS, CHAIN: CHAIN, FULL: FULL, SILL: SILL, TICKS_PER_SECOND: TICKS_PER_SECOND,
    start: start, tick: tick, shut: shut, open: open, isSettled: isSettled, flooded: flooded, reached: reached, settle: settle, describe: describe, phaseText: phaseText, actionLabel: actionLabel, reachedDoors: reachedDoors };
}));
