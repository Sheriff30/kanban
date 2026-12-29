import { type FC, useEffect, useState } from 'react';
import { useParams } from 'react-router';

import { Sheet } from '@components/ui';
import { Conditional } from '@components/utils';
import { AccountMenu } from '@views/shell';

import { useAppTranslation } from '@hooks/shared';

import type { Whereabouts } from '@api/handlers';

import { Menu, Plus, Search } from 'lucide-react';

import { CommandMenu } from './CommandMenu';
import { Face } from './marks';
import { NewIssue } from './NewIssue';
import { Notices } from './Notices';
import { useProject } from './ProjectContext';
import { ProjectSide } from './ProjectSide';

/** Is somebody writing? Then a letter is a letter, not a shortcut. */
const isWriting = (target: EventTarget | null) =>
  target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable], [role=dialog], [role=menu]');

export const ProjectBar: FC<{ others: Whereabouts[] }> = ({ others }) => {
  const { t } = useAppTranslation('tracker');
  const { view = 'board' } = useParams();
  const { project, isWriter } = useProject();
  const [isNew, setIsNew] = useState(false);
  const [isFinding, setIsFinding] = useState(false);
  const [isMenu, setIsMenu] = useState(false);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsFinding(true);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || isWriting(event.target)) return;
      if (event.code === 'KeyC' && isWriter) {
        event.preventDefault();
        setIsNew(true);
      }
      if (event.code === 'Slash') {
        event.preventDefault();
        document.querySelector<HTMLElement>('#query')?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isWriter]);
  return (
    <header className="bar">
      <button type="button" className="icon-btn menu-open" aria-label={t('menu')} onClick={() => setIsMenu(true)}>
        <Menu aria-hidden />
      </button>
      <h1>{t(`views.${view}`)}</h1>
      <span className="grow" />
      <Conditional.If condition={others.length > 0}>
        <div className="here" role="group" aria-label={t('here')}>
          {others.slice(0, 5).map(({ memberId, view: place, issue }) => {
            const person = project.people.find(({ id }) => id === memberId);
            const where = issue ? `${project.key}-${issue}` : t(`views.${place}`);
            return (
              <span key={memberId} title={person && t('hereAt', { name: person.name, where })}>
                <Face person={person} />
              </span>
            );
          })}
        </div>
      </Conditional.If>
      <button type="button" className="find" onClick={() => setIsFinding(true)}>
        <Search aria-hidden />
        <span>{t('command.open')}</span>
        <kbd dir="ltr">⌘K</kbd>
      </button>
      <Conditional.If condition={isWriter}>
        <button type="button" className="btn" aria-keyshortcuts="c" onClick={() => setIsNew(true)}>
          <Plus aria-hidden />
          <span>{t('new.title')}</span>
        </button>
      </Conditional.If>
      <Notices />
      <AccountMenu isCompact />
      <NewIssue open={isNew} onClose={() => setIsNew(false)} />
      <CommandMenu open={isFinding} onClose={() => setIsFinding(false)} onNew={() => setIsNew(true)} />
      <Sheet open={isMenu} onOpenChange={setIsMenu}>
        <Sheet.Content side="start" size="sm" title={project.name} hideTitle className="menu-sheet">
          <ProjectSide onGo={() => setIsMenu(false)} />
        </Sheet.Content>
      </Sheet>
    </header>
  );
};
