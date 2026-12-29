import { type FC, type KeyboardEvent, useId, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router';

import { Dialog } from '@components/ui';
import { Conditional } from '@components/utils';

import { useAppTranslation } from '@hooks/shared';

import { VIEWS } from '@constants';
import { cn } from '@utils';

import { CornerDownLeft, Plus } from 'lucide-react';

import { TypeMark } from './marks';
import { useProject } from './ProjectContext';

type Props = { open: boolean; onClose: () => void; onNew: () => void };
const MOST = 8;

/** Everything from the keyboard: an issue by its number or a word, a page, a new issue. */
export const CommandMenu: FC<Props> = ({ open, onClose, onNew }) => {
  const { t } = useAppTranslation('tracker');
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <Dialog.Content size="md" title={t('command.open')} hideTitle className="command">
        <Finder onClose={onClose} onNew={onNew} />
      </Dialog.Content>
    </Dialog>
  );
};
const Finder: FC<Omit<Props, 'open'>> = ({ onClose, onNew }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, openIssue, isWriter } = useProject();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const listId = useId();
  const words = text.trim().toLowerCase();
  const issues = project.issues
    .filter((issue) => !words || `${project.key}-${issue.number} ${issue.title}`.toLowerCase().includes(words))
    // A number that was typed whole comes first, then what was touched last.
    .toSorted((a, b) => Number(String(b.number) === words) - Number(String(a.number) === words) || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MOST);
  const entries = [
    ...issues.map((issue) => ({
      id: issue.id,
      mark: <TypeMark type={issue.type} />,
      hint: `${project.key}-${issue.number}`,
      name: issue.title,
      go: () => openIssue(issue.number),
    })),
    ...VIEWS.filter((view) => t(`views.${view}`).toLowerCase().includes(words)).map((view) => ({
      id: view,
      mark: <CornerDownLeft aria-hidden className="rtl:-scale-x-100" />,
      hint: t('command.page'),
      name: t(`views.${view}`),
      go: () => void navigate(`/p/${slug}/${view}`),
    })),
    ...(isWriter && t('new.title').toLowerCase().includes(words)
      ? [{ id: 'new', mark: <Plus aria-hidden />, hint: 'C', name: t('new.title'), go: onNew }]
      : []),
  ];
  const go = (index: number) => {
    const entry = entries[index];
    if (!entry) return;
    onClose();
    entry.go();
  };
  const handleKey = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && entries.length) {
      event.preventDefault();
      const next = (at + step + entries.length) % entries.length;
      setAt(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      go(at);
    }
  };
  const handleType = ({ target }: ChangeEvent<HTMLInputElement>) => {
    setText(target.value);
    setAt(0);
  };
  return (
    <>
      <input
        autoFocus
        role="combobox"
        dir="auto"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={entries.length ? `${listId}-${at}` : undefined}
        aria-label={t('command.hint')}
        placeholder={t('command.hint')}
        value={text}
        onChange={handleType}
        onKeyDown={handleKey}
      />
      <ul id={listId} role="listbox" aria-label={t('command.open')}>
        {entries.map((entry, index) => (
          <li
            key={entry.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === at}
            className={cn(index === at && 'is-at')}
            onMouseMove={() => setAt(index)}
            onClick={() => go(index)}
          >
            {entry.mark}
            <span dir="auto">{entry.name}</span>
            <small dir="ltr">{entry.hint}</small>
          </li>
        ))}
        <Conditional.If condition={!entries.length}>
          <li className="nothing">{t('command.none')}</li>
        </Conditional.If>
      </ul>
    </>
  );
};
