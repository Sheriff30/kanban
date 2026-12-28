import type { FC } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';

import { useAppTranslation } from '@hooks/shared';

import { PillButton } from './PillButton';

type DeletePanelProps = { what: 'board' | 'task'; name: string; isDeleting: boolean; onConfirm: () => void; onCancel: () => void };

export const DeletePanel: FC<DeletePanelProps> = ({ what, name, isDeleting, onConfirm, onCancel }) => {
  const { t } = useAppTranslation('boards');

  return (
    <div className="flex flex-col gap-6">
      <DialogPrimitive.Title className="type-l text-danger">{t(`delete.${what}`)}</DialogPrimitive.Title>
      <DialogPrimitive.Description className="type-body text-fg-muted break-words">
        {t(`delete.${what}Text`, { name })}
      </DialogPrimitive.Description>
      <div className="tablet:flex-row flex flex-col gap-4">
        <PillButton look="danger" disabled={isDeleting} onClick={onConfirm} className="tablet:flex-1">
          {t('delete.confirm')}
        </PillButton>
        <PillButton look="soft" autoFocus onClick={onCancel} className="tablet:flex-1">
          {t('delete.cancel')}
        </PillButton>
      </div>
    </div>
  );
};
