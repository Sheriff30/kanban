export * from './issueQuery';
export * from './issues';
export * from './markdown';
export * from './reports';

/** What a project is called in an address: its key, and enough of its id to tell two with one key apart. */
export const slugOf = ({ id, key }: { id: string; key: string }) => `${key.toLowerCase()}-${id.slice(0, 4)}`;
/** Today, or some days from it, here and not in Greenwich. */
export const dayFromNow = (days = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
