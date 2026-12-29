import { type FC, type KeyboardEvent, useRef, useState, type FormEvent, type ChangeEvent } from 'react';

import { Spinner } from '@components/ui';
import { Conditional } from '@components/utils';
import { useFormats } from '@views/shell';

import type { Issue, IssueComment, IssueEvent } from '@app-types';

import { useAppTranslation, useNow } from '@hooks/shared';

import { cn, isAdmin, PRIORITY_NAMES } from '@utils';

import type { useIssueStory } from '@hooks/queries';
import { useComment, useRemoveComment } from '@hooks/mutations';

import { Workflow } from 'lucide-react';

import { Face } from './marks';
import { useProject } from './ProjectContext';
import { Prose } from './Prose';
import { Given } from './Given';

/** Where a comment is written. "@" offers the people of the project. */
export const CommentBox: FC<{ first?: string; onSave: (body: string) => void; onCancel?: () => void }> = ({
  first = '',
  onSave,
  onCancel,
}) => {
  const { t } = useAppTranslation('tracker');
  const { project } = useProject();
  const [body, setBody] = useState(first);
  const [caret, setCaret] = useState(0);
  const [at, setAt] = useState(0);
  const box = useRef<HTMLTextAreaElement>(null);
  const call = /(?:^|\s)@([\p{L}]{0,20})$/u.exec(body.slice(0, caret));
  const people = call
    ? project.people.filter(({ name, isGone }) => !isGone && name.toLowerCase().includes((call[1] ?? '').toLowerCase())).slice(0, 5)
    : [];
  const take = (name: string) => {
    const from = caret - (call?.[1]?.length ?? 0) - 1;
    const next = `${body.slice(0, from)}@[${name}] `;
    setBody(next + body.slice(caret));
    setCaret(next.length);
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(next.length, next.length);
    });
  };
  const send = () => {
    if (!body.trim()) return;
    onSave(body.trim());
    setBody('');
  };
  const handleKey = (event: KeyboardEvent) => {
    if (people.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      setAt((before) => (before + (event.key === 'ArrowDown' ? 1 : -1) + people.length) % people.length);
    } else if (people.length && (event.key === 'Enter' || event.key === 'Tab')) {
      event.preventDefault();
      take(people[Math.min(at, people.length - 1)]?.name ?? '');
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      send();
    }
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };
  const handleType = ({ target }: ChangeEvent<HTMLTextAreaElement>) => {
    setBody(target.value);
    setCaret(target.selectionStart);
    setAt(0);
  };
  return (
    <form className="write" onSubmit={handleSubmit}>
      <textarea
        ref={box}
        dir="auto"
        className="input"
        rows={2}
        maxLength={5000}
        aria-label={t('comments.write')}
        placeholder={t('comments.hint')}
        value={body}
        onChange={handleType}
        onSelect={({ currentTarget }) => setCaret(currentTarget.selectionStart)}
        onKeyDown={handleKey}
      />
      <Conditional.If condition={people.length > 0}>
        <ul className="calls" aria-label={t('comments.people')}>
          {people.map((person, index) => (
            <li key={person.id}>
              <button
                type="button"
                className={cn(index === at && 'is-at')}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => take(person.name)}
              >
                <Face person={person} isSilent />
                {person.name}
              </button>
            </li>
          ))}
        </ul>
      </Conditional.If>
      <Conditional.If condition={!!(body.trim() || onCancel)}>
        <div className="form-do">
          <Given value={onCancel}>
            {(onCancel) => (
              <button type="button" className="btn is-quiet is-small" onClick={onCancel}>
                {t('cancel')}
              </button>
            )}
          </Given>
          <button type="submit" className="btn is-small">
            {t(first ? 'save' : 'comments.send')}
          </button>
        </div>
      </Conditional.If>
    </form>
  );
};

const Comment: FC<{ comment: IssueComment; issue: Issue }> = ({ comment, issue }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const { ago } = useFormats();
  const now = useNow();
  const { mutate: save } = useComment(slug);
  const { mutate: remove } = useRemoveComment(slug);
  const [isEditing, setIsEditing] = useState(false);
  const person = project.people.find(({ id }) => id === comment.memberId);
  const isMine = comment.memberId === project.me.id;
  const handleSave = (body: string) => {
    save({ issueId: issue.id, id: comment.id, body });
    setIsEditing(false);
  };
  return (
    <article className="comment">
      <Conditional>
        <Conditional.If condition={!!comment.rule}>
          <Workflow aria-hidden className="rule-face" />
        </Conditional.If>
        <Conditional.Else>
          <Face person={person} isSilent />
        </Conditional.Else>
      </Conditional>
      <div>
        <header>
          <strong dir="auto">{comment.rule ?? person?.name ?? t('somebody')}</strong>
          <time dateTime={comment.createdAt}>{ago(comment.createdAt, now.getTime())}</time>
          <Conditional.If condition={!!comment.editedAt}>
            <small>{t('comments.edited')}</small>
          </Conditional.If>
        </header>
        <Conditional>
          <Conditional.If condition={!!isEditing}>
            <CommentBox first={comment.body} onCancel={() => setIsEditing(false)} onSave={handleSave} />
          </Conditional.If>
          <Conditional.Else>
            <Prose text={comment.body} />
          </Conditional.Else>
        </Conditional>
        <Conditional.If condition={!isEditing && (isMine || isAdmin(project.me))}>
          <footer>
            <Conditional.If condition={isMine}>
              <button type="button" className="link" onClick={() => setIsEditing(true)}>
                {t('edit')}
              </button>
            </Conditional.If>
            <button type="button" className="link" onClick={() => remove(comment.id)}>
              {t('remove')}
            </button>
          </footer>
        </Conditional.If>
      </div>
    </article>
  );
};

/** A change in words: who made it, or which rule, what it was and what it is. */
const Change: FC<{ event: IssueEvent }> = ({ event }) => {
  const { t } = useAppTranslation('tracker');
  const { project } = useProject();
  const { ago, date } = useFormats();
  const now = useNow();
  const say = (value: unknown): string => {
    if (value === null || value === undefined || value === '') return t('none');
    const text = String(value);
    switch (event.field) {
      case 'status_id':
        return project.statuses.find(({ id }) => id === text)?.name ?? t('gone');
      case 'assignee_id':
        return project.people.find(({ id }) => id === text)?.name ?? t('gone');
      case 'sprint_id':
        return project.sprints.find(({ id }) => id === text)?.name ?? t('gone');
      case 'epic_id':
        return project.issues.find(({ id }) => id === text)?.title ?? t('gone');
      case 'priority':
        return t(`priorities.${PRIORITY_NAMES[Number(value)]}`);
      case 'type':
        return t(`types.${text}`);
      case 'due_on':
      case 'starts_on':
        return date(`${text}T12:00:00`, 'short');
      case 'labels':
        return Array.isArray(value) && value.length ? value.join(', ') : t('none');
      default:
        return text;
    }
  };
  const name = project.people.find(({ id }) => id === event.memberId)?.name ?? t('somebody');
  const isShort = event.field === 'description' || event.field === 'checklist';
  return (
    <p className="change">
      <bdi>{event.rule ? t('story.rule', { name: event.rule }) : name}</bdi>{' '}
      {event.field === 'created' ? t('story.created') : t(`story.${event.field}`)}
      <Conditional.If condition={event.field !== 'created' && !isShort}>
        <>
          {' '}
          <bdi className="was">{say(event.before)}</bdi> <span aria-label={t('story.to')}>{'\u203A'}</span>{' '}
          <bdi className="is">{say(event.after)}</bdi>
        </>
      </Conditional.If>{' '}
      <time dateTime={event.at}>{ago(event.at, now.getTime())}</time>
    </p>
  );
};

/** What was said about an issue and what was done to it, in one line of time. */
export const IssueStory: FC<{ issue: Issue; story: ReturnType<typeof useIssueStory> }> = ({ issue, story: { events, comments } }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, isWriter } = useProject();
  const { mutate: send } = useComment(slug);
  const [isAll, setIsAll] = useState(false);
  const said = (comments.data ?? []).map((comment) => ({
    at: comment.createdAt,
    id: comment.id,
    node: <Comment comment={comment} issue={issue} />,
  }));
  const done = isAll ? (events.data ?? []).map((event) => ({ at: event.at, id: String(event.id), node: <Change event={event} /> })) : [];
  return (
    <section className="story">
      <h3>{t(isAll ? 'story.name' : 'comments.name')}</h3>
      <button type="button" className="link" aria-pressed={isAll} onClick={() => setIsAll(!isAll)}>
        {t(isAll ? 'story.less' : 'story.more', { count: events.data?.length ?? 0 })}
      </button>
      <Conditional>
        <Conditional.If condition={!!comments.isPending}>
          <Spinner />
        </Conditional.If>
        <Conditional.Else>
          <ol>
            {[...said, ...done]
              .toSorted((a, b) => a.at.localeCompare(b.at))
              .map((entry) => (
                <li key={entry.id}>{entry.node}</li>
              ))}
          </ol>
        </Conditional.Else>
      </Conditional>
      <Conditional.If condition={isWriter}>
        <CommentBox onSave={(body) => send({ issueId: issue.id, body })} />
      </Conditional.If>
    </section>
  );
};
