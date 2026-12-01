import React from 'react';
import { NAME_COLOR_BY_ID } from '../data/nameColors';

interface StyledPlayerNameProps {
  name: string;
  colorId?: string;
  effectId?: string;
  className?: string;
}

export default function StyledPlayerName({
  name,
  colorId,
  effectId,
  className = '',
}: StyledPlayerNameProps) {
  const def = colorId ? NAME_COLOR_BY_ID[colorId] : undefined;
  const hasGoldShimmer = effectId === 'ne_bp_prem_3';
  const hasCosmicAura = effectId === 'ne_bp_prem_37';
  const hasLeagueMaster = effectId === 'ne_league_master';
  const effectClass = hasGoldShimmer
    ? 'ne-bp-prem-3'
    : hasCosmicAura
      ? 'ne-bp-prem-37'
      : hasLeagueMaster
        ? 'ne-league-master'
        : '';

  const textNode =
    !def || def.id === 'name_default' ? (
      <span
        className={`truncate ${
          hasGoldShimmer
            ? 'text-amber-200'
            : hasCosmicAura
              ? 'text-cyan-100'
              : hasLeagueMaster
                ? 'text-purple-100'
                : ''
        }`.trim()}
      >
        {name}
      </span>
    ) : (
      <span className={`${def.fastAnimation ? 'nc-fast' : 'nc-animated'} ${def.id} truncate`}>
        {name}
      </span>
    );

  if (!effectClass) {
    return (
      <span className={`inline-block min-w-0 ${className}`.trim()}>
        {textNode}
      </span>
    );
  }

  return (
    <span className={`${effectClass} min-w-0 max-w-full ${className}`.trim()}>
      <span
        className={`ne-spark-icon text-[0.82em] ${
          hasGoldShimmer
            ? 'text-amber-300'
            : hasCosmicAura
              ? 'text-cyan-300'
              : 'text-purple-300'
        }`}
        aria-hidden="true"
      >
        {hasGoldShimmer ? '✦' : hasCosmicAura ? '⚡' : '♛'}
      </span>
      {textNode}
    </span>
  );
}
