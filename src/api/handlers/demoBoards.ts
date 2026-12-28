import type { Board, BoardStore } from '@app-types';
import { DEMO_STORAGE_KEY, SAMPLE_BOARDS } from '@constants';
import { applyChange, getPersistentData, persistData } from '@utils';

export const readDemoBoards = () => getPersistentData<Board[], Board[]>(DEMO_STORAGE_KEY, SAMPLE_BOARDS);

/** A visitor's boards: the samples and whatever they do with them, kept in their own browser. */
export const demoBoards: BoardStore = {
  getAll: async () => readDemoBoards(),

  async change(change) {
    try {
      persistData(DEMO_STORAGE_KEY, applyChange(readDemoBoards(), change));
    } catch {
      // Storage blocked or full: the change lasts until the page is reloaded.
    }
  },
};

/** Puts the samples back as they were. */
export const resetDemoBoards = () => localStorage.removeItem(DEMO_STORAGE_KEY);
