import { DynamicWeatherType } from '../types/game';

export interface WeatherPhaseConfig {
  id: DynamicWeatherType;
  label: string;
  shortLabel: string;
  bonusLabel: string;
  peanutBonus: number;
  pipeIntervalBonus: number; // every N pipes award extra peanuts (0 = none)
  pipeBonusPeanuts: number;
  badgeColor: string;
  bannerText: string;
}

export const WEATHER_PHASE_ORDER: DynamicWeatherType[] = [
  'clear',
  'sunset_glow',
  'rain_storm',
  'starry_night',
  'meteor_shower',
];

export const WEATHER_PHASE_CONFIGS: Record<DynamicWeatherType, WeatherPhaseConfig> = {
  clear: {
    id: 'clear',
    label: 'Açık Gökyüzü',
    shortLabel: 'Açık',
    bonusLabel: 'Standart',
    peanutBonus: 0,
    pipeIntervalBonus: 0,
    pipeBonusPeanuts: 0,
    badgeColor: '#38BDF8',
    bannerText: 'Gökyüzü Açıldı · Rahat Uçuş',
  },
  sunset_glow: {
    id: 'sunset_glow',
    label: 'Altın Gün Batımı',
    shortLabel: 'Gün Batımı',
    bonusLabel: '+1F / Fıstık',
    peanutBonus: 1,
    pipeIntervalBonus: 0,
    pipeBonusPeanuts: 0,
    badgeColor: '#FB923C',
    bannerText: 'Altın Gün Batımı! Her Fıstık +1 Ekstra Fıstık!',
  },
  rain_storm: {
    id: 'rain_storm',
    label: 'Yağmur Fırtınası',
    shortLabel: 'Yağmurlu',
    bonusLabel: '+1F & Her 2 Boru',
    peanutBonus: 1,
    pipeIntervalBonus: 2,
    pipeBonusPeanuts: 1,
    badgeColor: '#60A5FA',
    bannerText: 'Yağmur Fırtınası Başladı! Fıstık ve Boru Bonusu Aktif!',
  },
  starry_night: {
    id: 'starry_night',
    label: 'Yıldızlı Gece',
    shortLabel: 'Yıldızlı Gece',
    bonusLabel: '+1F & Her 3 Boru +2F',
    peanutBonus: 1,
    pipeIntervalBonus: 3,
    pipeBonusPeanuts: 2,
    badgeColor: '#34D399',
    bannerText: 'Yıldızlı Gece ve Kutup Işıkları! Ekstra Fıstık Yağıyor!',
  },
  meteor_shower: {
    id: 'meteor_shower',
    label: 'Meteor Fırtınası',
    shortLabel: 'Meteor',
    bonusLabel: '+2F & Her 2 Boru +2F',
    peanutBonus: 2,
    pipeIntervalBonus: 2,
    pipeBonusPeanuts: 2,
    badgeColor: '#F472B6',
    bannerText: 'METEOR FIRTINASI! Çifte Fıstık Yağmuru Başladı!',
  },
  gale_thermals: {
    id: 'gale_thermals',
    label: 'Termal Rüzgar Akımı',
    shortLabel: 'Termal Rüzgar',
    bonusLabel: '+1F & Her 2 Geçit',
    peanutBonus: 1,
    pipeIntervalBonus: 2,
    pipeBonusPeanuts: 1,
    badgeColor: '#38BDF8',
    bannerText: 'Termal Rüzgar Esti! Kulak Paraşütüyle Süzül, Gülleyle Kristal Kır!',
  },
  sky_lanterns: {
    id: 'sky_lanterns',
    label: 'Gök Feneri Esintisi',
    shortLabel: 'Gök Feneri',
    bonusLabel: '+1F & Her 2 Halka',
    peanutBonus: 1,
    pipeIntervalBonus: 2,
    pipeBonusPeanuts: 1,
    badgeColor: '#F472B6',
    bannerText: 'Gök Feneri Gecesi! Hortumunla Halkalara Tutunup Savrul!',
  },
};

/**
 * Picks one calm, steady weather phase for an entire run when dynamic weather is enabled
 * so weather does not flip back and forth mid-flight.
 */
export function pickSteadyWeatherForRun(enabled: boolean, runSeed = 0): DynamicWeatherType {
  if (!enabled) return 'clear';
  const safeSeed = Math.abs(Math.floor(runSeed || 0));
  // Weighted calm distribution: clear is most frequent, others rotate steadily across runs
  const weightedPool: DynamicWeatherType[] = [
    'clear',
    'sunset_glow',
    'clear',
    'rain_storm',
    'starry_night',
    'clear',
    'sunset_glow',
    'meteor_shower',
  ];
  return weightedPool[safeSeed % weightedPool.length];
}

/**
 * Legacy helper kept with much slower milestones (every 60 points / 120s) so weather stays steady.
 */
export function getDynamicWeatherForRun(params: {
  enabled: boolean;
  score: number;
  elapsedSec: number;
  isBossActive?: boolean;
}): DynamicWeatherType {
  if (!params.enabled) return 'clear';
  const scoreStep = Math.floor(Math.max(0, params.score) / 60);
  const timeStep = Math.floor(Math.max(0, params.elapsedSec) / 120);
  const combinedStep = params.isBossActive ? timeStep + 2 : Math.max(scoreStep, timeStep);
  const idx = combinedStep % WEATHER_PHASE_ORDER.length;
  return WEATHER_PHASE_ORDER[idx];
}
