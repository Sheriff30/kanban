import { describe, expect, it } from 'vite-plus/test';

import type { Board, Task } from '@app-types';

import { applyChange, copyBoards, findTask } from './boards';

const task = (id: string): Task => ({ id, title: id, description: '', subtasks: [] });
const boards: Board[] = [
  {
    id: 'b',
    name: 'Board',
    columns: [
      { id: 'x', name: 'X', tasks: [task('1'), task('2'), task('3')] },
      { id: 'y', name: 'Y', tasks: [task('4')] },
    ],
  },
];
const ids = (next: Board[]) => next[0]?.columns.map(({ tasks }) => tasks.map(({ id }) => id).join(''));

describe('applyChange', () => {
  it('counts a place without the task itself', () => {
    expect(ids(applyChange(boards, { type: 'moveTask', taskId: '1', columnId: 'x', index: 2 }))).toEqual(['231', '4']);
    expect(ids(applyChange(boards, { type: 'moveTask', taskId: '3', columnId: 'x', index: 0 }))).toEqual(['312', '4']);
    expect(ids(applyChange(boards, { type: 'moveTask', taskId: '2', columnId: 'y', index: 0 }))).toEqual(['13', '24']);
  });

  it('puts new tasks, and ones that change column, at the bottom', () => {
    expect(ids(applyChange(boards, { type: 'saveTask', columnId: 'x', task: task('5') }))).toEqual(['1235', '4']);
    expect(ids(applyChange(boards, { type: 'saveTask', columnId: 'y', task: task('1') }))).toEqual(['23', '41']);
  });

  it('keeps an edited task in its place', () => {
    const next = applyChange(boards, { type: 'saveTask', columnId: 'x', task: { ...task('2'), title: 'New' } });
    expect(ids(next)).toEqual(['123', '4']);
    expect(findTask(next, '2')?.task.title).toBe('New');
  });

  it('keeps the tasks of columns that stay, and drops those of columns that go', () => {
    const board = {
      id: 'b',
      name: 'Renamed',
      columns: [
        { id: 'z', name: 'Z' },
        { id: 'x', name: 'Was X' },
      ],
    };
    const next = applyChange(boards, { type: 'saveBoard', board });
    expect(ids(next)).toEqual(['', '123']);
    expect(next[0]?.name).toBe('Renamed');
  });

  it('deletes a task and a board', () => {
    expect(ids(applyChange(boards, { type: 'deleteTask', taskId: '2' }))).toEqual(['13', '4']);
    expect(applyChange(boards, { type: 'deleteBoard', boardId: 'b' })).toEqual([]);
  });
});

describe('copyBoards', () => {
  it('builds the same boards under new ids', () => {
    const copied = copyBoards(boards).reduce(applyChange, [] as Board[]);
    expect(copied[0]?.columns.map(({ tasks }) => tasks.map(({ title }) => title).join(''))).toEqual(['123', '4']);
    expect(copied[0]?.id).not.toBe('b');
    expect(findTask(copied, '1')).toBeNull();
  });
});
