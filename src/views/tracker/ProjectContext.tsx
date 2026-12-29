import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import type { Issue, IssueChanges, Project } from '@app-types';

import { canWrite, isProblem, type QueryProblem, readQuery } from '@utils';

import { useChangeIssues } from '@hooks/mutations';

type ProjectState = {
  slug: string;
  project: Project;
  /** Those the query lets through. All of them while it is being written and isn't one yet. */
  shown: Issue[];
  query: string;
  setQuery: (query: string) => void;
  problem: QueryProblem | null;
  /** The address of an issue, over whatever page this is. */
  linkTo: (number: number) => { search: string };
  openIssue: (number: number | null) => void;
  isWriter: boolean;
  change: (issues: Issue[], changes: IssueChanges) => void;
};
const ProjectContext = createContext<ProjectState | null>(null);

export const ProjectProvider = ({ slug, project, children }: { slug: string; project: Project; children: ReactNode }) => {
  const [params, setParams] = useSearchParams();
  const { mutate } = useChangeIssues(slug);
  const query = params.get('q') ?? '';
  const read = useMemo(() => readQuery(query, project), [query, project]);
  const shown = useMemo(() => (isProblem(read) ? project.issues : read.find(project.issues)), [read, project.issues]);
  const set = (name: string, value: string | null, isNewPage = false) =>
    setParams(
      (before) => {
        const next = new URLSearchParams(before);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: !isNewPage, preventScrollReset: true },
    );
  const linkTo = (number: number) => {
    const next = new URLSearchParams(params);
    next.set('issue', String(number));
    return { search: `?${next}` };
  };
  return (
    <ProjectContext.Provider
      value={{
        slug,
        project,
        shown,
        query,
        setQuery: (next) => set('q', next),
        problem: isProblem(read) ? read : null,
        linkTo,
        openIssue: (number) => set('issue', number === null ? null : String(number), true),
        isWriter: canWrite(project.me),
        change: (issues, changes) => mutate({ ids: issues.map(({ id }) => id), changes }),
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};
export const useProject = (): ProjectState => {
  const state = useContext(ProjectContext);
  if (!state) throw new Error('useProject must be used within a ProjectProvider');
  return state;
};
