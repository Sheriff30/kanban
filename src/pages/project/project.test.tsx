// @vitest-environment happy-dom
import { createMemoryRouter, RouterProvider } from 'react-router';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';

import { Toaster } from '@components/shared';
import type { Project } from '@app-types';
import { AuthProvider, ThemeProvider } from '@contexts';

import '../../i18n';
import { makeIssue, makeProject } from '../../lib/utils/testing/tracker';

import ProjectPage from './ProjectPage';

const api = vi.hoisted(() => {
  const done = () => vi.fn(async () => undefined);
  return {
    project: vi.fn(),
    events: vi.fn(async () => []),
    comments: vi.fn(async () => []),
    watchers: vi.fn(async () => []),
    notices: vi.fn(async () => []),
    create: vi.fn(async () => 9),
    change: done(),
    move: done(),
    remove: done(),
    comment: done(),
    endSprint: done(),
    addRule: done(),
    keepFilter: done(),
  };
});
vi.mock('@api/handlers', async (original) => ({
  ...(await original<object>()),
  trackerApi: api,
  followProject: () => ({ say: () => undefined, stop: () => undefined }),
  followNotices: () => () => undefined,
}));

const issues = [
  makeIssue(1, { type: 'epic', title: 'Checkout', startsOn: '2026-06-01', dueOn: '2026-06-20' }),
  makeIssue(2, { title: 'Pay twice', type: 'bug', sprintId: 's2', assigneeId: 'me', epicId: 'i1', points: 3 }),
  makeIssue(3, { title: 'Map', sprintId: 's2', statusId: 'doing', assigneeId: 'omar' }),
  makeIssue(4, { title: 'Later' }),
];
const open = (path: string, project: Project | null = makeProject(issues)) => {
  api.project.mockResolvedValue(project);
  const router = createMemoryRouter(
    [
      { path: '/p/:slug/:view?', element: <ProjectPage /> },
      { path: '/', element: <p>home</p> },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider>
        <AuthProvider>
          <Toaster />
          <RouterProvider router={router} />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return router;
};
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it('shows the sprint on the board, and answers a question', async () => {
  const router = open('/p/k-1');
  expect(await screen.findByRole('link', { name: 'Pay twice' })).toBeTruthy();
  expect(router.state.location.pathname).toBe('/p/k-1/board');
  expect(screen.queryByRole('link', { name: 'Later' })).toBeNull();
  const box = screen.getByRole('combobox', { name: 'Filter issues' });
  fireEvent.change(box, { target: { value: 'assignee = omar' } });
  await waitFor(() => expect(screen.queryByRole('link', { name: 'Pay twice' })).toBeNull());
  expect(router.state.location.search).toBe('?q=assignee+%3D+omar');
  fireEvent.change(box, { target: { value: 'colour = red' } });
  fireEvent.blur(box);
  expect(screen.getByRole('alert').textContent).toContain('colour');
});

it('changes an issue where it stands', async () => {
  open('/p/k-1/board?issue=2');
  const dialog = await screen.findByRole('dialog', { name: 'Pay twice' });
  fireEvent.change(await within(dialog).findByLabelText('Priority'), { target: { value: '5' } });
  await waitFor(() => expect(api.change).toHaveBeenCalledWith(['i2'], { priority: 5 }));
  const title = within(dialog).getByRole('textbox', { name: 'Title' });
  fireEvent.change(title, { target: { value: 'Paid twice' } });
  fireEvent.blur(title);
  await waitFor(() => expect(api.change).toHaveBeenCalledWith(['i2'], { title: 'Paid twice' }));
  const comment = within(dialog).getByRole('textbox', { name: 'Write a comment' });
  fireEvent.change(comment, { target: { value: 'Hi @om', selectionStart: 6 } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Omar Adel' }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'Comment' }));
  await waitFor(() => expect(api.comment).toHaveBeenCalledWith('i2', 'Hi @[Omar Adel]'));
});

it('adds in the step it was asked in, and ends the sprint', async () => {
  open('/p/k-1/board');
  fireEvent.click(await screen.findByRole('button', { name: 'Add to Doing' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'New thing' } });
  fireEvent.submit(screen.getByRole('textbox', { name: 'Title' }));
  await waitFor(() =>
    expect(api.create).toHaveBeenCalledWith('p1', { statusId: 'doing', sprintId: 's2', type: 'task', title: 'New thing' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'End sprint' }));
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'End sprint' }));
  await waitFor(() => expect(api.endSprint).toHaveBeenCalledWith('s2', 's3'));
});

it('changes many at once', async () => {
  open('/p/k-1/list');
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Choose K-2' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Choose K-4' }));
  fireEvent.change(within(screen.getByRole('group', { name: 'Change the chosen issues' })).getByLabelText('Status'), {
    target: { value: 'done' },
  });
  await waitFor(() => expect(api.change).toHaveBeenCalledWith(['i2', 'i4'], { statusId: 'done' }));
});

it('makes a rule, said in words', async () => {
  open('/p/k-1/rules');
  fireEvent.click(await screen.findByRole('button', { name: 'Add a rule' }));
  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('To what'), { target: { value: 'done' } });
  expect(dialog.getByText(/When an issue is moved to Done/).textContent).toContain('give it to whoever added it');
  fireEvent.click(dialog.getByRole('button', { name: 'Add a rule' }));
  await waitFor(() =>
    expect(api.addRule).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ cause: { on: 'status', to: 'done' }, effect: { changes: { assignee_id: 'reporter' } } }),
    ),
  );
});

it('lets a viewer look and nothing else', async () => {
  const project = makeProject(issues);
  open('/p/k-1/board', { ...project, me: { ...project.me, role: 'viewer' } });
  await screen.findByRole('link', { name: 'Pay twice' });
  expect(screen.queryByRole('button', { name: /^Add|New issue|End sprint/ })).toBeNull();
});

it('says so when it isn’t theirs', async () => {
  open('/p/k-1/board', null);
  expect(await screen.findByRole('heading', { name: 'You aren’t in this project' })).toBeTruthy();
});

it.each(['board', 'backlog', 'timeline', 'list', 'calendar', 'reports', 'rules', 'settings', 'board?issue=2', 'board?by=epic'])(
  'has no accessibility problems a machine can find at %s',
  async (view) => {
    open(`/p/k-1/${view}`);
    await screen.findByRole('heading', { level: 1, hidden: true });
    await waitFor(() => expect(document.querySelector('.waiting')).toBeNull());
    // Over a dialog, only what is in it is there to be read.
    const part = view.includes('issue') ? await screen.findByRole('dialog') : document.body;
    const { violations } = await axe.run(part, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html.slice(0, 200)])).toEqual([]);
  },
);
