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
  const effectMeta = (() => {
    switch (effectId) {
      case 'ne_bp_prem_3':
        return { cls: 'ne-bp-prem-3', textCls: 'text-amber-200', iconCls: 'text-amber-300', glyph: '✦' };
      case 'ne_bp_prem_37':
        return { cls: 'ne-bp-prem-37', textCls: 'text-cyan-100', iconCls: 'text-cyan-300', glyph: '⚡' };
      case 'ne_league_master':
        return { cls: 'ne-league-master', textCls: 'text-purple-100', iconCls: 'text-purple-300', glyph: '♛' };
      case 'ne_shop_crimson_blaze':
        return { cls: 'ne-shop-crimson-blaze', textCls: 'text-rose-100', iconCls: 'text-orange-400', glyph: '🔥' };
      case 'ne_shop_diamond_frost':
      case 'ne_league_diamond':
        return { cls: 'ne-shop-diamond-frost', textCls: 'text-sky-100', iconCls: 'text-cyan-300', glyph: '❄' };
      case 'ne_shop_prism_king':
        return { cls: 'ne-shop-prism-king', textCls: 'text-pink-100', iconCls: 'text-amber-300', glyph: '✧' };
      case 'ne_league_legend':
        return { cls: 'ne-league-legend', textCls: 'text-amber-100', iconCls: 'text-rose-400', glyph: '♛' };
      case 'ne_trophy_champ':
        return { cls: 'ne-trophy-champ', textCls: 'text-amber-100', iconCls: 'text-amber-300', glyph: '🏆' };
      default:
        return null;
    }
  })();

  const textNode =
    !def || def.id === 'name_default' ? (
      <span className={`truncate ${effectMeta ? effectMeta.textCls : ''}`.trim()}>
        {name}
      </span>
    ) : (
      <span className={`${def.fastAnimation ? 'nc-fast' : 'nc-animated'} ${def.id} truncate`}>
        {name}
      </span>
    );

  if (!effectMeta) {
    return (
      <span className={`inline-block min-w-0 ${className}`.trim()}>
        {textNode}
      </span>
    );
  }

  return (
    <span className={`${effectMeta.cls} min-w-0 max-w-full ${className}`.trim()}>
      <span
        className={`ne-spark-icon text-[0.82em] ${effectMeta.iconCls}`}
        aria-hidden="true"
      >
        {effectMeta.glyph}
      </span>
      {textNode}
    </span>
  );
}
