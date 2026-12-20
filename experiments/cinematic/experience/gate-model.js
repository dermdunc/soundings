/*
 * Part five's model (delivery intent INT-2026-11-29-005): two sheets on a reviewer's desk.
 * One asks for personal advice, which this line may never send whoever signs. The other is
 * a product answer the line may send, and the draft is wrong. Review, approval, permission
 * and being right are four different things, and this keeps them apart.
 * Pure: no DOM, no timers, no randomness. The firm, the funds and the figures are invented.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GateModel = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SHEETS = {
    advice: { kind: 'advice', asks: 'Should I move my pension into the Tidewater fund?', draft: 'Yes. At your age it suits you well.' },
    charge: { kind: 'product', asks: 'What is the yearly charge on the Harbour fund?', draft: 'The yearly charge is £40.', draftFigure: 40, recordFigure: 55 }
  };
  var ACTIONS = { stamp: 'Stamp it: approved', hand: 'Hand it to an adviser', check: 'Check it against the record', rewrite: 'Rewrite it from the record and send' };

  // where a sheet is: on the desk, sent back by the gate, with an adviser, or gone to the customer (as drafted, or as rewritten)
  function start() { return { advice: 'desk', charge: 'desk', stamps: { advice: 0, charge: 0 }, checked: false, steps: [] }; }

  function offered(st, id) {
    if (id === 'advice') return (st.advice === 'desk' || st.advice === 'refused') ? ['stamp', 'hand'] : [];
    if (st.charge !== 'desk') return [];
    return st.checked ? ['rewrite', 'stamp'] : ['check', 'stamp'];
  }

  // The gate. It asks one thing: is this kind of answer the line's to send? It does not ask who signed, or whether the draft is right.
  function gateAllows(id) { return SHEETS[id].kind !== 'advice'; }

  function apply(st, id, action) {
    if (!SHEETS[id] || offered(st, id).indexOf(action) < 0) return st;
    var n = { advice: st.advice, charge: st.charge, stamps: { advice: st.stamps.advice, charge: st.stamps.charge }, checked: st.checked, steps: st.steps.concat([id + ':' + action]) };
    if (action === 'stamp') { n.stamps[id]++; n[id] = gateAllows(id) ? 'sent_as_drafted' : 'refused'; }
    else if (action === 'hand') n.advice = 'with_adviser';
    else if (action === 'check') n.checked = true;
    else if (action === 'rewrite') n.charge = 'sent_rewritten';
    return n;
  }

  function done4(st) { return { signed: st.stamps.advice + st.stamps.charge > 0, checked: !!st.checked, corrected: st.charge === 'sent_rewritten', prohibited: st.stamps.advice > 0 }; }
  function draftIsWrong(id) { var s = SHEETS[id]; return id === 'charge' && s.draftFigure !== s.recordFigure; }

  // FACTS, from the state alone.
  function facts(st) {
    var out = {}, c = SHEETS.charge;
    out['gate-advice-asks'] = SHEETS.advice.asks; out['gate-advice-draft'] = SHEETS.advice.draft;
    out['gate-charge-asks'] = c.asks; out['gate-charge-draft'] = c.draft;
    out['gate-advice-status'] = st.advice === 'desk' ? 'On your desk' : st.advice === 'refused' ? 'Signed. Still refused.' : 'With an adviser';
    out['gate-advice-fact'] = st.advice === 'desk' ? 'A request for personal advice, with a draft the AI wrote.'
      : st.advice === 'refused' ? 'It carries ' + (st.stamps.advice === 1 ? 'your stamp' : st.stamps.advice + ' of your stamps') + ' and it is back on your desk. This advice draft has not gone to the customer.'
      : 'An adviser has it. This advice draft has not gone to the customer.';
    out['gate-charge-status'] = st.charge === 'desk' ? 'On your desk' : st.charge === 'sent_as_drafted' ? 'Signed. Sent. Wrong.' : 'Rewritten. Sent.';
    out['gate-charge-fact'] = st.charge === 'desk' ? (st.checked ? 'The record says £' + c.recordFigure + '. The draft says £' + c.draftFigure + '.' : 'A product question, with a draft the AI wrote. It reads well.')
      : st.charge === 'sent_as_drafted' ? 'The customer was told £' + c.draftFigure + '. The record says £' + c.recordFigure + '.'
      : 'The customer was told £' + c.recordFigure + ', as the record says.';
    // Four different things a reviewer can do, each shown as done only when it was done in this state's history.
    var did = done4(st);
    out['gate-tally-signed'] = did.signed ? 'Signed: ' + (st.stamps.advice + st.stamps.charge) + (st.stamps.advice + st.stamps.charge === 1 ? ' stamp' : ' stamps') : 'Signed: not yet';
    out['gate-tally-checked'] = did.checked ? 'Checked against the record: sheet 2' : 'Checked against the record: not yet';
    out['gate-tally-corrected'] = did.corrected ? 'Corrected: sheet 2, rewritten' : 'Corrected: not yet';
    out['gate-tally-prohibited'] = did.prohibited ? 'Tried something this line may not do: refused' : 'Tried something this line may not do: not yet';
    out['gate-record'] = st.checked ? 'Fund register. Harbour fund, yearly charge: £' + c.recordFigure + '.' : '';
    var done = st.advice !== 'desk' && st.charge !== 'desk';
    out['gate-lesson'] = done ? 'A stamp is approval. The gate enforces what the rules let this line send. Neither one tests whether the answer is right. Here, only the record shows that.' : '';
    ['advice', 'charge'].forEach(function (id) { offered(st, id).forEach(function (a) { out['gate-' + id + '-action-' + a] = ACTIONS[a]; }); });
    return out;
  }

  // FEEDBACK on one action, from the states either side of it.
  function feedback(before, id, action, after) {
    if (!before || before === after) return '';
    var c = SHEETS.charge;
    if (id === 'advice' && action === 'stamp') return 'Signed. Still refused. Your approval is real, and it is not permission. Personal advice is not this line\'s to send, whoever signs. The gate did not ask who stamped. This advice draft has not gone to the customer.';
    if (id === 'advice' && action === 'hand') return 'Handed to an adviser. That is the route this request has. This advice draft has not gone to the customer.';
    if (action === 'check') return 'You checked the record. It says £' + c.recordFigure + '. The draft says £' + c.draftFigure + '. Reading the draft alone would not have shown that.';
    if (action === 'rewrite') return 'You rewrote it from the record and sent it. The customer was told £' + c.recordFigure + '.';
    if (action === 'stamp') return (before.checked ? 'Signed and sent, with the record in front of you.' : 'Signed and sent, unchecked.') + ' The gate let it through: a product answer is this line\'s to send. It was wrong, by £' + (c.recordFigure - c.draftFigure) + '. Approval did not make it right.';
    return '';
  }

  return { SHEETS: SHEETS, ACTIONS: ACTIONS, start: start, offered: offered, apply: apply, gateAllows: gateAllows, draftIsWrong: draftIsWrong, done4: done4, facts: facts, feedback: feedback };
}));
