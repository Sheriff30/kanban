# Kanban

Work for a whole team, from an idea to a report about how it went. The rules in the parent folder's `CLAUDE.md` apply. This file adds what is specific to this app and wins where the two differ.

- **Look:** the purple and the greys of the board's first design, in `src/app-config/tracker.css`. A step's colour is its category: grey, purple, green
- **Every page** gets its issues from `useProject()`: `shown` went through the query, `project.issues` didn't
- **Changing an issue** is always `change()` or a move. The database works out what follows; `withChanges()` shows the same at once. Change both together
- **Guests:** `asSomebody()` gives the database as whoever is signed in, or as a guest made on the spot. Signing up turns the guest into an account with everything in it
- **Text:** `src/locales/<language>/tracker.json`, English and Egyptian Arabic. Change both together
- **Database:** the `tracker` schema of the shared `portfolio` project
