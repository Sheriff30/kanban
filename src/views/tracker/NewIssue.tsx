import { type FC, type FormEvent, type KeyboardEvent, useState } from 'react';

import { Dialog } from '@components/ui';
import { Conditional } from '@components/utils';

import type { IssueChanges, IssueType } from '@app-types';

import { useAppTranslation, useToast } from '@hooks/shared';

import { ISSUE_TYPES, POINTS, PRIORITIES } from '@constants';
import { PRIORITY_NAMES } from '@utils';

import { useCreateIssue } from '@hooks/mutations';

import { Plus } from 'lucide-react';

import { TypeMark } from './marks';
import { Pick } from './Pick';
import { useProject } from './ProjectContext';

const TITLE_MAX = 200;

/** A title and Enter, right where the issue will be. It stays open: they come in handfuls. */
export const QuickIssue: FC<{ defaults: IssueChanges; onClose: () => void }> = ({ defaults, onClose }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const { mutate, isPending } = useCreateIssue(slug, project.id);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<IssueType>(defaults.type ?? 'task');
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || isPending) return;
    mutate({ ...defaults, type, title: title.trim() });
    setTitle('');
  };
  const handleKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onClose();
  };
  return (
    <form className="quick" onSubmit={handleSubmit} onKeyDown={handleKey}>
      <input
        autoFocus
        dir="auto"
        value={title}
        maxLength={TITLE_MAX}
        aria-label={t('fields.title')}
        placeholder={t('new.hint')}
        onChange={({ target }) => setTitle(target.value)}
      />
      <div>
        <Pick
          aria-label={t('fields.type')}
          mark={<TypeMark type={type} />}
          value={type}
          options={ISSUE_TYPES.filter((each) => each !== 'epic').map((value) => ({ value, label: t(`types.${value}`) }))}
          onPick={(value) => setType(value as IssueType)}
        />
        <button type="button" className="btn is-quiet is-small" onClick={onClose}>
          {t('close')}
        </button>
        <button type="submit" className="btn is-small" aria-busy={isPending}>
          {t('add')}
        </button>
      </div>
    </form>
  );
};

/** The way to add one at the end of a list, open for as long as they keep coming. */
export const AddIssue: FC<{ name: string; defaults: IssueChanges }> = ({ name, defaults }) => {
  const { t } = useAppTranslation('tracker');
  const [isAdding, setIsAdding] = useState(false);
  if (isAdding) return <QuickIssue defaults={defaults} onClose={() => setIsAdding(false)} />;
  return (
    <button type="button" className="add-here" aria-label={t('addTo', { name })} onClick={() => setIsAdding(true)}>
      <Plus aria-hidden />
      {t('add')}
    </button>
  );
};

export const NewIssue: FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { t } = useAppTranslation('tracker');
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <Dialog.Content size="lg" title={t('new.title')}>
        {/* Made again each time it opens, so it never remembers the last one. */}
        <Fields onClose={onClose} />
      </Dialog.Content>
    </Dialog>
  );
};
const Fields: FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, openIssue } = useProject();
  const { toast } = useToast();
  const { mutate, isPending } = useCreateIssue(slug, project.id);
  const active = project.sprints.find(({ state }) => state === 'active');
  const [issue, setIssue] = useState<IssueChanges & { title: string }>({
    title: '',
    type: 'story',
    priority: 3,
    description: '',
    assigneeId: null,
    sprintId: null,
    epicId: null,
    points: null,
    dueOn: null,
  });
  const set = (changes: IssueChanges) => setIssue((before) => ({ ...before, ...changes }));
  const isEpic = issue.type === 'epic';
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!issue.title.trim() || isPending) return;
    const { sprintId, epicId, points, ...rest } = issue;
    mutate(
      { ...rest, title: issue.title.trim(), ...(!isEpic && { sprintId, epicId, points }) },
      {
        onSuccess: (number) => {
          toast({
            title: t('new.done', { key: `${project.key}-${number}` }),
            action: (
              <button type="button" className="link" onClick={() => openIssue(number)}>
                {t('open')}
              </button>
            ),
          });
          onClose();
        },
      },
    );
  };
  return (
    <form className="new-issue" onSubmit={handleSubmit}>
      <label className="field">
        <span>{t('fields.title')}</span>
        <input
          autoFocus
          required
          dir="auto"
          className="input"
          value={issue.title}
          maxLength={TITLE_MAX}
          onChange={({ target }) => set({ title: target.value })}
        />
      </label>
      <label className="field">
        <span>{t('fields.description')}</span>
        <textarea
          dir="auto"
          className="input"
          rows={4}
          value={issue.description}
          maxLength={20_000}
          placeholder={t('issue.write')}
          onChange={({ target }) => set({ description: target.value })}
        />
      </label>
      <div className="two">
        <label className="field">
          <span>{t('fields.type')}</span>
          <Pick
            mark={<TypeMark type={issue.type ?? 'task'} />}
            value={issue.type ?? 'task'}
            options={ISSUE_TYPES.map((value) => ({ value, label: t(`types.${value}`) }))}
            onPick={(type) => set({ type: type as IssueType })}
          />
        </label>
        <label className="field">
          <span>{t('fields.priority')}</span>
          <Pick
            value={String(issue.priority)}
            options={PRIORITIES.map((value) => ({ value: String(value), label: t(`priorities.${PRIORITY_NAMES[value]}`) }))}
            onPick={(value) => set({ priority: Number(value) })}
          />
        </label>
        <label className="field">
          <span>{t('fields.assigneeId')}</span>
          <Pick
            value={issue.assigneeId ?? ''}
            options={[
              { value: '', label: t('nobody') },
              ...project.people.filter(({ isGone }) => !isGone).map(({ id, name }) => ({ value: id, label: name })),
            ]}
            onPick={(id) => set({ assigneeId: id || null })}
          />
        </label>
        <label className="field">
          <span>{t('fields.dueOn')}</span>
          <input type="date" className="input" value={issue.dueOn ?? ''} onChange={({ target }) => set({ dueOn: target.value || null })} />
        </label>
        <Conditional.If condition={!isEpic}>
          <>
            <label className="field">
              <span>{t('fields.sprintId')}</span>
              <Pick
                value={issue.sprintId ?? ''}
                options={[
                  { value: '', label: t('backlog.name') },
                  ...(active ? [{ value: active.id, label: active.name }] : []),
                  ...project.sprints.filter(({ state }) => state === 'planned').map(({ id, name }) => ({ value: id, label: name })),
                ]}
                onPick={(id) => set({ sprintId: id || null })}
              />
            </label>
            <label className="field">
              <span>{t('fields.points')}</span>
              <Pick
                value={String(issue.points ?? '')}
                options={[{ value: '', label: t('none') }, ...POINTS.map((value) => ({ value: String(value), label: String(value) }))]}
                onPick={(value) => set({ points: value ? Number(value) : null })}
              />
            </label>
            <label className="field">
              <span>{t('fields.epicId')}</span>
              <Pick
                value={issue.epicId ?? ''}
                options={[
                  { value: '', label: t('noEpic') },
                  ...project.issues.filter(({ type }) => type === 'epic').map(({ id, title }) => ({ value: id, label: title })),
                ]}
                onPick={(id) => set({ epicId: id || null })}
              />
            </label>
          </>
        </Conditional.If>
      </div>
      <div className="form-do">
        <button type="button" className="btn is-quiet" onClick={onClose}>
          {t('cancel')}
        </button>
        <button type="submit" className="btn" aria-busy={isPending}>
          {t('new.go')}
        </button>
      </div>
    </form>
  );
};
