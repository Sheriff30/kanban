# Kanban

A task board: a Frontend Mentor challenge, built full-stack. The rules in the parent folder's `CLAUDE.md` apply. This file adds what is specific to this app and wins where the two differ.

- **Design:** the Figma file in the parent's `designs/kanban`. Never copy it into this repository. Its tokens are in `src/app-config/kanban.css`: `type-*` for text, and one name per colour that changes between light and dark
- **Text sizes** always come from a `type-*` utility, which also handles Arabic
- **A work tool:** no entrance or scroll animation. Only what answers a press or a drag moves
- **Changes:** everything that can happen is a `BoardChange`. `applyChange` works out the result in the browser, the `kanban` functions in the database. Change both together
- **Where boards live:** `useBoardStore` picks the account's database or, for a visitor, the demo in their browser
- **Limits** are in `src/lib/constants/boards.ts` and in the migration's checks. Change both together
- **Database:** the `kanban` schema of the shared `portfolio` project. Migrations go through that project's own history, with names starting `kanban_`
