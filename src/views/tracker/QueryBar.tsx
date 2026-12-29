import { type FC, type KeyboardEvent, useId, useRef, useState, type ChangeEvent } from 'react';

import { Conditional } from '@components/utils';

import { useAppTranslation } from '@hooks/shared';

import { cn, readQuery, isProblem, suggestQuery } from '@utils';

import { useKeepFilter } from '@hooks/mutations';

import { BookmarkPlus, ListFilter, X } from 'lucide-react';

import { Given } from './Given';
import { Face } from './marks';
import { useProject } from './ProjectContext';

const mineOf = (query: string) => /^assignee = (\S+|"[^"]*")$/.exec(query)?.[1]?.replaceAll('"', '');

/** The issues on every page go through here: a few words, or a whole question with what comes next offered. */
export const QueryBar: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, query, setQuery, shown } = useProject();
  const { mutate: keep } = useKeepFilter(slug, project.id);
  const [text, setText] = useState(query);
  const [seen, setSeen] = useState(query);
  const [isWriting, setIsWriting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const box = useRef<HTMLInputElement>(null);
  const listId = useId();
  // The address changed by itself: a saved filter, the back button. While somebody writes, it only follows what they write.
  if (query !== seen) {
    setSeen(query);
    if (!isWriting) setText(query);
  }
  const read = readQuery(text, project);
  const problem = isProblem(read) ? read : null;
  const offers = isOpen ? suggestQuery(text, project) : [];
  const ask = (next: string) => {
    setText(next);
    setAt(-1);
    const isOne = !isProblem(readQuery(next, project));
    if (isOne) {
      setQuery(next.trim());
    }
  };
  const take = (index: number) => {
    const offer = offers[index];
    if (!offer) return;
    ask(`${text.slice(0, offer.from)}${offer.text} `);
    box.current?.focus();
  };
  const handleFocus = () => {
    setIsWriting(true);
    setIsOpen(true);
  };
  const handleBlur = () => {
    setIsWriting(false);
    setIsOpen(false);
  };
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setIsOpen(false);
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setAt((before) => (offers.length ? (before + (event.key === 'ArrowDown' ? 1 : -1) + offers.length) % offers.length : -1));
    } else if ((event.key === 'Enter' || event.key === 'Tab') && at >= 0 && offers[at]) {
      event.preventDefault();
      take(at);
    } else if (event.key === 'Enter') setIsOpen(false);
  };
  const chosen = mineOf(query);
  const isKept = project.filters.some((filter) => filter.query === query);
  const handleType = ({ target }: ChangeEvent<HTMLInputElement>) => {
    setIsOpen(true);
    ask(target.value);
  };
  return (
    <div className="query-row">
      <div className={cn('query', problem && !isOpen && 'is-wrong')}>
        <ListFilter aria-hidden />
        <input
          ref={box}
          id="query"
          role="combobox"
          type="text"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          aria-label={t('query.name')}
          aria-expanded={offers.length > 0}
          aria-controls={listId}
          aria-activedescendant={at >= 0 ? `${listId}-${at}` : undefined}
          aria-invalid={!!problem}
          placeholder={t('query.hint')}
          value={text}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleType}
          onKeyDown={handleKey}
        />
        <Conditional.If condition={!!text}>
          <>
            <span className="count" role="status">
              {problem ? '' : t('query.found', { count: shown.length })}
            </span>
            <button type="button" aria-label={t('query.clear')} onClick={() => ask('')}>
              <X aria-hidden />
            </button>
          </>
        </Conditional.If>
        <Conditional.If condition={offers.length > 0}>
          <ul id={listId} role="listbox" aria-label={t('query.next')} dir="ltr">
            {offers.map((offer, index) => (
              // Pressing one must not take the focus away from what is being written.
              <li
                key={offer.text}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === at}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => take(index)}
              >
                {offer.text}
              </li>
            ))}
          </ul>
        </Conditional.If>
        <Given value={!isOpen && problem}>
          {(wrong) => (
            <p role="alert" className="wrong">
              {t(`query.problems.${wrong.problem}`, { word: wrong.word, at: wrong.at + 1 })}
            </p>
          )}
        </Given>
      </div>
      <Conditional.If condition={!!(query && !problem && !isKept)}>
        <button type="button" className="btn is-quiet is-small" onClick={() => keep({ name: query.slice(0, 40), query })}>
          <BookmarkPlus aria-hidden />
          <span>{t('query.keep')}</span>
        </button>
      </Conditional.If>
      <div role="group" aria-label={t('query.people')} className="faces">
        {project.people
          .filter(({ isGone }) => !isGone)
          .slice(0, 6)
          .map((person) => {
            const name = person.id === project.me.id ? 'me' : person.name;
            const isOn = chosen === name;
            return (
              <button
                key={person.id}
                type="button"
                aria-pressed={isOn}
                aria-label={t('query.only', { name: person.name })}
                title={person.name}
                onClick={() => ask(isOn ? '' : `assignee = ${name === 'me' ? name : `"${name}"`}`)}
              >
                <Face person={person} isSilent />
              </button>
            );
          })}
      </div>
    </div>
  );
};
