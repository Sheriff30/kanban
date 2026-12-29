import { Link, useNavigate, useParams } from 'react-router';

import { Spinner } from '@components/ui';
import { Conditional } from '@components/utils';
import { Brand } from '@views/shell';

import { useAppTranslation, useAuth } from '@hooks/shared';

import { useInviteQuery } from '@hooks/queries';
import { useJoin } from '@hooks/mutations';
import { Given } from '@views/tracker';

/** Where an invitation leads. Nobody is in until they say so. */
export default function JoinPage() {
  const { t } = useAppTranslation('tracker');
  const { code = '' } = useParams();
  const { isAuthed } = useAuth();
  const navigate = useNavigate();
  const { data: invite, isPending } = useInviteQuery(code);
  const { mutate: join, isPending: isJoining } = useJoin();
  const handleJoin = () => join(code, { onSuccess: (slug) => void navigate(slug ? `/p/${slug}/board` : '/') });
  return (
    <main id="main" className="alone">
      <Link to="/" className="side-brand">
        <Brand />
      </Link>
      <Conditional.If condition={isPending}>
        <Spinner size="lg" />
      </Conditional.If>
      <Conditional.If condition={!isPending && !invite}>
        <>
          <h1>{t('join.over')}</h1>
          <p>{t('join.overText')}</p>
        </>
      </Conditional.If>
      <Given value={invite}>
        {(invite) => (
          <>
            <h1>{t('join.title', { name: invite.name })}</h1>
            <p>
              {t(invite.as ? 'join.as' : 'join.role', { name: invite.as, role: t(`roles.${invite.role}`) })}{' '}
              {t('join.people', { count: invite.people })}
            </p>
            <button type="button" className="btn" aria-busy={isJoining} onClick={handleJoin}>
              {t('join.go')}
            </button>
            <Conditional.If condition={!isAuthed}>
              <Link to={`/auth/login?next=${encodeURIComponent(`/join/${code}`)}`} className="link">
                {t('join.signIn')}
              </Link>
            </Conditional.If>
          </>
        )}
      </Given>
    </main>
  );
}
