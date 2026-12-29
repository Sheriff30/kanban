'use client';

import type { FC } from 'react';

type Wire = { id: string; d: string; isWrong: boolean };

/** Lines between things that are drawn as boxes. */
export const Wires: FC<{ wires: Wire[]; width: number; height: number }> = ({ wires, width, height }) => (
  <svg aria-hidden width={width} height={height}>
    {wires.map(({ id, d, isWrong }) => (
      <path key={id} d={d} className={isWrong ? 'is-wrong' : undefined} />
    ))}
  </svg>
);
