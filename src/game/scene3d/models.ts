import * as THREE from 'three';
import { IdCarta, NombreEdificio, NombreTalisman, UnidadEnMesa } from '../types';
import { createSleepZzzSprite, createStoneTexture } from './textures';

export interface CastleJewelState {
  nombre: NombreTalisman;
  estado: 'vacia' | 'inactiva' | 'activa' | 'rota';
}

const CATEGORY_HEX: Record<string, number> = {
  campeon: 0xef4444, // rojo
  lancero: 0x22c55e, // verde
  guardian: 0x22c55e, // verde
  muralla: 0x3b82f6, // azul
  torre: 0x3b82f6, // azul
  orin: 0xa855f7, // morado
  resucitadora: 0xa855f7, // morado
  ariete: 0xa855f7, // morado
  helia: 0xa855f7, // morado
  brisol: 0xa855f7, // morado
  nyra: 0xa855f7, // morado
  lunet: 0xa855f7, // morado
};

export function colorHexPorCarta(id: IdCarta): string {
  const num = CATEGORY_HEX[id] ?? 0xe2c680;
  return `#${num.toString(16).padStart(6, '0')}`;
}

export interface SharedSceneMats {
  stoneSolar: THREE.MeshStandardMaterial;
  stoneLunar: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  silver: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  roofSolar: THREE.MeshStandardMaterial;
  roofLunar: THREE.MeshStandardMaterial;
  shadowDisc: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
}

export function createSharedSceneMats(): SharedSceneMats {
  const texSol = createStoneTexture('#ccb287', '#6d5438');
  const texLun = createStoneTexture('#9ab1cc', '#3b4d6b');

  return {
    stoneSolar: new THREE.MeshStandardMaterial({ map: texSol, roughness: 0.72, metalness: 0.1 }),
    stoneLunar: new THREE.MeshStandardMaterial({ map: texLun, roughness: 0.66, metalness: 0.16 }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xf6c95b,
      roughness: 0.24,
      metalness: 0.88,
      emissive: 0x452600,
      emissiveIntensity: 0.36,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.22,
      metalness: 0.86,
      emissive: 0x10284d,
      emissiveIntensity: 0.3,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x3b4252,
      roughness: 0.38,
      metalness: 0.78,
    }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x523722, roughness: 0.84, metalness: 0.05 }),
    roofSolar: new THREE.MeshStandardMaterial({ color: 0xb64b24, roughness: 0.52, metalness: 0.18 }),
    roofLunar: new THREE.MeshStandardMaterial({ color: 0x264f91, roughness: 0.44, metalness: 0.26 }),
    shadowDisc: new THREE.MeshBasicMaterial({
      color: 0x050712,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
    textures: [texSol, texLun],
  };
}

function addContactShadow(group: THREE.Group, radius: number, mat: THREE.MeshBasicMaterial): void {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  group.add(disc);
}

const JEWEL_COLORS: Record<NombreTalisman, { color: number; emissive: number }> = {
  Aries: { color: 0xff6b6b, emissive: 0xdc2626 },
  Tauro: { color: 0x4ade80, emissive: 0x16a34a },
  'Cáncer': { color: 0x60a5fa, emissive: 0x2563eb },
  Leo: { color: 0xfacc15, emissive: 0xd97706 },
};

/** Construye un Castillo Gótico imponente con arbotantes, rosetón, agujas afiladas y las 4 joyas del talismán engastadas al frente. */
export function buildCastle(
  esSolar: boolean,
  mats: SharedSceneMats,
  jewels?: CastleJewelState[]
): THREE.Group {
  const g = new THREE.Group();
  const stone = esSolar ? mats.stoneSolar : mats.stoneLunar;
  const trim = esSolar ? mats.gold : mats.silver;
  const roof = esSolar ? mats.roofSolar : mats.roofLunar;
  const darkTrim = new THREE.MeshStandardMaterial({
    color: esSolar ? 0x2b1d17 : 0x13192b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const glowColor = esSolar ? 0xffd166 : 0x7dd3fc;
  const glowEmissive = esSolar ? 0xff8a1a : 0x3b82f6;

  addContactShadow(g, 2.45, mats.shadowDisc);

  // Basamento gótico escalonado con zócalo de pizarra oscura
  const plinthOuter = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.24, 2.65), darkTrim);
  plinthOuter.position.y = 0.12;
  plinthOuter.castShadow = true;
  plinthOuter.receiveShadow = true;
  g.add(plinthOuter);

  const plinthInner = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.28, 2.25), stone);
  plinthInner.position.y = 0.36;
  plinthInner.receiveShadow = true;
  g.add(plinthInner);

  // Cuerpo principal más alto y estilizado
  const keep = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.98, 1.56), stone);
  keep.position.y = 1.48;
  keep.castShadow = true;
  keep.receiveShadow = true;
  g.add(keep);

  // Arbotantes góticos laterales (flying buttresses)
  [-1, 1].forEach((side) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.55, 0.34), stone);
    pier.position.set(side * 1.42, 1.02, -0.36);
    pier.castShadow = true;
    g.add(pier);
    const pierCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.56, 4), darkTrim);
    pierCap.position.set(side * 1.42, 2.06, -0.36);
    pierCap.rotation.y = Math.PI / 4;
    g.add(pierCap);
    const archStrut = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.2), stone);
    archStrut.position.set(side * 1.18, 1.66, -0.36);
    archStrut.rotation.z = side * -0.42;
    g.add(archStrut);
  });

  // Molduras y cornisa con almenas puntiagudas (gabletes)
  const molding = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.7), darkTrim);
  molding.position.y = 2.44;
  g.add(molding);

  [-0.84, -0.42, 0, 0.42, 0.84].forEach((mx) => {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.2), stone);
    merlon.position.set(mx, 2.6, 0.72);
    g.add(merlon);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), darkTrim);
    pin.position.set(mx, 2.86, 0.72);
    pin.rotation.y = Math.PI / 4;
    g.add(pin);
  });

  // Portón ojival gótico con arco puntiagudo y rastrillo de hierro
  const winMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowEmissive,
    emissiveIntensity: 1.35,
    roughness: 0.18,
  });

  const gateRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.96, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f0c18, roughness: 0.95 })
  );
  gateRecess.position.set(0, 0.92, 0.79);
  g.add(gateRecess);

  const archPoint = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.52, 4), trim);
  archPoint.position.set(0, 1.56, 0.82);
  archPoint.scale.set(1.08, 1, 0.22);
  archPoint.rotation.y = Math.PI / 4;
  g.add(archPoint);

  [-0.22, 0, 0.22].forEach((bx) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.86, 6), mats.darkSteel);
    bar.position.set(bx, 0.9, 0.88);
    g.add(bar);
  });

  // Ventanas lanceta góticas iluminadas
  [-0.68, 0.68].forEach((wx) => {
    const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.08), winMat);
    lancet.position.set(wx, 1.54, 0.8);
    g.add(lancet);
    const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.22, 4), winMat);
    lTop.position.set(wx, 1.9, 0.8);
    lTop.rotation.y = Math.PI / 4;
    g.add(lTop);
  });

  // Gran Rosetón vitral sobre la puerta principal
  const roseBack = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), winMat);
  roseBack.position.set(0, 2.04, 0.8);
  g.add(roseBack);
  const roseRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 20), darkTrim);
  roseRim.position.set(0, 2.04, 0.81);
  g.add(roseRim);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.04), darkTrim);
    spoke.position.set(0, 2.04, 0.82);
    spoke.rotation.z = (i / 6) * Math.PI;
    g.add(spoke);
  }

  // Torres laterales esbeltas con agujas góticas octogonales, pináculos y gárgolas
  [-1.22, 1.22].forEach((tx, idx) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.68, 8), stone);
    tower.position.set(tx, 1.62, 0.26);
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 0.22, 8), darkTrim);
    collar.position.set(tx, 2.94, 0.26);
    g.add(collar);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.68, 8), roof);
    spire.position.set(tx, 3.84, 0.26);
    spire.castShadow = true;
    g.add(spire);

    // 4 mini pináculos alrededor de cada torre
    [0, 1, 2, 3].forEach((pi) => {
      const ang = (pi / 4) * Math.PI * 2 + Math.PI / 4;
      const mini = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 5), darkTrim);
      mini.position.set(tx + Math.cos(ang) * 0.44, 3.24, 0.26 + Math.sin(ang) * 0.44);
      g.add(mini);
    });

    const tWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.1), winMat);
    tWin.position.set(tx, 2.05, 0.68);
    g.add(tWin);

    // Gárgola / ménsula frontal
    const garg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.36), darkTrim);
    garg.position.set(tx, 2.86, 0.78);
    g.add(garg);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 6), trim);
    pole.position.set(tx, 4.92, 0.26);
    g.add(pole);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.24),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xdc2626 : 0x2563eb,
        emissive: esSolar ? 0x7f1d1d : 0x1e3a8a,
        emissiveIntensity: 0.42,
        side: THREE.DoubleSide,
      })
    );
    flag.position.set(tx + 0.25, 5.1, 0.26);
    flag.name = 'flag';
    flag.userData.phaseOffset = idx * 1.4;
    g.add(flag);
  });

  // Torreón central elevado + aguja catedralicia + cristal legendario orbital
  const crownBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.38, 1.12), stone);
  crownBase.position.y = 3.04;
  crownBase.castShadow = true;
  g.add(crownBase);

  const centerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.92, 6), darkTrim);
  centerRoof.position.y = 4.64;
  centerRoof.castShadow = true;
  g.add(centerRoof);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({
      color: esSolar ? 0xffe484 : 0xb3e8ff,
      emissive: glowEmissive,
      emissiveIntensity: 1.55,
      roughness: 0.14,
      metalness: 0.45,
    })
  );
  orb.position.y = 5.88;
  orb.name = 'crystal_orb';
  g.add(orb);

  const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 8, 28), trim);
  orbRing.position.y = 5.88;
  orbRing.rotation.x = Math.PI / 2.6;
  orbRing.name = 'crystal_ring';
  g.add(orbRing);

  // Gran emblema Solar o Lunar sobre el torreón superior
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 3.24, 0.64);
  crestGroup.name = 'castle_crest';
  if (esSolar) {
    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), winMat);
    sunDisc.rotation.x = Math.PI / 2;
    crestGroup.add(sunDisc);
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 24), trim);
    crestGroup.add(sunRing);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rayLen = i % 2 === 0 ? 0.24 : 0.14;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.05, rayLen, 4), trim);
      ray.position.set(Math.cos(ang) * (0.39 + rayLen * 0.35), Math.sin(ang) * (0.39 + rayLen * 0.35), 0);
      ray.rotation.z = ang - Math.PI / 2;
      crestGroup.add(ray);
    }
  } else {
    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.095, 10, 24, Math.PI * 1.45),
      trim
    );
    crescent.rotation.z = -Math.PI * 0.35;
    crestGroup.add(crescent);
    const moonGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.045, 8, 20, Math.PI * 1.42),
      winMat
    );
    moonGlow.position.z = 0.03;
    moonGlow.rotation.z = -Math.PI * 0.35;
    crestGroup.add(moonGlow);
    const moonStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), winMat);
    moonStar.position.set(0.16, 0.08, 0.06);
    crestGroup.add(moonStar);
  }
  g.add(crestGroup);

  // === LAS 4 JOYAS DEL TALISMÁN ENGASTADAS FÍSICAMENTE EN LA FACHADA DEL CASTILLO ===
  const defaultJewels: CastleJewelState[] = [
    { nombre: 'Aries', estado: 'vacia' },
    { nombre: 'Tauro', estado: 'vacia' },
    { nombre: 'Cáncer', estado: 'vacia' },
    { nombre: 'Leo', estado: 'vacia' },
  ];
  const listaJoyas = jewels && jewels.length === 4 ? jewels : defaultJewels;
  const xs = [-0.88, -0.34, 0.34, 0.88];
  const jewelBar = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 0.16), darkTrim);
  jewelBar.position.set(0, 2.52, 0.86);
  g.add(jewelBar);

  listaJoyas.forEach((j, idx) => {
    const palJ = JEWEL_COLORS[j.nombre];
    const x = xs[idx];

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.035, 8, 12), trim);
    bezel.position.set(x, 2.52, 0.96);
    g.add(bezel);

    const isActiva = j.estado === 'activa';
    const isInactiva = j.estado === 'inactiva';
    const isRota = j.estado === 'rota';

    const gemMat = isActiva
      ? new THREE.MeshStandardMaterial({
          color: palJ.color,
          emissive: palJ.emissive,
          emissiveIntensity: 1.9,
          roughness: 0.12,
          metalness: 0.35,
        })
      : isInactiva
        ? new THREE.MeshStandardMaterial({
            color: palJ.color,
            emissive: palJ.emissive,
            emissiveIntensity: 0.55,
            roughness: 0.28,
            metalness: 0.3,
          })
        : isRota
          ? new THREE.MeshStandardMaterial({
              color: 0x334155,
              emissive: 0x0f172a,
              emissiveIntensity: 0.15,
              roughness: 0.82,
              metalness: 0.2,
            })
          : new THREE.MeshStandardMaterial({
              color: 0x1e293b,
              roughness: 0.9,
              metalness: 0.1,
            });

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(isActiva ? 0.14 : 0.105, 0),
      gemMat
    );
    gem.position.set(x, 2.52, isActiva ? 1.01 : 0.97);
    gem.scale.set(1, 1.18, 0.72);
    if (isActiva) {
      gem.name = 'castle_active_gem';
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.022, 6, 18),
        new THREE.MeshBasicMaterial({ color: palJ.color, transparent: true, opacity: 0.85 })
      );
      aura.position.set(x, 2.52, 1.02);
      aura.name = 'castle_active_gem_ring';
      g.add(aura);
    }
    g.add(gem);
  });

  return g;
}

/** Construye cada edificio del pueblo con detalles artesanales. */
export function buildVillageBuilding(
  edificio: NombreEdificio,
  esSolar: boolean,
  activo: boolean,
  usado: boolean,
  mats: SharedSceneMats
): THREE.Group {
  const g = new THREE.Group();
  const stone = esSolar ? mats.stoneSolar : mats.stoneLunar;
  const roof = esSolar ? mats.roofSolar : mats.roofLunar;
  const accent = esSolar ? mats.gold : mats.silver;

  addContactShadow(g, 1.0, mats.shadowDisc);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.96, 0.18, 14),
    activo && !usado
      ? new THREE.MeshStandardMaterial({
          color: esSolar ? 0x996b33 : 0x3b5c92,
          roughness: 0.55,
          metalness: 0.3,
        })
      : new THREE.MeshStandardMaterial({ color: 0x353b4a, roughness: 0.86 })
  );
  base.position.y = 0.09;
  base.receiveShadow = true;
  g.add(base);

  if (edificio === 'Taller del Enano') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 0.82), stone);
    body.position.y = 0.56;
    body.castShadow = true;
    g.add(body);

    const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.6, 4), roof);
    roofMesh.rotation.y = Math.PI / 4;
    roofMesh.position.y = 1.24;
    roofMesh.castShadow = true;
    g.add(roofMesh);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 0.28), stone);
    chimney.position.set(0.34, 1.2, -0.18);
    chimney.castShadow = true;
    g.add(chimney);

    // Campana de hierro sobre la fragua + humo ascendente
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 4), mats.darkSteel);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(0, 0.88, 0.34);
    g.add(hood);

    const hearthFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.14), mats.darkSteel);
    hearthFrame.position.set(0, 0.42, 0.39);
    g.add(hearthFrame);

    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff5400,
        emissiveIntensity: activo && !usado ? 2.0 : 0.2,
      })
    );
    ember.position.set(0, 0.4, 0.44);
    g.add(ember);

    // Humo estilizado saliendo de la chimenea
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: activo && !usado ? 0.55 : 0.2,
      roughness: 0.95,
    });
    [0, 1, 2].forEach((si) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 + si * 0.04, 7, 7), smokeMat);
      puff.position.set(0.34 + si * 0.06, 1.78 + si * 0.24, -0.18);
      g.add(puff);
    });

    // Yunque frente al taller
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.16), mats.darkSteel);
    anvilBase.position.set(-0.36, 0.26, 0.56);
    g.add(anvilBase);
    const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.14), mats.silver);
    anvilTop.position.set(-0.36, 0.37, 0.56);
    g.add(anvilTop);

    // Canal de magma fundido, fuelle y lingotes apilados
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xff4500,
      emissiveIntensity: activo && !usado ? 1.55 : 0.22,
      roughness: 0.25,
    });
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.16), mats.darkSteel);
    trough.position.set(0.32, 0.23, 0.54);
    g.add(trough);
    const magma = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.11), magmaMat);
    magma.position.set(0.32, 0.27, 0.54);
    g.add(magma);

    const bellows = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 6), mats.darkWood);
    bellows.rotation.z = Math.PI / 2;
    bellows.position.set(-0.56, 0.42, 0.12);
    g.add(bellows);

    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 8), accent);
    gear.position.set(0.55, 0.62, 0.08);
    gear.rotation.y = Math.PI / 2;
    g.add(gear);

    [0, 0.12].forEach((ix) => {
      const ingot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.18), accent);
      ingot.position.set(0.42 - ix, 0.21, 0.36);
      g.add(ingot);
    });
  } else if (edificio === 'Catedral') {
    const nave = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.12, 0.98), stone);
    nave.position.y = 0.72;
    nave.castShadow = true;
    g.add(nave);

    // Contrafuertes laterales + ventanales góticos iluminados
    const lancetMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xffe994 : 0x99dcff,
      emissive: esSolar ? 0xffae24 : 0x3b82f6,
      emissiveIntensity: activo && !usado ? 1.35 : 0.15,
    });
    [-0.48, 0.48].forEach((bx) => {
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.52), stone);
      butt.position.set(bx, 0.58, 0.05);
      g.add(butt);

      const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.14), lancetMat);
      lancet.position.set(bx < 0 ? -0.43 : 0.43, 0.76, -0.2);
      g.add(lancet);

      // Agujas gemelas frontales
      const miniTower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.86, 6), stone);
      miniTower.position.set(bx * 0.72, 1.38, 0.34);
      g.add(miniTower);
      const miniSpire = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 6), roof);
      miniSpire.position.set(bx * 0.72, 2.02, 0.34);
      g.add(miniSpire);
    });

    const bellTower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.35, 1.56, 8), stone);
    bellTower.position.set(0, 1.32, -0.18);
    bellTower.castShadow = true;
    g.add(bellTower);

    // Campanario abierto con campana dorada
    const belfry = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 8, 1, true), mats.darkSteel);
    belfry.position.set(0, 2.18, -0.18);
    g.add(belfry);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 8), mats.gold);
    bell.position.set(0, 2.18, -0.18);
    g.add(bell);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.86, 8), accent);
    spire.position.set(0, 2.72, -0.18);
    spire.castShadow = true;
    g.add(spire);

    // Cruz/Estrella solar o lunar sobre el chapitel
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.055), accent);
    crossV.position.set(0, 3.36, -0.18);
    g.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.055), accent);
    crossH.position.set(0, 3.42, -0.18);
    g.add(crossH);

    // Portal ojival luminoso y escalinata
    const portal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.08), lancetMat);
    portal.position.set(0, 0.44, 0.5);
    g.add(portal);
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.24), stone);
    step.position.set(0, 0.2, 0.56);
    g.add(step);

    const rose = new THREE.Mesh(new THREE.CircleGeometry(0.25, 20), lancetMat);
    rose.position.set(0, 1.0, 0.5);
    g.add(rose);

    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 20), accent);
    roseRing.position.set(0, 1.0, 0.5);
    g.add(roseRing);
  } else {
    // Campo de entrenamiento con tienda a rayas, toldo, armero, farol, maniquí y diana
    const tent = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.04, 6), roof);
    tent.position.y = 0.68;
    tent.castShadow = true;
    g.add(tent);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.06, 0.36),
      new THREE.MeshStandardMaterial({ color: esSolar ? 0xf59e0b : 0x3b82f6, roughness: 0.6 })
    );
    awning.position.set(0, 0.72, 0.52);
    awning.rotation.x = 0.38;
    g.add(awning);

    const tentTrim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 6, 12), accent);
    tentTrim.rotation.x = Math.PI / 2;
    tentTrim.position.y = 0.2;
    g.add(tentTrim);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 6), mats.darkWood);
    pole.position.set(0.46, 0.96, 0.16);
    g.add(pole);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.3),
      new THREE.MeshStandardMaterial({
        color: activo && !usado ? (esSolar ? 0xf5a623 : 0x4fa6ff) : 0x5c6270,
        side: THREE.DoubleSide,
      })
    );
    flag.position.set(0.72, 1.6, 0.16);
    flag.name = 'flag';
    flag.userData.phaseOffset = 0.8;
    g.add(flag);

    // Empalizada de madera tras el campo de entrenamiento
    [-0.58, -0.34, -0.1, 0.14, 0.38, 0.6].forEach((px, idx) => {
      const stake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.07, 0.64 + (idx % 2) * 0.14, 6),
        mats.darkWood
      );
      stake.position.set(px, 0.4, -0.62);
      g.add(stake);
    });
    // Escudo colgado en el frente de la tienda
    const campShield = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8), accent);
    campShield.rotation.x = Math.PI / 2;
    campShield.position.set(0, 0.46, 0.44);
    g.add(campShield);

    // Armero lateral con espadas
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.12), mats.darkWood);
    rack.position.set(0.38, 0.44, 0.42);
    g.add(rack);
    [-0.1, 0, 0.1].forEach((sx) => {
      const sword = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.02), mats.silver);
      sword.position.set(0.38 + sx, 0.34, 0.44);
      sword.rotation.z = sx * 0.6;
      g.add(sword);
    });

    // Farol cálido colgando del poste
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe484,
        emissive: activo && !usado ? 0xff9d2e : 0x334155,
        emissiveIntensity: activo && !usado ? 1.5 : 0.15,
      })
    );
    lantern.position.set(0.5, 1.24, 0.28);
    g.add(lantern);

    // Maniquí de entrenamiento
    const dummyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.62, 6), mats.darkWood);
    dummyPost.position.set(0.06, 0.4, 0.62);
    g.add(dummyPost);
    const dummyArms = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.06), mats.darkWood);
    dummyArms.position.set(0.06, 0.56, 0.62);
    g.add(dummyArms);
    const dummyHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xc2955d, roughness: 0.85 })
    );
    dummyHead.position.set(0.06, 0.72, 0.62);
    g.add(dummyHead);

    // Diana de arquería
    const targetStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 6), mats.darkWood);
    targetStand.position.set(-0.48, 0.34, 0.44);
    g.add(targetStand);
    const targetDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
    );
    targetDisc.rotation.x = Math.PI / 2;
    targetDisc.position.set(-0.48, 0.56, 0.46);
    g.add(targetDisc);
    const bullseye = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.075, 10),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
    );
    bullseye.rotation.x = Math.PI / 2;
    bullseye.position.set(-0.48, 0.56, 0.465);
    g.add(bullseye);
  }

  if (!activo || usado) {
    g.scale.setScalar(0.88);
  }
  return g;
}

/** Construye una defensa en mesa (Muralla reforzada o Torre vigía) con base azul. */
export function buildDefenseMesh(
  id: IdCarta,
  esSolar: boolean,
  inutilizada: boolean,
  mats: SharedSceneMats
): THREE.Group {
  const g = new THREE.Group();
  const stone = esSolar ? mats.stoneSolar : mats.stoneLunar;
  const trim = new THREE.MeshStandardMaterial({
    color: CATEGORY_HEX[id] ?? 0x3b82f6,
    roughness: 0.34,
    metalness: 0.5,
    emissive: 0x0d2858,
    emissiveIntensity: inutilizada ? 0.05 : 0.48,
  });

  addContactShadow(g, 0.9, mats.shadowDisc);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.88, 0.16, 14), trim);
  base.position.y = 0.08;
  g.add(base);

  if (id === 'muralla') {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.42, inutilizada ? 0.46 : 1.04, 0.58), stone);
    wall.position.y = (inutilizada ? 0.46 : 1.04) / 2 + 0.16;
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);

    // Refuerzos de acero laterales
    [-0.58, 0.58].forEach((rx) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, inutilizada ? 0.48 : 1.06, 0.64), mats.darkSteel);
      rib.position.set(rx, (inutilizada ? 0.48 : 1.06) / 2 + 0.16, 0);
      g.add(rib);
    });

    if (!inutilizada) {
      [-0.48, 0, 0.48].forEach((mx) => {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.6), stone);
        merlon.position.set(mx, 1.33, 0);
        merlon.castShadow = true;
        g.add(merlon);
      });
    }
  } else {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.52, inutilizada ? 0.62 : 1.48, 10),
      stone
    );
    tower.position.y = (inutilizada ? 0.62 : 1.48) / 2 + 0.16;
    tower.castShadow = true;
    g.add(tower);

    if (!inutilizada) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.46, 0.18, 10), esSolar ? mats.gold : mats.silver);
      collar.position.y = 1.66;
      g.add(collar);

      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.58, 0.66, 10),
        esSolar ? mats.roofSolar : mats.roofLunar
      );
      cap.position.y = 2.04;
      cap.castShadow = true;
      g.add(cap);

      const win = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.28, 0.1),
        new THREE.MeshStandardMaterial({
          color: esSolar ? 0xffe484 : 0x99dcff,
          emissive: esSolar ? 0xff9d2e : 0x3b82f6,
          emissiveIntensity: 1.3,
        })
      );
      win.position.set(0, 1.15, 0.45);
      g.add(win);
    }
  }

  return g;
}

/** Construye una miniatura 3D estilizada (12–20 piezas) estilo Clash Royale para cada unidad. */
export function buildUnitPiece(
  unidad: UnidadEnMesa,
  esSolar: boolean,
  mats: SharedSceneMats
): THREE.Group {
  const g = new THREE.Group();
  const catColor = CATEGORY_HEX[unidad.id] ?? 0xe5b34c;
  const esHada =
    unidad.id === 'helia' ||
    unidad.id === 'brisol' ||
    unidad.id === 'nyra' ||
    unidad.id === 'lunet';

  addContactShadow(g, 0.72, mats.shadowDisc);

  // Pedestal escalonado con aro metálico de categoría
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.68, 0.16, 20),
    new THREE.MeshStandardMaterial({
      color: catColor,
      roughness: 0.3,
      metalness: 0.62,
      emissive: catColor,
      emissiveIntensity: 0.32,
    })
  );
  pedestal.position.y = 0.08;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  g.add(pedestal);

  const pedInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.52, 0.05, 20),
    mats.darkSteel
  );
  pedInner.position.y = 0.165;
  g.add(pedInner);

  const skin = new THREE.MeshStandardMaterial({ color: 0xf4d2b4, roughness: 0.68 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const glowEyeMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xffe484 : 0x99e0ff,
    emissive: esSolar ? 0xffae24 : 0x3b82f6,
    emissiveIntensity: 1.5,
  });
  const teamMain = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xd97706 : 0x2563eb,
    roughness: 0.45,
    metalness: 0.35,
  });
  const teamDark = new THREE.MeshStandardMaterial({
    color: esSolar ? 0x7c2d12 : 0x1e3a8a,
    roughness: 0.62,
    metalness: 0.18,
  });
  const accentMat = esSolar ? mats.gold : mats.silver;

  const fig = new THREE.Group();
  fig.position.y = 0.18;
  fig.name = 'unit_figure';

  if (esHada) {
    // === HADA CELESTIAL ALADA ===
    const dressColor = esSolar ? 0xf59e0b : 0x60a5fa;
    const dressGlow = esSolar ? 0xff6b00 : 0x3b82f6;
    const skirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.58, 12),
      new THREE.MeshStandardMaterial({
        color: dressColor,
        emissive: dressGlow,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    skirt.position.y = 0.66;
    skirt.castShadow = true;
    fig.add(skirt);

    // Pétalos de la falda
    const petalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.06, 6, 10),
      accentMat
    );
    petalRing.rotation.x = Math.PI / 2;
    petalRing.position.y = 0.86;
    fig.add(petalRing);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.28, 10),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xfef3c7 : 0xe0f2fe,
        emissive: dressGlow,
        emissiveIntensity: 0.3,
        roughness: 0.3,
      })
    );
    torso.position.y = 0.98;
    fig.add(torso);

    // Cabeza con pelo luminoso y ojos expresivos
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skin);
    head.position.y = 1.24;
    fig.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xfde047 : 0xc4b5fd,
        emissive: esSolar ? 0xb45309 : 0x5b21b6,
        emissiveIntensity: 0.35,
        roughness: 0.45,
      })
    );
    hair.position.set(0, 1.27, -0.02);
    fig.add(hair);

    // Halo astral sobre la coronilla
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.024, 6, 20),
      new THREE.MeshBasicMaterial({ color: esSolar ? 0xffe484 : 0xbae6fd })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.54;
    fig.add(halo);

    [-0.065, 0.065].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
      eye.position.set(ex, 1.23, 0.175);
      fig.add(eye);
    });

    // Alas iridiscentes dobles (superiores e inferiores) para aleteo
    const wingMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xfff5cc : 0xe0f7ff,
      emissive: esSolar ? 0xffbb33 : 0x60a5fa,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    });
    const wingL = new THREE.Group();
    wingL.position.set(-0.1, 1.04, -0.1);
    wingL.name = 'wing_l';
    const wLT = new THREE.Mesh(new THREE.CircleGeometry(0.32, 10), wingMat);
    wLT.scale.set(1.3, 0.78, 1);
    wLT.position.set(-0.32, 0.12, 0);
    wLT.rotation.z = 0.25;
    wingL.add(wLT);
    const wLB = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8), wingMat);
    wLB.scale.set(1.1, 0.7, 1);
    wLB.position.set(-0.22, -0.14, 0);
    wLB.rotation.z = -0.35;
    wingL.add(wLB);
    fig.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.1, 1.04, -0.1);
    wingR.name = 'wing_r';
    const wRT = new THREE.Mesh(new THREE.CircleGeometry(0.32, 10), wingMat);
    wRT.scale.set(1.3, 0.78, 1);
    wRT.position.set(0.32, 0.12, 0);
    wRT.rotation.z = -0.25;
    wingR.add(wRT);
    const wRB = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8), wingMat);
    wRB.scale.set(1.1, 0.7, 1);
    wRB.position.set(0.22, -0.14, 0);
    wRB.rotation.z = 0.35;
    wingR.add(wRB);
    fig.add(wingR);

    // Varita estelar
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), accentMat);
    wand.position.set(0.28, 0.98, 0.16);
    wand.rotation.z = -0.45;
    fig.add(wand);
    const starTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glowEyeMat);
    starTip.position.set(0.42, 1.24, 0.16);
    fig.add(starTip);
  } else if (unidad.id === 'campeon') {
    // === ORIÓN — CAMPEÓN LEGENDARIO ===
    // Piernas / grebas blindadas
    [-0.14, 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 8), mats.darkSteel);
      leg.position.set(lx, 0.17, 0);
      leg.castShadow = true;
      fig.add(leg);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.24), accentMat);
      boot.position.set(lx, 0.05, 0.04);
      fig.add(boot);
    });

    // Capa heroica en dos tonos que ondea
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 1.02),
      new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        emissive: 0x450a0a,
        emissiveIntensity: 0.25,
        roughness: 0.62,
        side: THREE.DoubleSide,
      })
    );
    cape.position.set(0, 0.64, -0.28);
    cape.rotation.x = 0.2;
    cape.name = 'cape';
    fig.add(cape);

    // Coraza y cinturón
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.23, 0.68, 10), accentMat);
    torso.position.y = 0.66;
    torso.castShadow = true;
    fig.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.36), teamDark);
    chestPlate.position.set(0, 0.72, 0.06);
    fig.add(chestPlate);

    const chestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glowEyeMat);
    chestStar.position.set(0, 0.72, 0.26);
    fig.add(chestStar);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 10), mats.darkWood);
    belt.position.y = 0.38;
    fig.add(belt);

    // Hombreras reales (pauldrons)
    [-0.36, 0.36].forEach((px) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), accentMat);
      pauldron.position.set(px, 0.88, 0);
      pauldron.scale.set(1.1, 0.85, 1);
      pauldron.castShadow = true;
      fig.add(pauldron);
    });

    // Yelmo con visor brillante y cresta alada roja
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), accentMat);
    helm.position.y = 1.2;
    helm.castShadow = true;
    fig.add(helm);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.12), glowEyeMat);
    visor.position.set(0, 1.19, 0.2);
    fig.add(visor);

    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.44, 5),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4 })
    );
    crest.position.set(0, 1.5, -0.04);
    crest.rotation.x = -0.25;
    fig.add(crest);

    // Aletas laterales doradas en el casco
    [-0.24, 0.24].forEach((wx) => {
      const helmWing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xb45309, emissiveIntensity: 0.35 }));
      helmWing.position.set(wx, 1.28, -0.02);
      helmWing.rotation.z = wx < 0 ? 0.5 : -0.5;
      fig.add(helmWing);
    });

    // Brazo + Espadón legendario articulado (para animación de tajo Persona 3)
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.38, 0.78, 0.06);
    weaponPivot.name = 'weapon_pivot';

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 8), mats.darkSteel);
    arm.position.set(0, -0.08, 0.1);
    arm.rotation.x = 0.7;
    weaponPivot.add(arm);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6), mats.darkWood);
    grip.position.set(0.06, 0.06, 0.22);
    weaponPivot.add(grip);

    const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.09), accentMat);
    crossguard.position.set(0.06, 0.22, 0.22);
    weaponPivot.add(crossguard);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.045), mats.silver);
    blade.position.set(0.06, 0.82, 0.22);
    blade.castShadow = true;
    weaponPivot.add(blade);

    const edgeGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.05, 0.018),
      new THREE.MeshBasicMaterial({ color: esSolar ? 0xffd166 : 0x7dd3fc, transparent: true, opacity: 0.72 })
    );
    edgeGlow.position.set(0.06, 0.82, 0.22);
    weaponPivot.add(edgeGlow);

    weaponPivot.rotation.z = -0.22;
    weaponPivot.rotation.x = -0.15;
    fig.add(weaponPivot);
  } else if (unidad.id === 'guardian') {
    // === GUARDIÁN DEL ESCUDO ===
    [-0.13, 0.13].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.3, 8), mats.darkSteel);
      leg.position.set(lx, 0.15, 0);
      fig.add(leg);
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.62, 10), teamMain);
    torso.position.y = 0.58;
    torso.castShadow = true;
    fig.add(torso);

    const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.34), accentMat);
    tabard.position.set(0, 0.48, 0.02);
    fig.add(tabard);

    [-0.31, 0.31].forEach((px) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), mats.silver);
      sh.position.set(px, 0.8, 0);
      fig.add(sh);
    });

    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), mats.silver);
    helm.position.y = 1.08;
    helm.castShadow = true;
    fig.add(helm);

    const prestando = Boolean(unidad.prestandoEscudoUid);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.07, 0.1),
      unidad.cubriendoUid || prestando ? glowEyeMat : eyeMat
    );
    visor.position.set(0, 1.07, 0.18);
    fig.add(visor);

    const plume = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.22, 0.34),
      new THREE.MeshStandardMaterial({
        color: unidad.cubriendoUid ? 0x3b82f6 : prestando ? 0x06b6d4 : 0x22c55e,
        roughness: 0.6,
      })
    );
    plume.position.set(0, 1.32, -0.02);
    fig.add(plume);

    // Gran escudo torre con emblema (se proyecta al aliado cuando presta el escudo)
    if (!prestando) {
      const shieldMat = new THREE.MeshStandardMaterial({
        color: unidad.cubriendoUid ? 0x60a5fa : 0x16a34a,
        emissive: unidad.cubriendoUid ? 0x2563eb : 0x14532d,
        emissiveIntensity: unidad.cubriendoUid ? 0.95 : 0.28,
        roughness: 0.28,
        metalness: 0.72,
      });
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.76, 0.11), shieldMat);
      shield.position.set(-0.08, 0.58, 0.34);
      shield.castShadow = true;
      fig.add(shield);

      const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.13), accentMat);
      shieldRim.position.set(-0.08, 0.94, 0.34);
      fig.add(shieldRim);
      const shieldEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
      shieldEmblem.position.set(-0.08, 0.62, 0.41);
      fig.add(shieldEmblem);
    } else {
      // Silueta translúcida donde debería ir su escudo (indica que está indefenso pero puede atacar)
      const ghostShield = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.7, 0.06),
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.16,
          wireframe: true,
        })
      );
      ghostShield.position.set(-0.08, 0.58, 0.34);
      fig.add(ghostShield);
    }

    // Alabarda articulada
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.36, 0.66, 0.05);
    weaponPivot.name = 'weapon_pivot';
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.28, 6), mats.darkWood);
    shaft.position.y = 0.2;
    weaponPivot.add(shaft);
    const axe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.05), mats.silver);
    axe.position.set(0.12, 0.72, 0);
    weaponPivot.add(axe);
    fig.add(weaponPivot);
  } else if (unidad.id === 'lancero') {
    // === ARQUERO / ARQUEROS GEMELOS ===
    const offsets = unidad.arquerosGemelos ? [-0.26, 0.26] : [0];
    if (unidad.arquerosGemelos) {
      const twinRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.035, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 })
      );
      twinRing.rotation.x = Math.PI / 2;
      twinRing.position.y = 0.05;
      fig.add(twinRing);
    }

    offsets.forEach((ox) => {
      const sub = new THREE.Group();
      sub.position.x = ox;
      if (unidad.arquerosGemelos) sub.scale.setScalar(0.86);

      // Botas y capa esmeralda
      [-0.08, 0.08].forEach((lx) => {
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 6), mats.darkWood);
        boot.position.set(lx, 0.12, 0);
        sub.add(boot);
      });

      const cloakMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.66, 8), cloakMat);
      body.position.y = 0.48;
      body.castShadow = true;
      sub.add(body);

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.08, 8), mats.darkWood);
      belt.position.y = 0.42;
      sub.add(belt);

      // Carcaj con flechas emplumadas a la espalda
      const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.42, 8), mats.darkWood);
      quiver.position.set(-0.1, 0.72, -0.18);
      quiver.rotation.z = 0.35;
      sub.add(quiver);
      [-0.03, 0.03].forEach((fx) => {
        const fletch = new THREE.Mesh(
          new THREE.ConeGeometry(0.03, 0.12, 4),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        fletch.position.set(-0.17 + fx, 0.96, -0.18);
        sub.add(fletch);
      });

      // Cabeza y capucha puntiaguda de guardabosques
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin);
      head.position.y = 0.92;
      sub.add(head);

      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 8), cloakMat);
      hood.position.set(0, 1.07, -0.05);
      hood.rotation.x = -0.3;
      sub.add(hood);

      [-0.05, 0.05].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
        eye.position.set(ex, 0.91, 0.145);
        sub.add(eye);
      });

      // Arco recurvado + cuerda tensada + flecha lista
      const bowPivot = new THREE.Group();
      bowPivot.position.set(0.2, 0.62, 0.18);
      bowPivot.name = 'weapon_pivot';

      const bow = new THREE.Mesh(
        new THREE.TorusGeometry(0.29, 0.032, 6, 16, Math.PI),
        mats.darkWood
      );
      bow.rotation.z = -Math.PI / 2;
      bowPivot.add(bow);

      const string = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.58, 4),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      string.position.x = -0.02;
      bowPivot.add(string);

      const arrow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.54, 5),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0x854d0e, emissiveIntensity: 0.4 })
      );
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0.08, 0, 0.16);
      bowPivot.add(arrow);

      sub.add(bowPivot);
      fig.add(sub);
    });
  } else if (unidad.id === 'orin') {
    // === ENANO HERRERO CON MARTILLO RÚNICO ===
    [-0.14, 0.14].forEach((lx) => {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 8), mats.darkWood);
      boot.position.set(lx, 0.11, 0);
      fig.add(boot);
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.54, 10), teamMain);
    body.position.y = 0.42;
    body.castShadow = true;
    fig.add(body);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.12), accentMat);
    buckle.position.set(0, 0.28, 0.28);
    fig.add(buckle);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), skin);
    head.position.y = 0.82;
    fig.add(head);

    // Gran barba trenzada
    const beardMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xb45309 : 0xcbd5e1,
      roughness: 0.8,
    });
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 8), beardMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.6, 0.18);
    fig.add(beard);

    // Casco con cuernos
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      mats.darkSteel
    );
    helm.position.y = 0.86;
    fig.add(helm);

    [-0.22, 0.22].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 6), mats.silver);
      horn.position.set(hx, 1.0, 0.02);
      horn.rotation.z = hx < 0 ? 0.72 : -0.72;
      fig.add(horn);
    });

    // Martillo rúnico gigante articulado
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.36, 0.56, 0.1);
    weaponPivot.name = 'weapon_pivot';

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.94, 8), mats.darkWood);
    handle.position.y = 0.22;
    weaponPivot.add(handle);

    const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.26), mats.darkSteel);
    hammerHead.position.set(0, 0.64, 0);
    hammerHead.castShadow = true;
    weaponPivot.add(hammerHead);

    [-0.23, 0.23].forEach((rx) => {
      const rune = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.18, 0.18),
        new THREE.MeshStandardMaterial({
          color: esSolar ? 0xffb347 : 0x7dd3fc,
          emissive: esSolar ? 0xff5e00 : 0x2563eb,
          emissiveIntensity: 1.5,
        })
      );
      rune.position.set(rx, 0.64, 0);
      weaponPivot.add(rune);
    });

    weaponPivot.rotation.z = -0.35;
    fig.add(weaponPivot);
  } else {
    // === RESUCITADORA (AURELIA / SELENA) ===
    const robe = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.98, 12),
      new THREE.MeshStandardMaterial({
        color: 0x6b21a8,
        emissive: 0x3b0764,
        emissiveIntensity: 0.25,
        roughness: 0.54,
      })
    );
    robe.position.y = 0.5;
    robe.castShadow = true;
    fig.add(robe);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.18, 10), accentMat);
    sash.position.y = 0.62;
    fig.add(sash);

    const mantle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 8, 16), teamMain);
    mantle.rotation.x = Math.PI / 2;
    mantle.position.y = 0.94;
    fig.add(mantle);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), skin);
    head.position.y = 1.14;
    fig.add(head);

    const veil = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.55 })
    );
    veil.position.set(0, 1.24, -0.05);
    veil.rotation.x = -0.22;
    fig.add(veil);

    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 16), accentMat);
    crown.rotation.x = Math.PI / 2.2;
    crown.position.y = 1.3;
    fig.add(crown);

    [-0.055, 0.055].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), glowEyeMat);
      eye.position.set(ex, 1.13, 0.16);
      fig.add(eye);
    });

    // Báculo lunar con gema esmeralda levitante
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.32, 0.62, 0.12);
    weaponPivot.name = 'weapon_pivot';

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.34, 8), accentMat);
    staff.position.y = 0.1;
    weaponPivot.add(staff);

    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.03, 6, 16, Math.PI * 1.45),
      accentMat
    );
    crescent.position.y = 0.84;
    crescent.rotation.z = -0.6;
    weaponPivot.add(crescent);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
      })
    );
    gem.position.y = 0.86;
    gem.name = 'floating_gem';
    weaponPivot.add(gem);

    fig.add(weaponPivot);
  }

  // === ACENTOS CÓSMICOS (anillo orbital astral y runas sobre pedestal) ===
  const cosmicColor = esSolar ? 0xffd166 : 0x7dd3fc;
  const cosmicHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.022, 6, 28),
    new THREE.MeshBasicMaterial({
      color: cosmicColor,
      transparent: true,
      opacity: unidad.id === 'campeon' ? 0.9 : 0.48,
    })
  );
  cosmicHalo.name = 'cosmic_ring';
  if (unidad.id === 'campeon') {
    cosmicHalo.position.set(0, 1.02, -0.18);
    cosmicHalo.scale.setScalar(1.18);
    fig.add(cosmicHalo);
  } else if (!esHada) {
    cosmicHalo.rotation.x = Math.PI / 2;
    cosmicHalo.position.set(0, 0.22, 0);
    cosmicHalo.scale.setScalar(1.15);
    g.add(cosmicHalo);
  }

  // Estrellas orbitales sutiles para dar presencia celestial
  const starDotMat = new THREE.MeshBasicMaterial({
    color: esSolar ? 0xfff3b0 : 0xdbeafe,
  });
  const numStars = unidad.id === 'campeon' ? 4 : 2;
  for (let si = 0; si < numStars; si++) {
    const ang = (si / numStars) * Math.PI * 2;
    const starDot = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), starDotMat);
    starDot.position.set(Math.cos(ang) * 0.62, 0.62 + (si % 2) * 0.42, Math.sin(ang) * 0.62);
    starDot.name = 'cosmic_star';
    starDot.userData.starAngle = ang;
    g.add(starDot);
  }

  g.add(fig);
  return g;
}

/**
 * Construye el modelo 3D majestuoso del Legendario celestial descansando tras su castillo:
 * - Kopos (Solar): lobo/perro celestial blanco con melena solar dorada y aureola de sol.
 * - Neevas (Lunar): lobo/perro celestial blanco con crin plateada/azul y creciente lunar.
 */
export function buildLegendaryGuardian(esSolar: boolean, mats: SharedSceneMats): THREE.Group {
  const g = new THREE.Group();
  const whiteFur = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.48,
    metalness: 0.1,
    emissive: esSolar ? 0x4a2f0b : 0x10284d,
    emissiveIntensity: 0.22,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xffcb47 : 0x93c5fd,
    emissive: esSolar ? 0xff7b00 : 0x2563eb,
    emissiveIntensity: 0.72,
    roughness: 0.3,
    metalness: 0.45,
  });
  const trim = esSolar ? mats.gold : mats.silver;
  const eyeGlow = new THREE.MeshBasicMaterial({
    color: esSolar ? 0xffe484 : 0xb3e8ff,
  });

  addContactShadow(g, 2.35, mats.shadowDisc);

  // Cojín astral suave integrado dentro del altar griego
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.92, 0.24, 16),
    new THREE.MeshStandardMaterial({
      color: esSolar ? 0x6b2c1a : 0x1d2b58,
      roughness: 0.72,
      metalness: 0.12,
    })
  );
  cushion.position.y = 0.12;
  cushion.receiveShadow = true;
  g.add(cushion);

  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.065, 8, 32), trim);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.y = 0.24;
  g.add(daisRing);

  // Cuerpo del lobo/perro celestial DURMIENDO plácidamente sobre el altar griego
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.24;
  bodyRoot.name = 'legendary_body';

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.38, 8, 14), whiteFur);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.52, -0.1);
  torso.scale.set(1.06, 0.9, 1.0);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Melena / collar celestial esponjoso
  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.86, 14, 12), maneMat);
  mane.scale.set(1.08, 0.88, 0.86);
  mane.position.set(0, 0.72, 0.52);
  mane.castShadow = true;
  bodyRoot.add(mane);

  // Patas delanteras cruzadas/apoyadas delante para descansar la cabeza
  [-0.42, 0.42].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.96, 6, 10), whiteFur);
    leg.rotation.x = Math.PI / 2;
    leg.rotation.z = lx < 0 ? -0.18 : 0.18;
    leg.position.set(lx, 0.19, 0.98);
    leg.castShadow = true;
    bodyRoot.add(leg);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 8), trim);
    paw.scale.set(1, 0.55, 1.25);
    paw.position.set(lx * 0.82, 0.12, 1.52);
    bodyRoot.add(paw);
  });

  // Patas traseras recogidas
  [-0.6, 0.6].forEach((lx) => {
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), whiteFur);
    hip.scale.set(0.86, 0.76, 1.28);
    hip.position.set(lx, 0.38, -0.68);
    bodyRoot.add(hip);
  });

  // Cabeza baja apoyada entre las patas, con ojos cerrados serenos
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), whiteFur);
  head.position.set(0.06, 0.72, 1.08);
  head.rotation.x = 0.24;
  head.rotation.z = -0.1;
  head.castShadow = true;
  bodyRoot.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.46), whiteFur);
  snout.position.set(0.1, 0.58, 1.46);
  snout.rotation.x = 0.2;
  bodyRoot.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.darkSteel);
  nose.position.set(0.11, 0.6, 1.7);
  bodyRoot.add(nose);

  // Ojos cerrados (medias lunas oscuras)
  const closedEyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  [-0.16, 0.16].forEach((ex) => {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.05), closedEyeMat);
    lid.position.set(0.06 + ex, 0.78, 1.48);
    lid.rotation.z = ex < 0 ? 0.18 : -0.18;
    bodyRoot.add(lid);
  });

  // Orejas relajadas hacia los lados (etiquetadas para ligero temblor al soñar)
  [-0.31, 0.31].forEach((ex, ei) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), whiteFur);
    ear.position.set(0.06 + ex, 1.08, 0.96);
    ear.rotation.z = ex < 0 ? 0.52 : -0.52;
    ear.rotation.x = -0.25;
    ear.name = ei === 0 ? 'ear_l' : 'ear_r';
    ear.userData.baseRotZ = ex < 0 ? 0.52 : -0.52;
    bodyRoot.add(ear);
  });

  // Cola astral curvada abrazando el cuerpo
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.38, 8), maneMat);
  tail.position.set(0.68, 0.44, -0.78);
  tail.rotation.set(0.8, 0.45, -1.15);
  tail.name = 'legendary_tail';
  bodyRoot.add(tail);

  // Aureola solar (Kopos) o creciente lunar gigante (Neevas) flotando serena sobre su lomo
  const aura = new THREE.Group();
  aura.position.set(0, 1.38, 0.25);
  aura.name = 'legendary_aura';
  if (esSolar) {
    const sunHalo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.065, 8, 32), trim);
    aura.add(sunHalo);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.032, 6, 28), eyeGlow);
    aura.add(innerRing);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 4), maneMat);
      spike.position.set(Math.cos(ang) * 1.12, Math.sin(ang) * 1.12, 0);
      spike.rotation.z = ang - Math.PI / 2;
      aura.add(spike);
    }
  } else {
    const moonHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.11, 8, 28, Math.PI * 1.45),
      trim
    );
    moonHalo.rotation.z = -Math.PI * 0.3;
    aura.add(moonHalo);
    const innerArc = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 6, 24), eyeGlow);
    aura.add(innerArc);
    const crestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), eyeGlow);
    crestStar.position.set(0.58, 0.52, 0);
    aura.add(crestStar);
  }
  bodyRoot.add(aura);

  // Orbes de sueño flotando y orbitando suavemente alrededor de la cabeza dormida
  const dreamColors = esSolar ? [0xffe484, 0xfbbf24, 0xe879f9] : [0xbae6fd, 0xc084fc, 0x818cf8];
  dreamColors.forEach((dc, oi) => {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 + (oi === 0 ? 0.035 : 0), 10, 8),
      new THREE.MeshBasicMaterial({
        color: dc,
        transparent: true,
        opacity: 0.85,
      })
    );
    orb.position.set(0.2, 1.55 + oi * 0.25, 0.9);
    orb.name = 'dream_orb';
    orb.userData.orbIndex = oi;
    bodyRoot.add(orb);
  });

  // Sprites "Z" flotando sobre la cabeza del legendario dormido
  const zColor = esSolar ? '#fde68a' : '#d8b4fe';
  ['Z', 'z', 'z'].forEach((glyph, zi) => {
    const zSp = createSleepZzzSprite(glyph, zColor);
    zSp.scale.setScalar(0.62 - zi * 0.12);
    zSp.position.set(0.35 + zi * 0.28, 1.4 + zi * 0.42, 1.25);
    zSp.name = 'sleep_z';
    zSp.userData.zIndex = zi;
    zSp.userData.baseY = 1.4 + zi * 0.42;
    bodyRoot.add(zSp);
  });

  g.add(bodyRoot);
  return g;
}

/**
 * Altar monumental de estilo griego y divino integrado al costado del tablero para el Legendario durmiente.
 * Elevado en plataforma escalonada con pilastras jónicas, arco de laurel dorado, ánforas sagradas y anillo rúnico.
 */
export function buildGreekAltar(esSolar: boolean, mats: SharedSceneMats): THREE.Group {
  const g = new THREE.Group();

  const marble = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xf8f1e3 : 0xe7effa,
    roughness: 0.34,
    metalness: 0.1,
    emissive: esSolar ? 0x3b2208 : 0x102042,
    emissiveIntensity: 0.18,
  });
  const marbleDark = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xd9c7a7 : 0xb1c3db,
    roughness: 0.48,
    metalness: 0.12,
  });
  const trim = esSolar ? mats.gold : mats.silver;
  const glowMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xffe484 : 0xa5e4ff,
    emissive: esSolar ? 0xff8a1a : 0x6366f1,
    emissiveIntensity: 1.75,
    roughness: 0.18,
  });
  const purpleSourceMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.9,
    roughness: 0.18,
  });

  // Cimiento profundo de mármol que eleva majestuosamente el altar sin flotar jamás
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.35, 6.45), marbleDark);
  foundation.position.y = -1.16;
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  g.add(foundation);

  // Friso ornamental en la cara lateral del pedestal
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(6.14, 0.16, 6.58), trim);
  plinthTrim.position.y = -0.02;
  g.add(plinthTrim);

  // Estilóbato escalonado clásico (4 escalones para mayor altura divina)
  [
    { w: 5.75, d: 6.15, h: 0.24, y: 0.12 },
    { w: 5.3, d: 5.7, h: 0.22, y: 0.35 },
    { w: 4.85, d: 5.25, h: 0.22, y: 0.57 },
    { w: 4.45, d: 4.85, h: 0.22, y: 0.79 },
  ].forEach((step, idx) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(step.w, step.h, step.d), marble);
    slab.position.y = step.y;
    slab.receiveShadow = true;
    slab.castShadow = true;
    g.add(slab);

    if (idx === 1 || idx === 3) {
      const border = new THREE.Mesh(new THREE.BoxGeometry(step.w + 0.1, 0.06, step.d + 0.1), trim);
      border.position.y = step.y + 0.095;
      g.add(border);
    }
  });

  // Terraza-fuente que conecta el altar con el río morado cósmico
  const dock = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 2.95), marbleDark);
  dock.position.set(2.82, 0.1, 0);
  dock.receiveShadow = true;
  g.add(dock);

  const spoutRim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 3.15), marble);
  spoutRim.position.set(2.45, 0.34, 0);
  g.add(spoutRim);

  // Cristal fuente cósmico violeta en la desembocadura del río
  const fountainOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), purpleSourceMat);
  fountainOrb.position.set(2.45, 0.96, 0);
  fountainOrb.name = 'brazier_flame';
  g.add(fountainOrb);

  // === Arcada monumental de 4 columnas jónicas acanaladas (más altas y divinas) ===
  const colPositions: [number, number][] = [
    [-1.68, -2.02],
    [-1.68, -0.72],
    [-1.68, 0.72],
    [-1.68, 2.02],
  ];
  colPositions.forEach(([cx, cz]) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.72), marbleDark);
    base.position.set(cx, 1.0, cz);
    g.add(base);

    const torusBase = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 8, 16), trim);
    torusBase.rotation.x = Math.PI / 2;
    torusBase.position.set(cx, 1.14, cz);
    g.add(torusBase);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 4.15, 12), marble);
    shaft.position.set(cx, 3.22, cz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    // Anillos de oro/plata a mitad del fuste
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.032, 6, 16), trim);
    band.rotation.x = Math.PI / 2;
    band.position.set(cx, 3.22, cz);
    g.add(band);

    // Volutas jónicas en el capitel
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.2, 12), trim);
    neck.position.set(cx, 5.34, cz);
    g.add(neck);
    [-0.28, 0.28].forEach((vz) => {
      const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10), trim);
      volute.rotation.z = Math.PI / 2;
      volute.position.set(cx, 5.42, cz + vz);
      g.add(volute);
    });

    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.8), marble);
    abacus.position.set(cx, 5.56, cz);
    abacus.castShadow = true;
    g.add(abacus);
  });

  // Arco dorado/plateado divino enmarcando al dios dormido entre las columnas
  const laurelArch = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.11, 10, 32, Math.PI),
    trim
  );
  laurelArch.rotation.y = Math.PI / 2;
  laurelArch.position.set(-1.12, 2.95, 0);
  g.add(laurelArch);

  // Anillo rúnico celestial girando serenamente detrás del altar
  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.048, 8, 36),
    glowMat
  );
  runeRing.rotation.y = Math.PI / 2;
  runeRing.position.set(-1.12, 3.05, 0);
  runeRing.name = 'altar_rune_ring';
  g.add(runeRing);

  // Dos pebeteros con fuego sagrado + dos ánforas griegas flanqueando el frente
  [-2.08, 2.08].forEach((cz) => {
    const cornerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.88, 10), marbleDark);
    cornerBase.position.set(1.58, 1.32, cz);
    cornerBase.castShadow = true;
    g.add(cornerBase);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.2, 0.22, 12), trim);
    bowl.position.set(1.58, 1.82, cz);
    g.add(bowl);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 8), glowMat);
    flame.position.set(1.58, 2.26, cz);
    flame.name = 'brazier_flame';
    g.add(flame);

    // Ánfora clásica griega junto al escalón lateral
    const urnBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), trim);
    urnBody.scale.set(0.88, 1.35, 0.88);
    urnBody.position.set(0.45, 1.18, cz * 0.96);
    g.add(urnBody);
    const urnNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.22, 8), marble);
    urnNeck.position.set(0.45, 1.54, cz * 0.96);
    g.add(urnNeck);
  });

  // Dos obeliscos bajos decorativos en las esquinas exteriores posteriores
  [-2.62, 2.62].forEach((oz) => {
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 1.65, 4), marble);
    ob.position.set(-2.35, 1.68, oz);
    ob.rotation.y = Math.PI / 4;
    ob.castShadow = true;
    g.add(ob);
    const obTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glowMat);
    obTip.position.set(-2.35, 2.62, oz);
    g.add(obTip);
  });

  // Entablamento / arquitrabe superior griego más ornamentado
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 5.15), marble);
  architrave.position.set(-1.68, 5.88, 0);
  architrave.castShadow = true;
  g.add(architrave);

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.3, 4.98), trim);
  frieze.position.set(-1.68, 6.24, 0);
  g.add(frieze);

  // Frontón triangular clásico monumental
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-2.72, 0);
  pedShape.lineTo(0, 1.56);
  pedShape.lineTo(2.72, 0);
  pedShape.closePath();

  const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
    depth: 0.96,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
  });
  pedGeo.rotateY(Math.PI / 2);
  const pediment = new THREE.Mesh(pedGeo, marble);
  pediment.position.set(-2.16, 6.38, 0);
  pediment.castShadow = true;
  g.add(pediment);

  // Emblema sagrado del frontón (Sol dorado o Luna plateada) + pináculo
  if (esSolar) {
    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 18), glowMat);
    sunDisc.rotation.z = Math.PI / 2;
    sunDisc.position.set(-1.18, 7.12, 0);
    g.add(sunDisc);
  } else {
    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.1, 8, 24, Math.PI * 1.42),
      glowMat
    );
    crescent.rotation.y = Math.PI / 2;
    crescent.rotation.z = -Math.PI * 0.3;
    crescent.position.set(-1.18, 7.12, 0);
    g.add(crescent);
  }
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), trim);
  finial.position.set(-1.68, 8.22, 0);
  g.add(finial);

  return g;
}

/** Puente arqueado de piedra estilizado con balaustrada, faroles rúnicos y clave dorada/plateada sobre el río cósmico. */
export function buildOrnateBridge(esDia: boolean, mats: SharedSceneMats): THREE.Group {
  const g = new THREE.Group();
  const stone = esDia ? mats.stoneSolar : mats.stoneLunar;
  const trim = esDia ? mats.gold : mats.silver;
  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xf5d0fe,
    emissive: esDia ? 0xc084fc : 0xa855f7,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  // Tablero ligeramente arqueado (3 tramos suaves)
  const centerDeck = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.22, 1.35), stone);
  centerDeck.position.set(0, 0.18, 0);
  centerDeck.receiveShadow = true;
  centerDeck.castShadow = true;
  g.add(centerDeck);

  [-0.92, 0.92].forEach((rz) => {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.18, 0.92), stone);
    ramp.position.set(0, 0.1, rz);
    ramp.rotation.x = rz < 0 ? -0.13 : 0.13;
    ramp.receiveShadow = true;
    ramp.castShadow = true;
    g.add(ramp);
  });

  // Franja rúnica dorada/plateada incrustada en el centro del puente
  const centerInlay = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.04, 0.18), trim);
  centerInlay.position.set(0, 0.295, 0);
  g.add(centerInlay);

  // Arcos laterales de piedra bajo los pasamanos + balaustradas + pilares con farol morado cósmico
  [-0.98, 0.98].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 2.58), trim);
    rail.position.set(rx, 0.44, 0);
    g.add(rail);

    const archSide = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.08, 6, 18, Math.PI),
      mats.darkSteel
    );
    archSide.rotation.y = Math.PI / 2;
    archSide.position.set(rx, -0.06, 0);
    g.add(archSide);

    // Clave ornamental en el centro del arco
    const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), trim);
    keystone.position.set(rx, 0.54, 0);
    g.add(keystone);

    // Balaustres intermedios
    [-0.65, 0, 0.65].forEach((bz) => {
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.24, 6), stone);
      bal.position.set(rx, 0.3, bz);
      g.add(bal);
    });

    // Pilares con farol luminoso en cada esquina del puente
    [-1.24, 1.24].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.28), stone);
      post.position.set(rx, 0.32, pz);
      post.castShadow = true;
      g.add(post);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 4), trim);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(rx, 0.88, pz);
      g.add(cap);

      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), lampGlow);
      lamp.position.set(rx, 0.72, pz);
      g.add(lamp);
    });
  });

  return g;
}

/** Jardín real ornamental detrás del sector de edificios y castillo (setos, cipreses, faroles y flores). */
export function buildGardenProps(esDia: boolean): THREE.Group {
  const g = new THREE.Group();
  const hedgeMat = new THREE.MeshStandardMaterial({
    color: esDia ? 0x2f6e44 : 0x1d3b59,
    emissive: esDia ? 0x0b2614 : 0x08192e,
    emissiveIntensity: 0.2,
    roughness: 0.85,
  });
  const cypressMat = new THREE.MeshStandardMaterial({
    color: esDia ? 0x225a38 : 0x173252,
    roughness: 0.8,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: esDia ? 0xd9cdb8 : 0x8ea4c4,
    roughness: 0.65,
  });
  const lanternGlow = new THREE.MeshBasicMaterial({
    color: esDia ? 0xffe484 : 0x99e0ff,
  });
  const flowerColors = esDia
    ? [0xfde047, 0xfb7185, 0xfbbf24, 0xf8fafc]
    : [0xc4b5fd, 0x7dd3fc, 0xf0abfc, 0xe2e8f0];

  // Setos recortados laterales
  [-5.75, -2.55, 2.55, 5.75].forEach((hx) => {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 0.52), hedgeMat);
    hedge.position.set(hx, 0.28, 0.05);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    g.add(hedge);

    // Florecillas encima del seto
    for (let f = -1; f <= 1; f++) {
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 6),
        new THREE.MeshBasicMaterial({ color: flowerColors[(Math.abs(Math.round(hx)) + f + 3) % flowerColors.length] })
      );
      petal.position.set(hx + f * 0.58, 0.58, 0.08);
      g.add(petal);
    }
  });

  // Cipreses altos y elegantes que enmarcan el jardín
  [-6.25, -4.35, 4.35, 6.25].forEach((cx, i) => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.9 })
    );
    trunk.position.set(cx, 0.22, -0.35);
    g.add(trunk);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.9 + (i % 2) * 0.45, 7), cypressMat);
    cone.position.set(cx, 1.35 + (i % 2) * 0.22, -0.35);
    cone.castShadow = true;
    g.add(cone);
  });

  // Faroles de piedra luminosos en el borde del jardín
  [-1.35, 1.35].forEach((lx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.95, 6), stoneMat);
    post.position.set(lx, 0.475, 0.35);
    g.add(post);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), lanternGlow);
    lamp.position.set(lx, 1.05, 0.35);
    g.add(lamp);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 4), stoneMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(lx, 1.28, 0.35);
    g.add(cap);
  });

  return g;
}

/** Proyectil astral luminoso disparado automáticamente por una Torre vigía. */
export function buildTowerBoltProjectile(esSolar: boolean): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 1.15, 8),
    new THREE.MeshBasicMaterial({ color: esSolar ? 0xfff5c0 : 0xd8f3ff })
  );
  core.rotation.x = Math.PI / 2;
  g.add(core);
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 1.32, 8),
    new THREE.MeshBasicMaterial({
      color: esSolar ? 0xff9d2e : 0x3b82f6,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  glow.rotation.x = Math.PI / 2;
  g.add(glow);
  return g;
}

/* ==================== DECORACIONES 3D DE LA ARENA ==================== */

/** Árbol astral estilizado de conífera (cálido en Día, plateado/azul en Noche). */
export function buildAstralTree(esDia: boolean, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.15, 0.56, 7),
    new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.88 })
  );
  trunk.position.y = 0.28;
  g.add(trunk);

  const leafColors = esDia
    ? [0x2d6a4f, 0x40916c, 0x74c69d]
    : [0x1e3a5f, 0x2a5c8a, 0x60a5fa];
  [0, 1, 2].forEach((i) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.56 - i * 0.12, 0.72 - i * 0.08, 7),
      new THREE.MeshStandardMaterial({
        color: leafColors[i],
        emissive: esDia ? 0x0b2e1e : 0x0c2142,
        emissiveIntensity: 0.22,
        roughness: 0.72,
      })
    );
    cone.position.y = 0.74 + i * 0.38;
    cone.castShadow = true;
    g.add(cone);
  });

  g.scale.setScalar(scale);
  return g;
}

/** Pilar con brasero luminoso para las esquinas y puentes. */
export function buildBrazierPillar(esDia: boolean): THREE.Group {
  const g = new THREE.Group();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.96, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b3f54, roughness: 0.65, metalness: 0.25 })
  );
  pillar.position.y = 0.48;
  pillar.castShadow = true;
  g.add(pillar);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.16, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: esDia ? 0xd9a441 : 0x94a3b8, metalness: 0.8, roughness: 0.28 })
  );
  bowl.position.y = 1.02;
  g.add(bowl);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.56, 7),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0xffe066 : 0xa5e8ff,
      emissive: esDia ? 0xff7b00 : 0x3b82f6,
      emissiveIntensity: 1.85,
      transparent: true,
      opacity: 0.92,
    })
  );
  flame.position.y = 1.34;
  flame.name = 'brazier_flame';
  g.add(flame);

  return g;
}

/** Isla flotante secundaria para enriquecer el horizonte cósmico. */
export function buildFloatingSkyIsland(esDia: boolean, radius = 1.8): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.92, 0.36, 8),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0x4b5c4d : 0x263859,
      roughness: 0.82,
    })
  );
  g.add(top);

  const under = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.94, radius * 1.45, 7),
    new THREE.MeshStandardMaterial({ color: 0x242840, roughness: 0.92 })
  );
  under.rotation.x = Math.PI;
  under.position.y = -radius * 0.72 - 0.16;
  g.add(under);

  const tree = buildAstralTree(esDia, radius * 0.42);
  tree.position.set(radius * 0.25, 0.18, -radius * 0.15);
  g.add(tree);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(radius * 0.22, 0),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0xffcb66 : 0x7bc5ff,
      emissive: esDia ? 0xff8a1a : 0x2c6dff,
      emissiveIntensity: 0.9,
    })
  );
  crystal.position.set(-radius * 0.32, radius * 0.45, radius * 0.18);
  g.add(crystal);

  return g;
}

/** Astrolabio gigante flotando en el cielo tras el horizonte rival. */
export function buildAstrolabeRing(esDia: boolean): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: esDia ? 0xf6c95b : 0x93c5fd,
    emissive: esDia ? 0x7c3e00 : 0x1d4ed8,
    emissiveIntensity: 0.7,
    metalness: 0.82,
    roughness: 0.22,
  });

  const outer = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.14, 10, 48), mat);
  g.add(outer);

  const inner = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.08, 8, 36), mat);
  inner.rotation.y = Math.PI / 5;
  inner.name = 'astro_inner';
  g.add(inner);

  const star = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 20, 16),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0xffe484 : 0xdbeafe,
      emissive: esDia ? 0xff8c1a : 0x3b82f6,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  g.add(star);

  return g;
}

/* ==================== PROYECTILES Y EFECTOS 3D DE COMBATE ==================== */

/** Flecha 3D brillante con punta metálica y plumas doradas. */
export function buildArrowProjectile(esSolar: boolean, esGemelos = false): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 1.35, 6),
    new THREE.MeshStandardMaterial({
      color: esGemelos ? 0xfef08a : 0xc2955d,
      emissive: esGemelos ? 0xd97706 : 0x000000,
      emissiveIntensity: esGemelos ? 0.6 : 0,
    })
  );
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.34, 6),
    new THREE.MeshStandardMaterial({
      color: esGemelos ? 0xfff8c5 : esSolar ? 0xffd166 : 0x99e0ff,
      emissive: esGemelos ? 0xffa600 : esSolar ? 0xff7b00 : 0x3b82f6,
      emissiveIntensity: 1.4,
      metalness: 0.7,
    })
  );
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.78;
  g.add(tip);

  // Plumas traseras
  const fletchMat = new THREE.MeshBasicMaterial({
    color: esGemelos ? 0xfacc15 : 0xef4444,
    side: THREE.DoubleSide,
  });
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.28), fletchMat);
  f1.position.z = -0.56;
  f1.rotation.x = Math.PI / 2;
  g.add(f1);
  const f2 = f1.clone();
  f2.rotation.z = Math.PI / 2;
  g.add(f2);

  // Estela luminosa
  const trail = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 1.1, 8),
    new THREE.MeshBasicMaterial({
      color: esGemelos ? 0xffe066 : esSolar ? 0xffb347 : 0x7dd3fc,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  trail.rotation.x = -Math.PI / 2;
  trail.position.z = -0.95;
  g.add(trail);

  return g;
}

/** Proyectil astral para los ataques de Hada. */
export function buildFairyBoltProjectile(esSolar: boolean): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 1),
    new THREE.MeshBasicMaterial({ color: esSolar ? 0xfff3b0 : 0xd8f3ff })
  );
  g.add(core);
  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 12, 10),
    new THREE.MeshBasicMaterial({
      color: esSolar ? 0xffa62b : 0x60a5fa,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  g.add(aura);
  return g;
}

/** Arco de tajo luminoso estilo Persona 3 para ataques cuerpo a cuerpo. */
export function buildSlashArc(colorHex: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(0.65, 1.48, 22, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 15;
  return mesh;
}

/** Sprite flotante con número de daño (`-6`, `-3`, `KO`). */
export function buildDamageNumberSprite(texto: string, colorHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '900 58px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10, 12, 24, 0.92)';
  ctx.strokeText(texto, 96, 48);
  ctx.fillStyle = colorHex;
  ctx.fillText(texto, 96, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.9, 0.95, 1);
  sprite.renderOrder = 30;
  return sprite;
}

/** Libera recursivamente geometrías, materiales y texturas de un Object3D. */
export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Sprite || child instanceof THREE.Points) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        if ('map' in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      });
    }
  });
}
