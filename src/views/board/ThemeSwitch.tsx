import type { FC } from 'react';

import * as SwitchPrimitive from '@radix-ui/react-switch';

import { THEME_TYPES, useTheme } from '@contexts';
import { useAppTranslation } from '@hooks/shared';

import { DayIcon, NightIcon } from '@assets/icons';
import { cn } from '@utils';

export const ThemeSwitch: FC<{ className?: string }> = ({ className }) => {
  const { t } = useAppTranslation('boards');
  const { theme, setTheme } = useTheme();

  return (
    <div className={cn('bg-canvas text-fg-muted rounded-sheet flex h-12 items-center justify-center gap-6', className)}>
      <DayIcon />
      <SwitchPrimitive.Root
        aria-label={t('dark')}
        checked={theme === THEME_TYPES.DARK}
        onCheckedChange={(isDark) => setTheme(isDark ? THEME_TYPES.DARK : THEME_TYPES.LIGHT)}
        className="bg-brand hover:bg-brand-light focus-ring relative h-5 w-10 cursor-pointer rounded-full p-0.75 transition-colors after:absolute after:-inset-3.5"
      >
        <SwitchPrimitive.Thumb className="block size-3.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5" />
      </SwitchPrimitive.Root>
      <NightIcon />
    </div>
  );
};
