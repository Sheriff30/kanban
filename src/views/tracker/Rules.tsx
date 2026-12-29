import { type FC, type FormEvent, useState } from 'react';

import { Dialog, Switch } from '@components/ui';
import { Conditional } from '@components/utils';
import { useFormats } from '@views/shell';

import type { IssueType, Project, Rule, RuleCause, RuleEffect } from '@app-types';

import { useAppTranslation, useNow } from '@hooks/shared';

import { ISSUE_TYPES, PRIORITIES } from '@constants';
import { isAdmin, PRIORITY_NAMES } from '@utils';

import { useAddRule, useRemoveRule, useSwitchRule } from '@hooks/mutations';

import { Plus, Trash2 } from 'lucide-react';

import { Pick } from './Pick';
import { useProject } from './ProjectContext';
import { Given } from './Given';

const CAUSES = ['created', 'status', 'priority', 'comment'] as const;
const DEEDS = ['assignee_id', 'status_id', 'priority', 'sprint_id', 'labels', 'finish', 'comment'] as const;
type Deed = (typeof DEEDS)[number];

/** A rule in words, the way its owner would tell a colleague. */
const useRuleWords = () => {
  const { t, isRTL } = useAppTranslation('tracker');
  const { project } = useProject();
  const together = new Intl.ListFormat(isRTL ? 'ar' : 'en', { type: 'conjunction' });
  const nameIn = (list: { id: string; name: string }[], id: unknown) => list.find((each) => each.id === id)?.name ?? t('gone');
  return {
    cause: ({ on, to, type }: RuleCause) => {
      const what = type ? t(`rules.what.${type}`) : t('rules.what.any');
      if (on === 'status')
        return to ? t('rules.when.statusTo', { what, to: nameIn(project.statuses, to) }) : t('rules.when.status', { what });
      if (on === 'priority')
        return to
          ? t('rules.when.priorityTo', { what, to: t(`priorities.${PRIORITY_NAMES[Number(to)]}`) })
          : t('rules.when.priority', { what });
      return t(`rules.when.${on}`, { what });
    },
    effects: ({ changes = {}, comment, finish }: RuleEffect) =>
      together.format([
        ...Object.entries(changes).map(([field, value]) => {
          if (field === 'assignee_id')
            return value === 'reporter' || value === 'actor'
              ? t(`rules.then.${value}`)
              : t('rules.then.assignee_id', { to: nameIn(project.people, value) });
          if (field === 'status_id') return t('rules.then.status_id', { to: nameIn(project.statuses, value) });
          if (field === 'priority') return t('rules.then.priority', { to: t(`priorities.${PRIORITY_NAMES[Number(value)]}`) });
          if (field === 'sprint_id') return t(value === 'active' ? 'rules.then.sprint_id' : 'rules.then.backlog');
          return t('rules.then.labels', { to: Array.isArray(value) ? value.join(', ') : '' });
        }),
        ...(finish ? [t('rules.then.finish')] : []),
        ...(comment ? [t('rules.then.comment', { to: comment })] : []),
      ]),
  };
};

const optionsOf = (deed: Deed, project: Project, t: ReturnType<typeof useAppTranslation>['t']) => {
  if (deed === 'assignee_id')
    return [
      { value: 'reporter', label: t('rules.reporter') },
      { value: 'actor', label: t('rules.actor') },
      ...project.people.filter(({ isGone }) => !isGone).map(({ id, name }) => ({ value: id, label: name })),
    ];
  if (deed === 'status_id') return project.statuses.map(({ id, name }) => ({ value: id, label: name }));
  if (deed === 'priority') return PRIORITIES.map((value) => ({ value: String(value), label: t(`priorities.${PRIORITY_NAMES[value]}`) }));
  if (deed === 'sprint_id')
    return [
      { value: 'active', label: t('rules.active') },
      { value: '', label: t('backlog.name') },
    ];
  return null;
};
const effectOf = (deed: Deed, value: string): RuleEffect => {
  if (deed === 'finish') return { finish: true };
  if (deed === 'comment') return { comment: value.trim() };
  if (deed === 'labels')
    return {
      changes: {
        labels: value
          .split(/[,،]/)
          .map((label) => label.trim())
          .filter(Boolean),
      },
    };
  return { changes: { [deed]: deed === 'priority' ? Number(value) : value || null } };
};

const RuleForm: FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const { mutate: add } = useAddRule(slug, project.id);
  const words = useRuleWords();
  const [on, setOn] = useState<RuleCause['on']>('status');
  const [to, setTo] = useState('');
  const [type, setType] = useState('');
  const [deed, setDeed] = useState<Deed>('assignee_id');
  const [value, setValue] = useState('reporter');
  const options = optionsOf(deed, project, t);
  const cause: RuleCause = { on, ...(to && { to: on === 'priority' ? Number(to) : to }), ...(type && { type: type as IssueType }) };
  const effect = effectOf(deed, value);
  const isWhole = deed === 'finish' || !!options || !!value.trim();
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isWhole) return;
    add({ name: `${words.cause(cause)} ${words.effects(effect)}`.slice(0, 80), cause, effect });
    onClose();
  };
  const handleCause = (next: string) => {
    setOn(next as RuleCause['on']);
    setTo('');
  };
  const handleDeed = (next: string) => {
    setDeed(next as Deed);
    setValue(optionsOf(next as Deed, project, t)?.[0]?.value ?? '');
  };
  return (
    <form className="new-issue" onSubmit={handleSubmit}>
      <fieldset className="two">
        <legend>{t('rules.if')}</legend>
        <Pick
          aria-label={t('rules.if')}
          value={on}
          options={CAUSES.map((each) => ({ value: each, label: t(`rules.causes.${each}`) }))}
          onPick={handleCause}
        />
        <Conditional.If condition={on === 'status' || on === 'priority'}>
          <Pick
            aria-label={t('rules.to')}
            value={to}
            options={[
              { value: '', label: t('rules.anything') },
              ...(optionsOf(on === 'status' ? 'status_id' : 'priority', project, t) ?? []),
            ]}
            onPick={setTo}
          />
        </Conditional.If>
        <Pick
          aria-label={t('fields.type')}
          value={type}
          options={[{ value: '', label: t('rules.anyType') }, ...ISSUE_TYPES.map((each) => ({ value: each, label: t(`types.${each}`) }))]}
          onPick={setType}
        />
      </fieldset>
      <fieldset className="two">
        <legend>{t('rules.do')}</legend>
        <Pick
          aria-label={t('rules.do')}
          value={deed}
          options={DEEDS.map((each) => ({ value: each, label: t(`rules.deeds.${each}`) }))}
          onPick={handleDeed}
        />
        <Given value={options}>
          {(options) => <Pick aria-label={t('rules.with')} value={value} options={options} onPick={setValue} />}
        </Given>
        <Conditional.If condition={deed === 'labels' || deed === 'comment'}>
          <input
            required
            dir="auto"
            className="input"
            maxLength={deed === 'labels' ? 100 : 500}
            aria-label={t('rules.with')}
            placeholder={t(`rules.hints.${deed}`)}
            value={value}
            onChange={({ target }) => setValue(target.value)}
          />
        </Conditional.If>
      </fieldset>
      <p className="rule-says" aria-live="polite">
        {words.cause(cause)} <strong>{words.effects(effect)}</strong>
      </p>
      <div className="form-do">
        <button type="button" className="btn is-quiet" onClick={onClose}>
          {t('cancel')}
        </button>
        <button type="submit" className="btn" disabled={!isWhole}>
          {t('rules.add')}
        </button>
      </div>
    </form>
  );
};

const RuleRow: FC<{ rule: Rule }> = ({ rule }) => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const { ago } = useFormats();
  const now = useNow();
  const words = useRuleWords();
  const { mutate: turn } = useSwitchRule(slug);
  const { mutate: remove } = useRemoveRule(slug);
  const isMine = isAdmin(project.me);
  return (
    <li>
      <Switch checked={rule.isOn} disabled={!isMine} aria-label={rule.name} onCheckedChange={(isOn) => turn({ id: rule.id, isOn })} />
      <div>
        <h2 dir="auto">{words.cause(rule.cause)}</h2>
        <p>{words.effects(rule.effect)}</p>
        <small>{rule.ranAt ? t('rules.ran', { count: rule.runs, when: ago(rule.ranAt, now.getTime()) }) : t('rules.never')}</small>
      </div>
      <Conditional.If condition={isMine}>
        <button type="button" className="icon-btn" aria-label={t('rules.remove', { name: rule.name })} onClick={() => remove(rule.id)}>
          <Trash2 aria-hidden />
        </button>
      </Conditional.If>
    </li>
  );
};

/** Things that happen by themselves. The database does them, so they happen whoever is looking, or nobody. */
export const Rules: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { project } = useProject();
  const [isNew, setIsNew] = useState(false);
  return (
    <div className="rules">
      <div className="view-bar">
        <p className="hint">{t('rules.text')}</p>
        <span className="grow" />
        <Conditional.If condition={isAdmin(project.me)}>
          <button type="button" className="btn is-small" onClick={() => setIsNew(true)}>
            <Plus aria-hidden />
            {t('rules.add')}
          </button>
        </Conditional.If>
      </div>
      <ul>
        {project.rules.map((rule) => (
          <RuleRow key={rule.id} rule={rule} />
        ))}
        <Conditional.If condition={!project.rules.length}>
          <li className="nothing">{t('rules.none')}</li>
        </Conditional.If>
      </ul>
      <Dialog open={isNew} onOpenChange={setIsNew}>
        <Dialog.Content size="md" title={t('rules.add')}>
          <RuleForm onClose={() => setIsNew(false)} />
        </Dialog.Content>
      </Dialog>
    </div>
  );
};
