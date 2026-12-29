# Kanban

Work for a whole team, from an idea to a report about how it went.

**Live:** https://kanban-ten-gilt.vercel.app

## What it does

- **Board** with a column for each step, limits that turn red, rows by person, epic or priority; drag with a mouse, a finger or the keyboard
- **Backlog and sprints:** plan by dragging, start with a goal and an end, end one and what isn't done moves on
- **Timeline:** epics and what is in them on a line of days, moved and stretched by hand, with what blocks what drawn between them
- **List** changed in its cells or many at once, a **calendar** of what is due, and a CSV to take away
- **A query language:** `assignee = me and priority >= high order by due`, with completion, and errors that say which letter
- **Automation:** when an urgent bug comes in, it goes into the sprint. Rules run in the database, three deep at most
- **Reports:** burndown, velocity, cumulative flow, cycle time and workload, all drawn from what really happened and when
- **Together:** changes show on every screen at once, with who else is here and what they look at; mentions, watching and notifications
- **People without an account** can be given work, and take their place when they open their link
- Find anything with ⌘K, add with C, filter with /

## How it is built

- React 19 with the React Compiler, Vite, React Router, TanStack Query
- Supabase for accounts and data. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data
- Tailwind CSS 4 and Radix UI, on a component kit with its own checks for contrast, motion and accessibility
- English and Arabic, light and dark
- **One way to change an issue:** `tracker.apply()` writes the change, the history, the notifications and sets off the rules, in one step. The app can't write any of them by itself
- **Nothing crosses projects:** an issue's status, person, epic and sprint are foreign keys together with the project, so the database refuses a mix whoever asks
- **The order of issues** is a number between its neighbours. When there is no room left, the project is spaced out again
- **The query language** is a small parser of its own, and gives data, never code: its tests read like its manual
- **Live screens hear that something changed, not what:** they ask for it themselves, and see only what they may
- **The look** grew out of a Frontend Mentor challenge, the board this began as

## Run it

```bash
pnpm install
cp .env.example .env   # your Supabase project's URL and publishable key
pnpm dev
```

The database is in `supabase/migrations`, in its own schema, `tracker`: expose it in the project's API settings. Guests need anonymous sign-ins turned on.
