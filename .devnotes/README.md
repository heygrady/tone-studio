# Devnotes

How work on this repo is tracked: plain Markdown files, next to the code, that people and coding agents both read.

```text
board.md                 all open work at a glance, one table for each track
tracks/<track>.md        an area of work: what it owns, what is happening now, what comes next
tickets/open/<id>.md     one file for each piece of work
tickets/parked/<id>.md   put off on purpose, with what would bring it back
tickets/closed/<id>.md   finished or cancelled; moved here, never deleted
log/<YYYY-MM-DD>.md      short notes for each day
```

A folder appears when there is something to put in it. Notes about how the code works do not go here. They go in the package's own `docs/`, or in `docs/` at the root if they are about the whole repo.

## Tracks

| Track | What |
| --- | --- |
| [`audio`](tracks/audio.md) | the two published packages, `tone-core` and `solid-tone`, and the tools and releases of the repo |
| [`studio`](tracks/studio.md) | the mixer, the sequencer, the planned `tone-session`, and an editor app |
| [`music`](tracks/music.md) | writing music with them: loops, a song, and later music that writes itself |

## Tickets

The id is `YYMMDD-<track>-<slug>`, with the day it was filed: `261225-studio-tone-session`. A ticket is one Markdown file:

```markdown
---
title: One line
status: open | parked | closed
track: audio | studio | music
created: YYYY-MM-DD
updated: YYYY-MM-DD
---

Why this exists, and what is known.

## Done when

- [ ] Something that can be checked.

## Log

- YYYY-MM-DD: what happened.
```

- Look for an open or parked ticket on the subject before you file a new one.
- A parked ticket has a `Reopen:` line that says what brings it back.
- A closed ticket says how it ended in its last log line: done, cancelled and why, or replaced by another ticket.
- When a ticket opens, closes or is parked, change the board and the track in the same commit.
- A decision goes in the ticket's log, with the date. One that many tickets depend on goes in the track.

Write as if the repo were public: no raw chats, private details or paths from your own machine.
