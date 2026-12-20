/* Watch v7.1: the script and the film's canonical timeline (owner disposition, 2026-12-03:
   docs/feedback/2026-12-03-owner-disposition-watch-v7-1.md). v7 (script-v7.js) is kept unchanged.

   Everything here is in CANONICAL time: the film as authored, with the placeholder voice in mind. The narration
   builder (soundtrack-v71.js, with narration-v71.js) measures each spoken line and warps canonical time into the
   film's real time, so that a slower human read lengthens the line's own window instead of drifting into the next
   picture or being cut off. Every visual event and every sound cue is written once, here or in film-model-v71.js, in
   canonical time, and the same warp moves picture and sound together.

   CARDS: [scene, cue, by, html, where]. `cue` is when the line starts; `by` is when it must have finished, because the
   next picture or line arrives. `where` is '' for a caption, 'title' for the reveal's titles, 'end' for the end card.
   Each card's text is a part of its scene's caption in storyboard-v71.md, word for word and in order
   (check-script-v71.js checks it).
   SILENCES: canonical stretches where nothing is spoken, on purpose; the builder never places speech in them.
   EVENTS: the moments picture and sound must share (the door motif lands on four of them). */
(function (root) {
  'use strict';
  var SCENES = [0, 12, 21.6, 36.0, 54.6, 64.2, 75.4, 86.0, 94.6, 119.8];
  var CARDS = [
    [1, 2.4, 4.8, 'A breach.', ''],
    [1, 5.0, 11.0, 'Nothing stops it <em>spreading.</em>', ''],
    [2, 12.35, 14.1, 'Engineers assume failure.', ''],
    [2, 14.2, 17.9, 'They catch it early, and limit the <em>blast radius.</em>', ''],
    [2, 18.2, 21.4, 'The same thinking applies to <em>AI.</em>', ''],
    [3, 21.8, 26.9, 'An invented fund firm wants its AI to answer customers, and one day <em>act</em> for them.', ''],
    [3, 27.1, 30.0, 'Unchecked, mistakes reach customers.', ''],
    [3, 30.1, 33.45, 'Check every answer, and people become the <em>bottleneck.</em>', ''],
    [3, 33.6, 35.9, '<em>Human approval is not a guarantee.</em>', ''],
    [4, 36.1, 37.8, 'First, <em>evals.</em>', ''],
    [4, 37.9, 39.15, 'One question.', ''],
    [4, 39.3, 40.45, 'One answer.', ''],
    [4, 40.6, 42.3, 'Checked against the <em>record.</em>', ''],
    [4, 44.4, 45.75, 'Then four hundred.', ''],
    [4, 45.9, 46.95, 'Nine wrong.', ''],
    [4, 47.1, 49.45, 'Evidence, <em>not a guarantee.</em>', ''],
    [4, 49.6, 52.25, 'The owner <em>grants</em> bounded authority.', ''],
    [4, 52.4, 54.5, 'Personal advice stays with people.', ''],
    [5, 54.8, 58.65, 'In operation, <em>runtime checks</em> stop some wrong answers.', ''],
    [5, 58.8, 61.05, 'Big decisions go to a person.', ''],
    [5, 61.2, 64.1, 'A supervisor <em>watches,</em> and can pause.', ''],
    [6, 64.5, 66.25, 'A fourth fund launches.', ''],
    [6, 66.4, 68.85, 'The existing evidence doesn’t cover it.', ''],
    [6, 70.2, 73.25, 'By the firm’s rule, the permit is <em>suspended.</em>', ''],
    [6, 73.4, 75.3, '<em>Permission is not permanent.</em>', ''],
    [7, 75.7, 77.8, 'Targeted evals test the new fund.', ''],
    [7, 78.4, 81.85, 'Only sixty questions tested. Four wrong. <em>The requirements aren’t met.</em>', ''],
    [7, 82.0, 85.9, 'The owner <em>restores</em> authority for the three tested funds only.', ''],
    [8, 86.3, 88.35, '<em>Useful service continues.</em>', ''],
    [8, 88.5, 89.95, 'Risk remains.', ''],
    [8, 90.1, 92.25, 'Safer does not mean safe.', ''],
    [8, 92.4, 94.45, 'Authority stays <em>conditional.</em>', ''],
    [9, 96.4, 97.9, 'The same breach.', ''],
    [9, 98.8, 101.05, 'This time, it is <em>contained.</em>', ''],
    [9, 108.6, 111.8, 'Same failure. <em>Different consequences.</em>', 'title'],
    [9, 112.0, 114.3, 'Same AI. <em>Different system.</em>', 'title'],
    [9, 114.5, 116.0, 'Engineering Trust.', 'end'],
    [9, 116.2, 118.8, 'Responsible autonomy, <em>engineered.</em>', 'end']
  ];
  // Written silences. The builder fails if speech would fall inside one; the warp never shortens one.
  var SILENCES = [
    [11.0, 12.35, 'the ship goes under'],
    [42.3, 44.4, 'the mismatch lights, then Wrong'],
    [68.9, 69.9, 'the freeze, before the stamp'],
    [105.2, 108.6, 'the two ships, side by side, before the closing lines']
  ];
  // Picture holds: stretches with no line that carry something to be read or seen. A longer read may slow them with the
  // rest of the film, but never take time from them (re-verification REV-0046, F-4).
  var HOLDS = [
    [101.1, 104.9, 'the analogy caveat, read alone'],
    [94.45, 96.4, 'the view turns back into the ship']
  ];
  // Shared moments, in canonical time. The renderer and the sound read these; nothing else may restate them.
  var EVENTS = {
    worldIn: 17.8,          // the operating view fades in as the bridge line begins
    doorToCheck: 17.4,      // the blueprint's bulkhead door lands as the check (door motif, small)
    grant: 50.3,            // the permit's stamp lands: In force (the owner grants)
    runtimeStop: 56.8,      // runtime verification stops a wrong draft at the check (door motif, small)
    missed: 57.9,           // another wrong answer passes the check
    launch: 64.5,           // the fourth fund launches (observation)
    detect: 66.4,           // detection, by the firm's rule
    freeze: 68.9,           // the flow stops for one second, in silence
    suspend: 69.9,          // the stamp lands: Suspended (enforcement; door motif, medium)
    evidence: 78.8,         // the targeted evals' evidence
    decision: 81.6,         // the owner's decision card
    restrict: 82.9,         // the stamp: Restricted, on "restores"
    riskEscape: 88.5,       // a wrong answer still reaches a customer, as "Risk remains." begins
    holds: 98.6,            // the bulkhead holds the same breach (door motif, large)
    diptych: 105.0          // the two ships side by side
  };
  var DOORS = [['doorToCheck', 0.45], ['runtimeStop', 0.5], ['suspend', 0.8], ['holds', 1.0]];
  // canonical time -> v4 time, for the parts of the operating view animatic-v4.js still draws (panels, labels,
  // stamps). v7.1 draws the traffic, the two extremes and the ship itself (film-model-v71.js, animatic-v71.js).
  var TO_V4 = [[17.6, 0.4], [27.0, 7.8], [27.0001, 8], [36.0, 20], [36.0001, 28.4], [47.2, 28.4], [49.6, 31.0], [50.2, 32.4],
    [54.6, 39], [64.2, 51], [65.2, 52.6], [66.4, 54.6], [68.9, 56.0], [69.9, 56.0], [69.9001, 56.4], [75.4, 61],
    [81.2, 62], [81.6, 66], [82.9, 69.2], [86.0, 72], [94.6, 81], [119.8, 90]];
  var api = { SCENES: SCENES, CARDS: CARDS, SILENCES: SILENCES, HOLDS: HOLDS, EVENTS: EVENTS, DOORS: DOORS, DURATION: 119.8, TO_V4: TO_V4 };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.V71Script = api;
}(typeof self !== 'undefined' ? self : this));
