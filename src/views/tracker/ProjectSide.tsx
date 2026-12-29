import type { FC } from 'react';
import { NavLink } from 'react-router';

import { Conditional } from '@components/utils';
import { Brand, MadeBy } from '@views/shell';

import { useAppTranslation } from '@hooks/shared';

import { type View, VIEWS } from '@constants';
import { cn, isAdmin } from '@utils';

import { useDropFilter } from '@hooks/mutations';

import {
  CalendarDays,
  ChartNoAxesCombined,
  ChartNoAxesGantt,
  House,
  Kanban,
  List,
  ListOrdered,
  Settings2,
  Workflow,
  X,
} from 'lucide-react';

import { useProject } from './ProjectContext';

const ICONS: Record<View, typeof House> = {
  board: Kanban,
  backlog: ListOrdered,
  timeline: ChartNoAxesGantt,
  list: List,
  calendar: CalendarDays,
  reports: ChartNoAxesCombined,
  rules: Workflow,
  settings: Settings2,
};

/** The pages of a project, and the questions somebody keeps asking it. */
export const ProjectSide: FC<{ onGo?: () => void }> = ({ onGo }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, query, setQuery } = useProject();
  const { mutate: drop } = useDropFilter(slug);
  return (
    <div className="side">
      <NavLink to="/" className="side-brand" onClick={onGo}>
        <Brand />
      </NavLink>
      <div className="side-project">
        <span aria-hidden>{project.key.slice(0, 2)}</span>
        <p>
          <strong dir="auto">{project.name}</strong>
          <small>{t(`roles.${project.me.role}`)}</small>
        </p>
      </div>
      <nav aria-label={project.name}>
        {VIEWS.filter((view) => view !== 'settings' || isAdmin(project.me) || project.me.role === 'member').map((view) => {
          const Icon = ICONS[view];
          return (
            <NavLink
              key={view}
              to={{ pathname: `/p/${slug}/${view}`, search: query ? `?q=${encodeURIComponent(query)}` : '' }}
              onClick={onGo}
            >
              <Icon aria-hidden />
              {t(`views.${view}`)}
            </NavLink>
          );
        })}
      </nav>
      <Conditional.If condition={project.filters.length > 0}>
        <section aria-labelledby="kept">
          <h2 id="kept">{t('query.kept')}</h2>
          <ul>
            {project.filters.map((filter) => {
              const handleAsk = () => {
                setQuery(filter.query === query ? '' : filter.query);
                onGo?.();
              };
              return (
                <li key={filter.id} className={cn(filter.query === query && 'is-on')}>
                  <button type="button" aria-pressed={filter.query === query} dir="auto" onClick={handleAsk}>
                    {filter.name}
                  </button>
                  <button type="button" aria-label={t('query.drop', { name: filter.name })} onClick={() => drop(filter.id)}>
                    <X aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </Conditional.If>
      <MadeBy className="mt-auto pt-6 text-start" />
    </div>
  );
};
