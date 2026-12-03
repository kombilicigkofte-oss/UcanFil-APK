import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Check, Lock, Package, RotateCcw, RotateCw, Sparkles } from 'lucide-react';
import { CartoonCrateVisual } from './CartoonCrateVisual';
import {
  COSMETIC_CATALOG,
  RARITY_LABELS,
  getCosmeticOwnershipSummary,
  isSpecialCostumeItem,
} from '../data/cosmetics';
import { CRATE_TIER_CONFIGS, CRATE_TIER_ORDER } from '../data/crates';
import {
  CosmeticCategory,
  CosmeticItem,
  CrateInventoryState,
  CrateTier,
  EquippedCosmetics,
  GameMode,
  Rarity,
} from '../types/game';

type ShowcaseSection = 'crates' | CosmeticCategory | 'special_suit' | 'special' | 'black';

interface Shop3DShowcaseProps {
  peanutBank: number;
  gameMode: GameMode;
  graphicsQuality?: 'low' | 'medium' | 'high';
  unlockedIds: string[];
  equipped: EquippedCosmetics;
  crateInventory: CrateInventoryState;
  onSelectOrBuyCosmetic: (item: CosmeticItem) => void;
  onOpenCrate: (tier: CrateTier) => void;
  onBuySingleCrate: (tier: CrateTier) => void;
  onSwitchToLeveled?: () => void;
  isCreator?: boolean;
}

const CRATE_COLORS: Record<
  CrateTier,
  { main: number; trim: number; gem: number; glow: number; ribbon: number }
> = {
  standard: { main: 0x7e22ce, trim: 0xfacc15, gem: 0x38bdf8, glow: 0xa855f7, ribbon: 0xfde047 },
  epic: { main: 0xd97706, trim: 0xfef08a, gem: 0xec4899, glow: 0xf59e0b, ribbon: 0xfef08a },
  outfit: { main: 0x0f766e, trim: 0x5eead4, gem: 0xf43f5e, glow: 0x14b8a6, ribbon: 0x99f6e4 },
  leveled_outfit: { main: 0x15803d, trim: 0x86efac, gem: 0xfacc15, glow: 0x22c55e, ribbon: 0xbbf7d0 },
  special: { main: 0x4c1d95, trim: 0xfacc15, gem: 0x38bdf8, glow: 0xfacc15, ribbon: 0x7dd3fc },
  mythic: { main: 0x9f1239, trim: 0xfde047, gem: 0x22d3ee, glow: 0xf43f5e, ribbon: 0xfef08a },
  toon_chaos: { main: 0xd946ef, trim: 0xfacc15, gem: 0x22d3ee, glow: 0xf472b6, ribbon: 0xfef08a },
  toon_pet: { main: 0x06b6d4, trim: 0xfda4af, gem: 0x4ade80, glow: 0x22d3ee, ribbon: 0xfef08a },
  toon_costume: { main: 0xf97316, trim: 0xfde047, gem: 0xec4899, glow: 0xfb923c, ribbon: 0x38bdf8 },
};

const RARITY_ACCENT_HEX: Record<Rarity, number> = {
  common: 0x94a3b8,
  rare: 0x38bdf8,
  epic: 0xc084fc,
  legendary: 0xfbbf24,
  mythic: 0xf43f5e,
};

const STAGE_TARGET_COLOR = new THREE.Color(0x38bdf8);
const STAGE_CUR_COLOR = new THREE.Color(0x38bdf8);
const STAGE_WHITE_COLOR = new THREE.Color(0xffffff);

function createRadialSpriteTexture(innerRgba: string, midRgba: string, outerRgba: string, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.45, midRgba);
    grad.addColorStop(1, outerRgba);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      mats.forEach((m) => {
        if ('map' in m && m.map && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      });
    }
  });
}

function buildCrate3DGroup(tier: CrateTier): {
  group: THREE.Group;
  lidPivot: THREE.Group;
  gemMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  treasureGroup: THREE.Group;
} {
  const palette = CRATE_COLORS[tier];
  const group = new THREE.Group();
  const isCartoon = tier === 'toon_chaos' || tier === 'toon_pet' || tier === 'toon_costume';

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: palette.main,
    roughness: isCartoon ? 0.36 : 0.28,
    metalness: isCartoon ? 0.12 : 0.34,
    clearcoat: isCartoon ? 0.65 : 0.35,
    clearcoatRoughness: 0.2,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: palette.trim,
    roughness: isCartoon ? 0.28 : 0.18,
    metalness: isCartoon ? 0.28 : 0.88,
    clearcoat: 0.5,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: isCartoon ? 0x0f172a : 0x1e293b,
    roughness: 0.5,
    metalness: isCartoon ? 0.12 : 0.38,
  });
  const inkOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x09090b,
    side: THREE.BackSide,
  });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: palette.gem,
    emissive: palette.gem,
    emissiveIntensity: isCartoon ? 0.95 : 0.85,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 0.9,
  });

  const addWithInk = (parent: THREE.Object3D, mesh: THREE.Mesh, scale = 1.045) => {
    parent.add(mesh);
    if (isCartoon) {
      const outline = new THREE.Mesh(mesh.geometry, inkOutlineMat);
      outline.position.copy(mesh.position);
      outline.rotation.copy(mesh.rotation);
      outline.scale.copy(mesh.scale).multiplyScalar(scale);
      parent.add(outline);
    }
  };

  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.96, 1.24), bodyMat);
  baseBox.position.y = 0.02;
  addWithInk(group, baseBox, 1.045);

  // Inner glowing treasure chamber & golden peanut/coin stack visible when lid opens
  const treasureGroup = new THREE.Group();
  treasureGroup.position.set(0, 0.42, 0);
  const coreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color: palette.glow,
      emissive: palette.glow,
      emissiveIntensity: 1.2,
      roughness: 0.12,
      metalness: 0.4,
    })
  );
  coreCrystal.position.y = 0.24;
  treasureGroup.add(coreCrystal);
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.18,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14), coinMat);
    coin.position.set(Math.cos(a) * 0.42, 0.06 + (i % 2) * 0.04, Math.sin(a) * 0.28);
    coin.rotation.x = 0.18 * Math.sin(a);
    treasureGroup.add(coin);
  }
  group.add(treasureGroup);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), trimMat);
      post.position.set(sx * 0.82, 0.02, sz * 0.58);
      addWithInk(group, post, 1.08);
    }
  }

  const frontBand = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.3), darkWoodMat);
  frontBand.position.y = -0.38;
  group.add(frontBand);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.5, -0.62);
  group.add(lidPivot);

  const lidBase = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.28, 1.26), bodyMat);
  lidBase.position.set(0, 0.14, 0.62);
  addWithInk(lidPivot, lidBase, 1.045);

  const archGeo = new THREE.CylinderGeometry(0.58, 0.58, 1.66, 18, 1, false, 0, Math.PI);
  archGeo.rotateZ(Math.PI / 2);
  const arch = new THREE.Mesh(archGeo, bodyMat);
  arch.position.set(0, 0.26, 0.62);
  addWithInk(lidPivot, arch, 1.045);

  for (const bx of [-0.56, 0, 0.56]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 1.32), trimMat);
    strap.position.set(bx, 0.16, 0.62);
    addWithInk(lidPivot, strap, 1.06);
  }

  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.12), trimMat);
  clasp.position.set(0, 0.0, 1.25);
  addWithInk(lidPivot, clasp, 1.08);

  const gemMesh = new THREE.Mesh(
    isCartoon ? new THREE.DodecahedronGeometry(0.2, 0) : new THREE.OctahedronGeometry(0.18, 0),
    gemMat
  );
  gemMesh.position.set(0, 0.0, 1.33);
  lidPivot.add(gemMesh);

  if (tier === 'toon_pet') {
    // Cute oversized cartoon bunny/cat ears on lid + paw medallion
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.35 });
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.44, 6, 12), bodyMat);
      ear.position.set(sx * 0.48, 0.96, 0.62);
      ear.rotation.z = sx * -0.22;
      addWithInk(lidPivot, ear, 1.08);

      const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 4, 8), innerEarMat);
      earInner.position.set(sx * 0.48, 0.96, 0.69);
      earInner.rotation.z = sx * -0.22;
      lidPivot.add(earInner);
    }
    // Paw toes above gem
    for (const px of [-0.14, 0, 0.14]) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), gemMat);
      toe.position.set(px, px === 0 ? 0.22 : 0.17, 1.32);
      lidPivot.add(toe);
    }
  } else if (tier === 'toon_chaos') {
    // Comic spikes + zigzag lightning bolt crest on lid
    for (const sx of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 6), trimMat);
      spike.position.set(sx * 0.72, 0.88, 0.62);
      spike.rotation.z = sx * -0.32;
      addWithInk(lidPivot, spike, 1.09);
    }
    const boltA = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 4), trimMat);
    boltA.position.set(-0.04, 1.05, 0.62);
    boltA.rotation.z = -0.3;
    const boltB = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 4), gemMat);
    boltB.position.set(0.06, 0.84, 0.62);
    boltB.rotation.z = Math.PI - 0.3;
    addWithInk(lidPivot, boltA, 1.08);
    lidPivot.add(boltB);
  } else if (tier === 'toon_costume') {
    // Superhero star-crown crest + vibrant hero cape tail on back
    const starCrown = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 5), trimMat);
    starCrown.position.set(0, 0.98, 0.62);
    addWithInk(lidPivot, starCrown, 1.08);
    for (const sx of [-1, 1]) {
      const wingFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.08), gemMat);
      wingFin.position.set(sx * 0.96, 0.56, 0.45);
      wingFin.rotation.z = sx * 0.38;
      addWithInk(lidPivot, wingFin, 1.08);
    }
  } else if (tier === 'mythic' || tier === 'outfit' || tier === 'leveled_outfit' || tier === 'special') {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 6), trimMat);
    crest.position.set(0, 0.92, 0.62);
    lidPivot.add(crest);
  }

  const ringMat = new THREE.MeshStandardMaterial({
    color: palette.glow,
    emissive: palette.glow,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.75,
  });
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.038, 12, 48), ringMat);
  ringMesh.rotation.x = Math.PI / 2 - 0.18;
  ringMesh.position.y = 0.05;
  group.add(ringMesh);

  if (tier === 'special' || isCartoon) {
    const secondRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.032, 10, 44),
      new THREE.MeshStandardMaterial({
        color: palette.gem,
        emissive: palette.gem,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.8,
      })
    );
    secondRing.rotation.x = Math.PI / 2 + 0.34;
    secondRing.rotation.y = 0.45;
    secondRing.position.y = 0.14;
    group.add(secondRing);
  }

  return { group, lidPivot, gemMesh, ringMesh, treasureGroup };
}

function buildPet3DGroup(item: CosmeticItem): {
  group: THREE.Group;
  animate: (t: number) => void;
} {
  const group = new THREE.Group();
  const mainCol = new THREE.Color(item.previewColor).getHex();
  const accentCol = new THREE.Color(item.accentColor || '#FACC15').getHex();

  const mainMat = new THREE.MeshStandardMaterial({
    color: mainCol,
    roughness: 0.3,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentCol,
    emissive: accentCol,
    emissiveIntensity: 0.38,
    roughness: 0.22,
    metalness: 0.65,
  });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });

  const makeWingMesh = (shapeType: 'fairy' | 'feather' | 'bat', mat: THREE.Material) => {
    const s = new THREE.Shape();
    if (shapeType === 'fairy') {
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.42, 0.44, 0.85, 0.25);
      s.quadraticCurveTo(0.95, -0.02, 0.58, -0.18);
      s.quadraticCurveTo(0.28, -0.22, 0, -0.05);
    } else if (shapeType === 'bat') {
      s.moveTo(0, 0);
      s.lineTo(0.45, 0.52);
      s.lineTo(0.95, 0.36);
      s.quadraticCurveTo(0.7, 0.08, 0.78, -0.18);
      s.quadraticCurveTo(0.42, -0.02, 0.38, -0.22);
      s.quadraticCurveTo(0.18, -0.05, 0, -0.12);
    } else {
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.35, 0.45, 1.02, 0.22);
      s.quadraticCurveTo(0.84, -0.04, 0.54, -0.16);
      s.quadraticCurveTo(0.22, -0.24, 0, -0.12);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    return new THREE.Mesh(geo, mat);
  };

  if (item.shape === 'peanut_fairy') {
    const lobe1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), mainMat);
    lobe1.position.set(-0.22, -0.02, 0);
    const lobe2 = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 18), mainMat);
    lobe2.position.set(0.26, 0.05, 0);
    group.add(lobe1, lobe2);

    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.4 });
    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), scleraMat);
      sclera.position.set(0.56, 0.16, side * 0.18);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), pupilMat);
      pupil.position.set(0.63, 0.16, side * 0.18);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), cheekMat);
      blush.scale.set(0.6, 0.7, 1);
      blush.position.set(0.55, 0.04, side * 0.28);
      group.add(sclera, pupil, blush);
    }

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 12, 30), accentMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0.06, 0.76, 0);
    group.add(halo);

    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.8,
      roughness: 0.15,
      side: THREE.DoubleSide,
    });
    const wingL = makeWingMesh('fairy', wingMat);
    wingL.position.set(-0.18, 0.2, -0.2);
    wingL.rotation.y = Math.PI * 0.72;
    const wingR = makeWingMesh('fairy', wingMat);
    wingR.position.set(-0.18, 0.2, 0.2);
    wingR.rotation.y = -Math.PI * 0.72;
    group.add(wingL, wingR);

    const dustNodes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), accentMat);
      dustNodes.push(spark);
      group.add(spark);
    }

    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.2) * 0.15;
        wingL.rotation.y = Math.PI * 0.72 + Math.sin(t * 15) * 0.45;
        wingR.rotation.y = -Math.PI * 0.72 - Math.sin(t * 15) * 0.45;
        halo.rotation.z = Math.sin(t * 2.1) * 0.14;
        dustNodes.forEach((d, idx) => {
          const ang = t * 2.4 + (idx * Math.PI) / 2;
          d.position.set(Math.cos(ang) * 0.78, 0.2 + Math.sin(ang * 2) * 0.25, Math.sin(ang) * 0.78);
          d.rotation.y = t * 3;
        });
      },
    };
  }

  if (item.shape === 'pixel_soul') {
    const cubes = [
      [0, -0.4, 0],
      [-0.25, -0.15, 0],
      [0.25, -0.15, 0],
      [0, -0.15, 0],
      [-0.5, 0.12, 0],
      [-0.25, 0.12, 0],
      [0, 0.12, 0],
      [0.25, 0.12, 0],
      [0.5, 0.12, 0],
      [-0.5, 0.38, 0],
      [-0.25, 0.38, 0],
      [0.25, 0.38, 0],
      [0.5, 0.38, 0],
      [-0.25, 0.62, 0],
      [0.25, 0.62, 0],
    ];
    for (const [cx, cy, cz] of cubes) {
      const vox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.28), mainMat);
      vox.position.set(cx, cy, cz);
      group.add(vox);
    }
    for (const sx of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.08), pupilMat);
      eye.position.set(sx, 0.16, 0.15);
      group.add(eye);
    }

    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const fL = new THREE.Mesh(new THREE.BoxGeometry(0.32 - i * 0.04, 0.14, 0.1), accentMat);
      fL.position.set(-0.78 - i * 0.2, 0.34 - i * 0.14, 0);
      wingL.add(fL);
      const fR = new THREE.Mesh(new THREE.BoxGeometry(0.32 - i * 0.04, 0.14, 0.1), accentMat);
      fR.position.set(0.78 + i * 0.2, 0.34 - i * 0.14, 0);
      wingR.add(fR);
    }
    group.add(wingL, wingR);

    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3) * 0.14;
        wingL.rotation.y = Math.sin(t * 10) * 0.38;
        wingR.rotation.y = -Math.sin(t * 10) * 0.38;
      },
    };
  }

  if (item.shape === 'cyber_drone') {
    const darkShell = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.22,
      metalness: 0.85,
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 18), darkShell);
    const bevelRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.05, 10, 28), mainMat);
    group.add(core, bevelRing);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.22), mainMat);
    visor.position.set(0, 0.08, 0.48);
    const scannerDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), scleraMat);
    scannerDot.position.set(0.18, 0.08, 0.6);
    group.add(visor, scannerDot);

    const gyro1 = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 12, 36), accentMat);
    gyro1.rotation.x = Math.PI / 2.4;
    const gyro2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.038, 12, 36), mainMat);
    gyro2.rotation.y = Math.PI / 3;
    group.add(gyro1, gyro2);

    const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 14), accentMat);
    thruster.rotation.x = Math.PI;
    thruster.position.set(0, -0.72, 0);
    group.add(thruster);

    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.8) * 0.14;
        gyro1.rotation.z = t * 2.4;
        gyro2.rotation.x = t * 1.9;
        thruster.scale.y = 0.8 + Math.sin(t * 24) * 0.25;
        scannerDot.position.x = Math.sin(t * 5) * 0.2;
      },
    };
  }

  if (item.shape === 'mini_dragon') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), mainMat);
    body.scale.set(1.18, 0.94, 0.9);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 14), accentMat);
    belly.position.set(0.16, -0.14, 0.2);
    const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.22, 8, 14), mainMat);
    snout.rotation.z = Math.PI / 2;
    snout.position.set(0.55, 0.06, 0);
    group.add(body, belly, snout);

    for (const sz of [-0.18, 0.18]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.44, 10), accentMat);
      horn.position.set(-0.02, 0.62, sz);
      horn.rotation.z = 0.25;
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), accentMat);
      sclera.position.set(0.42, 0.22, sz * 1.4);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pupilMat);
      pupil.position.set(0.48, 0.22, sz * 1.45);
      group.add(horn, sclera, pupil);
    }

    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    const wingL = makeWingMesh('bat', wingMat);
    wingL.position.set(-0.1, 0.25, -0.35);
    wingL.rotation.y = Math.PI * 0.72;
    const wingR = makeWingMesh('bat', wingMat);
    wingR.position.set(-0.1, 0.25, 0.35);
    wingR.rotation.y = -Math.PI * 0.72;
    group.add(wingL, wingR);

    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 0.95,
      })
    );
    flame.position.set(0.95, 0.06, 0);
    group.add(flame);

    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.5) * 0.15;
        wingL.rotation.y = Math.PI * 0.72 + Math.sin(t * 11) * 0.48;
        wingR.rotation.y = -Math.PI * 0.72 - Math.sin(t * 11) * 0.48;
        flame.rotation.y = t * 4;
        flame.scale.setScalar(0.85 + Math.sin(t * 14) * 0.24);
      },
    };
  }

  if (item.shape === 'shadow_raven') {
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2, metalness: 0.85 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), obsidianMat);
    body.scale.set(1.25, 0.9, 0.85);
    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.44, 6),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 })
    );
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.66, 0.04, 0);

    const eyeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.95,
    });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), eyeGlowMat);
    eye.position.set(0.38, 0.16, 0.28);
    const eyeR = eye.clone();
    eyeR.position.z = -0.28;

    const wingMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.25, metalness: 0.75, side: THREE.DoubleSide });
    const wingL = makeWingMesh('feather', wingMat);
    wingL.position.set(-0.08, 0.2, -0.34);
    wingL.rotation.y = Math.PI * 0.72;
    const wingR = makeWingMesh('feather', wingMat);
    wingR.position.set(-0.08, 0.2, 0.34);
    wingR.rotation.y = -Math.PI * 0.72;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 10, 32), accentMat);
    ring.rotation.y = Math.PI / 2;
    group.add(body, beak, eye, eyeR, wingL, wingR, ring);
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.4) * 0.16;
        wingL.rotation.y = Math.PI * 0.72 + Math.sin(t * 11) * 0.45;
        wingR.rotation.y = -Math.PI * 0.72 - Math.sin(t * 11) * 0.45;
        ring.rotation.z = t * 1.8;
      },
    };
  }

  if (item.shape === 'goldfish_bubble') {
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.32,
      roughness: 0.06,
      metalness: 0.25,
    });
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.9, 26, 22), bubbleMat);
    const fishBody = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), mainMat);
    fishBody.scale.set(1.28, 0.86, 0.72);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 4), mainMat);
    tail.rotation.z = Math.PI / 2;
    tail.scale.set(1, 1, 0.25);
    tail.position.set(-0.54, 0, 0);
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), accentMat);
    dorsal.position.set(-0.05, 0.36, 0);
    dorsal.rotation.z = 0.45;
    for (const sz of [-0.2, 0.2]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), scleraMat);
      sclera.position.set(0.26, 0.1, sz);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pupilMat);
      pupil.position.set(0.3, 0.1, sz * 1.12);
      group.add(sclera, pupil);
    }
    group.add(bubble, fishBody, tail, dorsal);
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.0) * 0.15;
        tail.rotation.y = Math.sin(t * 10) * 0.38;
        fishBody.rotation.y = Math.sin(t * 5) * 0.14;
      },
    };
  }

  if (item.shape === 'spectral_palm') {
    const ghostMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.88,
      roughness: 0.2,
    });
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), ghostMat);
    palm.scale.set(1.05, 1.1, 0.65);
    group.add(palm);

    // 4 fingers + thumb sculpting an iconic friendly ghost hand!
    const fingers = [
      [-0.3, 0.56, 0.14],
      [-0.1, 0.68, 0.04],
      [0.12, 0.68, -0.04],
      [0.32, 0.55, -0.14],
      [-0.48, 0.12, 0.45],
    ];
    for (const [fx, fy, rz] of fingers) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 10), ghostMat);
      f.position.set(fx, fy, 0);
      f.rotation.z = rz;
      group.add(f);
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 14), ghostMat);
    tail.rotation.x = Math.PI;
    tail.position.set(0, -0.62, 0);
    group.add(tail);

    for (const sx of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), pupilMat);
      eye.position.set(sx, 0.06, 0.31);
      group.add(eye);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.035, 10, 32), accentMat);
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);

    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.1) * 0.16;
        group.rotation.z = Math.sin(t * 2.4) * 0.08;
        ring.rotation.z = t * 1.4;
      },
    };
  }

  if (item.shape === 'cosmic_duck') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 22, 18), mainMat);
    body.scale.set(1.15, 0.9, 0.92);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), mainMat);
    head.position.set(0.25, 0.42, 0);
    const bill = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), accentMat);
    bill.rotation.z = -Math.PI / 2;
    bill.scale.set(0.65, 1, 1.15);
    bill.position.set(0.66, 0.38, 0);

    const shadesMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.1, metalness: 0.9 });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.56), shadesMat);
    shades.position.set(0.54, 0.49, 0);

    const wingMat = mainMat;
    const wingL = makeWingMesh('feather', wingMat);
    wingL.scale.set(0.65, 0.65, 0.65);
    wingL.position.set(-0.1, 0.12, -0.34);
    wingL.rotation.y = Math.PI * 0.72;
    const wingR = makeWingMesh('feather', wingMat);
    wingR.scale.set(0.65, 0.65, 0.65);
    wingR.position.set(-0.1, 0.12, 0.34);
    wingR.rotation.y = -Math.PI * 0.72;

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 10, 34), accentMat);
    halo.rotation.x = Math.PI / 2.6;
    group.add(body, head, bill, shades, wingL, wingR, halo);

    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.3) * 0.15;
        wingL.rotation.y = Math.PI * 0.72 + Math.sin(t * 12) * 0.4;
        wingR.rotation.y = -Math.PI * 0.72 - Math.sin(t * 12) * 0.4;
        halo.rotation.z = t * 1.6;
      },
    };
  }

  if (item.shape === 'slime_king') {
    const gelMat = new THREE.MeshStandardMaterial({
      color: mainCol,
      emissive: mainCol,
      emissiveIntensity: 0.22,
      roughness: 0.15,
      transparent: true,
      opacity: 0.86,
    });
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 20), gelMat);
    blob.scale.set(1.15, 0.88, 1.05);
    group.add(blob);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), mainMat);
    core.position.y = -0.04;
    group.add(core);
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.22, 6), accentMat);
    crownBase.position.set(0.06, 0.56, 0);
    crownBase.rotation.z = -0.22;
    group.add(crownBase);
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 5), accentMat);
      const a = (i * Math.PI * 2) / 3;
      spike.position.set(0.06 + Math.cos(a) * 0.17, 0.72, Math.sin(a) * 0.17);
      spike.rotation.z = -0.22;
      group.add(spike);
    }
    for (const sz of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), scleraMat);
      eye.position.set(0.5, 0.12, sz);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), pupilMat);
      pup.position.set(0.57, 0.12, sz);
      group.add(eye, pup);
    }
    const bubbles: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), gelMat);
      bubbles.push(b);
      group.add(b);
    }
    return {
      group,
      animate: (t) => {
        const s = 1 + Math.sin(t * 5.2) * 0.1;
        blob.scale.set(1.15 * s, 0.88 / s, 1.05 * s);
        group.position.y = Math.abs(Math.sin(t * 2.6)) * 0.22;
        bubbles.forEach((b, idx) => {
          const a = t * 2 + idx * 2.1;
          b.position.set(Math.cos(a) * 0.72, Math.sin(t * 3 + idx) * 0.25 + 0.15, Math.sin(a) * 0.72);
        });
      },
    };
  }

  if (item.shape === 'astro_cat') {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.1,
    });
    const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), mainMat);
    catBody.position.set(-0.08, -0.22, 0);
    const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 18), mainMat);
    catHead.position.set(0.04, 0.26, 0);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 20), glassMat);
    helmet.position.set(0.04, 0.26, 0);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 10, 24), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0.02, -0.06, 0);
    const jetRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 10, 32), accentMat);
    jetRing.rotation.x = Math.PI / 2.2;
    group.add(catBody, catHead, helmet, collar, jetRing);
    for (const sz of [-0.22, 0.22]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), mainMat);
      ear.position.set(0.04, 0.64, sz);
      ear.rotation.x = sz > 0 ? 0.25 : -0.25;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), scleraMat);
      eye.position.set(0.35, 0.3, sz * 0.68);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), pupilMat);
      pup.position.set(0.4, 0.3, sz * 0.68);
      group.add(ear, eye, pup);
    }
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 2.8) * 0.2;
        group.rotation.z = Math.sin(t * 2.1) * 0.14;
        jetRing.rotation.z = t * 2.4;
      },
    };
  }

  if (item.shape === 'boba_bear') {
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
    });
    const teaMat = new THREE.MeshStandardMaterial({ color: mainCol, roughness: 0.35 });
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.4 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.72, 22), cupMat);
    cup.position.y = -0.18;
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.31, 0.6, 20), teaMat);
    tea.position.y = -0.22;
    const foam = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 10, 24), foamMat);
    foam.rotation.x = Math.PI / 2;
    foam.position.y = 0.18;
    const bearHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 18), mainMat);
    bearHead.position.y = 0.42;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.75, 10), accentMat);
    straw.position.set(-0.24, 0.62, 0.14);
    straw.rotation.z = 0.28;
    group.add(cup, tea, foam, bearHead, straw);
    for (const sz of [-0.26, 0.26]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), mainMat);
      ear.position.set(0, 0.72, sz);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), pupilMat);
      eye.position.set(0.34, 0.46, sz * 0.55);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), pupilMat);
      pearl.position.set(0.12, -0.44, sz * 0.6);
      group.add(ear, eye, pearl);
    }
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 3.2) * 0.16;
        group.rotation.y = Math.sin(t * 1.8) * 0.35;
      },
    };
  }

  if (item.shape === 'thunder_fox') {
    const foxBody = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 18), mainMat);
    foxBody.scale.set(1.25, 0.9, 0.9);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), scleraMat);
    chest.position.set(0.26, -0.06, 0);
    const foxHead = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), mainMat);
    foxHead.position.set(0.34, 0.34, 0);
    group.add(foxBody, chest, foxHead);
    for (const sz of [-0.2, 0.2]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 4), mainMat);
      ear.position.set(0.32, 0.72, sz);
      ear.rotation.x = sz > 0 ? 0.22 : -0.22;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), accentMat);
      eye.position.set(0.62, 0.38, sz * 0.7);
      group.add(ear, eye);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 5), accentMat);
    tail.rotation.z = Math.PI / 2.4;
    tail.position.set(-0.68, 0.14, 0);
    const shockRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.036, 8, 28), accentMat);
    shockRing.rotation.x = Math.PI / 2.2;
    group.add(tail, shockRing);
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 4.4) * 0.15;
        tail.rotation.y = Math.sin(t * 12) * 0.4;
        shockRing.rotation.z = t * 4.2;
      },
    };
  }

  if (item.shape === 'cosmic_octo') {
    const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 20), mainMat);
    mantle.position.y = 0.18;
    mantle.scale.set(1.02, 1.15, 1.02);
    group.add(mantle);
    const tentacles: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const tent = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.44, 6, 10), i % 2 === 0 ? mainMat : accentMat);
      tent.position.set(Math.cos(a) * 0.34, -0.34, Math.sin(a) * 0.34);
      tent.rotation.z = -Math.cos(a) * 0.45;
      tent.rotation.x = Math.sin(a) * 0.45;
      tentacles.push(tent);
      group.add(tent);
    }
    for (const sz of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), scleraMat);
      eye.position.set(0.39, 0.12, sz);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), pupilMat);
      pup.position.set(0.47, 0.12, sz);
      group.add(eye, pup);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.04, 10, 36), accentMat);
    halo.rotation.x = Math.PI / 2.4;
    halo.position.y = 0.45;
    group.add(halo);
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 2.9) * 0.18;
        halo.rotation.z = t * 1.9;
        tentacles.forEach((tent, idx) => {
          tent.position.y = -0.34 + Math.sin(t * 6 + idx) * 0.08;
        });
      },
    };
  }

  // Celestial Phoenix
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), mainMat);
  body.scale.set(1.2, 0.9, 0.9);
  group.add(body);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.64, 8), accentMat);
  crest.position.set(0.16, 0.64, 0);
  crest.rotation.z = -0.38;
  group.add(crest);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.042, 12, 40), accentMat);
  halo.rotation.y = Math.PI / 2;
  group.add(halo);

  const wingL = makeWingMesh('feather', accentMat);
  wingL.position.set(-0.1, 0.22, -0.34);
  wingL.rotation.y = Math.PI * 0.72;
  const wingR = makeWingMesh('feather', accentMat);
  wingR.position.set(-0.1, 0.22, 0.34);
  wingR.rotation.y = -Math.PI * 0.72;
  group.add(wingL, wingR);

  for (const sz of [-0.2, 0.2]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), scleraMat);
    eye.position.set(0.38, 0.14, sz);
    group.add(eye);
  }

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 8), mainMat);
  tail.rotation.z = Math.PI / 2.2;
  tail.position.set(-0.78, -0.1, 0);
  group.add(tail);

  return {
    group,
    animate: (t) => {
      group.position.y = Math.sin(t * 3.1) * 0.16;
      wingL.rotation.y = Math.PI * 0.72 + Math.sin(t * 9.5) * 0.45;
      wingR.rotation.y = -Math.PI * 0.72 - Math.sin(t * 9.5) * 0.45;
      halo.rotation.z = t * 1.4;
    },
  };
}

function buildCosmetic3DGroup(
  item: CosmeticItem,
  isSecretLocked = false
): {
  group: THREE.Group;
  animate: (t: number) => void;
} {
  const group = new THREE.Group();

  if (isSecretLocked) {
    const mysteryColor = item.leveledOnly ? 0x10b981 : 0xf43f5e;
    const cube = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.25,
        metalness: 0.85,
      })
    );
    const cage = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.045, 10, 32),
      new THREE.MeshStandardMaterial({
        color: mysteryColor,
        emissive: mysteryColor,
        emissiveIntensity: 0.85,
      })
    );
    cage.rotation.x = Math.PI / 3;
    const cage2 = cage.clone();
    cage2.rotation.y = Math.PI / 2.5;
    group.add(cube, cage, cage2);
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 2.5) * 0.12;
        cube.rotation.y = t * 0.9;
        cage.rotation.z = t * 1.6;
        cage2.rotation.x = -t * 1.3;
      },
    };
  }

  const mainCol = new THREE.Color(item.previewColor).getHex();
  const accentCol = new THREE.Color(item.accentColor || '#FACC15').getHex();

  const mainMat = new THREE.MeshStandardMaterial({
    color: mainCol,
    roughness: item.shape === 'metallic' ? 0.16 : item.shape === 'pitch_black' ? 0.72 : 0.34,
    metalness: item.shape === 'metallic' ? 0.88 : item.shape === 'pitch_black' ? 0.08 : 0.34,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentCol,
    emissive: accentCol,
    emissiveIntensity: 0.34,
    roughness: 0.22,
    metalness: 0.72,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.45,
  });

  if (item.category === 'hat') {
    if (item.shape === 'crown') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.34, 24), mainMat);
      band.position.y = -0.22;
      group.add(band);
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 6), mainMat);
        spike.position.set(Math.cos(ang) * 0.65, 0.16, Math.sin(ang) * 0.65);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), accentMat);
        gem.position.set(Math.cos(ang) * 0.76, -0.2, Math.sin(ang) * 0.76);
        group.add(spike, gem);
      }
    } else if (item.shape === 'party' || item.shape === 'wizard') {
      const isWizard = item.shape === 'wizard';
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(isWizard ? 1.05 : 0.62, isWizard ? 1.08 : 0.68, 0.08, 24),
        mainMat
      );
      brim.position.y = -0.4;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(isWizard ? 0.6 : 0.56, isWizard ? 1.35 : 1.15, 22),
        mainMat
      );
      cone.position.y = 0.2;
      if (isWizard) cone.rotation.z = 0.15;
      const topOrb = new THREE.Mesh(
        isWizard ? new THREE.OctahedronGeometry(0.18, 0) : new THREE.SphereGeometry(0.18, 12, 12),
        accentMat
      );
      topOrb.position.set(isWizard ? -0.18 : 0, 0.82, 0);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 24), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.34;
      group.add(brim, cone, topOrb, band);
    } else if (item.shape === 'tophat') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24), mainMat);
      brim.position.y = -0.35;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.92, 24), mainMat);
      body.position.y = 0.12;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.6, 0.16, 24), accentMat);
      ribbon.position.y = -0.22;
      group.add(brim, body, ribbon);
    } else if (item.shape === 'chef') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.42, 22), mainMat);
      band.position.y = -0.22;
      group.add(band);
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI * 2 * i) / 4;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), mainMat);
        puff.position.set(Math.cos(ang) * 0.28, 0.25, Math.sin(ang) * 0.28);
        group.add(puff);
      }
      const centerPuff = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 14), accentMat);
      centerPuff.position.y = 0.36;
      group.add(centerPuff);
    } else if (item.shape === 'viking') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mainMat
      );
      dome.position.y = -0.15;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 10, 26), accentMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.15;
      group.add(dome, rim);
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 10), accentMat);
        horn.position.set(sx * 0.78, 0.28, 0);
        horn.rotation.z = -sx * 0.85;
        group.add(horn);
      }
    } else if (item.shape === 'devil') {
      const headband = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 10, 24), darkMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.y = -0.25;
      group.add(headband);
      for (const sx of [-0.42, 0.42]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.82, 12), mainMat);
        horn.position.set(sx, 0.22, 0);
        horn.rotation.z = -sx * 0.42;
        group.add(horn);
      }
    } else if (item.shape === 'halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 14, 36), accentMat);
      halo.rotation.x = Math.PI / 2;
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 10, 28), mainMat);
      inner.rotation.x = Math.PI / 2;
      group.add(halo, inner);
    } else if (item.shape === 'propeller' || item.shape === 'beanie') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.66, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mainMat
      );
      dome.position.y = -0.18;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.1, 10, 26), accentMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.18;
      group.add(dome, cuff);
      if (item.shape === 'propeller') {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.16), accentMat);
        blade.position.y = 0.55;
        group.add(blade);
      } else {
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), accentMat);
        pom.position.y = 0.54;
        group.add(pom);
      }
    } else if (item.shape === 'aviator' || item.shape === 'astronaut') {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.72, 22, 18), mainMat);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.38, 0.4), accentMat);
      visor.position.set(0, 0.08, 0.55);
      group.add(helmet, visor);
    } else if (item.shape === 'kabuto') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mainMat
      );
      dome.position.y = -0.12;
      const neckGuard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.74, 0.88, 0.35, 18, 1, true, Math.PI * 0.6, Math.PI * 0.8),
        mainMat
      );
      neckGuard.position.y = -0.22;
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 10, 24, Math.PI), accentMat);
      crest.rotation.z = Math.PI;
      crest.position.set(0, 0.72, 0.42);
      group.add(dome, neckGuard, crest);
    } else if (item.shape === 'witch_cat') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.0, 0.08, 26), mainMat);
      brim.position.y = -0.35;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.25, 22), mainMat);
      cone.position.y = 0.25;
      cone.rotation.z = 0.14;
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 6), accentMat);
      earL.position.set(-0.32, 0.1, 0.36);
      const earR = earL.clone();
      earR.position.set(0.32, 0.1, 0.36);
      group.add(brim, cone, earL, earR);
    } else if (item.shape === 'ufo') {
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.26, 26), mainMat);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        accentMat
      );
      dome.position.y = 0.12;
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(0.68, 1.15, 22, 1, true),
        new THREE.MeshStandardMaterial({
          color: accentCol,
          emissive: accentCol,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
        })
      );
      beam.position.y = -0.68;
      group.add(saucer, dome, beam);
    } else if (item.shape === 'obsidian_crown') {
      const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.18, metalness: 0.9 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.34, 24), obsidianMat);
      band.position.y = -0.22;
      group.add(band);
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.62, 5), obsidianMat);
        spike.position.set(Math.cos(ang) * 0.65, 0.22, Math.sin(ang) * 0.65);
        group.add(spike);
      }
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.9 }));
      orb.position.y = 0.72;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 10, 32), accentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.22;
      group.add(orb, ring);
    } else if (item.shape === 'fisher_bucket' || item.shape === 'straw_angler' || item.shape === 'sombrero') {
      const brimW = item.shape === 'sombrero' ? 1.25 : 1.04;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(brimW, brimW + 0.06, 0.09, 26), mainMat);
      brim.position.y = -0.24;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.65, 0.56, 22), mainMat);
      crown.position.y = 0.05;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.63, 0.14, 22), accentMat);
      band.position.y = -0.14;
      const lure = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat);
      lure.position.set(0.86, -0.34, 0.35);
      group.add(brim, crown, band, lure);
    } else if (item.shape === 'bobber_cap' || item.shape === 'mariner_cap') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mainMat);
      dome.position.y = -0.18;
      const bill = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.75), accentMat);
      bill.position.set(0, -0.16, 0.65);
      const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), accentMat);
      topOrb.position.y = 0.64;
      group.add(dome, bill, topOrb);
    } else if (item.shape === 'shark_fin') {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 4), mainMat);
      fin.scale.set(0.32, 1, 0.95);
      fin.rotation.x = -0.25;
      fin.position.y = 0.15;
      const baseBand = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 8, 26), accentMat);
      baseBand.rotation.x = Math.PI / 2;
      baseBand.position.y = -0.35;
      group.add(fin, baseBand);
    } else if (item.shape === 'octopus_hat' || item.shape === 'crab_hat') {
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 16), mainMat);
      head.position.y = 0.12;
      group.add(head);
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.55, 10), mainMat);
        arm.position.set(Math.cos(ang) * 0.65, -0.28, Math.sin(ang) * 0.65);
        arm.rotation.z = Math.cos(ang) * 0.65;
        group.add(arm);
      }
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), accentMat);
      eyeL.position.set(-0.24, 0.25, 0.5);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.24;
      group.add(eyeL, eyeR);
    } else if (item.shape === 'dj_headphones') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.09, 10, 28, Math.PI), mainMat);
      group.add(band);
      for (const sx of [-0.76, 0.76]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 18), darkMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(sx, -0.1, 0);
        const neonRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 20), accentMat);
        neonRing.rotation.y = Math.PI / 2;
        neonRing.position.set(sx + (sx > 0 ? 0.12 : -0.12), -0.1, 0);
        group.add(cup, neonRing);
      }
    } else if (item.shape === 'cardboard_box') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 1.12), mainMat);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 1.16), accentMat);
      group.add(box, tape);
    } else if (item.shape === 'mushroom') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mainMat);
      cap.position.y = -0.15;
      group.add(cap);
      for (const [sx, sy, sz] of [[-0.4, 0.35, 0.45], [0.42, 0.28, 0.42], [0, 0.55, -0.35], [-0.45, 0.2, -0.4]]) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), accentMat);
        spot.position.set(sx, sy, sz);
        group.add(spot);
      }
    } else if (item.shape === 'graduation') {
      const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.38, 18), mainMat);
      skull.position.y = -0.15;
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.28), mainMat);
      board.position.y = 0.08;
      board.rotation.y = Math.PI / 4;
      const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.52, 8), accentMat);
      tassel.position.set(0.62, -0.18, 0.2);
      group.add(skull, board, tassel);
    } else if (item.shape === 'cat_ears' || item.shape === 'frog_hood') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.66, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mainMat);
      dome.position.y = -0.22;
      group.add(dome);
      for (const sx of [-0.44, 0.44]) {
        const ear = new THREE.Mesh(
          item.shape === 'frog_hood' ? new THREE.SphereGeometry(0.24, 14, 12) : new THREE.ConeGeometry(0.22, 0.52, 6),
          accentMat
        );
        ear.position.set(sx, 0.45, 0);
        group.add(ear);
      }
    } else if (item.shape === 'knight_helm' || item.shape === 'crystal_tiara') {
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.72, 16), mainMat);
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 8), accentMat);
      plume.position.y = 0.62;
      group.add(dome, plume);
    } else if (item.shape === 'anchor_beret' || item.shape === 'artist_beret' || item.shape === 'commando_beret' || item.shape === 'ninja_band') {
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.76, 22, 14), mainMat);
      beret.scale.set(1.15, 0.46, 1.05);
      beret.rotation.z = 0.18;
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
      emblem.position.set(0.5, 0.14, 0.52);
      group.add(beret, emblem);
    } else if (item.shape === 'park_trucker') {
      const front = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), accentMat);
      front.position.y = -0.18;
      const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 20, 1, false, -0.8, 1.6), mainMat);
      bill.position.set(0, -0.16, 0.35);
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mainMat);
      badge.position.set(0, 0.16, 0.64);
      group.add(front, bill, badge);
    } else if (item.shape === 'sweatband_turbo') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.14, 12, 28), mainMat);
      band.rotation.x = Math.PI / 2;
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 10, 28), accentMat);
      stripe.rotation.x = Math.PI / 2;
      const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.06), mainMat);
      tailL.position.set(-0.2, -0.25, -0.75);
      tailL.rotation.z = 0.3;
      const tailR = tailL.clone();
      tailR.position.set(0.2, -0.25, -0.75);
      tailR.rotation.z = -0.3;
      group.add(band, stripe, tailL, tailR);
    } else if (item.shape === 'bluejay_crest') {
      for (let i = 0; i < 4; i++) {
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.24 - i * 0.03, 1.05 - i * 0.12, 8), i % 2 === 0 ? mainMat : accentMat);
        feather.position.set(0, 0.18 + i * 0.14, -i * 0.2);
        feather.rotation.x = -0.45 - i * 0.15;
        group.add(feather);
      }
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 10, 26), darkMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.25;
      group.add(band);
    } else if (item.shape === 'giant_tophat') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.08, 28), mainMat);
      brim.position.y = -0.42;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.58, 1.15, 26), mainMat);
      crown.position.y = 0.16;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.6, 0.2, 26), accentMat);
      ribbon.position.y = -0.26;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      stick.position.set(0.66, 0.14, 0.3);
      stick.rotation.z = -0.3;
      const pop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 18), accentMat);
      pop.rotation.x = Math.PI / 2;
      pop.position.set(0.76, 0.42, 0.3);
      group.add(brim, crown, ribbon, stick, pop);
    } else if (item.shape === 'gumball_dome') {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.26, 26), mainMat);
      collar.position.y = -0.34;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.72, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.32,
          roughness: 0.05,
          metalness: 0.2,
        })
      );
      dome.position.y = -0.22;
      const palette = [0xef4444, 0xfacc15, 0x22c55e, 0xa855f7, 0x38bdf8, 0xec4899];
      const positions = [
        [-0.25, 0.02, 0.22],
        [0.24, 0.02, 0.24],
        [0, 0.04, -0.26],
        [-0.22, 0.28, -0.1],
        [0.2, 0.28, 0.06],
        [0, 0.45, 0],
      ];
      positions.forEach(([px, py, pz], idx) => {
        const gumball = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 14, 12),
          new THREE.MeshStandardMaterial({ color: palette[idx % palette.length], roughness: 0.2 })
        );
        gumball.position.set(px, py, pz);
        group.add(gumball);
      });
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.15 }));
      knob.position.y = 0.56;
      group.add(collar, dome, knob);
    } else {
      for (let i = -2; i <= 2; i++) {
        const feather = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 1.05 - Math.abs(i) * 0.14, 8),
          i % 2 === 0 ? mainMat : accentMat
        );
        feather.position.set(i * 0.22, 0.18, 0);
        feather.rotation.z = -i * 0.24;
        group.add(feather);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
      gem.position.y = -0.3;
      group.add(gem);
    }
  } else if (item.category === 'glasses') {
    if (item.shape === 'golden_rings') {
      const cyanCoreMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.65,
      });
      const visorBridge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.14), accentMat);
      const gemCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), cyanCoreMat);
      gemCore.position.set(0, 0, 0.09);
      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.92, 0.048, 10, 36),
        accentMat
      );
      outerHalo.rotation.x = Math.PI / 2.6;
      const innerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.74, 0.034, 10, 32),
        cyanCoreMat
      );
      innerHalo.rotation.y = Math.PI / 3;
      const eyePieces: THREE.Mesh[] = [];
      for (const sx of [-0.46, 0.46]) {
        const wingFin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.54, 4), mainMat);
        wingFin.rotation.z = sx < 0 ? Math.PI / 2.4 : -Math.PI / 2.4;
        wingFin.position.set(sx * 1.9, 0.1, -0.05);
        const ringRim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.075, 12, 28), mainMat);
        ringRim.position.set(sx, 0, 0);
        const ringAccent = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 22), cyanCoreMat);
        ringAccent.position.set(sx, 0, 0.05);
        const lens = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.65,
            roughness: 0.15,
            metalness: 0.6,
          })
        );
        lens.rotation.x = Math.PI / 2;
        lens.position.set(sx, 0, 0);
        group.add(wingFin, ringRim, ringAccent, lens);
        eyePieces.push(ringAccent);
      }
      group.add(visorBridge, gemCore, outerHalo, innerHalo);
      return {
        group,
        animate: (t) => {
          group.position.y = Math.sin(t * 2.6) * 0.11;
          group.rotation.y = Math.sin(t * 0.8) * 0.55;
          outerHalo.rotation.z = t * 1.5;
          outerHalo.rotation.y = t * 0.65;
          innerHalo.rotation.z = -t * 2.1;
          innerHalo.rotation.x = Math.PI / 4 + Math.sin(t * 1.5) * 0.25;
          gemCore.rotation.y = t * 2.8;
          for (const ep of eyePieces) {
            ep.rotation.z = t * 2.4;
          }
        },
      };
    } else if (
      item.shape === 'visor' ||
      item.shape === 'scouter' ||
      item.shape === 'abyss_visor' ||
      item.shape === 'snorkel_mask' ||
      item.shape === 'ski_goggles' ||
      item.shape === 'flame_racer' ||
      item.shape === 'x_neon' ||
      item.shape === 'rad_80s'
    ) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.46, 0.24), mainMat);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.28, 0.28), accentMat);
      group.add(frame, lens);
      if (item.shape === 'snorkel_mask') {
        const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 10), accentMat);
        snorkel.position.set(-0.82, 0.35, -0.05);
        group.add(snorkel);
      }
    } else if (item.shape === 'bandit_mask') {
      const maskBridge = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 0.18), darkMat);
      group.add(maskBridge);
      for (const sx of [-0.46, 0.46]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 10, 22), accentMat);
        rim.position.set(sx, 0, 0.1);
        group.add(rim);
      }
    } else if (item.shape === 'monocle' || item.shape === 'sonar' || item.shape === 'target_lock') {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 12, 28), mainMat);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 22), accentMat);
      lens.rotation.x = Math.PI / 2;
      const chain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.06), mainMat);
      chain.position.set(0.46, -0.5, 0);
      group.add(rim, lens, chain);
    } else if (item.shape === 'eyepatch') {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.08), darkMat);
      strap.rotation.z = 0.22;
      const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 16), mainMat);
      patch.rotation.x = Math.PI / 2;
      patch.position.set(0.32, -0.05, 0.08);
      group.add(strap, patch);
    } else if (item.shape === 'pixel' || item.shape === 'deal_with_it' || item.shape === 'shutter_shades') {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.12), mainMat);
      group.add(bridge);
      for (const sx of [-0.48, 0.48]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.14), mainMat);
        frame.position.set(sx, 0, 0);
        const glint = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.16), accentMat);
        glint.position.set(sx, 0.06, 0);
        group.add(frame, glint);
      }
    } else if (item.shape === 'nvg') {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.22), mainMat);
      group.add(bridge);
      for (const sx of [-0.42, 0.42]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.65, 16), mainMat);
        tube.rotation.x = Math.PI / 2;
        tube.position.set(sx, 0, 0.22);
        const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), accentMat);
        glow.rotation.x = Math.PI / 2;
        glow.position.set(sx, 0, 0.55);
        group.add(tube, glow);
      }
    } else {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.1), mainMat);
      group.add(bridge);
      const is3D = item.shape === '3d';
      const lensLeftMat = is3D
        ? new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.4 })
        : accentMat;
      const lensRightMat = is3D
        ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.4 })
        : accentMat;
      for (const [idx, sx] of ([-0.46, 0.46] as const).entries()) {
        const rim = new THREE.Mesh(
          item.shape === 'star' || item.shape === 'starfish'
            ? new THREE.TorusGeometry(0.36, 0.08, 6, 5)
            : new THREE.TorusGeometry(0.34, 0.075, 12, 26),
          mainMat
        );
        rim.position.set(sx, 0, 0);
        const lens = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20),
          idx === 0 ? lensLeftMat : lensRightMat
        );
        lens.rotation.x = Math.PI / 2;
        lens.position.set(sx, 0, 0);
        group.add(rim, lens);
      }
    }
  } else if (item.category === 'skin') {
    const geo =
      item.shape === 'origami' || item.shape === 'void_prism'
        ? new THREE.IcosahedronGeometry(0.66, 0)
        : new THREE.SphereGeometry(0.64, 28, 22);
    const skinPhysMat = new THREE.MeshPhysicalMaterial({
      color: mainCol,
      roughness: item.shape === 'metallic' ? 0.16 : item.shape === 'pitch_black' ? 0.68 : 0.3,
      metalness: item.shape === 'metallic' ? 0.85 : item.shape === 'pitch_black' ? 0.12 : 0.25,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    });
    const body = new THREE.Mesh(geo, skinPhysMat);
    group.add(body);
    // Stylized elephant ears + curved trunk + sculpted eyes & tusks!
    const earGeo = new THREE.SphereGeometry(0.38, 16, 14);
    const earL = new THREE.Mesh(earGeo, skinPhysMat);
    earL.scale.set(0.34, 0.96, 0.88);
    earL.position.set(-0.68, 0.08, 0.04);
    const earR = earL.clone();
    earR.position.set(0.68, 0.08, 0.04);
    const innerEarL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), accentMat);
    innerEarL.scale.set(0.28, 0.72, 0.68);
    innerEarL.position.set(-0.64, 0.08, 0.12);
    const innerEarR = innerEarL.clone();
    innerEarR.position.set(0.64, 0.08, 0.12);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.095, 0.62, 14), skinPhysMat);
    trunk.rotation.x = Math.PI / 2.4;
    trunk.position.set(0, -0.14, 0.74);
    const trunkTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), accentMat);
    trunkTip.position.set(0, -0.22, 1.02);

    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15 });
    const eyeDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.22, metalness: 0.1 });
    for (const sx of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 12), eyeWhiteMat);
      sclera.position.set(sx * 0.24, 0.18, 0.56);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), eyeDarkMat);
      pupil.position.set(sx * 0.26, 0.18, 0.64);
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 10), tuskMat);
      tusk.position.set(sx * 0.24, -0.16, 0.66);
      tusk.rotation.x = Math.PI / 2.4;
      tusk.rotation.z = sx * -0.18;
      group.add(sclera, pupil, tusk);
    }

    const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.036, 10, 36), accentMat);
    auraRing.rotation.x = Math.PI / 2.3;
    if (item.shape === 'classic_deluxe') {
      const blushMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });
      for (const sx of [-1, 1]) {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), blushMat);
        cheek.scale.set(1.2, 0.72, 0.6);
        cheek.position.set(sx * 0.36, -0.02, 0.54);
        group.add(cheek);
      }
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), bellyMat);
      belly.scale.set(0.95, 0.85, 0.6);
      belly.position.set(0, -0.26, 0.32);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.065, 10, 28), accentMat);
      collar.rotation.x = Math.PI / 2.15;
      collar.position.set(0, -0.28, 0.04);
      const goldGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.18 })
      );
      goldGem.position.set(0, -0.32, 0.58);
      group.add(belly, collar, goldGem);
    }
    group.add(earL, earR, innerEarL, innerEarR, trunk, trunkTip, auraRing);
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 2.5) * 0.11;
        group.rotation.y = Math.sin(t * 0.7) * 0.55;
        auraRing.rotation.z = t * 1.4;
      },
    };
  } else if (item.category === 'suit') {
    if (item.shape === 'golden_rings') {
      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x2e1065,
        roughness: 0.22,
        metalness: 0.82,
      });
      const cyanGlowMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.7,
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 1.06, 18), obsidianMat);
      torso.position.y = -0.05;
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.5, 0.68), mainMat);
      chestPlate.position.set(0, 0.15, 0.14);
      const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 10, 24), accentMat);
      crestRing.position.set(0, 0.16, 0.51);
      const reactorCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), cyanGlowMat);
      reactorCore.position.set(0, 0.16, 0.53);
      const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.86, 4), accentMat);
      wingL.rotation.z = 0.72;
      wingL.position.set(-0.78, 0.58, -0.22);
      const wingR = wingL.clone();
      wingR.rotation.z = -0.72;
      wingR.position.set(0.78, 0.58, -0.22);
      const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mainMat);
      shoulderL.position.set(-0.66, 0.34, 0);
      const shoulderR = shoulderL.clone();
      shoulderR.position.set(0.66, 0.34, 0);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 10, 24), accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.48;
      const haloA = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.048, 10, 38), accentMat);
      haloA.rotation.x = Math.PI / 3;
      const haloB = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.036, 10, 34), cyanGlowMat);
      haloB.rotation.y = Math.PI / 3;
      const orbGems: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.095, 0),
          i % 2 === 0 ? accentMat : cyanGlowMat
        );
        orbGems.push(gem);
        group.add(gem);
      }
      group.add(
        torso,
        chestPlate,
        crestRing,
        reactorCore,
        wingL,
        wingR,
        shoulderL,
        shoulderR,
        collar,
        haloA,
        haloB
      );
      return {
        group,
        animate: (t) => {
          group.position.y = Math.sin(t * 2.4) * 0.1;
          group.rotation.y = t * 0.55;
          haloA.rotation.z = t * 1.5;
          haloA.rotation.x = Math.PI / 3 + Math.sin(t * 1.1) * 0.2;
          haloB.rotation.z = -t * 1.9;
          haloB.rotation.y = Math.PI / 3 + Math.cos(t * 1.2) * 0.25;
          crestRing.rotation.z = t * 2.2;
          reactorCore.rotation.y = -t * 3.0;
          orbGems.forEach((gem, idx) => {
            const ang = t * 2.2 + (idx * Math.PI) / 3;
            gem.position.set(Math.cos(ang) * 1.04, Math.sin(ang * 2) * 0.3, Math.sin(ang) * 1.04);
            gem.rotation.y = t * 3;
          });
        },
      };
    } else if (item.shape === 'tony_montana') {
      const ivoryJacketMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.34,
        metalness: 0.12,
      });
      const crimsonSilkMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0x450a0a,
        emissiveIntensity: 0.25,
        roughness: 0.28,
        metalness: 0.18,
      });
      const gold24kMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.16,
        metalness: 0.92,
      });
      const roseRedMat = new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0x881337,
        emissiveIntensity: 0.3,
        roughness: 0.35,
      });
      const leafGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });

      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.52, 1.12, 20),
        ivoryJacketMat
      );
      torso.position.y = -0.04;
      const silkChest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.54), crimsonSilkMat);
      silkChest.position.set(0, 0.16, 0.24);

      // 80s sharp white shoulder pads & wide peak lapels
      for (const sx of [-1, 1]) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.56), ivoryJacketMat);
        pad.position.set(sx * 0.58, 0.44, 0.02);
        pad.rotation.z = sx * -0.14;
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.12), ivoryJacketMat);
        lapel.position.set(sx * 0.28, 0.16, 0.52);
        lapel.rotation.z = sx * -0.26;
        lapel.rotation.y = sx * 0.18;
        const butterflyCollar = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.2, 0.18),
          crimsonSilkMat
        );
        butterflyCollar.position.set(sx * 0.26, 0.5, 0.3);
        butterflyCollar.rotation.z = sx * 0.35;
        group.add(pad, lapel, butterflyCollar);
      }

      // 24K chunky gold chain & coin medallion
      const chainArc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 10, 26), gold24kMat);
      chainArc.position.set(0, 0.28, 0.49);
      chainArc.rotation.x = 0.35;
      const medallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), gold24kMat);
      medallion.position.set(0, 0.09, 0.56);

      // Red Rose Boutonniere on left lapel + Pocket square + 4 double-breasted gold buttons
      const roseBud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1, 0), roseRedMat);
      roseBud.position.set(-0.34, 0.28, 0.58);
      const roseLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), leafGreenMat);
      roseLeaf.position.set(-0.27, 0.21, 0.56);
      roseLeaf.rotation.z = -0.8;
      const pocketSquare = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 4), roseRedMat);
      pocketSquare.position.set(0.34, 0.02, 0.52);

      for (const [bx, by] of [
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, -0.34],
        [0.14, -0.34],
      ]) {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), gold24kMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(bx, by, 0.53);
        group.add(btn);
      }

      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.032, 10, 40), gold24kMat);
      haloRing.rotation.x = Math.PI / 2.6;
      group.add(torso, silkChest, chainArc, medallion, roseBud, roseLeaf, pocketSquare, haloRing);

      return {
        group,
        animate: (t) => {
          group.position.y = Math.sin(t * 2.4) * 0.1;
          group.rotation.y = t * 0.58;
          haloRing.rotation.z = t * 1.4;
          medallion.rotation.y = t * 2.5;
        },
      };
    } else if (
      item.shape === 'cartoon_magician' ||
      item.shape === 'toon_dino' ||
      item.shape === 'candy_knight' ||
      item.shape === 'mecha_titanium' ||
      item.shape === 'cosmic_wiz'
    ) {
      const suitDarkMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.38,
        metalness: 0.25,
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 1.08, 18), mainMat);
      torso.position.y = -0.05;
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.68), accentMat);
      chestPlate.position.set(0, 0.16, 0.16);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 10, 24), accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.48;
      group.add(torso, chestPlate, collar);

      const orb1 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.042, 10, 36), accentMat);
      orb1.rotation.x = Math.PI / 3;
      group.add(orb1);

      if (item.shape === 'cartoon_magician') {
        const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
        starGem.position.set(0, 0.2, 0.56);
        const cardA = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.4, 0.03), new THREE.MeshStandardMaterial({ color: 0xffffff }));
        const cardB = cardA.clone();
        group.add(starGem, cardA, cardB);
        return {
          group,
          animate: (t) => {
            group.position.y = Math.sin(t * 2.6) * 0.1;
            group.rotation.y = t * 0.65;
            orb1.rotation.z = t * 1.8;
            starGem.rotation.y = t * 3;
            cardA.position.set(Math.cos(t * 2.2) * 0.95, 0.2 + Math.sin(t * 3) * 0.14, Math.sin(t * 2.2) * 0.95);
            cardB.position.set(Math.cos(t * 2.2 + Math.PI) * 0.95, 0.2 - Math.sin(t * 3) * 0.14, Math.sin(t * 2.2 + Math.PI) * 0.95);
          },
        };
      }

      if (item.shape === 'toon_dino') {
        for (let i = 0; i < 4; i++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 5), accentMat);
          spike.position.set(0, 0.36 - i * 0.25, -0.58);
          spike.rotation.x = -Math.PI / 2.2;
          group.add(spike);
        }
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 10), mainMat);
        tail.position.set(0, -0.35, -0.75);
        tail.rotation.x = -Math.PI / 2.4;
        group.add(tail);
      } else if (item.shape === 'candy_knight') {
        const swirlL = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 10, 20), accentMat);
        swirlL.position.set(-0.68, 0.34, 0);
        const swirlR = swirlL.clone();
        swirlR.position.set(0.68, 0.34, 0);
        const heartGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.6 }));
        heartGem.position.set(0, 0.18, 0.56);
        group.add(swirlL, swirlR, heartGem);
      } else if (item.shape === 'mecha_titanium') {
        const coreMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9 });
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), coreMat);
        core.position.set(0, 0.16, 0.56);
        for (const sx of [-1, 1]) {
          const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.48), suitDarkMat);
          pauldron.position.set(sx * 0.72, 0.4, 0);
          pauldron.rotation.z = sx * -0.25;
          const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.52, 12), suitDarkMat);
          thruster.position.set(sx * 0.32, 0.15, -0.62);
          thruster.rotation.x = 0.25;
          group.add(pauldron, thruster);
        }
        group.add(core);
      } else if (item.shape === 'cosmic_wiz') {
        const starOrb = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.036, 10, 32), suitDarkMat);
        starOrb.rotation.y = Math.PI / 3;
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
        crystal.position.set(0, 0.18, 0.56);
        group.add(starOrb, crystal);
      }

      return {
        group,
        animate: (t) => {
          group.position.y = Math.sin(t * 2.5) * 0.1;
          group.rotation.y = t * 0.6;
          orb1.rotation.z = t * 1.6;
        },
      };
    } else {
      // Enhanced 3D Suit armor/jacket bust with flowing cape, core gem & bevel collar
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 1.08, 20), mainMat);
      torso.position.y = -0.05;
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.68), accentMat);
      chestPlate.position.set(0, 0.16, 0.16);
      const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), accentMat);
      coreGem.position.set(0, 0.18, 0.54);
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.5, 0.13, 20), darkMat);
      belt.position.y = -0.34;
      const cape = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 1.05, 0.08),
        new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.45, metalness: 0.2 })
      );
      cape.position.set(0, -0.08, -0.56);
      cape.rotation.x = 0.22;
      const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), accentMat);
      shoulderL.position.set(-0.68, 0.34, 0);
      const shoulderR = shoulderL.clone();
      shoulderR.position.set(0.68, 0.34, 0);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 10, 26), darkMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.48;
      group.add(torso, chestPlate, coreGem, belt, cape, shoulderL, shoulderR, collar);
    }
  } else if (item.shape === 'golden_rings') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), accentMat);
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 10, 36), mainMat);
    const ringMid = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.04, 10, 30), accentMat);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 24), mainMat);
    const miniRings: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const mini = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.03, 8, 18),
        i % 2 === 0 ? accentMat : mainMat
      );
      miniRings.push(mini);
      group.add(mini);
    }
    group.add(core, ringOuter, ringMid, ringInner);
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 2.6) * 0.12;
        core.rotation.y = t * 2.4;
        core.rotation.x = t * 1.4;
        ringOuter.rotation.set(Math.PI / 2.8, t * 0.9, t * 1.2);
        ringMid.rotation.set(-t * 1.1, Math.PI / 3, -t * 1.5);
        ringInner.rotation.set(t * 1.6, -t * 0.8, Math.PI / 4);
        miniRings.forEach((mr, idx) => {
          const ang = t * 1.8 + (Math.PI * 2 * idx) / 6;
          mr.position.set(Math.cos(ang) * 0.84, Math.sin(ang * 2) * 0.25, Math.sin(ang) * 0.84);
          mr.rotation.x = ang;
          mr.rotation.y = t * 2.2;
        });
      },
    };
  } else {
    // Enhanced Trail showcase: glowing core + dual helical ribbons + orbiting crystals
    const trailCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), accentMat);
    const helixA = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 10, 36), mainMat);
    helixA.rotation.x = Math.PI / 3;
    const helixB = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.028, 10, 36), accentMat);
    helixB.rotation.y = Math.PI / 3;
    group.add(trailCore, helixA, helixB);
    const trailNodes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6;
      const node = new THREE.Mesh(
        item.shape === 'binary'
          ? new THREE.BoxGeometry(0.22, 0.22, 0.22)
          : item.shape === 'ring' || item.shape === 'orbit_moons'
            ? new THREE.TorusGeometry(0.16, 0.045, 8, 18)
            : new THREE.OctahedronGeometry(0.19, 0),
        i % 2 === 0 ? mainMat : accentMat
      );
      node.position.set(Math.cos(ang) * 0.82, Math.sin(ang * 2) * 0.24, Math.sin(ang) * 0.82);
      trailNodes.push(node);
      group.add(node);
    }
    return {
      group,
      animate: (t) => {
        group.position.y = Math.sin(t * 2.6) * 0.12;
        trailCore.rotation.y = t * 2.2;
        helixA.rotation.z = t * 1.4;
        helixB.rotation.z = -t * 1.7;
        trailNodes.forEach((n, idx) => {
          const ang = t * 1.6 + (Math.PI * 2 * idx) / 6;
          n.position.set(Math.cos(ang) * 0.82, Math.sin(ang * 2) * 0.24, Math.sin(ang) * 0.82);
          n.rotation.y = t * 2.4;
        });
      },
    };
  }

  return {
    group,
    animate: (t) => {
      group.position.y = Math.sin(t * 2.6) * 0.12;
      group.rotation.y = t * 0.65;
    },
  };
}

export default function Shop3DShowcase({
  peanutBank,
  gameMode,
  graphicsQuality = 'medium',
  unlockedIds,
  equipped,
  crateInventory,
  onSelectOrBuyCosmetic,
  onOpenCrate,
  onBuySingleCrate,
  onSwitchToLeveled,
  isCreator = false,
}: Shop3DShowcaseProps) {
  const [section, setSection] = useState<ShowcaseSection>('crates');
  const [selectedCrate, setSelectedCrate] = useState<CrateTier>('special');
  const [selectedByCat, setSelectedByCat] = useState<
    Record<CosmeticCategory | 'special_suit' | 'special' | 'black', string>
  >({
    pet: 'pet_celestial_phoenix',
    hat: 'hat_ufo_abduct',
    glasses: 'glasses_golden_rings',
    skin: 'skin_void_prism',
    trail: 'trail_golden_rings',
    suit: 'suit_fisherman_coat',
    special_suit: 'suit_black_shadow_monarch',
    special: 'suit_golden_rings',
    black: 'suit_black_shadow_monarch',
  });
  const [isChestOpen, setIsChestOpen] = useState<boolean>(false);

  const unlockedSet = useMemo(() => new Set(unlockedIds), [unlockedIds]);
  const ownershipSummary = useMemo(() => getCosmeticOwnershipSummary(unlockedIds), [unlockedIds]);

  const itemsByCategory = useMemo(() => {
    const map: Record<CosmeticCategory | 'special_suit' | 'special' | 'black', CosmeticItem[]> = {
      pet: [],
      hat: [],
      glasses: [],
      skin: [],
      trail: [],
      suit: [],
      special_suit: [],
      special: [],
      black: [],
    };
    for (const item of COSMETIC_CATALOG) {
      if (item.creatorOnly && (!isCreator || !unlockedSet.has(item.id))) continue;
      if (item.secretQuestOnly && !unlockedSet.has(item.id)) continue;
      if (item.hiddenUntilUnlocked && !unlockedSet.has(item.id)) continue;
      if (item.cost === 0 && !item.dropOnly && item.id !== 'skin_savanna_deluxe') continue; // skip free "none/classic" defaults except Savan Incisi
      if (item.leveledOnly && gameMode !== 'leveled') continue;
      if (item.category === 'suit') {
        if (isSpecialCostumeItem(item)) {
          map.special_suit.push(item);
        } else {
          map.suit.push(item);
        }
      } else {
        map[item.category].push(item);
      }
      if (item.isSpecial) {
        map.special.push(item);
      }
      if (item.isBlackCollection) {
        map.black.push(item);
      }
    }
    return map;
  }, [gameMode, isCreator, unlockedSet]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const chestOpenRef = useRef<boolean>(false);
  chestOpenRef.current = isChestOpen;

  // Persistent single-instance Three.js stage (zero mobile lag!)
  const showcaseRootRef = useRef<THREE.Group | null>(null);
  const animateFnRef = useRef<((t: number) => void) | null>(null);
  const stageAccentHexRef = useRef<number>(0x38bdf8);
  const cameraResetRef = useRef<(() => void) | null>(null);
  const revealPopRef = useRef<number>(0);

  const activeCosmeticItem = useMemo(() => {
    if (section === 'crates') return null;
    const list = itemsByCategory[section];
    const desiredId = selectedByCat[section];
    return list.find((i) => i.id === desiredId) || list[0] || null;
  }, [itemsByCategory, section, selectedByCat]);

  // Mount WebGLRenderer + RoomEnvironment + OrbitControls ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(195, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: graphicsQuality !== 'low',
      alpha: false,
      powerPreference: graphicsQuality === 'low' ? 'low-power' : 'high-performance',
    });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const glName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(glName);

    const maxRatio = graphicsQuality === 'low' ? 1.0 : graphicsQuality === 'medium' ? 1.25 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.15 : maxRatio));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070d1b');
    scene.fog = new THREE.Fog('#070d1b', 7.5, 16.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(39, width / height, 0.1, 40);
    camera.position.set(2.38, 1.76, 3.18);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.05;
    controls.maxDistance = 5.8;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.35;

    cameraResetRef.current = () => {
      camera.position.set(2.38, 1.76, 3.18);
      controls.target.set(0, -0.05, 0);
      controls.update();
    };
    controls.target.set(0, -0.05, 0);

    // 3-point luxury studio lighting + dynamic colored rim light
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.0);
    const key = new THREE.DirectionalLight(0xfffbeb, 2.15);
    key.position.set(3.8, 6.0, 4.2);
    const warmFill = new THREE.PointLight(0xfde68a, 1.1, 10);
    warmFill.position.set(2.6, 0.15, 2.4);
    const rim = new THREE.PointLight(0x38bdf8, 3.1, 13);
    rim.position.set(-2.9, 2.0, -2.6);
    scene.add(hemi, key, warmFill, rim);

    // Multi-tier luxury metallic podium + grounded contact shadow disc
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.y = -0.96;

    const pedLower = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.66, 0.14, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.32,
        metalness: 0.82,
        clearcoat: 0.5,
      })
    );
    pedLower.position.y = -0.11;

    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.48, 0.2, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        roughness: 0.28,
        metalness: 0.78,
        clearcoat: 0.45,
      })
    );

    const pedTopPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.24, 0.03, 36),
      new THREE.MeshStandardMaterial({ color: 0x090f1d, roughness: 0.35, metalness: 0.65 })
    );
    pedTopPlate.position.y = 0.105;

    const contactShadowTex = createRadialSpriteTexture(
      'rgba(2, 6, 23, 0.88)',
      'rgba(2, 6, 23, 0.35)',
      'rgba(2, 6, 23, 0.0)',
      128
    );
    const contactShadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadowDisc.rotation.x = -Math.PI / 2;
    contactShadowDisc.position.y = 0.125;

    const pedRimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.5,
    });
    const pedRim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.04, 12, 48), pedRimMat);
    pedRim.rotation.x = Math.PI / 2;
    pedRim.position.y = 0.1;

    const pedOuterArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.024, 10, 48, Math.PI * 1.45),
      pedRimMat
    );
    pedOuterArc.rotation.x = Math.PI / 2;
    pedOuterArc.position.y = -0.02;

    pedestalGroup.add(pedLower, pedBase, pedTopPlate, contactShadowDisc, pedRim, pedOuterArc);

    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pedRimMat);
      stud.position.set(Math.cos(a) * 1.44, 0.02, Math.sin(a) * 1.44);
      pedestalGroup.add(stud);
    }
    scene.add(pedestalGroup);

    // Lightweight ambient floating studio particles (zero per-frame allocations)
    const particleCount = graphicsQuality === 'low' ? 24 : 48;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.3 + Math.random() * 1.9;
      const theta = Math.random() * Math.PI * 2;
      pPositions[i * 3] = Math.cos(theta) * r;
      pPositions[i * 3 + 1] = -0.6 + Math.random() * 2.5;
      pPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleTex = createRadialSpriteTexture(
      'rgba(255, 255, 255, 0.95)',
      'rgba(186, 230, 253, 0.45)',
      'rgba(186, 230, 253, 0.0)',
      64
    );
    const particleMat = new THREE.PointsMaterial({
      size: 0.11,
      map: particleTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xbae6fd,
    });
    const studioParticles = new THREE.Points(particleGeo, particleMat);
    scene.add(studioParticles);

    const showcaseRoot = new THREE.Group();
    showcaseRootRef.current = showcaseRoot;
    scene.add(showcaseRoot);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;
    let lastClock = 0;
    const renderLoop = () => {
      const t = clock.getElapsedTime();
      const dt = Math.min(0.05, Math.max(0.001, t - lastClock));
      lastClock = t;

      // Smoothly damp reveal pop-in scale & stage accent color
      const nextScale = THREE.MathUtils.damp(showcaseRoot.scale.x, 1, 10, dt);
      showcaseRoot.scale.setScalar(nextScale);

      STAGE_TARGET_COLOR.setHex(stageAccentHexRef.current);
      STAGE_CUR_COLOR.lerp(STAGE_TARGET_COLOR, Math.min(1, dt * 6));
      rim.color.copy(STAGE_CUR_COLOR);
      pedRimMat.color.copy(STAGE_CUR_COLOR);
      pedRimMat.emissive.copy(STAGE_CUR_COLOR);
      particleMat.color.copy(STAGE_CUR_COLOR).lerp(STAGE_WHITE_COLOR, 0.35);

      pedOuterArc.rotation.z = t * 0.45;
      studioParticles.rotation.y = t * 0.09;

      if (animateFnRef.current) animateFnRef.current(t);
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      cameraResetRef.current = null;
      showcaseRootRef.current = null;
      animateFnRef.current = null;
      disposeObject3D(scene);
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  // Swap only the active 3D sculpture inside showcaseRootRef cleanly on selection change
  useEffect(() => {
    const root = showcaseRootRef.current;
    if (!root) return;

    while (root.children.length > 0) {
      const child = root.children[0];
      root.remove(child);
      disposeObject3D(child);
    }

    root.scale.setScalar(0.84);
    revealPopRef.current += 1;

    if (section === 'crates') {
      stageAccentHexRef.current = CRATE_COLORS[selectedCrate].glow;
      const built = buildCrate3DGroup(selectedCrate);
      root.add(built.group);
      let openAngle = 0;
      animateFnRef.current = (t) => {
        const targetAngle = chestOpenRef.current ? -1.18 : 0;
        openAngle += (targetAngle - openAngle) * 0.12;
        built.lidPivot.rotation.x = openAngle;
        built.group.position.y = Math.sin(t * 2.2) * 0.08 + (chestOpenRef.current ? 0.06 : 0);
        built.gemMesh.rotation.y = t * 2.5;
        built.ringMesh.rotation.z = t * 1.1;
        built.treasureGroup.rotation.y = t * 1.8;
        built.treasureGroup.visible = openAngle < -0.1;
      };
    } else if (section === 'pet' && activeCosmeticItem) {
      stageAccentHexRef.current = RARITY_ACCENT_HEX[activeCosmeticItem.rarity];
      const built = buildPet3DGroup(activeCosmeticItem);
      root.add(built.group);
      animateFnRef.current = built.animate;
    } else if (activeCosmeticItem) {
      const isSecretLocked =
        !unlockedSet.has(activeCosmeticItem.id) && Boolean(activeCosmeticItem.hiddenUntilUnlocked);
      stageAccentHexRef.current = isSecretLocked
        ? activeCosmeticItem.leveledOnly
          ? 0x10b981
          : 0xf43f5e
        : RARITY_ACCENT_HEX[activeCosmeticItem.rarity];
      const built = buildCosmetic3DGroup(activeCosmeticItem, isSecretLocked);
      root.add(built.group);
      animateFnRef.current = built.animate;
    } else {
      stageAccentHexRef.current = 0x38bdf8;
      animateFnRef.current = null;
    }
  }, [activeCosmeticItem, section, selectedCrate, unlockedSet]);

  const crateCfg = CRATE_TIER_CONFIGS[selectedCrate];
  const isCrateLeveledLocked = Boolean(crateCfg.leveledOnly) && gameMode !== 'leveled';
  const crateOwned = crateInventory[selectedCrate] || 0;

  const navItems: { id: ShowcaseSection; label: string }[] = [
    { id: 'crates', label: 'Kutular' },
    { id: 'pet', label: `Pet (${ownershipSummary.byCategory.pet.owned}/${ownershipSummary.byCategory.pet.total})` },
    { id: 'hat', label: `Şapka (${ownershipSummary.byCategory.hat.owned})` },
    { id: 'glasses', label: `Gözlük (${ownershipSummary.byCategory.glasses.owned})` },
    { id: 'skin', label: `Renk (${ownershipSummary.byCategory.skin.owned})` },
    { id: 'trail', label: `İz (${ownershipSummary.byCategory.trail.owned})` },
    {
      id: 'suit',
      label: `Kostüm (${ownershipSummary.byCategory.suit.owned})`,
    },
    {
      id: 'special_suit',
      label: `Özel Kostüm (${ownershipSummary.byCategory.specialSuit.owned})`,
    },
    {
      id: 'black',
      label: `Siyah (${ownershipSummary.byCategory.black.owned}/${ownershipSummary.byCategory.black.total})`,
    },
    {
      id: 'special',
      label: `Özel (${ownershipSummary.byCategory.special.owned}/${ownershipSummary.byCategory.special.total})`,
    },
  ];

  const activeStageTitle =
    section === 'crates'
      ? crateCfg.name
      : activeCosmeticItem
        ? !unlockedSet.has(activeCosmeticItem.id) && activeCosmeticItem.hiddenUntilUnlocked
          ? '??? (Gizli Eşya)'
          : activeCosmeticItem.name
        : '3D Vitrin';
  const activeStageBadge =
    section === 'crates'
      ? crateCfg.badgeText || 'Kasa'
      : activeCosmeticItem
        ? RARITY_LABELS[activeCosmeticItem.rarity].label
        : 'Vitrin';

  return (
    <div className="flex flex-col gap-3">
      {/* Sub-navigation Switcher covering Crates, all Cosmetic Categories, Özel Kostüm, Siyah, and Special section */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 p-1 bg-slate-900/90 rounded-xl border border-slate-700/80">
        {navItems.map((tab, pillIdx) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSection(tab.id);
              setIsChestOpen(false);
            }}
            style={{ animationDelay: `${pillIdx * 20}ms` }}
            className={`animate-dolap-pill py-1.5 px-1.5 rounded-lg text-[10px] font-extrabold font-mono-num transition-all duration-200 cursor-pointer truncate whitespace-nowrap ${
              section === tab.id
                ? tab.id === 'special_suit'
                  ? 'bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-400 text-white shadow'
                  : tab.id === 'special'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                    : tab.id === 'black'
                      ? 'bg-zinc-950 text-purple-300 border border-purple-400 shadow'
                      : 'bg-cyan-400 text-slate-950 shadow'
                : tab.id === 'special_suit'
                  ? 'bg-gradient-to-r from-fuchsia-500/15 to-amber-500/15 text-fuchsia-200 border border-fuchsia-400/45 hover:text-white'
                  : tab.id === 'special'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-400/40 hover:text-amber-200'
                    : tab.id === 'black'
                      ? 'bg-zinc-950/80 text-purple-300 border border-purple-500/45 hover:text-purple-200'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Interactive 3D Canvas Stage (NO backdrop-blur over WebGL!) */}
      <div className="relative rounded-2xl border border-cyan-400/40 bg-slate-950 overflow-hidden shadow-xl shadow-slate-950/70">
        <div
          ref={mountRef}
          onClick={() => {
            if (section === 'crates') setIsChestOpen((p) => !p);
          }}
          className="w-full h-[215px] sm:h-[235px] landscape:h-[180px] touch-none overscroll-contain cursor-grab active:cursor-grabbing"
        />

        {/* Top Stage HUD: Active Item Title + Controls */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/90 max-w-[60%]">
            <div className="text-[11px] font-extrabold text-white truncate">{activeStageTitle}</div>
            <div className="text-[9px] font-bold text-cyan-300 uppercase tracking-wider truncate">
              {activeStageBadge}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => cameraResetRef.current?.()}
              className="pointer-events-auto p-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer transition-colors"
              title="Kamerayı Sıfırla"
              aria-label="Kamerayı Sıfırla"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {section === 'crates' && (
              <button
                type="button"
                onClick={() => setIsChestOpen((p) => !p)}
                className="pointer-events-auto px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-extrabold cursor-pointer transition-colors whitespace-nowrap"
              >
                {isChestOpen ? 'Kapağı Kapat' : 'Kapağı Aç / Bak'}
              </button>
            )}
          </div>
        </div>

        {/* Bottom Subtle Interaction Hint */}
        <div className="pointer-events-none absolute bottom-2 left-2.5">
          <span className="px-2 py-0.5 rounded bg-slate-900/85 border border-slate-800 text-[9px] font-semibold text-slate-300 inline-flex items-center gap-1">
            <RotateCw className="w-2.5 h-2.5 text-cyan-300" />
            Sürükle çevir · Yakınlaştır
          </span>
        </div>
      </div>

      {/* Section Controls & Quick Action Card */}
      {section === 'crates' ? (
        <div key="showcase-section-crates" className="flex flex-col gap-3 animate-dolap-tab">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {CRATE_TIER_ORDER.map((tier, idx) => {
              const cfg = CRATE_TIER_CONFIGS[tier];
              const owned = crateInventory[tier] || 0;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    setSelectedCrate(tier);
                    setIsChestOpen(false);
                  }}
                  style={{ animationDelay: `${Math.min(idx, 10) * 24}ms` }}
                  className={`animate-dolap-card p-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                    selectedCrate === tier
                      ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-sm shadow-cyan-500/20'
                      : 'bg-slate-800/75 border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600'
                  }`}
                >
                  <CartoonCrateVisual tier={tier} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-extrabold truncate">{cfg.name}</div>
                    <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono-num text-amber-300">
                      <span>{cfg.unitCost}F</span>
                      {owned > 0 && <span className="text-cyan-300 font-bold">x{owned}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-800/85 border border-slate-700/90 flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <CartoonCrateVisual tier={selectedCrate} size={36} />
                <div>
                  <div className="flex items-center gap-1.5 font-extrabold text-white text-sm">
                    <span>{crateCfg.name}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{crateCfg.description}</p>
                </div>
              </div>
              {crateOwned > 0 && (
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono-num text-xs font-bold shrink-0">
                  x{crateOwned}
                </span>
              )}
            </div>

            {isCrateLeveledLocked ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-emerald-500/40">
                <span className="text-[11px] font-semibold text-emerald-200">
                  Yalnızca Seviyeli modda açılır.
                </span>
                {onSwitchToLeveled && (
                  <button
                    type="button"
                    onClick={onSwitchToLeveled}
                    className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    Seviyeliye Geç
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onBuySingleCrate(selectedCrate)}
                  disabled={peanutBank < crateCfg.unitCost}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold font-mono-num inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    peanutBank >= crateCfg.unitCost
                      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer'
                      : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Çantaya +1 · {crateCfg.unitCost}F</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCrate(selectedCrate)}
                  disabled={peanutBank < crateCfg.unitCost}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold font-mono-num transition-colors whitespace-nowrap ${
                    peanutBank >= crateCfg.unitCost
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                      : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  1x Hemen Aç · {crateCfg.unitCost}F
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        (() => {
          const list = itemsByCategory[section];
          const active = activeCosmeticItem!;
          const isUnlocked = unlockedSet.has(active.id);
          const isEquipped = equipped[active.category] === active.id;
          const isDropOnly = Boolean(active.dropOnly);
          const isSecretLocked = !isUnlocked && Boolean(active.hiddenUntilUnlocked);
          const rarityMeta = RARITY_LABELS[active.rarity];

          return (
            <div key={`showcase-section-${section}`} className="flex flex-col gap-3 animate-dolap-tab">
              {section === 'special_suit' && (
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-fuchsia-950/75 via-rose-950/60 to-amber-950/55 border border-fuchsia-400/55 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-fuchsia-200">
                      Özel &amp; Nadir Kostümler
                    </div>
                    <div className="text-[10px] text-slate-300 truncate">
                      3D Vitrinden inceleyip satın alabilir veya Kırmızı / Özel Kasalardan çıkarabilirsin!
                    </div>
                  </div>
                </div>
              )}

              {section === 'special' && (
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/75 via-purple-950/60 to-slate-900 border border-amber-400/55 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-amber-300">
                      Özel İmparator Kasası (%12 Özel Düşüş)
                    </div>
                    <div className="text-[10px] text-slate-300 truncate">
                      Buradan yalnızca Kasa alınır; özel eşyaları 3D incele!
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCrate('special');
                      setSection('crates');
                      setIsChestOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    3D Kutu ({CRATE_TIER_CONFIGS.special.unitCost}F)
                  </button>
                </div>
              )}

              {section === 'black' && (
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-zinc-950 via-purple-950/55 to-slate-950 border border-purple-500/55 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-purple-300">
                      Siyah Koleksiyon (Tüm Parçalar Efsanevi!)
                    </div>
                    <div className="text-[10px] text-slate-300 truncate">
                      Obsidyen Taç, Kara Delik Vizörü, Kara Oniks, Gölge İmparator &amp; Gölge Kuzgunu.
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                {list.map((item, idx) => {
                  const unlocked = unlockedSet.has(item.id);
                  const secretLocked = !unlocked && Boolean(item.hiddenUntilUnlocked);
                  const eq = equipped[item.category] === item.id;
                  const rMeta = RARITY_LABELS[item.rarity];
                  return (
                    <button
                      key={`${section}-${item.id}`}
                      type="button"
                      onClick={() =>
                        setSelectedByCat((prev) => ({ ...prev, [section]: item.id }))
                      }
                      style={{ animationDelay: `${Math.min(idx, 12) * 26}ms` }}
                      className={`animate-dolap-card p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                        active.id === item.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-sm shadow-cyan-500/20'
                          : 'bg-slate-800/75 border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">
                        {secretLocked ? '???' : item.name}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[10px]">
                        <span className={rMeta.textClass}>
                          {secretLocked ? 'Gizli' : rMeta.label}
                        </span>
                        <span
                          className={`font-mono-num font-bold ${
                            eq
                              ? 'text-purple-300'
                              : unlocked
                                ? 'text-emerald-300'
                                : item.redCrateOnly
                                  ? 'text-rose-300'
                                  : item.leagueOnly
                                    ? 'text-amber-300'
                                    : item.trophyRoadOnly
                                      ? 'text-yellow-300'
                                      : item.dropOnly
                                        ? 'text-rose-300'
                                        : 'text-cyan-300'
                          }`}
                        >
                          {eq
                            ? 'Takılı'
                            : unlocked
                              ? 'Açık'
                              : item.redCrateOnly
                                ? 'Kırmızı'
                                : item.leagueOnly
                                  ? 'Lig'
                                  : item.trophyRoadOnly
                                    ? 'Kupa'
                                    : item.dropOnly
                                      ? 'Kutu'
                                      : `${item.cost}F`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/85 border border-slate-700/90 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span className="font-extrabold text-sm text-white truncate">
                      {isSecretLocked ? '??? (Gizli Kostüm)' : active.name}
                    </span>
                  </div>
                  <div className={`text-xs font-semibold mt-0.5 ${rarityMeta.textClass}`}>
                    {isSecretLocked
                      ? active.dropRateLabel || 'Sadece Kutudan Çıkar'
                      : isUnlocked
                        ? `${rarityMeta.label} · 3D İnceleme`
                        : active.redCrateOnly
                          ? `${rarityMeta.label} · Yalnızca Kırmızı Mitik Kasadan Çıkar`
                          : active.leagueOnly
                            ? `${rarityMeta.label} · ${active.dropRateLabel || 'Sezon Ligi Ödülü'}`
                            : active.trophyRoadOnly
                              ? `${rarityMeta.label} · ${active.dropRateLabel || 'Kupa Yolu Ödülü'}`
                              : isDropOnly
                                ? `${rarityMeta.label} · ${active.dropRateLabel || 'Yalnızca Kutulardan Çıkar'}`
                                : `${rarityMeta.label} · ${active.cost.toLocaleString('tr-TR')} Fıstık`}
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectOrBuyCosmetic(active)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                      isEquipped
                        ? 'bg-purple-500 hover:bg-purple-400 text-white'
                        : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {active.category === 'pet' || active.category === 'suit'
                            ? 'Takılı · Çıkar'
                            : 'Takılı'}
                        </span>
                      </>
                    ) : (
                      <span>Kuşan</span>
                    )}
                  </button>
                ) : active.redCrateOnly ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCrate('mythic');
                      setSection('crates');
                      setIsChestOpen(false);
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/65 text-rose-100 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Kırmızı Kasaya Git</span>
                  </button>
                ) : active.leagueOnly || active.trophyRoadOnly ? (
                  <div className="px-3 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 bg-slate-900/90 border border-amber-400/45 text-amber-200 whitespace-nowrap">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>{active.leagueOnly ? 'Lig Ödülü' : 'Kupa Ödülü'}</span>
                  </div>
                ) : isDropOnly ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSection('crates');
                      setIsChestOpen(false);
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Kutulara Git</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectOrBuyCosmetic(active)}
                    disabled={
                      peanutBank < active.cost ||
                      Boolean(active.leveledOnly && gameMode !== 'leveled')
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold font-mono-num inline-flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap ${
                      active.leveledOnly && gameMode !== 'leveled'
                        ? 'bg-slate-800 border border-emerald-500/40 text-emerald-300 cursor-not-allowed'
                        : peanutBank >= active.cost
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow'
                          : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {active.leveledOnly && gameMode !== 'leveled'
                        ? 'Seviyeli Modda'
                        : `Satın Al · ${active.cost.toLocaleString('tr-TR')}F`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}
