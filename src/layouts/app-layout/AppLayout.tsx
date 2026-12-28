import { Outlet } from 'react-router';

import { Toaster } from '@components/shared';

import { useAppTranslation } from '@hooks/shared';

/** The app's frame. The board brings its own bars, which are about it. */
export default function AppLayout() {
  const { t } = useAppTranslation('boards');

  return (
    <>
      <Toaster />
      <a
        href="#main"
        className="bg-brand focus-ring sr-only z-50 px-4 py-3 text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t('skip')}
      </a>
      <Outlet />
    </>
  );
}
