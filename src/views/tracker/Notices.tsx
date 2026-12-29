import { type FC, useState } from 'react';
import { Link } from 'react-router';

import { Popover } from '@components/ui';
import { Conditional } from '@components/utils';
import { useFormats } from '@views/shell';

import { useAppTranslation, useNow } from '@hooks/shared';

import { cn, slugOf } from '@utils';

import { useNoticesQuery } from '@hooks/queries';
import { useReadNotices } from '@hooks/mutations';

import { Bell } from 'lucide-react';

import { Face } from './marks';

/** What others did that somebody should know of: given to them, said to them, or done to what they follow. */
export const Notices: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { ago } = useFormats();
  const now = useNow();
  const { data: notices = [] } = useNoticesQuery();
  const { mutate: read } = useReadNotices();
  const [isOpen, setIsOpen] = useState(false);
  const fresh = notices.filter(({ isRead }) => !isRead);
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger className="icon-btn" aria-label={t('notices.open', { count: fresh.length })}>
        <Bell aria-hidden />
        <Conditional.If condition={fresh.length > 0}>
          <span className="badge" aria-hidden>
            {fresh.length}
          </span>
        </Conditional.If>
      </Popover.Trigger>
      <Popover.Content align="end" sideOffset={10} collisionPadding={12} className="notices">
        <header>
          <h2>{t('notices.name')}</h2>
          <Conditional.If condition={fresh.length > 0}>
            <button type="button" className="link" onClick={() => read(fresh.map(({ id }) => id))}>
              {t('notices.read')}
            </button>
          </Conditional.If>
        </header>
        <ul>
          {notices.map((notice) => {
            const handleOpen = () => {
              setIsOpen(false);
              if (!notice.isRead) read([notice.id]);
            };
            return (
              <li key={notice.id}>
                <Link
                  to={`/p/${slugOf({ id: notice.projectId, key: notice.projectKey })}/board?issue=${notice.number}`}
                  className={cn(!notice.isRead && 'is-fresh')}
                  onClick={handleOpen}
                >
                  <Face person={notice.from} isSilent />
                  <span>
                    <span>
                      {t(`notices.${notice.kind}`, {
                        name: notice.from?.name ?? t('somebody'),
                        key: `${notice.projectKey}-${notice.number}`,
                      })}
                    </span>
                    <span dir="auto">
                      {notice.kind === 'status' ? `${notice.title}: ${notice.text}` : notice.text.replaceAll(/@\[([^\]]+)\]/g, '@$1')}
                    </span>
                    <time dateTime={notice.at}>{ago(notice.at, now.getTime())}</time>
                  </span>
                </Link>
              </li>
            );
          })}
          <Conditional.If condition={!notices.length}>
            <li className="nothing">{t('notices.none')}</li>
          </Conditional.If>
        </ul>
      </Popover.Content>
    </Popover>
  );
};
