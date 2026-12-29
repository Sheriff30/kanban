import { type FC, useState } from 'react';

import { Dialog } from '@components/ui';
import { Conditional } from '@components/utils';

import { useFormats } from '@views/shell';

import type { Sprint } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { dayFromNow } from '@utils';

import { useEndSprint } from '@hooks/mutations';

import { Pick } from './Pick';
import { useProject } from './ProjectContext';

const DAY = 86_400_000;

/** The sprint that is on: what it is for, how long is left, and the way to end it. */
export const SprintLine: FC<{ sprint: Sprint }> = ({ sprint }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, isWriter } = useProject();
  const { number } = useFormats();
  const { mutate: end } = useEndSprint(slug);
  const [isEnding, setIsEnding] = useState(false);
  const planned = project.sprints.filter(({ state }) => state === 'planned');
  const [to, setTo] = useState(planned[0]?.id ?? '');
  const own = project.issues.filter(({ sprintId }) => sprintId === sprint.id);
  const done = own.filter(({ doneAt }) => doneAt);
  const pointsOf = (issues: typeof own) => issues.reduce((sum, { points }) => sum + (points ?? 0), 0);
  const left = Math.round((Date.parse(sprint.endsOn ?? dayFromNow()) - Date.parse(dayFromNow())) / DAY);
  const rest = own.length - done.length;
  const handleEnd = () => {
    end({ id: sprint.id, to: to || null });
    setIsEnding(false);
  };
  return (
    <div className="sprint-line">
      <strong dir="auto">{sprint.name}</strong>
      <Conditional.If condition={!!sprint.goal}>
        <span dir="auto">{sprint.goal}</span>
      </Conditional.If>
      <span className={left < 0 ? 'fact is-late' : 'fact'}>
        {left < 0 ? t('sprint.over', { count: -left }) : t('sprint.left', { count: left })}
      </span>
      <span className="progress" role="img" aria-label={t('sprint.points', { done: number(pointsOf(done)), total: number(pointsOf(own)) })}>
        <span style={{ inlineSize: `${pointsOf(own) ? (pointsOf(done) / pointsOf(own)) * 100 : 0}%` }} />
      </span>
      <Conditional.If condition={isWriter}>
        <button type="button" className="btn is-quiet is-small" onClick={() => setIsEnding(true)}>
          {t('sprint.end')}
        </button>
      </Conditional.If>
      <Dialog open={isEnding} onOpenChange={setIsEnding}>
        <Dialog.Content
          size="sm"
          title={t('sprint.ending', { name: sprint.name })}
          description={t('sprint.endText', { done: done.length, rest })}
        >
          <Conditional.If condition={rest > 0}>
            <label className="field">
              <span>{t('sprint.restTo')}</span>
              <Pick
                value={to}
                options={[...planned.map(({ id, name }) => ({ value: id, label: name })), { value: '', label: t('backlog.name') }]}
                onPick={setTo}
              />
            </label>
          </Conditional.If>
          <div className="form-do">
            <button type="button" className="btn is-quiet" onClick={() => setIsEnding(false)}>
              {t('cancel')}
            </button>
            <button type="button" className="btn" onClick={handleEnd}>
              {t('sprint.end')}
            </button>
          </div>
        </Dialog.Content>
      </Dialog>
    </div>
  );
};
