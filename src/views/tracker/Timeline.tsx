import { type FC, type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Wires } from '@components/plot';
import { Conditional } from '@components/utils';

import { useFormats } from '@views/shell';

import type { Issue } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { cn, dayFromNow, isLate } from '@utils';

import { ChevronDown } from 'lucide-react';

import { EpicProgress } from './IssueCard';
import { TypeMark } from './marks';
import { Pick } from './Pick';
import { useProject } from './ProjectContext';

const DAY = 86_400_000;
const SCALES = { weeks: 26, months: 9, quarters: 4 };
type Scale = keyof typeof SCALES;
const at = (day: string) => Date.parse(`${day}T12:00:00Z`);
const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);
const plus = (day: string, days: number) => dayOf(at(day) + days * DAY);

type Edge = 'start' | 'end' | 'both';
type Drag = { id: string; edge: Edge; from: number; days: number };
/** From when to when an issue goes. With only one date it is a day, and with none it isn't drawn. */
const spanOf = ({ startsOn, dueOn }: Issue) =>
  startsOn || dueOn ? { start: startsOn ?? dueOn ?? '', end: dueOn ?? startsOn ?? '' } : null;

/** Epics and what is in them, on a line of days. A bar is moved whole, or by either end; what blocks what is drawn between them. */
export const Timeline: FC = () => {
  const { t, isRTL } = useAppTranslation('tracker');
  const { project, shown, linkTo, isWriter, change } = useProject();
  const { date } = useFormats();
  const [scale, setScale] = useState<Scale>('months');
  const [closed, setClosed] = useState<string[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const wide = SCALES[scale];
  const isShown = new Set(shown.map(({ id }) => id));
  const today = dayFromNow();
  const epics = project.issues.filter(
    (issue) =>
      issue.type === 'epic' && (isShown.has(issue.id) || project.issues.some(({ epicId, id }) => epicId === issue.id && isShown.has(id))),
  );
  const rows = epics.flatMap((epic) => [
    epic,
    ...(closed.includes(epic.id)
      ? []
      : project.issues.filter((issue) => issue.epicId === epic.id && isShown.has(issue.id) && (spanOf(issue) || !issue.doneAt))),
  ]);
  const spans = project.issues.flatMap((issue) => spanOf(issue) ?? []);
  const first = plus(
    spans.reduce((least, { start }) => (start < least ? start : least), today),
    -14,
  );
  const last = plus(
    spans.reduce((most, { end }) => (end > most ? end : most), today),
    45,
  );
  const count = Math.round((at(last) - at(first)) / DAY) + 1;
  const xOf = (day: string) => ((at(day) - at(first)) / DAY) * wide;
  const months: { day: string; days: number }[] = [];
  for (let day = first; day <= last;) {
    const next = dayOf(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 1, 12));
    const end = next > last ? plus(last, 1) : next;
    months.push({ day, days: Math.round((at(end) - at(day)) / DAY) });
    day = end;
  }
  const todayX = xOf(today);
  // It opens on today, not on the first thing that ever happened.
  useLayoutEffect(() => {
    if (box.current) box.current.scrollLeft = (isRTL ? -1 : 1) * Math.max(0, todayX - box.current.clientWidth / 3);
  }, [todayX, isRTL, scale]);

  const moved = (issue: Issue) => {
    const span = spanOf(issue);
    if (!span || drag?.id !== issue.id) return span;
    const start = drag.edge === 'end' ? span.start : plus(span.start, drag.days);
    const end = drag.edge === 'start' ? span.end : plus(span.end, drag.days);
    return start > end ? { start: drag.edge === 'start' ? end : start, end: drag.edge === 'start' ? end : start } : { start, end };
  };
  const save = (issue: Issue, span: { start: string; end: string }) => change([issue], { startsOn: span.start, dueOn: span.end });
  const handleDown = (event: PointerEvent, issue: Issue, edge: Edge) => {
    if (!isWriter || event.button) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ id: issue.id, edge, from: event.clientX, days: 0 });
  };
  const handleMove = (event: PointerEvent) => {
    if (!drag) return;
    const days = Math.round(((event.clientX - drag.from) * (isRTL ? -1 : 1)) / wide);
    if (days !== drag.days) setDrag({ ...drag, days });
  };
  const handleUp = (issue: Issue) => {
    const span = moved(issue);
    if (drag?.days && span) save(issue, span);
    setDrag(null);
  };
  const handleKey = (event: KeyboardEvent, issue: Issue) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const span = spanOf(issue);
    if (!way || !span || !isWriter) return;
    event.preventDefault();
    const days = way * (isRTL ? -1 : 1);
    save(issue, {
      start: event.shiftKey ? span.start : plus(span.start, days),
      end: event.shiftKey && plus(span.end, days) < span.start ? span.start : plus(span.end, days),
    });
  };
  const place = new Map(rows.map((issue, index) => [issue.id, index]));
  const lines = project.links.flatMap(({ id, fromId, toId, kind }) => {
    const [a, b] = [rows[place.get(fromId) ?? -1], rows[place.get(toId) ?? -1]];
    const [one, two] = [a && moved(a), b && moved(b)];
    if (kind !== 'blocks' || !a || !b || !one || !two) return [];
    const x1 = xOf(one.end) + wide;
    const x2 = xOf(two.start);
    const [y1, y2] = [(place.get(a.id) ?? 0) * 40 + 20, (place.get(b.id) ?? 0) * 40 + 20];
    return [{ id, isWrong: two.start <= one.end && !a.doneAt, d: `M${x1} ${y1}h8V${(y1 + y2) / 2}H${x2 - 8}V${y2}h8` }];
  });
  return (
    <div className="timeline-page">
      <div className="view-bar">
        <p className="hint">{t(isWriter ? 'timeline.hint' : 'timeline.look')}</p>
        <span className="grow" />
        <Pick
          aria-label={t('timeline.scale')}
          value={scale}
          options={(Object.keys(SCALES) as Scale[]).map((value) => ({ value, label: t(`timeline.${value}`) }))}
          onPick={(value) => setScale(value as Scale)}
        />
      </div>
      <Conditional>
        <Conditional.If condition={!!rows.length}>
          <div className="timeline">
            <ul className="names">
              {rows.map((issue) => (
                <li key={issue.id} className={cn(issue.type === 'epic' && 'is-epic')}>
                  <Conditional.If condition={issue.type === 'epic'}>
                    <button
                      type="button"
                      className="icon-btn is-small"
                      aria-expanded={!closed.includes(issue.id)}
                      aria-label={t('timeline.fold', { name: issue.title })}
                      onClick={() => setClosed(closed.includes(issue.id) ? closed.filter((id) => id !== issue.id) : [...closed, issue.id])}
                    >
                      <ChevronDown aria-hidden />
                    </button>
                  </Conditional.If>
                  <TypeMark type={issue.type} />
                  <Link to={linkTo(issue.number)} dir="auto" title={issue.title}>
                    {issue.title}
                  </Link>
                  <Conditional.If condition={issue.type === 'epic'}>
                    <EpicProgress epicId={issue.id} />
                  </Conditional.If>
                </li>
              ))}
            </ul>
            <div ref={box} className="days" tabIndex={0} role="region" aria-label={t('views.timeline')}>
              <div style={{ inlineSize: count * wide }}>
                <div className="months" aria-hidden>
                  {months.map((month) => (
                    <span key={month.day} style={{ inlineSize: month.days * wide }}>
                      {month.days * wide > 60 &&
                        new Intl.DateTimeFormat(isRTL ? 'ar-u-nu-latn' : 'en-GB', { month: 'short', year: 'numeric' }).format(
                          at(month.day),
                        )}
                    </span>
                  ))}
                </div>
                <div className="bars">
                  <span className="today" style={{ insetInlineStart: todayX }} title={t('timeline.today')} />
                  <Wires wires={lines} width={count * wide} height={rows.length * 40} />
                  {rows.map((issue) => {
                    const span = moved(issue);
                    if (!span)
                      return (
                        <div key={issue.id} className="bar-row">
                          <Conditional.If condition={isWriter}>
                            <button
                              type="button"
                              className="link"
                              style={{ insetInlineStart: todayX + 8 }}
                              onClick={() => save(issue, { start: today, end: plus(today, 6) })}
                            >
                              {t('timeline.set')}
                            </button>
                          </Conditional.If>
                        </div>
                      );
                    const said = t('timeline.bar', {
                      name: issue.title,
                      from: date(`${span.start}T12:00:00`, 'short'),
                      to: date(`${span.end}T12:00:00`, 'short'),
                    });
                    return (
                      <div key={issue.id} className="bar-row">
                        <div
                          role="slider"
                          tabIndex={0}
                          aria-label={issue.title}
                          aria-valuemin={0}
                          aria-valuemax={count}
                          aria-valuenow={Math.round(xOf(span.start) / wide)}
                          aria-valuetext={said}
                          aria-readonly={!isWriter}
                          title={said}
                          className={cn(
                            'span',
                            `is-${issue.type}`,
                            issue.doneAt && 'is-done',
                            isLate(issue, today) && 'is-late',
                            drag?.id === issue.id && 'is-held',
                          )}
                          style={{ insetInlineStart: xOf(span.start), inlineSize: xOf(span.end) - xOf(span.start) + wide }}
                          onPointerDown={(event) => handleDown(event, issue, 'both')}
                          onPointerMove={handleMove}
                          onPointerUp={() => handleUp(issue)}
                          onPointerCancel={() => setDrag(null)}
                          onKeyDown={(event) => handleKey(event, issue)}
                        >
                          <Conditional.If condition={isWriter}>
                            <i className="edge" onPointerDown={(event) => handleDown(event, issue, 'start')} />
                          </Conditional.If>
                          <span dir="auto">{issue.title}</span>
                          <Conditional.If condition={isWriter}>
                            <i className="edge is-end" onPointerDown={(event) => handleDown(event, issue, 'end')} />
                          </Conditional.If>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </Conditional.If>
        <Conditional.Else>
          <p className="nothing">{t('timeline.none')}</p>
        </Conditional.Else>
      </Conditional>
    </div>
  );
};
