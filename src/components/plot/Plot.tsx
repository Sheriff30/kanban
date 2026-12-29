'use client';

import type { FC, ReactNode } from 'react';

import { useAppTranslation } from '@hooks/shared';

import { HEIGHT, PAD, WIDTH } from './size';

const stepOf = (most: number) => [1, 2, 5, 10, 20, 50, 100, 200, 500].find((step) => most / step <= 4) ?? 1000;

type PlotProps = {
  most: number;
  days: string[];
  label: string;
  children: (y: (value: number) => number, x: (index: number) => number) => ReactNode;
};

/** Lines across at round numbers, days along the bottom. It reads from the page's own side. */
export const Plot: FC<PlotProps> = ({ most, days, label, children }) => {
  const { isRTL } = useAppTranslation('common');
  const write = new Intl.DateTimeFormat(isRTL ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' });
  const step = stepOf(most);
  const top = Math.max(step, Math.ceil(most / step) * step);
  const y = (value: number) => HEIGHT - (value / top) * (HEIGHT - 10);
  const x = (index: number) => {
    const share = days.length > 1 ? index / (days.length - 1) : 0.5;
    return PAD + (isRTL ? 1 - share : share) * (WIDTH - PAD * 2);
  };
  const named = days.flatMap((day, index) => (index % Math.ceil(days.length / 6) ? [] : [{ day, index }]));
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT + 24}`} role="group" aria-label={label} className="chart">
      {Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step).map((value) => (
        <g key={value}>
          <line x1={PAD} x2={WIDTH - PAD} y1={y(value)} y2={y(value)} />
          <text x={isRTL ? WIDTH - PAD + 6 : PAD - 6} y={y(value) + 4} textAnchor={isRTL ? 'start' : 'end'}>
            {value}
          </text>
        </g>
      ))}
      {children(y, x)}
      {named.map(({ day, index }) => (
        <text key={day} x={x(index)} y={HEIGHT + 18} textAnchor="middle">
          {write.format(new Date(`${day}T12:00:00`))}
        </text>
      ))}
    </svg>
  );
};
