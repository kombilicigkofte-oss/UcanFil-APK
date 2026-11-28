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
  const effectClass =
    effectId === 'ne_bp_prem_3'
      ? 'ne-bp-prem-3'
      : effectId === 'ne_bp_prem_37'
        ? 'ne-bp-prem-37'
        : '';

  if (!def || def.id === 'name_default') {
    return (
      <span className={`${effectClass} ${className}`.trim()}>
        {name}
      </span>
    );
  }

  const animClass = def.fastAnimation ? 'nc-fast' : 'nc-animated';
  return (
    <span className={`${animClass} ${def.id} ${effectClass} ${className}`.trim()}>
      {name}
    </span>
  );
}
