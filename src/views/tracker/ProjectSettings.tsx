import { type FC, type FormEvent, useState, type FocusEvent } from 'react';
import { useNavigate } from 'react-router';

import { Dialog } from '@components/ui';
import { ConfirmDialog } from '@components/shared';
import { Conditional } from '@components/utils';

import type { Category, Person, Role, Status } from '@app-types';

import { useAppTranslation, useToast } from '@hooks/shared';

import { ROLES } from '@constants';
import { isAdmin } from '@utils';

import {
  useAddPerson,
  useAddStatus,
  useChangePerson,
  useChangeProject,
  useChangeStatus,
  useInvite,
  useRemoveProject,
  useRemoveStatus,
} from '@hooks/mutations';

import { ArrowDown, ArrowUp, Link2, Trash2, UserMinus } from 'lucide-react';

import { Face } from './marks';
import { Pick } from './Pick';
import { useProject } from './ProjectContext';
import { Given } from './Given';

const CATEGORIES: Category[] = ['todo', 'doing', 'done'];

const About: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const { mutate: save } = useChangeProject(slug, project.id);
  const [name, setName] = useState(project.name);
  const [about, setAbout] = useState(project.about);
  const isLocked = !isAdmin(project.me);
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) save({ name: name.trim(), about: about.trim() });
  };
  return (
    <form onSubmit={handleSubmit}>
      <label className="field">
        <span>{t('settings.projectName')}</span>
        <input
          required
          dir="auto"
          className="input"
          readOnly={isLocked}
          maxLength={60}
          value={name}
          onChange={({ target }) => setName(target.value)}
        />
      </label>
      <label className="field">
        <span>{t('settings.about')}</span>
        <textarea
          dir="auto"
          className="input"
          rows={2}
          readOnly={isLocked}
          maxLength={500}
          value={about}
          onChange={({ target }) => setAbout(target.value)}
        />
      </label>
      <Conditional.If condition={name !== project.name || about !== project.about}>
        <button type="submit" className="btn is-small">
          {t('save')}
        </button>
      </Conditional.If>
    </form>
  );
};

const People: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { mutate: change } = useChangePerson(slug);
  const { mutate: add } = useAddPerson(slug, project.id);
  const { mutateAsync: invite, isPending } = useInvite(slug, project.id);
  const [role, setRole] = useState<Role>('member');
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const isMine = isAdmin(project.me);
  const roles = ROLES.map((value) => ({ value, label: t(`roles.${value}`) }));
  const handleInvite = async (to: Role, person?: Person) => {
    // What went wrong is said by the mutation.
    const code = await invite({ role: to, memberId: person?.id }).catch(() => '');
    if (!code) return;
    const url = `${window.location.origin}/join/${code}`;
    setLink(url);
    await navigator.clipboard.writeText(url).then(
      () => toast({ title: t(person ? 'settings.linkFor' : 'settings.linkCopied', { name: person?.name }) }),
      () => undefined,
    );
  };
  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    add(name.trim());
    setName('');
  };
  return (
    <>
      <ul className="people">
        {project.people
          .filter(({ isGone }) => !isGone)
          .map((person) => {
            const isMe = person.id === project.me.id;
            return (
              <li key={person.id}>
                <Face person={person} isSilent />
                <p>
                  <strong dir="auto">{person.name}</strong>
                  <Conditional.If condition={isMe}>
                    <small>{t('settings.you')}</small>
                  </Conditional.If>
                  <Conditional.If condition={!person.userId}>
                    <small>{t('settings.noAccount')}</small>
                  </Conditional.If>
                </p>
                <Conditional.If condition={!person.userId && isMine}>
                  <button
                    type="button"
                    className="btn is-quiet is-small"
                    disabled={isPending}
                    onClick={() => void handleInvite(person.role, person)}
                  >
                    <Link2 aria-hidden />
                    {t('settings.give')}
                  </button>
                </Conditional.If>
                <Conditional>
                  <Conditional.If condition={!!(person.role === 'owner' || !isMine || isMe)}>
                    <span className="hint">{t(`roles.${person.role}`)}</span>
                  </Conditional.If>
                  <Conditional.Else>
                    <Pick
                      aria-label={t('settings.roleOf', { name: person.name })}
                      value={person.role}
                      options={roles}
                      onPick={(next) => change({ id: person.id, role: next as Role })}
                    />
                  </Conditional.Else>
                </Conditional>
                <Conditional.If condition={person.role !== 'owner' && (isMine || isMe)}>
                  <button
                    type="button"
                    className="icon-btn is-small"
                    aria-label={t(isMe ? 'settings.leave' : 'settings.removePerson', { name: person.name })}
                    title={t(isMe ? 'settings.leave' : 'settings.removePerson', { name: person.name })}
                    onClick={() => change({ id: person.id, isGone: true }, { onSuccess: () => isMe && void navigate('/') })}
                  >
                    <UserMinus aria-hidden />
                  </button>
                </Conditional.If>
              </li>
            );
          })}
      </ul>
      <Conditional.If condition={isMine}>
        <>
          <div className="invite">
            <Pick aria-label={t('settings.inviteAs')} value={role} options={roles} onPick={(next) => setRole(next as Role)} />
            <button type="button" className="btn is-small" disabled={isPending} onClick={() => void handleInvite(role)}>
              <Link2 aria-hidden />
              {t('settings.invite')}
            </button>
            <Given value={link}>
              {(link) => (
                <input
                  readOnly
                  dir="ltr"
                  className="input"
                  aria-label={t('settings.link')}
                  value={link}
                  onFocus={({ target }) => target.select()}
                />
              )}
            </Given>
          </div>
          <form className="invite" onSubmit={handleAdd}>
            <input
              dir="auto"
              className="input"
              maxLength={60}
              aria-label={t('settings.addName')}
              placeholder={t('settings.addName')}
              value={name}
              onChange={({ target }) => setName(target.value)}
            />
            <button type="submit" className="btn is-quiet is-small">
              {t('settings.addPerson')}
            </button>
          </form>
        </>
      </Conditional.If>
    </>
  );
};

const Steps: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const { statuses } = project;
  const { mutate: change } = useChangeStatus(slug);
  const { mutate: add } = useAddStatus(slug, project.id);
  const { mutate: remove } = useRemoveStatus(slug);
  const [leaving, setLeaving] = useState<Status | null>(null);
  const [to, setTo] = useState('');
  const [name, setName] = useState('');
  const isLocked = !isAdmin(project.me);
  const shift = (index: number, way: 1 | -1) => {
    const [one, two] = [statuses[index], statuses[index + way]];
    if (!one || !two) return;
    change({ id: one.id, position: two.position });
    change({ id: two.id, position: one.position });
  };
  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    // Before the last one, which is where work ends.
    const [before, last] = statuses.slice(-2);
    add({ name: name.trim(), category: 'doing', position: ((before?.position ?? 0) + (last?.position ?? 1000)) / 2 });
    setName('');
  };
  const handleRemove = () => {
    if (leaving) remove({ id: leaving.id, to });
    setLeaving(null);
  };
  return (
    <>
      <ol className="step-list">
        {statuses.map((status, index) => {
          const handleRename = ({ target }: FocusEvent<HTMLInputElement>) => {
            if (target.value.trim() && target.value.trim() !== status.name) change({ id: status.id, name: target.value.trim() });
          };
          const handleWip = ({ target }: FocusEvent<HTMLInputElement>) => {
            const typed = Math.min(99, Math.max(1, Math.round(Number(target.value))));
            const wip = target.value ? typed : null;
            if (wip !== status.wip) change({ id: status.id, wip });
          };
          const handleLeave = () => {
            setLeaving(status);
            setTo(statuses.find(({ id }) => id !== status.id)?.id ?? '');
          };
          return (
            <li key={status.id}>
              <input
                dir="auto"
                className="input"
                readOnly={isLocked}
                maxLength={30}
                aria-label={t('settings.stepName')}
                defaultValue={status.name}
                onBlur={handleRename}
              />
              <Pick
                aria-label={t('settings.category', { name: status.name })}
                disabled={isLocked}
                value={status.category}
                options={CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
                onPick={(category) => change({ id: status.id, category: category as Category })}
              />
              <label className="wip">
                <span>{t('settings.wip')}</span>
                <input
                  type="number"
                  className="input"
                  min={1}
                  max={99}
                  readOnly={isLocked}
                  defaultValue={status.wip ?? ''}
                  placeholder="∞"
                  onBlur={handleWip}
                />
              </label>
              <Conditional.If condition={!isLocked}>
                <span className="step-do">
                  <button
                    type="button"
                    className="icon-btn is-small"
                    disabled={!index}
                    aria-label={t('settings.up', { name: status.name })}
                    onClick={() => shift(index, -1)}
                  >
                    <ArrowUp aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="icon-btn is-small"
                    disabled={index === statuses.length - 1}
                    aria-label={t('settings.down', { name: status.name })}
                    onClick={() => shift(index, 1)}
                  >
                    <ArrowDown aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="icon-btn is-small"
                    disabled={statuses.length <= 2}
                    aria-label={t('settings.removeStep', { name: status.name })}
                    onClick={handleLeave}
                  >
                    <Trash2 aria-hidden />
                  </button>
                </span>
              </Conditional.If>
            </li>
          );
        })}
      </ol>
      <Conditional.If condition={!isLocked && statuses.length < 12}>
        <form className="invite" onSubmit={handleAdd}>
          <input
            dir="auto"
            className="input"
            maxLength={30}
            aria-label={t('settings.stepNew')}
            placeholder={t('settings.stepNew')}
            value={name}
            onChange={({ target }) => setName(target.value)}
          />
          <button type="submit" className="btn is-quiet is-small">
            {t('add')}
          </button>
        </form>
      </Conditional.If>
      <Dialog open={!!leaving} onOpenChange={() => setLeaving(null)}>
        <Dialog.Content size="sm" title={t('settings.removeStep', { name: leaving?.name })} description={t('settings.stepText')}>
          <label className="field">
            <span>{t('settings.stepTo')}</span>
            <Pick
              value={to}
              options={statuses.filter(({ id }) => id !== leaving?.id).map(({ id, name: label }) => ({ value: id, label }))}
              onPick={setTo}
            />
          </label>
          <div className="form-do">
            <button type="button" className="btn is-quiet" onClick={() => setLeaving(null)}>
              {t('cancel')}
            </button>
            <button type="button" className="btn" onClick={handleRemove}>
              {t('remove')}
            </button>
          </div>
        </Dialog.Content>
      </Dialog>
    </>
  );
};

/** What the project is, who is in it, and the steps work goes through. */
export const ProjectSettings: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project } = useProject();
  const navigate = useNavigate();
  const { mutate: remove } = useRemoveProject(slug, project.id);
  const [isRemoving, setIsRemoving] = useState(false);
  return (
    <div className="project-settings">
      <section>
        <h2>{t('settings.project')}</h2>
        <About />
      </section>
      <section>
        <h2>{t('settings.people')}</h2>
        <p className="hint">{t('settings.peopleText')}</p>
        <People />
      </section>
      <section>
        <h2>{t('settings.steps')}</h2>
        <p className="hint">{t('settings.stepsText')}</p>
        <Steps />
      </section>
      <Conditional.If condition={project.me.role === 'owner'}>
        <section>
          <h2>{t('settings.end')}</h2>
          <p className="hint">{t('settings.endText')}</p>
          <button type="button" className="btn is-danger is-small" onClick={() => setIsRemoving(true)}>
            {t('settings.remove')}
          </button>
          <ConfirmDialog
            open={isRemoving}
            onOpenChange={setIsRemoving}
            tone="danger"
            title={t('settings.removing', { name: project.name })}
            description={t('settings.endText')}
            confirmLabel={t('settings.remove')}
            onConfirm={() => remove(undefined, { onSuccess: () => void navigate('/') })}
          />
        </section>
      </Conditional.If>
    </div>
  );
};
