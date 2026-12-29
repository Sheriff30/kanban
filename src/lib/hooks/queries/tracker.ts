'use client';

import { useEffect, useRef, useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { Project } from '@app-types';

import { useAppTranslation, useAuth } from '@hooks/shared';

import { followNotices, followProject, trackerApi, type Whereabouts } from '@api/handlers';
import { LANGUAGES } from '@constants';

/** Each person's things under a key of their own, so two never mix. */
const useMine = () => useAuth().currentUser?.userId ?? 'guest';

export const useHomeQuery = () => {
  const { isRTL } = useAppTranslation('tracker');
  return useQuery({
    queryKey: ['home', useMine()],
    queryFn: () => trackerApi.home(isRTL ? LANGUAGES.AR : LANGUAGES.EN),
    staleTime: 10_000,
  });
};
export const useProjectKey = (slug: string) => ['project', useMine(), slug];
export const useProjectQuery = (slug: string) =>
  useQuery({ queryKey: useProjectKey(slug), queryFn: () => trackerApi.project(slug), staleTime: 30_000 });
/** Under the project's own key, so that a beat reads these again too. */
export const useIssueStory = (slug: string, issueId: string) => {
  const key = useProjectKey(slug);
  const events = useQuery({ queryKey: [...key, 'events', issueId], queryFn: () => trackerApi.events({ issueId }) });
  const comments = useQuery({ queryKey: [...key, 'comments', issueId], queryFn: () => trackerApi.comments(issueId) });
  const watchers = useQuery({ queryKey: [...key, 'watchers', issueId], queryFn: () => trackerApi.watchers(issueId) });
  return { events, comments, watchers };
};
export const useProjectEvents = (slug: string, projectId: string) =>
  useQuery({ queryKey: [...useProjectKey(slug), 'events'], queryFn: () => trackerApi.events({ projectId }) });
export const useInviteQuery = (code: string) => useQuery({ queryKey: ['invite', code], queryFn: () => trackerApi.peek(code), retry: 1 });

export const useNoticesQuery = () => {
  const queryClient = useQueryClient();
  const person = useMine();
  useEffect(() => followNotices(() => void queryClient.invalidateQueries({ queryKey: ['notices'] })), [queryClient, person]);
  return useQuery({ queryKey: ['notices', person], queryFn: () => trackerApi.notices() });
};

const REST_MS = 250;
/** Keeps the project on screen as it is for everybody, and says who else is looking at it. */
export const useLive = (slug: string, project: Project, view: string, issue: number | null) => {
  const queryClient = useQueryClient();
  const person = useMine();
  const [others, setOthers] = useState<Whereabouts[]>([]);
  const line = useRef<ReturnType<typeof followProject>>(undefined);
  const memberId = project.me.id;
  const here = useRef<Whereabouts>({ memberId, view, issue });
  useEffect(() => {
    here.current = { memberId, view, issue };
    line.current?.say(here.current);
  }, [memberId, view, issue]);
  useEffect(() => {
    let rest: ReturnType<typeof setTimeout>;
    const beat = () => {
      clearTimeout(rest);
      // Several changes at once are read once. One of my own that is still on its way is not written over: it reads again itself.
      rest = setTimeout(() => {
        if (!queryClient.isMutating()) void queryClient.invalidateQueries({ queryKey: ['project', person, slug] });
      }, REST_MS);
    };
    line.current = followProject(project.id, here.current, beat, (people) =>
      setOthers(people.filter((each) => each.memberId !== memberId)),
    );
    return () => {
      clearTimeout(rest);
      line.current?.stop();
    };
  }, [project.id, memberId, person, slug, queryClient]);
  return others;
};
