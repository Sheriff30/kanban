import type { FC } from 'react';

import { Conditional } from '@components/utils';

import type { IssueType, Person } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { cn, PRIORITY_NAMES } from '@utils';

import { Bookmark, Bug, ChevronDown, ChevronsDown, ChevronsUp, ChevronUp, Equal, SquareCheck, UserRound, Zap } from 'lucide-react';

const TYPES = { epic: Zap, story: Bookmark, task: SquareCheck, bug: Bug };
const PRIORITIES = [Equal, ChevronsDown, ChevronDown, Equal, ChevronUp, ChevronsUp];

/** What kind of work it is. The colour never says it alone. */
export const TypeMark: FC<{ type: IssueType; className?: string }> = ({ type, className }) => {
  const { t } = useAppTranslation('tracker');
  const Icon = TYPES[type];
  return (
    <span role="img" aria-label={t(`types.${type}`)} title={t(`types.${type}`)} className={cn('type-mark', `is-${type}`, className)}>
      <Icon aria-hidden />
    </span>
  );
};
export const PriorityMark: FC<{ priority: number; className?: string }> = ({ priority, className }) => {
  const { t } = useAppTranslation('tracker');
  const Icon = PRIORITIES[priority] ?? Equal;
  const name = t(`priorities.${PRIORITY_NAMES[priority]}`);
  return (
    <span role="img" aria-label={name} title={name} className={cn('priority-mark', `is-${priority}`, className)}>
      <Icon aria-hidden />
    </span>
  );
};

/** Somebody, by the first letters of their name. Without anybody, an empty seat. */
export const Face: FC<{ person?: Pick<Person, 'name' | 'color'> | null; className?: string; isSilent?: boolean }> = ({
  person,
  className,
  isSilent,
}) => {
  const { t } = useAppTranslation('tracker');
  const name = person?.name ?? t('nobody');
  const said = isSilent ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name, title: name };
  return (
    <span {...said} className={cn('face', person ? `is-${person.color}` : 'is-empty', className)}>
      <Conditional>
        <Conditional.If condition={!!person}>
          {name
            .split(/\s+/)
            .slice(0, 2)
            .map(([first]) => first)
            .join('\u200C')
            .toUpperCase()}
        </Conditional.If>
        <Conditional.Else>
          <UserRound aria-hidden />
        </Conditional.Else>
      </Conditional>
    </span>
  );
};
