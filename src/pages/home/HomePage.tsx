import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { Dialog, Spinner } from '@components/ui';
import { Conditional } from '@components/utils';
import { AccountMenu, Brand, MadeBy, useFormats } from '@views/shell';
import { Face, Notices, PriorityMark, TypeMark } from '@views/tracker';

import { useAppTranslation } from '@hooks/shared';

import { cn, dayFromNow, keyFrom, slugOf } from '@utils';

import { useHomeQuery } from '@hooks/queries';
import { useAddProject } from '@hooks/mutations';

import { ArrowRight, Plus } from 'lucide-react';
import { Given } from '@views/tracker';

const ProjectForm = ({ onClose }: { onClose: () => void }) => {
  const { t } = useAppTranslation('tracker');
  const navigate = useNavigate();
  const { mutate: add, isPending } = useAddProject();
  const [name, setName] = useState('');
  const [key, setKey] = useState<string | null>(null);
  const shownKey = key ?? keyFrom(name);
  const isKey = /^[A-Z][A-Z0-9]{1,5}$/.test(shownKey);
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !isKey || isPending) return;
    add(
      { name: name.trim(), key: shownKey, steps: t('home.steps').split('|') },
      { onSuccess: (slug) => void navigate(`/p/${slug}/board`) },
    );
  };
  return (
    <form className="new-issue" onSubmit={handleSubmit}>
      <label className="field">
        <span>{t('settings.projectName')}</span>
        <input
          autoFocus
          required
          dir="auto"
          className="input"
          maxLength={60}
          value={name}
          onChange={({ target }) => setName(target.value)}
        />
      </label>
      <label className="field">
        <span>{t('home.key')}</span>
        <input
          required
          dir="ltr"
          className="input"
          maxLength={6}
          value={shownKey}
          aria-invalid={!!shownKey && !isKey}
          onChange={({ target }) => setKey(target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        />
        <small>{t('home.keyHint', { key: isKey ? shownKey : 'APP' })}</small>
      </label>
      <div className="form-do">
        <button type="button" className="btn is-quiet" onClick={onClose}>
          {t('cancel')}
        </button>
        <button type="submit" className="btn" disabled={!name.trim() || !isKey} aria-busy={isPending}>
          {t('home.create')}
        </button>
      </div>
    </form>
  );
};

/** Everything somebody is part of, and what waits for them there. */
export default function HomePage() {
  const { t } = useAppTranslation('tracker');
  const { date } = useFormats();
  const { data: home, isPending, isError, refetch } = useHomeQuery();
  const [isNew, setIsNew] = useState(false);
  const today = dayFromNow();
  const slugs = new Map(home?.projects.map((project) => [project.key, slugOf(project)]));
  const late = home?.work.filter(({ due }) => due && due < today) ?? [];
  const rest = home?.work.filter((issue) => !late.includes(issue)) ?? [];
  return (
    <div className="home">
      <header className="bar">
        <Link to="/" className="side-brand">
          <Brand />
        </Link>
        <span className="grow" />
        <Notices />
        <AccountMenu />
      </header>
      <main id="main" tabIndex={-1}>
        <h1>{t('home.title')}</h1>
        <Conditional.If condition={isPending}>
          <Spinner size="lg" />
        </Conditional.If>
        <Conditional.If condition={isError}>
          <p className="nothing">
            {t('offline')}{' '}
            <button type="button" className="link" onClick={() => void refetch()}>
              {t('retry')}
            </button>
          </p>
        </Conditional.If>
        <Given value={home}>
          {(home) => (
            <>
              <section aria-labelledby="projects">
                <h2 id="projects">{t('home.projects')}</h2>
                <ul className="projects">
                  {home.projects.map((project) => {
                    const total = project.open + project.done;
                    return (
                      <li key={project.id}>
                        <Link to={`/p/${slugOf(project)}/board`}>
                          <span className="project-key" aria-hidden>
                            {project.key}
                          </span>
                          <strong dir="auto">{project.name}</strong>
                          <span className="progress" role="img" aria-label={t('epicDone', { done: project.done, total })}>
                            <span style={{ inlineSize: `${total ? (project.done / total) * 100 : 0}%` }} />
                          </span>
                          <span className="project-foot">
                            {t('home.open', { count: project.open })}
                            <span className="faces is-stack">
                              {project.people.slice(0, 4).map((person) => (
                                <Face key={person.name} person={person} />
                              ))}
                            </span>
                            <ArrowRight aria-hidden className="rtl:-scale-x-100" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                  <li>
                    <button type="button" onClick={() => setIsNew(true)}>
                      <Plus aria-hidden />
                      {t('home.new')}
                    </button>
                  </li>
                </ul>
              </section>
              <section aria-labelledby="work">
                <h2 id="work">{t('home.work')}</h2>
                {[late, rest].map((issues, index) =>
                  issues.length ? (
                    <div key={index ? 'rest' : 'late'}>
                      <Conditional.If condition={late.length > 0}>
                        <h3 className={cn(!index && 'is-late')}>{t(index ? 'home.next' : 'home.late')}</h3>
                      </Conditional.If>
                      <ul className="work">
                        {issues.map((issue) => (
                          <li key={issue.id}>
                            <TypeMark type={issue.type} />
                            <span className="key">
                              {issue.key}-{issue.number}
                            </span>
                            <Link to={`/p/${slugs.get(issue.key)}/board?issue=${issue.number}`} dir="auto">
                              {issue.title}
                            </Link>
                            <PriorityMark priority={issue.priority} />
                            <span className={cn('status', `is-${issue.category}`)} dir="auto">
                              {issue.status}
                            </span>
                            <span className={cn('fact', !index && 'is-late')}>{issue.due && date(`${issue.due}T12:00:00`, 'short')}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null,
                )}
                <Conditional.If condition={!home.work.length}>
                  <p className="nothing">{t('home.free')}</p>
                </Conditional.If>
              </section>
            </>
          )}
        </Given>
      </main>
      <MadeBy className="py-8" />
      <Dialog open={isNew} onOpenChange={setIsNew}>
        <Dialog.Content size="sm" title={t('home.new')}>
          <ProjectForm onClose={() => setIsNew(false)} />
        </Dialog.Content>
      </Dialog>
    </div>
  );
}
