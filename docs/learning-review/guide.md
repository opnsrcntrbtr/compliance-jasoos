# Review: what Rimjha says

The guide needs no approval step, so check this wording before publishing.

## Moments

- `welcome`: I’m Rimjha. I can show you around the desk, or you can explore and tap me when you want help.
- `start`: New case. Question a witness first: pick a question or type your own.
- `wrong`: Not that one yet. Read the note by your accusation, then check the rule book against your pinned cards.
- `linking`: Take one card at a time. Pick the part of the rule it shows, or say that it shows none of them.
- `fixes`: Look for changes that deal with the cause. A change can sound careful and still leave the cause in place.
- `review`: A short question on a case you finished. Answering after a gap helps you check what stayed with you.

## What do I do now?

- `ask`: Start by questioning a witness. Pick a question or type your own.
- `pin`: Pin the cards that show what went wrong. You can ask more questions at any time.
- `name`: When your proof is ready, choose who is accountable.
- `rule`: Now choose the rule that was broken. Open the rule book to compare.
- `accuse`: You have what an accusation needs. Check your pins, then press Accuse.

## What is this screen?

- `case`: The case file and rule book, the evidence board and the witnesses are your desk. Your accusation goes at the bottom.
- `results`: This is what the file says about the case. Nothing here changes your score.
- `review`: One question at a time, with the reason and the source after you answer.
- `home`: Pick a case folder to investigate. A review card appears when one is due.

## Menu

- `prompt`: What would help?
- `next`: What do I do now?
- `screen`: What is this screen?
- `hint`: Take a hint
- `hintFrom`: The case file says:

## Optional AI help: what the model is told, and the written lines shown instead (`only` is also the refusal)

- `ask`: Question witnesses by picking a question or typing your own. Some hold things back until you ask directly.
- `pin`: New evidence lands on the board. Pin only the cards that show what went wrong, because tight proof earns a bonus.
- `accuse`: To accuse, choose who is accountable, choose a rule and pin a card. Accusations are limited, and each wrong one lowers your score.
- `hint`: A hint costs 10 points. The button for it is in the case file.
- `results`: After a case, the results screen explains what happened. A review card on the home page appears when a review is due.
- `only`: I can only help with how to play. Try “What do I do now?”.

Label on AI answers: AI answer, on this device. It can be wrong.

The model also gets the screen line, the next-step lines and the answering rules in `src/ai/guide-nano.ts`. It gets no case, suspect or rule text.

Welcome buttons: Show me around / I'll explore
