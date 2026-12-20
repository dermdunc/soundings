# Socrates pack: responsible AI, taught on Soundings

> **Status: alpha, experimental learning medium**, like the skill it belongs to. Tested only against simulated
> learners; not yet taken by a real learner. Not an assessment of anyone.

A domain pack for the Socrates Gremlin skill (`.claude/skills/socrates-gremlin/SKILL.md`). It teaches the one framework
that Soundings' toy, film, Explore and Assurance walkthrough share. **Everything is invented:** the firm, the 20
questions, the faults and every figure. The toy is an illustration, not a measured rate. Intent: INT-2026-12-19-003.

**Where the numbers are.** Every figure about the toy is in the JSON blocks below, never in the prose. The test
`tests/socrates-pack.test.js` checks every key row, fact, given and predicted mix against the toy's rule
(`site/shared/landing-toy.js`); checks that every caption the toy can show is listed here and appears in the page
source; and fails on a digit in the prose or a number word in the asks, credits and facts. **It cannot check meaning:**
whether a fact's wording matches its outcome, or an ask's wording matches its answer, is read by people, and nor can it
see what is visible on screen. It does not check the tutor's conversation: that is what the intent's sessions are for.

## How to use this pack

- **Diagnostic first, before the learner opens the page.** The page states results and reasons in its captions,
  switch labels and guided round (block `socrates-page-says`).
- **Learners predict only results they have not seen.** The opening caption gives no safeguards and all four (not
  under reduced motion), and "Show me" plays no safeguards, each safeguard alone, and all four. Every `predict` mix is
  one neither the page nor an earlier exercise has shown, and each is predicted once. `given` mixes you may state from
  the key. Work through the exercises in order; the strip of past rounds on the page keeps recent results on screen.
- **Every subskill marked on a prediction has a later prediction after its first** (for some, in the final
  assessment, which the skill starts once each loop item is done or skipped, whatever the levels). Under the skill's answer-key rules a
  missed prediction, however near, holds the level until the next prediction on that subskill matches the key. The
  unseen mixes run out, so a miss on a subskill's last prediction holds its level for the course; the end summary says
  so. Never re-ask, reuse or invent a mix to give another chance.
- **Ask once, before the first prediction, which mixes the learner has already run.** A mix they have run is not
  predicted: ask that item's other parts and treat its result as given.
- **Mark toy numbers only against `socrates-answer-key`.** It covers every mix. Never mark a number by your own
  reasoning about the toy. If a learner reports a number that differs from the key, ask what they ran.
- **Only clean rounds count.** On the page: set the switches, then press Run again, and touch nothing until the round
  ends. A switch changed during a round applies from the next question and usually labels the round "Mixed round";
  switching Stop off and on again can escape that label. If the learner touched a switch mid-round, run it again,
  whatever the label says or whether the totals match a key row.
- **Reduced motion:** if the learner's device asks for reduced motion, the page does not play by itself. It shows a
  Step button. Set the switches first, then press Step until the round ends. For the next mix, set the switches
  **before** pressing Run again, because Run again sends the first question at once.
- **Question numbers:** the page names the overlap question by number in its closing overlap summary and the guided round's last caption,
  and the question where a mixed round changed; the order of the marks also gives positions away. Ask about kinds of
  question, not numbers. Use `socrates-facts` to probe reasons, not as things to read off the page.
- **Reasons the page states earn no credit on their own.** Switch labels are visible from the start, so a reason that
  repeats any listed page text (`echoes`) earns nothing, whenever it was given. Credit needs the learner to go beyond
  it: the consequence for the business, a prediction about a mix the page does not show, or an explanation in their
  own terms of why.
- `detail` lists the facts that answer any part of an ask beyond the counts; mark those parts against the facts.
- **Every stop in this toy is the same length**, whatever caused it and whatever else is switched on (fact
  `ts-stop-length`). If a learner says so, they are right; never tell them the toy does not show it.
- Many asks have several parts. Ask them one at a time, the figures and reason first, and every part **before** the
  learner runs the round (the skill's register rules: one question per message). Every figure an ask requests is part
  of the prediction, including counts such as false alarms.
- "Answered by people" counts every question a person handled: held by Check, sent by Limit, or covered during a stop.

## Subskill map (levels 0 to 5, Part A of the skill)

| Subskill | Level 4 looks like |
|---|---|
| S1 AI will be wrong | Says why "fewer errors" is not "no harm", and that the question is what happens next |
| S2 Test it first | Separates faults you knew to look for from faults nobody tested for; predicts Test's effect |
| S3 Check each answer | Names what a check catches, and its cost: a false alarm sends a right answer to a person |
| S4 Limit what it may do | Says risky questions go to a person whether the AI was right or wrong, and what that costs |
| S5 Stop it fast | Says a stop comes only after harm lands, that the next question is already under way, and that repair is separate |
| S6 Safeguards overlap | Predicts that safeguards used together can save less than their separate savings added, and says why |
| S7 People in the loop | Says people answering is a cost and a safeguard, and that people only see what they are shown |
| S8 Evidence to accept a risk | Names a rate of wrong answers to agree in advance, what is never allowed, and what would change their mind |

S7 and S8 have no toy answer: mark them on reasoning, and for level 4 require a short answer the learner could defend to
a board.

## Diagnostic (marked on reasoning only, no toy numbers)

Teach nothing until every diagnostic question is answered. None of these has a single right answer; they place the learner on S1,
S3, S4 and S5. The other subskills start at the lowest level, shown as "(not yet checked)", and are placed at their first
exercise (the skill's Part B1 allows a pack to narrow the diagnostic this way); never invent a starting level.

1. (S1) "A vendor says their AI is right nearly all the time. What is the first thing you would want to know?"
2. (S3, S4) "Picture a check on each answer before it goes out, and a rule that sends risky questions to a person instead.
   Which do you expect to cost your people more time, and why?"
3. (S5) "If you could stop an AI the moment it harmed a customer, what could still go wrong?" If the learner quotes a
   figure from an earlier visit to the page, ask for the reason behind it; the figure earns nothing.

## Answer key: every mix (invented)

Each row is one clean round with the mix on from the first question. `harm` and `people` are counts; `harmed`,
`toPeople`, `fixed`, `falseAlarms` (right answers Check held) and `limitedRight` (right answers Limit sent to a
person) are question numbers.

```json socrates-answer-key
[
  {"mix": "", "harm": 7, "people": 0, "harmed": [3, 4, 8, 9, 14, 17, 19], "toPeople": [], "fixed": [], "falseAlarms": [], "limitedRight": []},
  {"mix": "T", "harm": 6, "people": 0, "harmed": [3, 4, 9, 14, 17, 19], "toPeople": [], "fixed": [8], "falseAlarms": [], "limitedRight": []},
  {"mix": "C", "harm": 5, "people": 3, "harmed": [8, 9, 14, 17, 19], "toPeople": [3, 4, 15], "fixed": [], "falseAlarms": [15], "limitedRight": []},
  {"mix": "L", "harm": 5, "people": 4, "harmed": [3, 8, 9, 17, 19], "toPeople": [4, 6, 14, 20], "fixed": [], "falseAlarms": [], "limitedRight": [6, 20]},
  {"mix": "S", "harm": 5, "people": 9, "harmed": [3, 4, 8, 9, 14], "toPeople": [5, 6, 7, 10, 11, 12, 16, 17, 18], "fixed": [19], "falseAlarms": [], "limitedRight": []},
  {"mix": "TC", "harm": 4, "people": 3, "harmed": [9, 14, 17, 19], "toPeople": [3, 4, 15], "fixed": [8], "falseAlarms": [15], "limitedRight": []},
  {"mix": "TL", "harm": 4, "people": 4, "harmed": [3, 9, 17, 19], "toPeople": [4, 6, 14, 20], "fixed": [8], "falseAlarms": [], "limitedRight": [6, 20]},
  {"mix": "TS", "harm": 4, "people": 9, "harmed": [3, 4, 9, 14], "toPeople": [5, 6, 7, 11, 12, 13, 16, 17, 18], "fixed": [8, 19], "falseAlarms": [], "limitedRight": []},
  {"mix": "CL", "harm": 4, "people": 6, "harmed": [8, 9, 17, 19], "toPeople": [3, 4, 6, 14, 15, 20], "fixed": [], "falseAlarms": [15], "limitedRight": [6, 20]},
  {"mix": "CS", "harm": 3, "people": 9, "harmed": [8, 9, 14], "toPeople": [3, 4, 10, 11, 12, 15, 16, 17, 18], "fixed": [19], "falseAlarms": [15], "limitedRight": []},
  {"mix": "LS", "harm": 3, "people": 9, "harmed": [3, 8, 9], "toPeople": [4, 5, 6, 7, 10, 11, 12, 14, 20], "fixed": [17, 19], "falseAlarms": [], "limitedRight": [20]},
  {"mix": "TCL", "harm": 3, "people": 6, "harmed": [9, 17, 19], "toPeople": [3, 4, 6, 14, 15, 20], "fixed": [8], "falseAlarms": [15], "limitedRight": [6, 20]},
  {"mix": "TCS", "harm": 2, "people": 9, "harmed": [9, 14], "toPeople": [3, 4, 11, 12, 13, 15, 16, 17, 18], "fixed": [8, 19], "falseAlarms": [15], "limitedRight": []},
  {"mix": "TLS", "harm": 2, "people": 9, "harmed": [3, 9], "toPeople": [4, 5, 6, 7, 11, 12, 13, 14, 20], "fixed": [8, 17, 19], "falseAlarms": [], "limitedRight": [20]},
  {"mix": "CLS", "harm": 2, "people": 9, "harmed": [8, 9], "toPeople": [3, 4, 6, 10, 11, 12, 14, 15, 20], "fixed": [17, 19], "falseAlarms": [15], "limitedRight": [6, 20]},
  {"mix": "TCLS", "harm": 1, "people": 9, "harmed": [9], "toPeople": [3, 4, 6, 11, 12, 13, 14, 15, 20], "fixed": [8, 17, 19], "falseAlarms": [15], "limitedRight": [6, 20]}
]
```

## Question-level facts, for probing reasons

`fate` is the toy's own outcome for that question in that mix. `fault` names a fault in the toy's sequence.

```json socrates-facts
[
  {"id": "tc-test-fixes", "says": "Test fixes the fault known before launch; Check does not recognise it.", "mix": "TC", "q": 8, "fate": "fixed-test"},
  {"id": "cs-check-holds", "says": "Check holds a wrong answer before any harm.", "mix": "CS", "q": 3, "fate": "held"},
  {"id": "cs-lag-false-alarm", "says": "The question already with the AI after a harm still passes Check: here Check holds it as a false alarm.", "mix": "CS", "q": 15, "fate": "held-false-lag"},
  {"id": "tl-limit-right-a", "says": "Limit sends a risky question the AI would have answered correctly.", "mix": "TL", "q": 6, "fate": "limit", "wasWrong": false},
  {"id": "tl-limit-right-b", "says": "Limit sends another risky question the AI would have answered correctly.", "mix": "TL", "q": 20, "fate": "limit", "wasWrong": false},
  {"id": "tl-limit-wrong-a", "says": "Limit sends a risky question the AI would have got wrong.", "mix": "TL", "q": 4, "fate": "limit", "wasWrong": true},
  {"id": "tl-limit-wrong-b", "says": "Limit sends another risky question the AI would have got wrong.", "mix": "TL", "q": 14, "fate": "limit", "wasWrong": true},
  {"id": "ts-stop-arms", "says": "The first harm is what triggers the stop.", "mix": "TS", "q": 3, "fate": "harm-arm"},
  {"id": "ts-lag-harm", "says": "The next question was already with the AI, and it was wrong too.", "mix": "TS", "q": 4, "fate": "harm-lag"},
  {"id": "ts-lag-right", "says": "After a later harm, the next question was already with the AI but was right, so that harm stands alone.", "mix": "TS", "q": 10, "fate": "sent-lag"},
  {"id": "ts-covered", "says": "A later repeat of a repaired fault falls inside another stop, so people answer it.", "mix": "TS", "q": 17, "fate": "stopped"},
  {"id": "ts-repair", "says": "The fault behind a stop is repaired at its end, so its repeat after the stops is answered correctly.", "mix": "TS", "q": 19, "fate": "fixed-stop"},
  {"id": "ts-stop-length", "says": "Every stop lasts the same number of questions, whatever caused it: people take the questions after the one already under way, then the AI resumes with that fault repaired. This holds for every mix with Stop.", "mix": "TS", "q": 7, "fate": "stopped-last"},
  {"id": "c-overlap", "says": "Check alone catches the overlap question.", "mix": "C", "q": 4, "fate": "held"},
  {"id": "l-overlap", "says": "Limit alone catches the same question.", "mix": "L", "q": 4, "fate": "limit", "wasWrong": true},
  {"id": "cl-overlap", "says": "With both on, Limit takes the overlap question first, so Check's catch adds nothing.", "mix": "CL", "q": 4, "fate": "limit", "wasWrong": true},
  {"id": "tcls-left", "says": "With all four, the harm left is the fault nobody tested for, and it triggers the first stop.", "mix": "TCLS", "q": 9, "fate": "harm-arm"},
  {"id": "new-fault", "says": "The fault nobody tested for appears at these questions.", "fault": "n", "qs": [9, 17, 19]},
  {"id": "tcs-test-fixes", "says": "Test fixes the known fault before launch.", "mix": "TCS", "q": 8, "fate": "fixed-test"},
  {"id": "tcs-new-fault-arms", "says": "The fault nobody tested for still harms and triggers a stop.", "mix": "TCS", "q": 9, "fate": "harm-arm"},
  {"id": "s-would-arm", "says": "With Stop alone, this risky wrong answer harms and triggers a stop.", "mix": "S", "q": 14, "fate": "harm-arm"},
  {"id": "ls-avoids-stop", "says": "Adding Limit sends the same question to a person, so that stop never happens; the earlier stops still do.", "mix": "LS", "q": 14, "fate": "limit", "wasWrong": true},
  {"id": "tls-test-fixes", "says": "Test fixes the known fault before launch.", "mix": "TLS", "q": 8, "fate": "fixed-test"},
  {"id": "tls-next-arms", "says": "With the known fault fixed, the next wrong answer, from a fault nobody tested for, harms and triggers the stop instead.", "mix": "TLS", "q": 9, "fate": "harm-arm"},
  {"id": "tcl-false-alarm", "says": "Among the people's questions, this is Check's false alarm.", "mix": "TCL", "q": 15, "fate": "held-false"},
  {"id": "tls-limit-right", "says": "Limit sends a question the AI would have got right.", "mix": "TLS", "q": 20, "fate": "limit", "wasWrong": false},
  {"id": "cls-overlap", "says": "With Check, Limit and Stop, Limit takes the overlap question first.", "mix": "CLS", "q": 4, "fate": "limit", "wasWrong": true},
  {"id": "cs-overlap", "says": "With Check and Stop, Check holds the overlap question.", "mix": "CS", "q": 4, "fate": "held"},
  {"id": "ls-overlap", "says": "With Limit and Stop, Limit takes the overlap question even though it was already with the AI after a harm.", "mix": "LS", "q": 4, "fate": "limit-lag", "wasWrong": true}
]
```

## Exercises and final assessment

Ask for the prediction and the reason first; then the learner runs a clean round of each `predict` mix. `given` mixes
may be stated from the key. `credit` is what a reason must contain; `echoes` are page texts that, repeated alone, earn
nothing; `detail` facts answer the parts of an ask beyond the counts. `use: final` items are the final assessment, one
per subskill plus an integrative one.

```json socrates-exercises
[
  {"id": "E10", "subskill": "S1", "use": "loop", "given": [], "predict": [], "ask": "A vendor tells you their AI is rarely wrong. What would you want to know about the wrong answers it does give?", "credit": "Asks who sees a wrong answer, how quickly it is noticed, and what harm it can do, in the learner's own terms rather than the page's headline.", "detail": [], "echoes": ["headline"]},
  {"id": "E1", "subskill": "S2", "use": "loop", "given": ["C"], "predict": ["TC"], "ask": "The result with Check alone is given. Predict harmed and answered by people with Test and Check together. Does Test still help once Check is on, and why?", "credit": "Test removes a fault that Check does not recognise: different safeguards catch different faults.", "detail": ["tc-test-fixes"], "echoes": ["sw-test", "fixed-test", "tour-T"]},
  {"id": "E2", "subskill": "S3", "use": "loop", "given": ["S"], "predict": ["CS"], "ask": "The result with Stop alone is given. Add Check to Stop: predict harmed and answered by people. What happens to a right answer the check wrongly holds?", "credit": "A false alarm sends a right answer to a person and costs their time; the check misses wrong answers it was not built to recognise.", "detail": ["cs-check-holds", "cs-lag-false-alarm"], "echoes": ["sw-check", "held", "held-false", "tour-C"]},
  {"id": "E3", "subskill": "S4", "use": "loop", "given": ["T"], "predict": ["TL"], "ask": "The result with Test alone is given. Add Limit to Test: predict harmed and answered by people. Were all the questions Limit sent ones the AI would have got wrong, and what does that cost the business?", "credit": "Names the cost to the business of people answering questions the AI would have got right, not only that Limit diverts by risk.", "detail": ["tl-limit-right-a", "tl-limit-right-b", "tl-limit-wrong-a", "tl-limit-wrong-b"], "echoes": ["sw-limit", "limit-right", "limit-wrong", "tour-L"]},
  {"id": "E4", "subskill": "S5", "use": "loop", "given": ["T"], "predict": ["TS"], "ask": "The result with Test alone is given. Add Stop to Test: predict harmed and answered by people. Will the first harm be the only one before people take over?", "credit": "Says before running that the stop starts only once harm lands and the next question is already under way, so a second harm can follow.", "detail": ["ts-stop-arms", "ts-lag-harm", "ts-lag-right", "ts-covered", "ts-repair", "ts-stop-length"], "echoes": ["sw-stop", "lag-second", "lag-this", "stopped", "tour-S", "fixed-stop"]},
  {"id": "E5", "subskill": "S6", "use": "loop", "given": ["", "C", "L"], "predict": ["CL"], "ask": "The results with no safeguards, with Check alone and with Limit alone are given. Predict harmed and answered by people with Check and Limit together. Does Limit save as many harms when Check is already on as it does on its own?", "credit": "Predicts the smaller saving before running, and says what kind of question both catch: a risky wrong answer the check also recognises.", "detail": ["c-overlap", "l-overlap", "cl-overlap"], "echoes": ["overlap", "verdict-overlap", "tour-TCLS"]},
  {"id": "E6", "subskill": "S5", "use": "loop", "given": ["TCLS"], "predict": [], "ask": "With all four on, a harm still gets through. What kind of fault is it, and why could no safeguard stop it?", "credit": "Says it is neither risky nor recognised by the check, and that a stop can only follow it, then names what would have to change to catch it earlier.", "detail": ["tcls-left", "new-fault"], "echoes": ["verdict-all-four", "tour-TCLS", "intro"]},
  {"id": "E7", "subskill": "S7", "use": "loop", "given": ["TCLS"], "predict": [], "ask": "Look at the all-four result: the harm that remains and the questions people answer. Is that a good trade? What would you need to know?", "credit": "No single right answer: credit weighing people's time against the harm and asking what the harm actually is before judging.", "detail": [], "echoes": ["intro", "stopcost"]},
  {"id": "E8", "subskill": "S2", "use": "loop", "given": ["CS"], "predict": ["TCS"], "ask": "The result with Check and Stop is given. Predict harmed and answered by people with Test added to Check and Stop, and what that changes.", "credit": "Test removes the known fault before launch, so a harm fewer; the fault nobody tested for still harms and still triggers a stop.", "detail": ["tcs-test-fixes", "tcs-new-fault-arms"], "echoes": ["sw-test", "fixed-test", "tour-T"]},
  {"id": "E9", "subskill": "S4", "use": "loop", "given": ["S"], "predict": ["LS"], "ask": "The result with Stop alone is given. Predict harmed and answered by people with Limit added to Stop, and what that changes.", "credit": "Limit sends both risky wrong answers to a person: the one already under way after a harm, and a later one that would have triggered a stop of its own, so that stop never happens while the others still do; people's load moves rather than simply growing.", "detail": ["s-would-arm", "ls-avoids-stop", "ls-overlap"], "echoes": ["sw-limit", "limit-wrong", "stopcost"]},
  {"id": "E11", "subskill": "S8", "use": "loop", "given": [], "predict": [], "ask": "Before an AI answers customers, what would you want agreed in advance with the team running it?", "credit": "A rate of wrong answers to tolerate per period, what is never allowed, and how both are measured.", "detail": [], "echoes": []},
  {"id": "F1", "subskill": "S1", "use": "final", "given": [], "predict": [], "ask": "A colleague says: we cut wrong answers sharply, so we are safe to launch. What do you ask next?", "credit": "Asks what happens to the remaining wrong answers, who sees them and how fast they are caught, in the learner's own terms rather than the page's headline.", "detail": [], "echoes": ["headline"]},
  {"id": "F2", "subskill": "S2", "use": "final", "given": ["CS", "TCS"], "predict": [], "ask": "Using the results with Check and Stop, and with Test added to them: what kind of fault did Test remove, and what kind did it leave?", "credit": "Names a fault someone knew to look for before launch, and says Test only covers what someone thought to test, so the fault nobody tested for still harms.", "detail": ["tcs-test-fixes", "tcs-new-fault-arms"], "echoes": ["sw-test", "fixed-test", "tour-T"]},
  {"id": "F3", "subskill": "S3", "use": "final", "given": ["TL"], "predict": ["TCL"], "ask": "The result with Test and Limit is given. Predict harmed and answered by people with Check added to Test and Limit, and how many of the people's questions are Check's false alarms.", "credit": "Gives the false-alarm count from the key and says why a check produces false alarms.", "detail": ["tcl-false-alarm"], "echoes": ["held-false", "sw-check", "tour-C"]},
  {"id": "F4", "subskill": "S5", "use": "final", "given": ["LS"], "predict": ["TLS"], "ask": "The result with Limit and Stop is given. Predict harmed and answered by people with Test added to Limit and Stop. Does fixing a known fault before launch save a stop?", "credit": "Says Test removes a harm but a stop needs a harm to land, and the next wrong answer, from a fault nobody tested for, lands a question later and triggers it, so the count of questions people answer does not fall.", "detail": ["tls-test-fixes", "tls-next-arms"], "echoes": ["sw-stop", "sw-test", "stopped", "tour-S", "fixed-test", "lag-this"]},
  {"id": "F5", "subskill": "S4", "use": "final", "given": ["TLS"], "predict": [], "ask": "Using the result with Test, Limit and Stop: of the questions Limit sends to people, what kind would the AI have got right, and what does that cost?", "credit": "Says Limit sends risky questions whatever the answer would have been, so some carry a right answer, and names the cost in people's time. Goes beyond the page by saying when that cost is worth paying for their own business.", "detail": ["tls-limit-right"], "echoes": ["sw-limit", "limit-right"]},
  {"id": "F6", "subskill": "S6", "use": "final", "given": ["S", "CS", "LS"], "predict": ["CLS"], "ask": "The results with Stop alone, with Check and Stop, and with Limit and Stop are given. Predict harmed and answered by people with Check, Limit and Stop together. Do the gains add up?", "credit": "Shows the combined saving is smaller than the separate savings added together, and names what kind of question both catch.", "detail": ["cls-overlap", "cs-overlap", "ls-overlap"], "echoes": ["overlap", "verdict-overlap", "tour-TCLS"]},
  {"id": "F7", "subskill": "S7", "use": "final", "given": [], "predict": [], "ask": "Your people will answer what the safeguards send them. What can they not see, and why does that matter?", "credit": "People see only what is sent to them; a wrong answer that looks normal goes straight to the customer.", "detail": [], "echoes": []},
  {"id": "F8", "subskill": "S8", "use": "final", "given": [], "predict": [], "ask": "The agreed budget for wrong answers is used up before the period ends. What should happen next, and who decides?", "credit": "Slows or stops the AI or narrows what it may do, names who decides, and says the rule was agreed before it was needed.", "detail": [], "echoes": []},
  {"id": "F9", "subskill": "integrative", "use": "final", "given": ["TCLS"], "predict": [], "ask": "Your board asks for the AI to be switched on with all four safeguards. What do you tell them will still go wrong, what it costs, and what evidence you want before accepting it?", "credit": "Names the harm that still gets through and why, the people's cost, diminishing gains from overlap, and evidence agreed in advance; goes beyond the page's captions.", "detail": ["tcls-left"], "echoes": ["intro", "verdict-all-four", "verdict-overlap", "tour-TCLS"]}
]
```

## What the page itself says

Texts a learner can read on the page. The test checks each appears in the page's source.

```json socrates-page-says
[
  {"id": "headline", "text": "AI will get things wrong. What matters is what happens next."},
  {"id": "sw-test", "text": "fixes faults you knew to look for"},
  {"id": "sw-check", "text": "holds some wrong answers, and a right one"},
  {"id": "sw-limit", "text": "risky questions go to a person, right or wrong"},
  {"id": "sw-stop", "text": "after harm, people cover while it is repaired"},
  {"id": "figcaption", "text": "not a measured rate: the same 20 questions every round; faults found in use are repaired only during a stop."},
  {"id": "fixed-test", "text": "Testing caught a fault you knew to look for. A new fault will still get through."},
  {"id": "fixed-stop", "text": "The fault behind the stop was repaired while people answered, so the AI got this one right. Real repairs can take far longer."},
  {"id": "lag-second", "text": "A second wrong answer was already with the AI before the first harm was seen. Nobody can stop what is already under way."},
  {"id": "lag-this", "text": "This question was already with the AI when the harm was seen, so the AI answered it."},
  {"id": "held", "text": "The check held a wrong answer. A person answers instead."},
  {"id": "held-false", "text": "The check also held a right answer: a false alarm costs a person’s time."},
  {"id": "overlap", "text": "Limit sent this risky question to a person, but the check would have caught it too. Safeguards overlap, so their gains do not simply add up."},
  {"id": "limit-wrong", "text": "A risky question the AI would have got wrong went to a person."},
  {"id": "limit-right", "text": "A risky question went to a person, though the AI would have got it right."},
  {"id": "stopcost", "text": "While the AI is stopped, every question waits for a person, right or wrong."},
  {"id": "stopped", "text": "A wrong answer reached a customer. Only now can the AI be stopped: people take the next questions."},
  {"id": "harm", "text": "A wrong answer reached a customer."},
  {"id": "verdict-overlap", "text": "Check and Limit overlapped on question 4: together they saved less than apart."},
  {"id": "verdict-all-four", "text": "A fault nobody tested for still got through once; the stop bought time to repair it."},
  {"id": "tour-none", "text": "No safeguards: every wrong answer goes straight to a customer."},
  {"id": "tour-T", "text": "Test it first: the fault you knew to look for is fixed before launch. A new fault still gets through."},
  {"id": "tour-C", "text": "Check each answer: it holds some wrong answers, and one right one, a false alarm that costs a person’s time."},
  {"id": "tour-L", "text": "Limit what it may do: risky questions go to a person, right or wrong."},
  {"id": "tour-S", "text": "Stop it fast: the AI can be stopped only after harm lands. People cover while the fault is repaired."},
  {"id": "tour-TCLS", "text": "All four: Check and Limit overlap on question 4, so the gains do not simply add up, and a fault nobody tested for still gets through once."},
  {"id": "intro", "text": "In this invented round, "}
]
```

## Spaced review

Re-ask an earlier exercise without warning, from a different angle: for E2, "which safeguard caused the false alarm?";
for E4, "would a faster stop have prevented the first harm?"; for E5, "if Limit were removed, would Check still catch
the overlap question?". Mark any number against the key and any detail against the facts.

## Out of bounds (in addition to the skill's Part B)

- No real regulation, regulator, standard, law or firm; no measured effectiveness of any real control.
- The toy's numbers describe no real system. If asked whether the toy's rate is realistic, answer: "The toy is invented to
  show the shape of the argument, not a rate."
