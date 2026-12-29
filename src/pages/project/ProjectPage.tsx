import { type ComponentType, lazy, Suspense } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';

import { Spinner } from '@components/ui';
import { Conditional } from '@components/utils';
import { Board } from '@views/tracker/Board';
import { ProjectBar } from '@views/tracker/ProjectBar';
import { ProjectProvider } from '@views/tracker/ProjectContext';
import { ProjectSide } from '@views/tracker/ProjectSide';
import { QueryBar } from '@views/tracker/QueryBar';

import type { Project } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { type View, VIEWS } from '@constants';

import { useLive, useProjectQuery } from '@hooks/queries';

// The board comes with the page; the rest when somebody goes there.
const PAGES: Record<View, ComponentType> = {
  board: Board,
  backlog: lazy(() => import('@views/tracker/Backlog').then(({ Backlog }) => ({ default: Backlog }))),
  timeline: lazy(() => import('@views/tracker/Timeline').then(({ Timeline }) => ({ default: Timeline }))),
  list: lazy(() => import('@views/tracker/IssueList').then(({ IssueList }) => ({ default: IssueList }))),
  calendar: lazy(() => import('@views/tracker/CalendarView').then(({ CalendarView }) => ({ default: CalendarView }))),
  reports: lazy(() => import('@views/tracker/Reports').then(({ Reports }) => ({ default: Reports }))),
  rules: lazy(() => import('@views/tracker/Rules').then(({ Rules }) => ({ default: Rules }))),
  settings: lazy(() => import('@views/tracker/ProjectSettings').then(({ ProjectSettings }) => ({ default: ProjectSettings }))),
};
const IssueDialog = lazy(() => import('@views/tracker/IssueDialog').then((module) => ({ default: module.IssueDialog })));
/** Those that show issues, and so can be asked for some of them. */
const ASKED: View[] = ['board', 'backlog', 'timeline', 'list', 'calendar'];

const Waiting = () => (
  <div className="waiting">
    <Spinner size="lg" />
  </div>
);

const Inside = ({ slug, project, view }: { slug: string; project: Project; view: View }) => {
  const { t } = useAppTranslation('tracker');
  const [params] = useSearchParams();
  const number = Number(params.get('issue')) || null;
  const others = useLive(slug, project, view, number);
  const Page = PAGES[view];
  return (
    <ProjectProvider slug={slug} project={project}>
      <title>{`${t(`views.${view}`)} · ${project.name}`}</title>
      <div className="frame">
        <aside>
          <ProjectSide />
        </aside>
        <div className="stage">
          <ProjectBar others={others} />
          <Conditional.If condition={ASKED.includes(view)}>
            <QueryBar />
          </Conditional.If>
          <main id="main" tabIndex={-1}>
            <Suspense fallback={<Waiting />}>
              <Page />
            </Suspense>
          </main>
        </div>
      </div>
      <Suspense>
        <IssueDialog number={number} />
      </Suspense>
    </ProjectProvider>
  );
};

export default function ProjectPage() {
  const { t } = useAppTranslation('tracker');
  const { slug = '', view: asked } = useParams();
  const view = VIEWS.find((each) => each === asked);
  const { data: project, isPending, isError, refetch } = useProjectQuery(slug);
  if (!view) return <Navigate to={`/p/${slug}/board`} replace />;
  if (isPending) return <Waiting />;
  if (project) return <Inside key={project.id} slug={slug} project={project} view={view} />;
  return (
    <main id="main" className="alone">
      <h1>{t(isError ? 'failed' : 'noProject.title')}</h1>
      <p>{t(isError ? 'offline' : 'noProject.text')}</p>
      <Conditional>
        <Conditional.If condition={!!isError}>
          <button type="button" className="btn" onClick={() => void refetch()}>
            {t('retry')}
          </button>
        </Conditional.If>
        <Conditional.Else>
          <Link to="/" className="btn">
            {t('noProject.back')}
          </Link>
        </Conditional.Else>
      </Conditional>
    </main>
  );
}
