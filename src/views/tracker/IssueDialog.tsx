import { type FC, type FormEvent, type ReactNode, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';

import { Dialog } from '@components/ui';
import { ConfirmDialog } from '@components/shared';
import { Conditional } from '@components/utils';
import { useFormats } from '@views/shell';

import type { Issue, IssueChanges, IssueType, LinkKind, Step } from '@app-types';

import { useAppTranslation, useNow, useToast } from '@hooks/shared';

import { ISSUE_TYPES, LINK_KINDS, POINTS, PRIORITIES } from '@constants';
import { cn, PRIORITY_NAMES } from '@utils';

import { useIssueStory } from '@hooks/queries';
import { useLinkIssues, useRemoveIssues, useUnlinkIssues, useWatch } from '@hooks/mutations';

import { Eye, Link2, Trash2, X } from 'lucide-react';

import { Given } from './Given';
import { EpicProgress } from './IssueCard';
import { IssueStory } from './IssueStory';
import { Face, PriorityMark, TypeMark } from './marks';
import { Pick } from './Pick';
import { useProject } from './ProjectContext';
import { Prose } from './Prose';

/** Text that is changed where it stands: saved on the way out of it, put back with Escape. */
const Text: FC<{ value: string; label: string; isLocked: boolean; onSave: (value: string) => void }> = ({
  value,
  label,
  isLocked,
  onSave,
}) => {
  const [text, setText] = useState(value);
  const [from, setFrom] = useState(value);
  if (value !== from) {
    setFrom(value);
    setText(value);
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === 'Escape' && text !== value) {
      event.stopPropagation();
      setText(value);
    }
  };
  return (
    <textarea
      rows={1}
      dir="auto"
      className="title-box"
      aria-label={label}
      readOnly={isLocked}
      maxLength={200}
      value={text}
      onChange={({ target }) => setText(target.value.replaceAll('\n', ' '))}
      onBlur={() => (text.trim() ? text.trim() !== value && onSave(text.trim()) : setText(value))}
      onKeyDown={handleKeyDown}
    />
  );
};

const Description: FC<{ issue: Issue; onSave: (description: string) => void }> = ({ issue, onSave }) => {
  const { t } = useAppTranslation('tracker');
  const { isWriter } = useProject();
  const [text, setText] = useState<string | null>(null);
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (text !== null && text !== issue.description) onSave(text);
    setText(null);
  };
  if (text !== null)
    return (
      <form className="write" onSubmit={handleSubmit}>
        <textarea
          autoFocus
          dir="auto"
          className="input"
          rows={8}
          maxLength={20_000}
          aria-label={t('fields.description')}
          placeholder={t('issue.write')}
          value={text}
          onChange={({ target }) => setText(target.value)}
        />
        <div className="form-do">
          <small>{t('issue.markdown')}</small>
          <button type="button" className="btn is-quiet is-small" onClick={() => setText(null)}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn is-small">
            {t('save')}
          </button>
        </div>
      </form>
    );
  return (
    <div className="described">
      <Conditional>
        <Conditional.If condition={!!issue.description}>
          <Prose text={issue.description} />
        </Conditional.If>
        <Conditional.Else>
          <p className="hint">{t('issue.noText')}</p>
        </Conditional.Else>
      </Conditional>
      <Conditional.If condition={isWriter}>
        <button type="button" className="link" onClick={() => setText(issue.description)}>
          {t(issue.description ? 'edit' : 'issue.addText')}
        </button>
      </Conditional.If>
    </div>
  );
};

const Checklist: FC<{ issue: Issue; onSave: (checklist: Step[]) => void }> = ({ issue: { checklist }, onSave }) => {
  const { t } = useAppTranslation('tracker');
  const { isWriter } = useProject();
  const [text, setText] = useState('');
  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onSave([...checklist, { id: crypto.randomUUID().slice(0, 8), text: text.trim(), done: false }]);
    setText('');
  };
  return (
    <div className="checklist">
      <ul>
        {checklist.map((step) => (
          <li key={step.id}>
            <label>
              <input
                type="checkbox"
                checked={step.done}
                disabled={!isWriter}
                onChange={({ target }) => onSave(checklist.map((each) => (each.id === step.id ? { ...each, done: target.checked } : each)))}
              />
              <span dir="auto">{step.text}</span>
            </label>
            <Conditional.If condition={isWriter}>
              <button
                type="button"
                className="icon-btn is-small"
                aria-label={t('issue.dropStep', { name: step.text })}
                onClick={() => onSave(checklist.filter(({ id }) => id !== step.id))}
              >
                <X aria-hidden />
              </button>
            </Conditional.If>
          </li>
        ))}
      </ul>
      <Conditional.If condition={isWriter && checklist.length < 40}>
        <form onSubmit={handleAdd}>
          <input
            dir="auto"
            className="input"
            value={text}
            maxLength={200}
            aria-label={t('issue.addStep')}
            placeholder={t('issue.addStep')}
            onChange={({ target }) => setText(target.value)}
          />
        </form>
      </Conditional.If>
    </div>
  );
};

const Links: FC<{ issue: Issue }> = ({ issue }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, linkTo, isWriter } = useProject();
  const { mutate: link } = useLinkIssues(slug, project.id);
  const { mutate: unlink } = useUnlinkIssues(slug);
  const [kind, setKind] = useState<LinkKind | 'blockedBy'>('blocks');
  const listId = `links-${issue.id}`;
  const [text, setText] = useState('');
  const rows = project.links.flatMap((each) => {
    if (each.fromId !== issue.id && each.toId !== issue.id) return [];
    const isFrom = each.fromId === issue.id;
    const other = project.issues.find(({ id }) => id === (isFrom ? each.toId : each.fromId));
    return other ? [{ id: each.id, other, word: each.kind === 'blocks' && !isFrom ? 'blockedBy' : each.kind }] : [];
  });
  const found = project.issues.find(({ number }) => String(number) === /^(?:[a-z][a-z0-9]*-)?(\d+)\b/i.exec(text.trim())?.[1]);
  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!found || found.id === issue.id) return;
    const isBy = kind === 'blockedBy';
    link({ fromId: isBy ? found.id : issue.id, toId: isBy ? issue.id : found.id, kind: isBy ? 'blocks' : kind });
    setText('');
  };
  return (
    <div className="links">
      <ul>
        {rows.map(({ id, other, word }) => (
          <li key={id}>
            <small>{t(`links.${word}`)}</small>
            <TypeMark type={other.type} />
            <Link to={linkTo(other.number)} className={cn(other.doneAt && 'is-done')} dir="auto">
              {other.title}
            </Link>
            <Conditional.If condition={isWriter}>
              <button
                type="button"
                className="icon-btn is-small"
                aria-label={t('links.drop', { name: other.title })}
                onClick={() => unlink(id)}
              >
                <X aria-hidden />
              </button>
            </Conditional.If>
          </li>
        ))}
      </ul>
      <Conditional.If condition={isWriter}>
        <form onSubmit={handleAdd}>
          <Pick
            aria-label={t('links.kind')}
            value={kind}
            options={[...LINK_KINDS, 'blockedBy' as const].map((value) => ({ value, label: t(`links.${value}`) }))}
            onPick={(value) => setKind(value as LinkKind)}
          />
          <input
            dir="auto"
            className="input"
            list={listId}
            aria-label={t('links.which')}
            placeholder={t('links.which')}
            value={text}
            onChange={({ target }) => setText(target.value)}
          />
          <datalist id={listId}>
            {project.issues
              .filter(({ id }) => id !== issue.id)
              .map(({ id, number, title }) => (
                <option key={id} value={`${project.key}-${number} ${title}`} />
              ))}
          </datalist>
          <button type="submit" className="btn is-quiet is-small" disabled={!found || found.id === issue.id}>
            {t('add')}
          </button>
        </form>
      </Conditional.If>
    </div>
  );
};

const Field: FC<{ name: string; children: ReactNode }> = ({ name, children }) => (
  <label className="field is-row">
    <span>{name}</span>
    {children}
  </label>
);

const Facts: FC<{ issue: Issue; onChange: (changes: IssueChanges) => void }> = ({ issue, onChange }) => {
  const { t } = useAppTranslation('tracker');
  const { project, isWriter } = useProject();
  const { date } = useFormats();
  const [labels, setLabels] = useState(issue.labels.join(', '));
  const [from, setFrom] = useState(issue.labels);
  if (from !== issue.labels) {
    setFrom(issue.labels);
    setLabels(issue.labels.join(', '));
  }
  const person = (id: string | null) => project.people.find((each) => each.id === id);
  const isEpic = issue.type === 'epic';
  const saveLabels = () => {
    const next = [...new Set(labels.split(/[,،]/).map((label) => label.trim().slice(0, 30)))].filter(Boolean).slice(0, 10);
    if (next.join() !== issue.labels.join()) onChange({ labels: next });
  };
  const handleLabelsKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') saveLabels();
  };
  return (
    <fieldset disabled={!isWriter} className="facts">
      <legend className="sr-only">{t('issue.facts')}</legend>
      <Field name={t('fields.statusId')}>
        <Pick
          value={issue.statusId}
          options={project.statuses.map(({ id, name }) => ({ value: id, label: name }))}
          onPick={(statusId) => onChange({ statusId })}
        />
      </Field>
      <Field name={t('fields.assigneeId')}>
        <Pick
          mark={<Face person={person(issue.assigneeId)} isSilent />}
          value={issue.assigneeId ?? ''}
          options={[
            { value: '', label: t('nobody') },
            ...project.people
              .filter(({ isGone, id }) => !isGone || id === issue.assigneeId)
              .map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onPick={(id) => onChange({ assigneeId: id || null })}
        />
      </Field>
      <Field name={t('fields.priority')}>
        <Pick
          mark={<PriorityMark priority={issue.priority} />}
          value={String(issue.priority)}
          options={PRIORITIES.map((value) => ({ value: String(value), label: t(`priorities.${PRIORITY_NAMES[value]}`) }))}
          onPick={(value) => onChange({ priority: Number(value) })}
        />
      </Field>
      <Field name={t('fields.type')}>
        <Pick
          mark={<TypeMark type={issue.type} />}
          value={issue.type}
          options={ISSUE_TYPES.map((value) => ({ value, label: t(`types.${value}`) }))}
          onPick={(type) => onChange({ type: type as IssueType })}
        />
      </Field>
      <Conditional.If condition={!isEpic}>
        <>
          <Field name={t('fields.sprintId')}>
            <Pick
              value={issue.sprintId ?? ''}
              options={[
                { value: '', label: t('backlog.name') },
                ...project.sprints
                  .filter(({ state, id }) => state !== 'done' || id === issue.sprintId)
                  .map(({ id, name }) => ({ value: id, label: name })),
              ]}
              onPick={(id) => onChange({ sprintId: id || null })}
            />
          </Field>
          <Field name={t('fields.epicId')}>
            <Pick
              value={issue.epicId ?? ''}
              options={[
                { value: '', label: t('noEpic') },
                ...project.issues.filter(({ type }) => type === 'epic').map(({ id, title }) => ({ value: id, label: title })),
              ]}
              onPick={(id) => onChange({ epicId: id || null })}
            />
          </Field>
          <Field name={t('fields.points')}>
            <Pick
              value={String(issue.points ?? '')}
              options={[
                { value: '', label: t('none') },
                ...[...new Set([...POINTS, ...(issue.points === null ? [] : [issue.points])])].map((value) => ({
                  value: String(value),
                  label: String(value),
                })),
              ]}
              onPick={(value) => onChange({ points: value ? Number(value) : null })}
            />
          </Field>
        </>
      </Conditional.If>
      <Field name={t('fields.startsOn')}>
        <input
          type="date"
          className="input"
          max={issue.dueOn ?? undefined}
          value={issue.startsOn ?? ''}
          onChange={({ target }) => onChange({ startsOn: target.value || null })}
        />
      </Field>
      <Field name={t('fields.dueOn')}>
        <input
          type="date"
          className="input"
          min={issue.startsOn ?? undefined}
          value={issue.dueOn ?? ''}
          onChange={({ target }) => onChange({ dueOn: target.value || null })}
        />
      </Field>
      <Field name={t('fields.labels')}>
        <input
          dir="auto"
          className="input"
          value={labels}
          placeholder={t('issue.labels')}
          onChange={({ target }) => setLabels(target.value)}
          onBlur={saveLabels}
          onKeyDown={handleLabelsKey}
        />
      </Field>
      <p className="hint">
        {t('issue.by', { name: person(issue.reporterId)?.name ?? t('somebody'), date: date(issue.createdAt, 'short') })}
        {issue.doneAt && ` ${t('issue.doneOn', { date: date(issue.doneAt, 'short') })}`}
      </p>
    </fieldset>
  );
};

const Inside: FC<{ issue: Issue; onClose: () => void }> = ({ issue, onClose }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, change, isWriter, linkTo } = useProject();
  const { ago } = useFormats();
  const now = useNow();
  const { toast } = useToast();
  const story = useIssueStory(slug, issue.id);
  const { mutate: watch } = useWatch(slug, project);
  const { mutate: remove } = useRemoveIssues(slug);
  const [isRemoving, setIsRemoving] = useState(false);
  const key = `${project.key}-${issue.number}`;
  const watchers = story.watchers.data ?? [];
  const isWatching = watchers.includes(project.me.id);
  const children = project.issues.filter(({ epicId }) => epicId === issue.id);
  const handleChange = (changes: IssueChanges) => change([issue], changes);
  const handleRemove = () => {
    remove([issue.id]);
    onClose();
  };
  return (
    <>
      <div className="issue-head">
        <TypeMark type={issue.type} />
        <span className="key">{key}</span>
        <span className="grow" />
        <button
          type="button"
          className="icon-btn"
          aria-pressed={isWatching}
          aria-label={t('issue.watch', { count: watchers.length })}
          title={t(isWatching ? 'issue.watching' : 'issue.watchHint')}
          onClick={() => watch({ issueId: issue.id, isOn: !isWatching })}
        >
          <Eye aria-hidden />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={t('issue.copy')}
          title={t('issue.copy')}
          onClick={() =>
            void navigator.clipboard.writeText(`${window.location.origin}/p/${slug}/board?issue=${issue.number}`).then(
              () => toast({ title: t('copied') }),
              () => toast({ title: t('failed'), tone: 'danger' }),
            )
          }
        >
          <Link2 aria-hidden />
        </button>
        <Conditional.If condition={isWriter}>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('issue.remove')}
            title={t('issue.remove')}
            onClick={() => setIsRemoving(true)}
          >
            <Trash2 aria-hidden />
          </button>
        </Conditional.If>
      </div>
      <div className="issue">
        <div className="issue-main">
          <Text value={issue.title} label={t('fields.title')} isLocked={!isWriter} onSave={(title) => handleChange({ title })} />
          <Description issue={issue} onSave={(description) => handleChange({ description })} />
          <Conditional.If condition={issue.type === 'epic'}>
            <section>
              <h3>{t('issue.children')}</h3>
              <EpicProgress epicId={issue.id} />
              <ul className="children">
                {children.map((child) => (
                  <li key={child.id}>
                    <TypeMark type={child.type} />
                    <Link to={linkTo(child.number)} className={cn(child.doneAt && 'is-done')} dir="auto">
                      {child.title}
                    </Link>
                    <Face person={project.people.find(({ id }) => id === child.assigneeId)} />
                  </li>
                ))}
              </ul>
            </section>
          </Conditional.If>
          <section>
            <h3>{t('fields.checklist')}</h3>
            <Checklist issue={issue} onSave={(checklist) => handleChange({ checklist })} />
          </section>
          <section>
            <h3>{t('links.name')}</h3>
            <Links issue={issue} />
          </section>
          <IssueStory issue={issue} story={story} />
        </div>
        <div className="issue-side">
          <Facts issue={issue} onChange={handleChange} />
          <p className="hint">{t('issue.touched', { when: ago(issue.updatedAt, now.getTime()) })}</p>
        </div>
      </div>
      <ConfirmDialog
        open={isRemoving}
        onOpenChange={setIsRemoving}
        tone="danger"
        title={t('issue.removing', { key })}
        description={t('issue.removeText')}
        confirmLabel={t('issue.remove')}
        onConfirm={handleRemove}
      />
    </>
  );
};

/** One issue over whatever page asked for it. Its address says which, so it can be sent to somebody. */
export const IssueDialog: FC<{ number: number | null }> = ({ number }) => {
  const { t } = useAppTranslation('tracker');
  const { project, openIssue } = useProject();
  const issue = project.issues.find((each) => each.number === number);
  const handleClose = () => openIssue(null);
  return (
    <Dialog open={number !== null} onOpenChange={handleClose}>
      <Dialog.Content size="lg" title={issue?.title ?? t('issue.gone')} hideTitle className={issue && 'issue-dialog'}>
        <Given value={issue}>{(shown) => <Inside key={shown.id} issue={shown} onClose={handleClose} />}</Given>
        <Conditional.If condition={!issue}>
          <p className="nothing">{t('issue.gone')}</p>
        </Conditional.If>
      </Dialog.Content>
    </Dialog>
  );
};
