import { type FC, useState, type DragEvent } from 'react';
import { Link } from 'react-router';

import { Conditional } from '@components/utils';

import type { Issue } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { cn, dayFromNow, isLate } from '@utils';

import { ChevronLeft, ChevronRight } from 'lucide-react';

import { TypeMark } from './marks';
import { useProject } from './ProjectContext';

const MOST = 4;

/** What is due, on the day it is due. Dropped on another day, it is due then. */
export const CalendarView: FC = () => {
  const { t, isRTL } = useAppTranslation('tracker');
  const { project, shown, linkTo, isWriter, change } = useProject();
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState<Issue | null>(null);
  const [over, setOver] = useState('');
  const [open, setOpen] = useState('');
  const today = dayFromNow();
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + step];
  const first = new Date(Date.UTC(year, month, 1, 12));
  // The week begins on Saturday in Egypt, and on Monday for most who read this in English.
  const from = (first.getUTCDay() - (isRTL ? 6 : 1) + 7) % 7;
  const length = new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate();
  const days = Array.from({ length: Math.ceil((from + length) / 7) * 7 }, (_, index) =>
    new Date(Date.UTC(year, month, 1 - from + index, 12)).toISOString().slice(0, 10),
  );
  const locale = isRTL ? 'ar-u-nu-latn' : 'en-GB';
  const write = (day: string | Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(typeof day === 'string' ? new Date(`${day}T12:00:00Z`) : day);
  return (
    <div className="calendar-page">
      <div className="view-bar">
        <button type="button" className="icon-btn" aria-label={t('calendar.before')} onClick={() => setStep(step - 1)}>
          <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
        </button>
        <h2 aria-live="polite">{write(first, { month: 'long', year: 'numeric' })}</h2>
        <button type="button" className="icon-btn" aria-label={t('calendar.after')} onClick={() => setStep(step + 1)}>
          <ChevronRight aria-hidden className="rtl:-scale-x-100" />
        </button>
        <Conditional.If condition={step !== 0}>
          <button type="button" className="btn is-quiet is-small" onClick={() => setStep(0)}>
            {t('calendar.today')}
          </button>
        </Conditional.If>
      </div>
      <div className="calendar">
        {days.slice(0, 7).map((day) => (
          <span key={day} className="weekday" aria-hidden>
            {write(day, { weekday: 'short' })}
          </span>
        ))}
        {days.map((day) => {
          const due = shown.filter(({ dueOn }) => dueOn === day);
          const some = open === day ? due : due.slice(0, MOST);
          const handleDragOver = (event: DragEvent<HTMLElement>) => {
            if (!held) return;
            event.preventDefault();
            setOver(day);
          };
          const handleDrop = (event: DragEvent<HTMLElement>) => {
            event.preventDefault();
            if (held && held.dueOn !== day) change([held], { dueOn: day, ...(held.startsOn && held.startsOn > day && { startsOn: day }) });
            setHeld(null);
            setOver('');
          };
          return (
            <section
              key={day}
              aria-label={write(day, { day: 'numeric', month: 'long' })}
              className={cn(
                day.slice(5, 7) !== first.toISOString().slice(5, 7) && 'is-other',
                day === today && 'is-today',
                over === day && 'is-over',
              )}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <span aria-hidden>{Number(day.slice(8))}</span>
              <ul>
                {some.map((issue) => {
                  const handleDragEnd = () => {
                    setHeld(null);
                    setOver('');
                  };
                  return (
                    <li key={issue.id}>
                      <Link
                        to={linkTo(issue.number)}
                        draggable={isWriter}
                        className={cn(issue.doneAt && 'is-done', isLate(issue, today) && 'is-late')}
                        onDragStart={() => setHeld(issue)}
                        onDragEnd={handleDragEnd}
                      >
                        <TypeMark type={issue.type} />
                        <span dir="auto">{issue.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Conditional.If condition={due.length > some.length}>
                <button type="button" className="link" onClick={() => setOpen(day)}>
                  {t('calendar.more', { count: due.length - some.length })}
                </button>
              </Conditional.If>
            </section>
          );
        })}
      </div>
      <Conditional.If condition={!project.issues.some(({ dueOn }) => dueOn)}>
        <p className="nothing">{t('calendar.none')}</p>
      </Conditional.If>
    </div>
  );
};
