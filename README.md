# Birthday Stars

A phone trainer for a celebrity birthday peg system: one celebrity per day of the year, so a friend's birthday becomes "shares a birthday with ___".

Every date is one scene: the month peg (shown as the brass emblem under the star) plus that day's celebrity and image hook.

- **Train:** Date to scene, Pick the star, Star to date, and Month pegs drills. Missed cards come back later in the session.
- **Calendar:** each month under its peg, with every day's star and hook; fill or change any date.
- **Pegs:** the 12 month pegs (holiday proposals until you type your own) and a one-tap backup file (save to Files or iCloud Drive, load it back), with a reminder when there are unsaved changes.
- **People:** add birthdays and get the person + peg + star scene to picture.

Edits and progress stay in the browser on your device. Add it to your Home Screen to use it offline.

`tools/` holds the source: `python3 tools/build.py` rebuilds `index.html` from `template.html` and the peg list in `handoff.md`.
