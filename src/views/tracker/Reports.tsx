import { type FC, type ReactNode, useState } from 'react';
import { Link } from 'react-router';

import { Spinner } from '@components/ui';
import { Plot, PLOT } from '@components/plot';
import { Conditional } from '@components/utils';
import { useFormats } from '@views/shell';

import type { IssueEvent, Status } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { burndown, cycleTimes, daysBetween, flow, percentile, velocity, workload } from '@utils';

import { useProjectEvents } from '@hooks/queries';

import { Face } from './marks';
import { Pick } from './Pick';
import { useProject } from './ProjectContext';
import { Given } from './Given';

const Report: FC<{ name: string; text: string; control?: ReactNode; legend?: ReactNode; children: ReactNode }> = ({
  name,
  text,
  control,
  legend,
  children,
}) => (
  <section className="report">
    <header>
      <h2>{name}</h2>
      {control}
    </header>
    <p>{text}</p>
    {children}
    <Given value={legend}>{(legend) => <p className="legend">{legend}</p>}</Given>
  </section>
);

const Burndown: FC<{ events: IssueEvent[] }> = ({ events }) => {
  const { t } = useAppTranslation('tracker');
  const { project } = useProject();
  const sprints = project.sprints.filter(({ state }) => state !== 'planned').toReversed();
  const [id, setId] = useState('');
  const sprint = sprints.find((each) => each.id === id) ?? sprints[0];
  const days = sprint ? burndown(sprint, project.issues, events) : [];
  const known = days.flatMap(({ left }) => left ?? []);
  const [last] = known.slice(-1);
  const ideal = days[Math.max(0, known.length - 1)]?.ideal ?? 0;
  if (!sprint || !days.length)
    return (
      <Report name={t('reports.burndown')} text={t('reports.noSprint')}>
        {null}
      </Report>
    );
  return (
    <Report
      name={t('reports.burndown')}
      text={
        sprint.state === 'done'
          ? t('reports.burned', { left: last })
          : t(`reports.${(last ?? 0) > ideal + 2 ? 'behind' : 'onTrack'}`, { left: last })
      }
      control={
        <Pick
          aria-label={t('fields.sprintId')}
          value={sprint.id}
          options={sprints.map((each) => ({ value: each.id, label: each.name }))}
          onPick={setId}
        />
      }
      legend={
        <>
          <span className="line-key" /> {t('reports.left')} <span className="line-key is-ideal" /> {t('reports.even')}
        </>
      }
    >
      <Plot most={Math.max(...known, days[0]?.ideal ?? 0)} days={days.map(({ day }) => day)} label={t('reports.burndown')}>
        {(y, x) => (
          <>
            <path className="ideal" d={`M${x(0)} ${y(days[0]?.ideal ?? 0)}L${x(days.length - 1)} ${y(0)}`} />
            {/* Work ends on a day: the line goes down in steps, not along a slope nobody walked. */}
            <path className="left" d={known.map((left, index) => (index ? `H${x(index)}V${y(left)}` : `M${x(0)} ${y(left)}`)).join('')} />
            <Conditional.If condition={known.length > 0}>
              <circle cx={x(known.length - 1)} cy={y(last ?? 0)} r="4" />
            </Conditional.If>
          </>
        )}
      </Plot>
    </Report>
  );
};

const Velocity: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { project } = useProject();
  const { sprints, average } = velocity(project.sprints);
  const most = Math.max(1, ...sprints.flatMap(({ committed, completed }) => [committed, completed]));
  return (
    <Report
      name={t('reports.velocity')}
      text={average === null ? t('reports.noVelocity') : t('reports.average', { count: average })}
      legend={
        <>
          <span className="line-key is-promised" /> {t('reports.promised')} <span className="line-key" /> {t('reports.did')}
        </>
      }
    >
      <ul className="velocity">
        {sprints.map((sprint) => (
          <li key={sprint.id}>
            <div role="img" aria-label={t('reports.sprint', { name: sprint.name, promised: sprint.committed, did: sprint.completed })}>
              <span className="is-promised" style={{ blockSize: `${(sprint.committed / most) * 100}%` }}>
                {sprint.committed}
              </span>
              <span style={{ blockSize: `${(sprint.completed / most) * 100}%` }}>{sprint.completed}</span>
            </div>
            <bdi>{sprint.name}</bdi>
          </li>
        ))}
      </ul>
    </Report>
  );
};

const SPANS = [14, 30, 60, 90];
const Flow: FC<{ events: IssueEvent[] }> = ({ events }) => {
  const { t } = useAppTranslation('tracker');
  const { project } = useProject();
  const [length, setLength] = useState(30);
  const days = flow(project, events, length);
  // From the bottom up: what is done, then backwards to what hasn't begun.
  const bands = project.statuses.toReversed();
  const countOf = (index: number, upTo: number) => bands.slice(0, upTo).reduce((sum, { id }) => sum + (days[index]?.counts[id] ?? 0), 0);
  const shade = ({ id }: Status) => `band-${project.statuses.findIndex((status) => status.id === id) % 6}`;
  return (
    <Report
      name={t('reports.flow')}
      text={t('reports.flowText')}
      control={
        <Pick
          aria-label={t('reports.span')}
          value={String(length)}
          options={SPANS.map((value) => ({ value: String(value), label: t('reports.days', { count: value }) }))}
          onPick={(value) => setLength(Number(value))}
        />
      }
      legend={project.statuses.map((status) => (
        <span key={status.id}>
          <span className={`swatch ${shade(status)}`} /> <bdi>{status.name}</bdi>
        </span>
      ))}
    >
      <Plot most={Math.max(1, countOf(days.length - 1, bands.length))} days={days.map(({ day }) => day)} label={t('reports.flow')}>
        {(y, x) =>
          bands.map((status, band) => (
            <path
              key={status.id}
              className={shade(status)}
              d={`M${days.map((_, index) => `${x(index)} ${y(countOf(index, band + 1))}`).join('L')}L${days.map((_, index) => `${x(days.length - 1 - index)} ${y(countOf(days.length - 1 - index, band))}`).join('L')}Z`}
            />
          ))
        }
      </Plot>
    </Report>
  );
};

const Cycle: FC<{ events: IssueEvent[] }> = ({ events }) => {
  const { t } = useAppTranslation('tracker');
  const { project, linkTo } = useProject();
  const { number } = useFormats();
  const times = cycleTimes(project, events).slice(-60);
  const lengths = times.map(({ days }) => days);
  const [half, most] = [percentile(lengths, 50), percentile(lengths, 85)];
  const days = daysBetween(times[0]?.day ?? '', times.at(-1)?.day ?? '');
  if (!times.length)
    return (
      <Report name={t('reports.cycle')} text={t('reports.noCycle')}>
        {null}
      </Report>
    );
  return (
    <Report name={t('reports.cycle')} text={t('reports.cycleText', { half: number(half), most: number(most) })}>
      <Plot most={Math.max(...lengths)} days={days} label={t('reports.cycle')}>
        {(y, x) => (
          <>
            <path className="ideal" d={`M${PLOT.start} ${y(most)}H${PLOT.end}`} />
            {times.map(({ issue, day, days: length }) => (
              <Link key={issue.id} to={linkTo(issue.number)} aria-label={t('reports.took', { name: issue.title, days: number(length) })}>
                <circle className={length > most ? 'is-long' : undefined} cx={x(days.indexOf(day))} cy={y(length)} r="5">
                  <title>{t('reports.took', { name: issue.title, days: number(length) })}</title>
                </circle>
              </Link>
            ))}
          </>
        )}
      </Plot>
    </Report>
  );
};

const Workload: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { project, setQuery } = useProject();
  const rows = workload(project);
  const most = Math.max(1, ...rows.map(({ count }) => count));
  return (
    <Report name={t('reports.workload')} text={t('reports.workloadText')}>
      <ul className="workload">
        {rows.map(({ person, points, count, steps }) => (
          <li key={person?.id ?? 'nobody'}>
            <button type="button" onClick={() => setQuery(`assignee = ${person ? `"${person.name}"` : 'empty'} and status != done`)}>
              <Face person={person} isSilent />
              <bdi>{person?.name ?? t('nobody')}</bdi>
            </button>
            <span className="load">
              {steps
                .map((step, index) => ({ ...step, index }))
                .filter((step) => step.count > 0)
                .map(({ status, count: own, index }) => (
                  <span
                    key={status.id}
                    className={`band-${index % 6}`}
                    style={{ inlineSize: `${(own / most) * 100}%` }}
                    title={`${status.name}: ${own}`}
                  >
                    {own}
                  </span>
                ))}
            </span>
            <small>{t('reports.load', { count, points })}</small>
          </li>
        ))}
      </ul>
    </Report>
  );
};

/** How the work goes, drawn from what happened and when. */
export const Reports: FC = () => {
  const { slug, project } = useProject();
  const { data: events } = useProjectEvents(slug, project.id);
  if (!events)
    return (
      <div className="waiting">
        <Spinner size="lg" />
      </div>
    );
  return (
    <div className="reports">
      <Burndown events={events} />
      <Velocity />
      <Flow events={events} />
      <Cycle events={events} />
      <Workload />
    </div>
  );
};
