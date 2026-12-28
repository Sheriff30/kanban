import type { FC } from 'react';
import { useLocation } from 'react-router';

import { useQueryClient } from '@tanstack/react-query';

import { DropdownMenu } from '@components/ui';
import { Conditional } from '@components/utils';

import { KitLink, useSetLanguage } from '@contexts';
import { useAppTranslation, useAuth, useToast } from '@hooks/shared';

import { resetDemoBoards } from '@api/handlers/demoBoards';
import { LANGUAGES } from '@constants';
import { FULL_ROUTES_PATH } from '@routes';

import { Languages, LogIn, LogOut, RotateCcw, UserPlus, UserRound } from 'lucide-react';

const ITEM = 'h-10 gap-3 px-3 font-medium';

/** Whose boards these are: a way in for a visitor, the person's own menu once signed in. */
export const AccountMenu: FC = () => {
  const { t, isRTL } = useAppTranslation('boards');
  const { currentUser, isAuthed, signOut } = useAuth();
  const { pathname } = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const setLanguage = useSetLanguage();

  const name = currentUser?.name.trim() || currentUser?.email || '';
  const [initial] = name;
  /** Back to the page they were on, once they are in. */
  const next = `?next=${encodeURIComponent(pathname)}`;
  const other = isRTL ? LANGUAGES.EN : LANGUAGES.AR;

  const handleReset = () => {
    resetDemoBoards();
    void queryClient.invalidateQueries({ queryKey: ['boards'] });
    toast({ title: t('account.resetDone'), tone: 'success' });
  };

  return (
    <DropdownMenu modal={false}>
      <DropdownMenu.Trigger
        aria-label={isAuthed ? t('account.open', { name }) : t('account.guest')}
        className="tablet:size-10 size-8 shrink-0 cursor-pointer rounded-full"
      >
        <Conditional>
          <Conditional.If condition={isAuthed}>
            <span className="bg-brand type-m flex size-full items-center justify-center rounded-full text-white uppercase">{initial}</span>
          </Conditional.If>
          <Conditional.Else>
            <span className="border-fg-muted text-fg-muted hover:border-brand hover:text-brand flex size-full items-center justify-center rounded-full border border-dashed transition-colors">
              <UserRound aria-hidden className="size-5" />
            </span>
          </Conditional.Else>
        </Conditional>
      </DropdownMenu.Trigger>

      <DropdownMenu.Content align="end" sideOffset={14} collisionPadding={16} className="bg-menu shadow-popup rounded-panel w-68 p-2">
        <DropdownMenu.Label className="px-3 py-2">
          <bdi className="type-m text-fg block truncate">{isAuthed ? name : t('account.demo')}</bdi>
          <bdi className="type-body text-fg-muted block truncate">{isAuthed ? currentUser?.email : t('account.demoHint')}</bdi>
        </DropdownMenu.Label>
        <DropdownMenu.Separator />
        <Conditional.If condition={!isAuthed}>
          <DropdownMenu.Item asChild className={ITEM}>
            <KitLink href={`${FULL_ROUTES_PATH.AUTH.SIGN_UP}${next}`}>
              <UserPlus aria-hidden />
              {t('account.signUp')}
            </KitLink>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={ITEM}>
            <KitLink href={`${FULL_ROUTES_PATH.AUTH.LOGIN}${next}`}>
              <LogIn aria-hidden className="rtl:-scale-x-100" />
              {t('account.signIn')}
            </KitLink>
          </DropdownMenu.Item>
          <DropdownMenu.Separator />
        </Conditional.If>
        <DropdownMenu.Item lang={other} onSelect={() => setLanguage(other)} className={ITEM}>
          <Languages aria-hidden />
          {t('account.language')}
        </DropdownMenu.Item>
        <Conditional>
          <Conditional.If condition={isAuthed}>
            <DropdownMenu.Item onSelect={signOut} className={ITEM}>
              <LogOut aria-hidden className="rtl:-scale-x-100" />
              {t('account.signOut')}
            </DropdownMenu.Item>
          </Conditional.If>
          <Conditional.Else>
            <DropdownMenu.Item onSelect={handleReset} className={ITEM}>
              <RotateCcw aria-hidden />
              {t('account.reset')}
            </DropdownMenu.Item>
          </Conditional.Else>
        </Conditional>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
};
