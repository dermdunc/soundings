---
title: Engineering Trust, Watch (v7.1, the review's findings fixed)
parent: experiments/publication/watch/parent-v3.txt
parentUrl: http://127.0.0.1:4410/experience/ (this branch after review REV-0034 and its checks; captured with the page banner, every fold and every control-map card open, and the permit walk)
against: experiments/publication/watch/parent-v3.txt
targetSeconds: 124.59
maxSeconds: 130
maxSecondsDecision: docs/feedback/2026-12-03-owner-decisions-watch-v71.md
disclosure: Everything here is invented: the firm, its funds, its rules and every figure. A teaching piece, not guidance or assurance.
disclosurePlacement: persistent
banned: %|per ?cent|probabilit|likelihood|accuracy|effectiveness|chance|odds|\bscore|\bassured\b|\bsafe\b|\balways (catch|stop|prevent|succeed|work)|\bguarantee[sd]? (that|every)|\bnever (fail|miss)|\beliminat|\bmaximum autonomy|\bsafety\b|\bsafely\b|\bguarantee[sd]? (correct|safe|accura|right)|\b(errors?|harm|mistakes?) (reduced |brought |cut )?to zero\b|\bzero (harm|errors?|mistakes?)\b|\b(fall|falls|drop|drops|fell) to zero\b|\bguaranteed to\b|\bcatch(es)? every\b|\brisk.?free\b|\bfoolproof\b|\bno risk\b|\bnever errs?\b|\bharmless\b|\bflawless\b|\binfallible\b|\bzero risk\b|\berror.?free\b|\bwithout risk\b|\bcannot fail\b|\bnever wrong\b|\bbulletproof\b|\bevery error caught\b|\bcatch(es)? all\b|\bcertified correct\b
verify: experiments/publication/watch/verify-computed.js
computed:
  gate-draft-figure: 40 | gate-model.js SHEETS.charge.draftFigure (the AI's draft in the eval close-up)
  gate-record-figure: 55 | gate-model.js SHEETS.charge.recordFigure (the fund register in the eval close-up)
  first-test-requests: 400 | permit-model.js FIRST_TEST.requests (the first evals' marks)
  first-test-wrong: 9 | permit-model.js FIRST_TEST.wrong (the red marks among them)
  new-test-requests: 60 | permit-model.js NEW_TEST.requests (the targeted evals' marks)
  new-test-wrong: 4 | permit-model.js NEW_TEST.wrong (the red marks among them)
  min-requests: 200 | permit-model.js MIN_REQUESTS (the places the targeted evals' marks fall short of)
models: experiments/cinematic/experience/control-model.js, experiments/cinematic/experience/permit-model.js, experiments/cinematic/experience/gate-model.js
required: caption: Human approval is not a guarantee. | caption: Evidence, not a guarantee. | caption: The owner grants bounded authority. | caption: By the firm's rule, the permit is suspended. | caption: Permission is not permanent. | caption: The owner restores authority for the three tested funds only. | caption: Risk remains. | caption: Safer does not mean safe. | caption: Authority stays conditional. | onscreen: The two tests asked about different funds, so their results are not compared. | onscreen: An analogy: containment limits the damage; it does not guarantee survival, and not every control is a bulkhead. | onscreen: Regression evals on the three funds: assumed here, not run | onscreen: Online evals of samples of live answers: named here, not simulated
onscreenAlways: Engineering Trust · Watch | Invented firm, funds, rules and figures. A teaching piece, not guidance or assurance.
---

<!-- Watch v7.1: v7 with the REV-0037 review's findings fixed (owner disposition, 2026-12-03,
     docs/feedback/2026-12-03-owner-disposition-watch-v7-1.md; the review, docs/reviews/2026-12-03-watch-v7-panel/).
     v1 to v7 are kept unchanged. Not a new narrative: v7's scenes, order and claims, with the owner's approved wording
     (the owner grants bounded authority; a fourth fund launches and the existing evidence doesn't cover it; targeted
     evals test the new fund; the owner restores authority for the three tested funds only). Who answers in the
     animatic is read from the permit model (film-model-v71.js): no AI answer reaches a customer before the grant,
     while the permit is suspended, or about the new fund. The eval counts are the permit model's, verified below.
     "required" names the qualifying statements that must stay in the captions and on screen; check-script-v71.js
     checks that the narration's cards are these captions, word for word. Scene seconds are the placeholder read's
     (soundtrack-v71.js); a human read changes them, and they are updated from its report. Length 121.2 s with the placeholder; the ceiling is 130 s by owner decision D1 (2026-12-03). -->

## Premise

A failure with nothing to contain it spreads until everything is lost; a firm that wants its AI to serve customers faces the same problem, and leaving the AI unchecked or checking every answer are both poor bargains.

## Turn

Engineered controls change the consequences: evals give evidence for a person's decision to grant bounded authority, checks and people work around it, a signal contains it, and an accountable decision keeps useful service where the evidence holds. Same failure, different consequences: same AI, different system.

## Scenes

### 1
- seconds: 12
- picture: Inside the breached hold, close and low: the breach, the inrush, the water rising. The door in the bulkhead is open, and the water crosses into the next hold. Out to the whole ship: the flood spreads hold by hold and the ship settles low, only its funnel and masts above the sea, the pose the two-ship comparison returns to at the end. Tag: An analogy: a ship's bulkheads
- motion: the camera starts close on the breach and pulls back as the water crosses the open door; the wide ship settles into the sea
- reduced: the ship with every hold flooded, settled low in the water
- caption: A breach. Nothing stops it spreading.
- onscreen: (film) An analogy: a ship's bulkheads · Door open
- trace: "Site Reliability Engineering (SRE) does not promise that nothing will fail. It decides how far a failure may spread."

### 2
- seconds: 10.05
- picture: The settled ship dissolves into the same ship as designed. A line of light wipes across it and leaves a blueprint behind: hull, deck, waterline, bulkheads, one hold outlined in brass as the blast radius. The lines move into the operating view: the hold becomes the compartment around the fund information assistant of an invented fund firm, Marlow Vane; the bulkhead's door becomes the check on its answer path, with the door's sound; the deck and waterline become the question and answer lanes; the keel the people lane. The view arrives as the bridge line begins. No permit has been granted yet, so people answer the customers' questions
- motion: the wipe crosses the ship; every line moves to its place; the view fades in; questions flow to people
- reduced: the blueprint and the operating view side by side, with arrows from hold to compartment and from bulkhead to check
- caption: Engineers assume failure. They catch it early, and limit the blast radius. The same thinking applies to AI.
- onscreen: Site Reliability Engineering
- onscreen: (film) Bulkhead · Blast radius: one hold · Check · Bounded scope
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: What is the yearly charge on the Harbour fund?
- trace: "Assume something will fail, and decide in advance how far one failure may spread."
- trace: "SRE: Defence in depth, failing fast, blast-radius reduction"
- trace: "The same thinking applies to AI."

### 3
- seconds: 14.65
- picture: Customers' questions flow; people answer them, because the AI has no permit yet; one question is legible. Then the two extremes side by side. Unchecked: answers go straight out, and a wrong one reaches a customer, marked with a cross, as the line says so; nothing limits the blast radius. Every answer checked by a person: a queue builds at one reviewer; the reviewer stamps a wrong answer approved, and it reaches a customer, marked with a cross, as the line says human approval is not a guarantee. A line notes these are two common extremes, not the only options
- motion: questions flow to people; the split; the left flows fast and a wrong answer lands; the right backs up, a wrong answer is stamped approved and goes out
- reduced: the two halves side by side, each with its one failure marked, the right one stamped approved
- caption: An invented fund firm wants its AI to answer customers, and one day act for them. Unchecked, mistakes reach customers. Check every answer, and people become the bottleneck. Human approval is not a guarantee.
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: What is the yearly charge on the Harbour fund?
- onscreen: (film) Unchecked · Every answer checked by a person · AI · Two common extremes, not the only options
- onscreen: (film) Nothing limits the blast radius · approved
- trace: "Marlow Vane's AI may answer product questions without a person, because it was tested and someone signed."
- trace: "Now what comes in is customer requests, and the AI's mistakes are the breach."
- trace: "Human approval is not a guarantee."

### 4
- seconds: 20.66
- picture: Before any customer is served by the AI, the camera pushes in to one eval: the test question, What is the yearly charge on the Harbour fund?; the AI's answer, The yearly charge is £40.; the record, Fund register. Harbour fund, yearly charge: £55.; the discrepancy lit; the result, Wrong, held in silence. The camera pulls back: one result becomes four hundred questions about the three funds, nine of them wrong, and they settle into the evidence card, with the lesson that evals tell how often the AI gets it wrong on the kinds of case tested. Until now people have answered every customer. The owner grants bounded authority: the permit lands, In force, and only then do the AI's answers start to reach customers, inside the compartment's bounded scope. A personal-advice question goes to a person: never on this permit
- motion: push in; the three panels arrive one by one; the mismatch lights; pull back as the marks multiply; the permit lands; the AI's answers begin; one advice question diverts
- reduced: the close-up of the one eval beside the evidence card, the permit and the advice route
- caption: First, evals. One question. One answer. Checked against the record. Then four hundred. Nine wrong. Evidence, not a guarantee. The owner grants bounded authority. Personal advice stays with people.
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: Evaluate · Constrain · Verify · Oversee · Observe · Contain & recover · Authority
- onscreen: Evaluations (evals) · Offline evals · Before release
- onscreen: (film) Test question · The AI's answer · The record · Wrong
- onscreen: What is the yearly charge on the Harbour fund?
- onscreen: The yearly charge is £40.
- onscreen: (film) Fund register. Harbour fund, yearly charge: £55.
- onscreen: (film) 400 questions about the three funds · 9 wrong
- onscreen: (film) Evidence · 400 questions · 9 wrong
- onscreen: Target: no more than 3 wrong answers for every 100 questions
- onscreen: Evals tell you how often the AI gets it wrong, on the kinds of case tested.
- onscreen: Permit to answer without a person
- onscreen: (film) In force · Scope: product questions about the three funds
- onscreen: (film) Personal advice · never on this permit · to a person
- onscreen: (film) Bounded scope
- trace: "Offline evals on a representative test set before release"
- trace: computed gate-draft-figure
- trace: computed gate-record-figure
- trace: computed first-test-requests
- trace: computed first-test-wrong
- trace: "Evidence: a test of 400 questions about the three funds the firm sold last year. The AI got 9 wrong."
- trace: "Target: no more than 3 wrong answers for every 100 questions"
- trace: "Evals tell you how often the AI gets it wrong, on the kinds of case tested."
- trace: "Supplies evidence for a decision to grant authority. It does not grant it."
- trace: "Personal advice was never on this permit: this invented firm's policy. No test can add it."

### 5
- seconds: 9.6
- picture: The camera tracks along the answer path to runtime verification, where the bulkhead's door landed: it stops one wrong draft, with the door's sound, and while the line is still saying some, another wrong answer passes it, marked missed. It moves on to the review lane, where a big decision goes to a person and is approved, then up to the supervisor's console, watching and able to pause, with a note that online evals of samples of live answers are named here, not simulated
- motion: track to the check; the stop; the miss; on to the review lane; up to the console
- reduced: the running view with the check, the review lane and the console marked
- caption: In operation, runtime checks stop some wrong answers. Big decisions go to a person. A supervisor watches, and can pause.
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: Evaluate · Constrain · Verify · Oversee · Observe · Contain & recover · Authority
- onscreen: (film) Permit to answer without a person · In force
- onscreen: (film) Runtime verification · stopped · missed
- onscreen: (film) Big decision · to a person · approves
- onscreen: (film) Supervisor · watching · can pause
- onscreen: (film) Online evals of samples of live answers: named here, not simulated
- trace: "A check sees only what it was built to look for."
- trace: "in the loop, approving before an answer goes out; on the loop, watching and able to pause"
- trace: "How samples of live answers turn out, and whether that is drifting from what was evaluated before release."
- trace: "Hollow pins: named for illustration, not simulated there."

### 6
- seconds: 11.21
- picture: The camera lifts to the permit and the signal panel. A fourth fund launches: its bar grows, and the chain strip lights Observation. The existing evidence doesn't cover it: Detection, by a rule, lights. The flow freezes for a second, in silence; the stamp lands, Suspended, with the door's sound, and Enforcement lights. The rule is enforced where each answer is released: answers drafted under the permit, new-fund questions among them, are held and go to people; every new question goes to people; answers the permit had already released before the stamp are still on their way, drawn hollow and labelled Previously sent, because suspension stops new releases and does not undo earlier ones; the compartment closes: contained. No AI answer reaches a customer while the permit is suspended
- motion: lift; the bar grows; freeze; the stamp lands; held answers swing to people; the chain lights
- reduced: the panel with the new bar, the permit suspended, all routes to people, the chain lit to enforcement
- caption: A fourth fund launches. The existing evidence doesn't cover it. By the firm's rule, the permit is suspended. Permission is not permanent.
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: Evaluate · Constrain · Verify · Oversee · Observe · Contain & recover · Authority
- onscreen: Observation · Detection, by a rule · Enforcement · Investigation · Evaluation evidence · Decision
- onscreen: (film) Questions by fund · New fund
- onscreen: (film) Permit to answer without a person · In force · Suspended
- onscreen: (film) Contained
- onscreen: (film) Previously sent
- trace: "A change is recorded: a fourth fund is launched."
- trace: "The permit's evidence no longer covers what the AI is asked."
- trace: "The firm's policy suspended the permit at once, because the change no longer matched the evidence."

### 7
- seconds: 12.3
- picture: The same close-up, on the new fund: targeted evals, after the change; the question, the answer and the record, the discrepancy, Wrong. The pull back shows sixty questions about the new fund, four wrong, against at least two hundred places required, with the note that the two tests asked about different funds, so their results are not compared. The chain lights evaluation evidence; the evidence card shows only this test: outside the envelope. The chain lights decision: the capability owner decides whether to restore within the envelope, and restores the three tested funds only; the permit turns Restricted on the word restores. Then, on its own, the note that regression evals on those three are assumed here, not run
- motion: push in; the panels; pull back to sixty marks short of two hundred; the evidence card; the decision card; the stamp; the routes split
- reduced: the new test's close-up and marks, the decision card and the split routes
- caption: Targeted evals test the new fund. Only sixty questions tested. Four wrong. The requirements aren't met. The owner restores authority for the three tested funds only.
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: Evaluate · Constrain · Verify · Oversee · Observe · Contain & recover · Authority
- onscreen: Observation · Detection, by a rule · Enforcement · Investigation · Evaluation evidence · Decision
- onscreen: (film) Targeted evals · On the new fund · After the change
- onscreen: (film) Test question · The AI's answer · The record · Wrong
- onscreen: (film) What is the yearly charge on the new fund?
- onscreen: (film) 60 questions about the new fund · 4 wrong · at least 200 required
- onscreen: The two tests asked about different funds, so their results are not compared.
- onscreen: Evidence: a new test of 60 questions about the new fund. The AI got 4 wrong.
- onscreen: (film) Questions: 60 of at least 200
- onscreen: New fund: outside the envelope
- onscreen: The capability owner decides: restore within the envelope, or not.
- onscreen: Restore for the three tested funds only
- onscreen: (film) Regression evals on the three funds: assumed here, not run
- onscreen: (film) Permit to answer without a person · Suspended · Restricted
- onscreen: (film) Contained
- trace: "A new test on the new fund."
- trace: computed new-test-requests
- trace: computed new-test-wrong
- trace: computed min-requests
- trace: "Evidence: a new test of 60 questions about the new fund. The AI got 4 wrong."
- trace: "New fund: outside the envelope. 60 questions are fewer than the 200 required, and 4 wrong is more than the target allows. The two tests asked about different funds, so their results are not compared."
- trace: "Evidence: at least 200 questions, drawn from the questions the AI will be asked, tested since the last relevant change."
- trace: "The capability owner decides: restore within the envelope, or not."
- trace: "You restored the permit for the three tested funds only. It came back because you decided, within the envelope. Meeting the target did not restore it."

### 8
- seconds: 8.6
- picture: Dawn on the same view, wide, the camera drifting; one change for each line. Useful service continues: the assistant answers the three funds, new-fund questions go to people, under the note that useful service is kept where the evidence still holds, if the stated assumption does, with the regression note still beside it. Risk remains: one wrong answer about a tested fund still reaches a customer, marked risk remains. On the third line, the compartment is labelled as the blast radius. Authority stays conditional: the permit, Restricted, is highlighted
- motion: steady flows; the light warms; a slow drift
- reduced: the view at dawn with both lanes flowing and the permit restricted
- caption: Useful service continues. Risk remains. Safer does not mean safe. Authority stays conditional.
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: Evaluate · Constrain · Verify · Oversee · Observe · Contain & recover · Authority
- onscreen: Useful service kept where the evidence still holds, if the stated assumption does.
- onscreen: (film) Regression evals on the three funds: assumed here, not run
- onscreen: (film) Three tested funds · answered by the AI · New fund · answered by people · Risk remains
- onscreen: (film) Permit to answer without a person · Restricted
- onscreen: (film) Blast radius: three tested funds
- trace: "Useful service kept where the evidence still holds, if the stated assumption does."
- trace: "Safer does not mean safe."

### 9
- seconds: 25.52
- picture: The view turns back into the blueprint and the ship. The same breach, in the same shot as the opening: this time the water stops at the bulkhead, labelled Bulkhead holds, with the door's sound as the label comes into frame. A long pull back to the ship afloat, one hold flooded, with the caveat on its own that this is an analogy. Then the two ships side by side, settled and afloat, labelled No containment and The same breach, contained, held in silence; the titles; the end card: Engineering Trust, the proposition, two ways on
- motion: the lines move back into the hull; the water rises in one hold and stops; the long pull back; the diptych; the titles; the end card
- reduced: the two ships side by side with the titles, then the end card
- caption: The same breach. This time, it is contained. Same failure. Different consequences. Same AI. Different system. Engineering Trust. Responsible autonomy, engineered.
- onscreen: (film) Marlow Vane, an invented fund firm · Fund information assistant · Customers · People
- onscreen: Evaluate · Constrain · Verify · Oversee · Observe · Contain & recover · Authority
- onscreen: (film) Permit to answer without a person · Restricted
- onscreen: (film) Bulkhead holds
- onscreen: (film) An analogy: containment limits the damage; it does not guarantee survival, and not every control is a bulkhead.
- onscreen: (film) No containment · The same breach, contained
- onscreen: (film) Explore the architecture · Play the Authority Room
- trace: "Same AI. Different system."
- trace: "Comparing a ship's bulkheads with the safeguards around an AI is this lab's own analogy. No source below makes it."

## Omitted

- The central model's 200-request comparison: it concerns generic invented requests, not this fund capability, so it stays in Explore.
- A running count during the evals: only totals are shown, so no invented intermediate figure appears.
- Figures for the new fund's close-up: its answer and record are shown as shapes, because no model holds them.
- The full fund desk, the review sheets and the envelope's terms: Explore, Play and the case study give them the time.

## Caveats

- "Comparing a ship's bulkheads with the safeguards around an AI is this lab's own analogy." Kept as the tag in scene 1 and the caveat in scene 9.
- "Human approval is not a guarantee." Spoken in scene 3.
- "A check sees only what it was built to look for." Kept as the missed draft in scene 5 and the word "some".
- "The two tests asked about different funds, so their results are not compared." Kept on screen in scene 7; the two sets of marks are never shown together.
- "Hollow pins: named for illustration, not simulated there." Kept as the note in scene 5 that online evals are named, not simulated.
- "Meeting the target did not restore it." Kept in scene 7, where the owner's decision, not the test, restores the three funds.

## Assets

- Reused: the 3D ship plates (the breach shot, the wide frame, the pull back), the shared colours, type and permit card, and v4's operating view (animatic-v4.js, through a time map).
- Stand-in: the opening's spreading flood and sinking are drawn in 2D over the existing plates; a final film needs one new Blender shot from the same cameras, so that the bookends match. The diptych's sunk ship is the same stand-in.
- New: the camera on the operating view; the eval close-up and the marks; the suspension freeze; the chain strip; the blueprint wipe; the diptych and titles.
- Narration: a placeholder read by a standard macOS voice for timing; the owner's recording script and instructions (docs/proposals/2026-12-03-watch-v71-recording-script.md). The film is fitted to the read (soundtrack-v71.js). The captions and titles carry every word.
- Sound: synthesised; one door-closing motif in four sizes (the check landing, the runtime check, the suspension, the bulkhead holding).
- Animatic: experiments/publication/film3d/animatic-v71.html, its traffic from film-model-v71.js.

## Watch assessment

- Verdict: build
- Why a reel and not text: the visitor sees one failure twice, once with nothing to contain it and once engineered, and between them watches one eval, one check, one suspension and one decision change what an AI's failures cost, so the reason to explore Engineering Trust is shown, not listed.
- Build cost: M to L, the operating view as a camera-ready set, one new Blender shot, the eval close-up, the transitions, a recorded voice and a sound design.
