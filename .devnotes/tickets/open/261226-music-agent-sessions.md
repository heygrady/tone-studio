---
title: Sessions in which an agent makes music in several turns, with feedback
status: open
track: music
created: 2026-12-26
updated: 2026-12-26
---

The same loop has worked for pixel art: an agent changes a small thing, sees the result beside good examples, says what it had hoped for and what surprised it, and goes on. The first turn is for finding out how the tool behaves. The good versions came in the turns after it.

## A session

1. `studio round <items> --turns 5` makes a folder with everything in it: the task, the policy page, the format, the current version of each item and the references.
2. The agent answers with only what it changes, and one line on why. On the first turn it also gives a plan: which items need work, in which order.
3. `studio turn <folder> <answer>` puts the change on top of the last version, runs `studio check`, and writes the next prompt: errors word for word, report, pictures, the whole current text, and what changed since the last turn and since the start.
4. From the second turn on the agent first answers:
   - What did you hope for with the last change?
   - Did it turn out like that? What surprised you?
   - Is each item finished? What is still weak beside the references?
   - Where did the tool or a guide confuse you?
5. It ends when the turns are used up, or when the agent says it is finished and there are no errors.

A change with an error stays, so that the next turn can repair it. A change that cannot be read changes nothing.

## Finding its feet

- **Pairs.** Eight short pieces, each once good and once with one fault. Four have it in the notes and are [in the library](../../../packages/tone-song/library/pairs/README.md): a clash with the chords, bass and kick beside each other, everything at once, a melody without a rest. Four have it in the mix and are still to be made on the studio track: bass too loud, no ducking, mud, and one more, such as too much reverb. The agent sees the reports of both, so it learns what a number means before it makes anything.
- **Blind test.** Then it gets pairs without names and says which is the good one. An agent that cannot tell them apart by report and pictures cannot improve anything either. In that case the report is what needs work.
- **References.** What the owner has approved, rendered in the same way as the agent's work.

## Generated music

A pattern or a sheet is not one recording. So each item is checked with three seeds, and with low and high energy. It has to be good in all of them.

## What counts

- **Errors** keep an item out of the library. **Observations** never do.
- **An agent that did not make them** compares versions, without knowing which is newer.
- **The owner's ear decides.** Two versions side by side, unnamed. Only that puts an item into the library.
- **Ledger:** every answer and every verdict is kept in `library/ledger.jsonl`, failed ones too, with who gave it and the version of the guides. Verdicts are what makes the policy page better.
- **Tool feedback:** what agents report as confusing becomes a ticket.

## Done when

- [ ] An agent that has seen nothing but the folder finishes a session of five turns.
- [ ] It passes the blind test on at least seven of eight pairs, or the report was changed until it did.
- [ ] The last version is preferred over the first by the owner in most of the first ten items.
- [ ] The owner's verdicts take less than a minute for each item.
- [ ] Three changes to the tools or guides have come out of the agents' own feedback.

Needs [261226-studio-tape-and-analyst](261226-studio-tape-and-analyst.md) and [261226-music-song-sheet](261226-music-song-sheet.md).

## Log

- 2026-12-26: filed. The owner asked for several turns and good feedback.
- 2026-12-26: four of the eight pairs are made, the ones with a fault in the notes. The text does not say which one is good, so the same files work for the blind test. The other four need the instruments and the mixer. A fill that hides the first beat is not among them, because the format does not allow it: the groove is always back on the first beat.
