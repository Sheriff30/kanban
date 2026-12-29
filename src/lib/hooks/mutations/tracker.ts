'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { IssueChanges, LinkKind, Person, Project, Role, RuleCause, RuleEffect, Sprint, Status } from '@app-types';

import { useAppTranslation, useToast } from '@hooks/shared';

import { trackerApi } from '@api/handlers';
import { withChanges } from '@utils';

import { useProjectKey } from '../queries/tracker';

/** A change that shows at once, goes back if it is refused, and is read again either way. */
const useProjectMutation = <T, R = void>(
  slug: string,
  send: (input: T) => Promise<R>,
  change?: (project: Project, input: T) => Project,
) => {
  const queryClient = useQueryClient();
  const queryKey = useProjectKey(slug);
  const { t } = useAppTranslation('tracker');
  const { toast } = useToast();
  return useMutation({
    mutationKey: ['project'],
    mutationFn: send,
    onMutate: async (input: T) => {
      if (!change) return;
      await queryClient.cancelQueries({ queryKey, exact: true });
      const before = queryClient.getQueryData<Project>(queryKey);
      queryClient.setQueryData<Project>(queryKey, (project) => project && change(project, input));
      return before;
    },
    onError: (_error, _input, before) => {
      if (before) queryClient.setQueryData(queryKey, before);
      toast({ title: t('failed'), tone: 'danger' });
    },
    onSettled: () => {
      // The last of several to come back reads for all of them.
      if (queryClient.isMutating({ mutationKey: ['project'] }) <= 1) return queryClient.invalidateQueries({ queryKey });
    },
  });
};

export const useCreateIssue = (slug: string, projectId: string) =>
  useProjectMutation(slug, (issue: IssueChanges & { title: string }) => trackerApi.create(projectId, issue));
export const useChangeIssues = (slug: string) =>
  useProjectMutation(
    slug,
    ({ ids, changes }: { ids: string[]; changes: IssueChanges }) => trackerApi.change(ids, changes),
    (project, { ids, changes }) => withChanges(project, ids, changes),
  );
export type IssueMove = { id: string; after?: string; before?: string; changes: IssueChanges; rank: number };
export const useMoveIssue = (slug: string) =>
  useProjectMutation(
    slug,
    (move: IssueMove) => trackerApi.move(move),
    (project, { id, changes, rank }) => withChanges(project, [id], changes, rank),
  );
export const useRemoveIssues = (slug: string) =>
  useProjectMutation(
    slug,
    (ids: string[]) => trackerApi.remove(ids),
    (project, ids) => ({ ...project, issues: project.issues.filter(({ id }) => !ids.includes(id)) }),
  );
export const useLinkIssues = (slug: string, projectId: string) =>
  useProjectMutation(slug, ({ fromId, toId, kind }: { fromId: string; toId: string; kind: LinkKind }) =>
    trackerApi.link(projectId, fromId, toId, kind),
  );
export const useUnlinkIssues = (slug: string) =>
  useProjectMutation(
    slug,
    (id: string) => trackerApi.unlink(id),
    (project, id) => ({ ...project, links: project.links.filter((link) => link.id !== id) }),
  );
export const useComment = (slug: string) =>
  useProjectMutation(slug, ({ issueId, id, body }: { issueId: string; id?: string; body: string }) =>
    id ? trackerApi.editComment(id, body) : trackerApi.comment(issueId, body),
  );
export const useRemoveComment = (slug: string) => useProjectMutation(slug, (id: string) => trackerApi.removeComment(id));
export const useWatch = (slug: string, { id, me }: Project) =>
  useProjectMutation(slug, ({ issueId, isOn }: { issueId: string; isOn: boolean }) => trackerApi.watch(id, issueId, me.id, isOn));

export const useAddSprint = (slug: string, projectId: string) =>
  useProjectMutation(slug, (name: string) => trackerApi.addSprint(projectId, name));
export const useChangeSprint = (slug: string) =>
  useProjectMutation(
    slug,
    ({ id, name, goal }: Pick<Sprint, 'id' | 'name' | 'goal'>) => trackerApi.changeSprint(id, { name, goal }),
    (project, next) => ({
      ...project,
      sprints: project.sprints.map((sprint) => (sprint.id === next.id ? { ...sprint, ...next } : sprint)),
    }),
  );
export const useRemoveSprint = (slug: string) => useProjectMutation(slug, (id: string) => trackerApi.removeSprint(id));
export const useStartSprint = (slug: string) =>
  useProjectMutation(slug, ({ id, endsOn }: { id: string; endsOn: string }) => trackerApi.startSprint(id, endsOn));
export const useEndSprint = (slug: string) =>
  useProjectMutation(slug, ({ id, to }: { id: string; to: string | null }) => trackerApi.endSprint(id, to));

export const useAddStatus = (slug: string, projectId: string) =>
  useProjectMutation(slug, (status: Pick<Status, 'name' | 'category' | 'position'>) => trackerApi.addStatus(projectId, status));
export const useChangeStatus = (slug: string) =>
  useProjectMutation(
    slug,
    ({ id, ...status }: Partial<Status> & { id: string }) => trackerApi.changeStatus(id, status),
    (project, next) => ({
      ...project,
      statuses: project.statuses
        .map((status) => (status.id === next.id ? { ...status, ...next } : status))
        .toSorted((a, b) => a.position - b.position),
    }),
  );
export const useRemoveStatus = (slug: string) =>
  useProjectMutation(slug, ({ id, to }: { id: string; to: string }) => trackerApi.removeStatus(id, to));

export const useAddRule = (slug: string, projectId: string) =>
  useProjectMutation(slug, (rule: { name: string; cause: RuleCause; effect: RuleEffect }) => trackerApi.addRule(projectId, rule));
export const useSwitchRule = (slug: string) =>
  useProjectMutation(
    slug,
    ({ id, isOn }: { id: string; isOn: boolean }) => trackerApi.switchRule(id, isOn),
    (project, { id, isOn }) => ({ ...project, rules: project.rules.map((rule) => (rule.id === id ? { ...rule, isOn } : rule)) }),
  );
export const useRemoveRule = (slug: string) => useProjectMutation(slug, (id: string) => trackerApi.removeRule(id));
export const useKeepFilter = (slug: string, projectId: string) =>
  useProjectMutation(slug, ({ name, query }: { name: string; query: string }) => trackerApi.keepFilter(projectId, name, query));
export const useDropFilter = (slug: string) => useProjectMutation(slug, (id: string) => trackerApi.dropFilter(id));

export const useChangeProject = (slug: string, projectId: string) =>
  useProjectMutation(
    slug,
    (next: { name: string; about: string }) => trackerApi.changeProject(projectId, next),
    (project, next) => ({ ...project, ...next }),
  );
export const useRemoveProject = (slug: string, projectId: string) => useProjectMutation(slug, () => trackerApi.removeProject(projectId));
export const useInvite = (slug: string, projectId: string) =>
  useProjectMutation(slug, ({ role, memberId }: { role: Role; memberId?: string }) => trackerApi.invite(projectId, role, memberId));
export const useAddPerson = (slug: string, projectId: string) =>
  useProjectMutation(slug, (name: string) => trackerApi.addPerson(projectId, name));
export const useChangePerson = (slug: string) =>
  useProjectMutation(
    slug,
    ({ id, ...next }: { id: string } & Partial<Pick<Person, 'name' | 'role' | 'isGone'>>) => trackerApi.changePerson(id, next),
    (project, { id, ...next }) => ({
      ...project,
      people: project.people.map((person) => (person.id === id ? { ...person, ...next } : person)),
    }),
  );

/** Outside any one project. */
const useAnyMutation = <T, R>(send: (input: T) => Promise<R>, key: string) => {
  const queryClient = useQueryClient();
  const { t } = useAppTranslation('tracker');
  const { toast } = useToast();
  return useMutation({
    mutationFn: send,
    onError: () => void toast({ title: t('failed'), tone: 'danger' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [key] }),
  });
};
export const useAddProject = () => useAnyMutation(trackerApi.addProject, 'home');
export const useJoin = () => useAnyMutation(trackerApi.join, 'home');
export const useReadNotices = () => useAnyMutation(trackerApi.readNotices, 'notices');
