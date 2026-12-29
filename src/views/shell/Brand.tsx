import type { FC } from 'react';

import { useAppTranslation } from '@hooks/shared';

export const Brand: FC = () => {
  const { t } = useAppTranslation('tracker');
  return (
    <span className="brand">
      <span aria-hidden>
        <i />
        <i />
        <i />
      </span>
      {t('brand')}
    </span>
  );
};
