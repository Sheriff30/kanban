# Kanban

A task board: columns, tasks and subtasks, dragged into place by mouse, finger or keyboard. In English and Arabic, light and dark.

**Live:** https://kanban-ten-gilt.vercel.app

## What it does

- **Try it without an account:** a visitor gets three sample boards, kept in their own browser
- **An account** keeps boards on any device, and can bring in the ones from the browser
- **Drag and drop** between columns and inside them. On a phone, press and hold. On a keyboard, Space picks up and the arrows move
- **Boards:** any number of columns, renamed and removed. It says how many tasks go with a column before it goes
- **Every change shows at once,** and is taken back if it can't be saved

## How it is built

- React 19, TypeScript, Vite+, Tailwind CSS 4, TanStack Query, dnd kit
- Supabase: Postgres, Row Level Security, Auth. A visitor never downloads it
- One function works out what a change does to the boards. The demo saves its answer, and an account shows it while Postgres does the same
- Tables are read directly and written only through Postgres functions, one change at a time per person
- Works from right to left and left to right, and with a screen reader

## Run it

```bash
pnpm install
cp .env.example .env   # your own Supabase URL and publishable key
pnpm dev
```

Apply `supabase/migrations` to a Supabase project and expose the `kanban` schema in its API settings.

The design is a [Frontend Mentor](https://www.frontendmentor.io) challenge. The code is mine.
