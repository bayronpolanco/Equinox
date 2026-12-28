import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  Castle,
  Flame,
  Hammer,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  AccionPueblo,
  CARTAS,
  Carril,
  ClaveJoya,
  EstadoJugador,
  EstadoPartida,
  IdCarta,
  ModoInteraccion,
  NATURALEZA_LIDER,
  NombreEdificio,
  NombreTalisman,
  REGLAS,
  ataqueEfectivoDe,
  bonoFaseDeLider,
  esDia,
  joyasRecuperables,
  nombreCarta,
  nombreCarril,
  objetivosRivalesHada,
  puedeAtacar,
  puedeAtacarObjetivoPorCarril,
  puedeCubrir,
  puedeUnirArqueros,
  puedeUsarEdificio,
  pvMaxEfectivos,
  sinDefensasOperativas,
  soldadosEnDescarte,
  tipoCoberturaPermitida,
  tipoJoyaActual,
} from '../game';
import {
  CastleJewelState,
  SharedSceneMats,
  buildArrowProjectile,
  buildAstralTree,
  buildAstrolabeRing,
  buildBrazierPillar,
  buildCastle,
  buildDamageNumberSprite,
  buildDefenseMesh,
  buildFairyBoltProjectile,
  buildFloatingSkyIsland,
  buildGardenProps,
  buildGreekAltar,
  buildLegendaryGuardian,
  buildOrnateBridge,
  buildSlashArc,
  buildTowerBoltProjectile,
  buildUnitPiece,
  buildVillageBuilding,
  colorHexPorCarta,
  createSharedSceneMats,
  disposeObject3D,
} from '../game/scene3d/models';
import {
  StatusSignKind,
  createArenaFloorMaps,
  createMagicalRiverTexture,
  createStatusIconSprite,
  createUnitBadgeSprite,
} from '../game/scene3d/textures';

export interface Arena3DProps {
  estado: EstadoPartida;
  modo: ModoInteraccion;
  textoGuia: string;
  puedeAtacarPueblo: boolean;
  danioAlPueblo: number;
  orinDisponible: boolean;
  resucitadoraDisponible: boolean;
  puedeUsarMartillo: boolean;
  puedeUsarResucitadora: boolean;
  puedeSacrificarSeleccionado: boolean;
  puedeCubrirSeleccionado: boolean;
  puedeUnirGemelosSeleccionado: boolean;
  puedeDividirGemelosSeleccionado: boolean;
  onSacrificarSeleccionado: () => void;
  onIniciarCubrirSeleccionado: () => void;
  onDejarDeCubrir: (uid: string) => void;
  onIniciarUnirGemelosSeleccionado: () => void;
  onIniciarDividirGemelosSeleccionado: () => void;
  onCambiarCarril: (uid: string, nuevoCarril: Carril) => void;
  onCruzarPuente: (uid: string) => void;
  onClickMartillo: () => void;
  onClickResucitadora: () => void;
  onClickUnidad: (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => void;
  onLongPressUnidad: (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => void;
  onClickPuebloRival: () => void;
  onIniciarEdificio: (accion: AccionPueblo) => void;
  onRevivirEnEdificio: (idCarta: IdCarta) => void;
  onRecuperarJoyaEnEdificio: (claveJoya: ClaveJoya) => void;
  onSeleccionarTributo: (indiceMano: number) => void;
  onDesplegarEnCarril?: (carril: Carril) => void;
  onAjustarBonoPreDespliegue?: (tipo: 'aumento' | 'proteccion', delta: number) => void;
  onCancelarModo: () => void;
  onPasarTurno: () => void;
}

type PresetCamara = 'tactica' | 'cercana' | 'baja';

const PRESETS_CAMARA: Record<
  PresetCamara,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  tactica: { pos: [0, 17.8, 21.8], target: [0, 0.2, 0.2] },
  cercana: { pos: [0, 11.8, 14.2], target: [0, 0.5, 1.2] },
  baja: { pos: [7.2, 8.6, 18.2], target: [0, 0.9, -0.4] },
};

const LANES_X: Record<Carril, number> = {
  0: -3.4,
  1: 0,
  2: 3.4,
};

const EDIFICIOS_POS: Record<NombreEdificio, number> = {
  'Taller del Enano': -4.1,
  Catedral: -2.05,
  'Campo de entrenamiento': 3.75,
};

function labelEdificioCorto(ed: NombreEdificio): string {
  if (ed === 'Taller del Enano') return 'Taller';
  if (ed === 'Catedral') return 'Catedral';
  return 'Entreno';
}

function crearAnilloSeleccion(colorHex: number, radio: number, opacidad = 0.92): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: opacidad,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(radio * 0.78, radio, 28), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.045;
  mesh.userData.pulse = true;
  return mesh;
}

function spreadOffsets(count: number, step = 0.88): number[] {
  if (count <= 1) return [0];
  const start = -((count - 1) * step) / 2;
  return Array.from({ length: count }, (_, i) => start + i * step);
}

interface HitMeta {
  kind: 'unit' | 'castle' | 'building' | 'lane';
  jugadorIndice: 0 | 1;
  uid?: string;
  esDefensa?: boolean;
  edificio?: NombreEdificio;
  carril?: Carril;
}

function buscarHitMeta(obj: THREE.Object3D | null): HitMeta | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData && curr.userData.hitMeta) {
      return curr.userData.hitMeta as HitMeta;
    }
    curr = curr.parent;
  }
  return null;
}

function crearCieloEstrellado(): THREE.Points {
  const count = 640;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.9 + 0.1);
    const r = 46 + Math.random() * 24;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 2;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xf0f6ff,
    size: 0.36,
    transparent: true,
    opacity: 0.88,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

function crearParticulasRio(_esDiaActual: boolean): THREE.Points {
  const count = 64;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 19.8;
    positions[i * 3 + 1] = 0.14 + Math.random() * 2.05;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2.15;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xd8b4fe,
    size: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  return new THREE.Points(geo, mat);
}

function crearCristalesFlotantes(esDiaActual: boolean): THREE.InstancedMesh {
  const count = 22;
  const geo = new THREE.OctahedronGeometry(0.62, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: esDiaActual ? 0xffcb66 : 0x7bc5ff,
    emissive: esDiaActual ? 0xff8a1a : 0x2c6dff,
    emissiveIntensity: 0.52,
    roughness: 0.24,
    metalness: 0.58,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.15;
    const radius = 12.6 + (i % 3) * 1.65;
    const y = -1.8 + (i % 4) * 1.05;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * (radius * 0.86));
    dummy.rotation.set(i * 0.7, i * 1.1, i * 0.3);
    const s = 0.52 + (i % 3) * 0.3;
    dummy.scale.set(s * 0.7, s * 1.7, s * 0.7);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

/* ==================== TIPOS DE ANIMACIÓN 3D DE COMBATE ==================== */

interface MeleeDashAnim {
  attackerUid: string;
  attackerId: IdCarta;
  targetUid: string | null;
  from: THREE.Vector3;
  to: THREE.Vector3;
  baseRotY: number;
  attackRotY: number;
  startedAt: number;
  durationMs: number;
  impactFired: boolean;
  danio: number;
  esMuerte: boolean;
  esSolar: boolean;
}

interface ProjectileAnim {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  startedAt: number;
  durationMs: number;
  arcHeight: number;
  targetUid: string | null;
  danio: number;
  esMuerte: boolean;
  colorHex: number;
  esHada: boolean;
  esTorreAuto?: boolean;
}

interface ImpactEffect {
  kind: 'ring' | 'slash' | 'spark' | 'text' | 'flash';
  mesh: THREE.Object3D;
  velocity?: THREE.Vector3;
  startedAt: number;
  durationMs: number;
  baseScale?: number;
}

interface ShakeAnim {
  uid: string;
  startedAt: number;
  durationMs: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export const Arena3D: React.FC<Arena3DProps> = (props) => {
  const {
    estado,
    modo,
    textoGuia,
    puedeAtacarPueblo,
    danioAlPueblo,
    orinDisponible,
    resucitadoraDisponible,
    puedeUsarMartillo,
    puedeUsarResucitadora,
    puedeSacrificarSeleccionado,
    puedeCubrirSeleccionado,
    puedeUnirGemelosSeleccionado,
    puedeDividirGemelosSeleccionado,
    onSacrificarSeleccionado,
    onIniciarCubrirSeleccionado,
    onDejarDeCubrir,
    onIniciarUnirGemelosSeleccionado,
    onIniciarDividirGemelosSeleccionado,
    onCambiarCarril,
    onCruzarPuente,
    onClickMartillo,
    onClickResucitadora,
    onIniciarEdificio,
    onRevivirEnEdificio,
    onRecuperarJoyaEnEdificio,
    onSeleccionarTributo,
    onDesplegarEnCarril,
    onAjustarBonoPreDespliegue,
    onCancelarModo,
    onPasarTurno,
  } = props;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const riverLightRef = useRef<THREE.PointLight | null>(null);
  const altarLeftLightRef = useRef<THREE.PointLight | null>(null);
  const altarRightLightRef = useRef<THREE.PointLight | null>(null);
  const boardGroupRef = useRef<THREE.Group | null>(null);
  const decorGroupRef = useRef<THREE.Group | null>(null);
  const vfxGroupRef = useRef<THREE.Group | null>(null);
  const crystalsRef = useRef<THREE.InstancedMesh | null>(null);
  const riverMotesRef = useRef<THREE.Points | null>(null);
  const riverMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const matsRef = useRef<SharedSceneMats | null>(null);

  // Registro de posiciones exactas para animaciones (sobrevive incluso si la unidad muere)
  const unitPositionsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const meleeAnimRef = useRef<MeleeDashAnim | null>(null);
  const projectilesRef = useRef<ProjectileAnim[]>([]);
  const effectsRef = useRef<ImpactEffect[]>([]);
  const shakesRef = useRef<ShakeAnim[]>([]);
  const cameraPunchRef = useRef<{ startedAt: number; strength: number } | null>(null);
  const lastAttackUidRef = useRef<number | null>(null);
  const prevCoversRef = useRef<Map<string, string>>(new Map());
  const prevLentRef = useRef<Map<string, string>>(new Map());

  const camTransitionRef = useRef<{
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
    active: boolean;
  }>({
    goalPos: new THREE.Vector3(...PRESETS_CAMARA.tactica.pos),
    goalTarget: new THREE.Vector3(...PRESETS_CAMARA.tactica.target),
    active: false,
  });

  const callbacksRef = useRef(props);
  callbacksRef.current = props;

  const [preset, setPreset] = useState<PresetCamara>('tactica');
  const [edificioAbierto, setEdificioAbierto] = useState<NombreEdificio | null>(null);
  const [menuCarrilAbierto, setMenuCarrilAbierto] = useState(false);
  const [sinWebGL, setSinWebGL] = useState(false);

  // Cerrar el submenú de cambio de carril al cambiar de modo o unidad
  useEffect(() => {
    setMenuCarrilAbierto(false);
  }, [modo]);

  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const diaActual = esDia(estado);
  const esMiTurno = estado.subfase === 'JUGANDO' && estado.activo === 0;
  const hayModo = modo.tipo !== 'NINGUNO';

  const tributosAtaque = useMemo(
    () =>
      humano.mano
        .map((id, indice) => ({ id, indice }))
        .filter((x) => x.id === 'aumento'),
    [humano.mano]
  );
  const tributosDefensa = useMemo(
    () =>
      humano.mano
        .map((id, indice) => ({ id, indice }))
        .filter((x) => x.id === 'proteccion'),
    [humano.mano]
  );

  useEffect(() => {
    if (!esMiTurno && edificioAbierto) {
      setEdificioAbierto(null);
    }
  }, [esMiTurno, edificioAbierto]);

  // Spawner de efectos de impacto (anillo expansivo, chispas, arco de tajo, texto `-X`)
  const spawnImpactBurst = (
    pos: THREE.Vector3,
    colorHex: number,
    danio: number,
    esMuerte: boolean,
    withSlash: boolean,
    slashAngleY = 0
  ) => {
    const vfx = vfxGroupRef.current;
    if (!vfx) return;
    const now = performance.now();

    // Esfera de destello de impacto (hit-flash dramático)
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(esMuerte ? 0.85 : 0.56, 12, 10),
      new THREE.MeshBasicMaterial({
        color: esMuerte ? 0xff9e9e : 0xfff8d6,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    flash.position.set(pos.x, 1.05, pos.z);
    vfx.add(flash);
    effectsRef.current.push({
      kind: 'flash',
      mesh: flash,
      startedAt: now,
      durationMs: esMuerte ? 240 : 165,
      baseScale: esMuerte ? 2.6 : 1.75,
    });

    // Doble anillo expansivo en el suelo (onda rápida + onda amplia)
    [0, 1].forEach((ri) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.24, ri === 0 ? 0.58 : 0.42, 28),
        new THREE.MeshBasicMaterial({
          color: ri === 0 ? (esMuerte ? 0xff4d4d : colorHex) : 0xf5d0fe,
          transparent: true,
          opacity: ri === 0 ? 0.96 : 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.14 + ri * 0.06, pos.z);
      vfx.add(ring);
      effectsRef.current.push({
        kind: 'ring',
        mesh: ring,
        startedAt: now + ri * 55,
        durationMs: esMuerte ? 560 + ri * 90 : 400 + ri * 70,
        baseScale: esMuerte ? 3.5 + ri * 0.9 : 2.3 + ri * 0.7,
      });
    });

    // Doble arco de tajo cruzado (estilo Persona 3 dramático)
    if (withSlash) {
      [0, 1].forEach((si) => {
        const slash = buildSlashArc(si === 0 ? (esMuerte ? 0xff4757 : colorHex) : 0xfff8d6);
        slash.position.set(pos.x, 1.08 + si * 0.12, pos.z);
        slash.rotation.set(si === 0 ? 0.25 : -0.35, slashAngleY + si * 0.6, si === 0 ? -0.45 : 0.85);
        vfx.add(slash);
        effectsRef.current.push({
          kind: 'slash',
          mesh: slash,
          startedAt: now + si * 40,
          durationMs: 320,
          baseScale: esMuerte ? 1.85 : 1.5,
        });
      });
    }

    // Chispas volando en 3D
    const sparkCount = esMuerte ? 16 : 10;
    const sparkGeo = new THREE.OctahedronGeometry(0.115, 0);
    for (let i = 0; i < sparkCount; i++) {
      const sparkMat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xfff5c0 : i % 3 === 1 ? colorHex : 0xe879f9,
        transparent: true,
        opacity: 1,
      });
      const spark = new THREE.Mesh(sparkGeo.clone(), sparkMat);
      spark.position.set(pos.x, 1.05, pos.z);
      const angle = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 2.9 + Math.random() * 3.4;
      vfx.add(spark);
      effectsRef.current.push({
        kind: 'spark',
        mesh: spark,
        velocity: new THREE.Vector3(
          Math.cos(angle) * spd,
          3.2 + Math.random() * 2.8,
          Math.sin(angle) * spd
        ),
        startedAt: now,
        durationMs: 460 + Math.random() * 200,
      });
    }

    // Número flotante de daño (`-6`, `-3`, `KO`) con rebote pop
    const label = esMuerte ? `-${danio} KO!` : danio > 0 ? `-${danio}` : 'BLOQ';
    const textSprite = buildDamageNumberSprite(
      label,
      esMuerte ? '#ff6b6b' : danio > 0 ? '#ffe066' : '#93c5fd'
    );
    textSprite.position.set(pos.x, 2.55, pos.z);
    vfx.add(textSprite);
    effectsRef.current.push({
      kind: 'text',
      mesh: textSprite,
      startedAt: now,
      durationMs: 900,
      baseScale: esMuerte ? 1.25 : 1.05,
    });
  };

  // Dispara animación de combate 3D (flechas / hadas / dash cuerpo a cuerpo Persona 3)
  useEffect(() => {
    const ad = estado.ataqueDirecto;
    if (!ad || ad.uid === lastAttackUidRef.current) return;
    lastAttackUidRef.current = ad.uid;
    const vfx = vfxGroupRef.current;
    if (!vfx) return;

    const esSolarAtq = !ad.esRival
      ? NATURALEZA_LIDER[humano.lider] === 'Día'
      : NATURALEZA_LIDER[rival.lider] === 'Día';
    const castleFallbackZ = ad.defensorIndice === 1 ? -7.45 : 7.45;
    const attackerFallbackZ = ad.esRival ? -2.25 : 2.25;

    const fromPos = (
      unitPositionsRef.current.get(ad.atacanteUid) ??
      new THREE.Vector3(0, 0, attackerFallbackZ)
    ).clone();

    const resolverDestino = (uid: string | null): THREE.Vector3 => {
      if (!uid) return new THREE.Vector3(0, 0, castleFallbackZ);
      return (
        unitPositionsRef.current.get(uid) ?? new THREE.Vector3(0, 0, castleFallbackZ)
      ).clone();
    };

    const now = performance.now();
    const esHada =
      ad.atacanteId === 'helia' ||
      ad.atacanteId === 'brisol' ||
      ad.atacanteId === 'nyra' ||
      ad.atacanteId === 'lunet';

    if (ad.esTorreAuto || ad.esProyectil || ad.atacanteId === 'lancero' || esHada) {
      // === PROYECTIL: DISPARO DE TORRE, FLECHAS (ARQUERO / GEMELOS) O BOLAS ASTRALES (HADA) ===
      const launch = (targetUid: string | null, dmg: number, esMuerte: boolean, delayOffsetMs = 0) => {
        const toPos = resolverDestino(targetUid);
        const start = new THREE.Vector3(fromPos.x, ad.esTorreAuto ? 2.25 : 1.15, fromPos.z);
        const end = new THREE.Vector3(toPos.x, targetUid ? 1.1 : 2.2, toPos.z);
        const mesh = ad.esTorreAuto
          ? buildTowerBoltProjectile(esSolarAtq)
          : esHada
            ? buildFairyBoltProjectile(esSolarAtq)
            : buildArrowProjectile(esSolarAtq, Boolean(ad.esGemelosDividido));
        mesh.position.copy(start);
        vfx.add(mesh);

        projectilesRef.current.push({
          mesh,
          from: start,
          to: end,
          startedAt: now + delayOffsetMs,
          durationMs: ad.esTorreAuto ? 320 : esHada ? 420 : 380,
          arcHeight: ad.esTorreAuto ? 0.35 : esHada ? 1.65 : 2.1,
          targetUid,
          danio: dmg,
          esMuerte,
          colorHex: ad.esTorreAuto
            ? esSolarAtq
              ? 0xffb347
              : 0x60a5fa
            : esHada
              ? esSolarAtq
                ? 0xffcb66
                : 0x7dd3fc
              : ad.esGemelosDividido
                ? 0xfacc15
                : 0xffb347,
          esHada: esHada || Boolean(ad.esTorreAuto),
          esTorreAuto: ad.esTorreAuto,
        });
      };

      launch(ad.objetivoUid, ad.danio, ad.esMuerte && !ad.objetivoSecundarioUid, 0);
      if (ad.objetivoSecundarioUid !== undefined) {
        launch(
          ad.objetivoSecundarioUid,
          ad.danioSecundario ?? ad.danio,
          ad.esMuerte,
          75
        );
      }
      // Pequeño retroceso visual en el tirador
      shakesRef.current.push({ uid: ad.atacanteUid, startedAt: now, durationMs: 180 });
    } else {
      // === CUERPO A CUERPO ESTILO PERSONA 3 SIMPLIFICADO (CAMPEÓN, GUARDIÁN, ENANO, RESUCITADORA) ===
      const targetPos = resolverDestino(ad.objetivoUid);
      const baseRotY = ad.esRival ? Math.PI : 0;
      const dx = targetPos.x - fromPos.x;
      const dz = targetPos.z - fromPos.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      // Se detiene justo frente al objetivo
      const stopDist = ad.objetivoUid ? 1.35 : 2.45;
      const dashTarget = new THREE.Vector3(
        targetPos.x - (dx / dist) * Math.min(stopDist, dist * 0.4),
        0,
        targetPos.z - (dz / dist) * Math.min(stopDist, dist * 0.4)
      );
      const attackRotY = Math.atan2(dx, dz);

      meleeAnimRef.current = {
        attackerUid: ad.atacanteUid,
        attackerId: ad.atacanteId,
        targetUid: ad.objetivoUid,
        from: fromPos,
        to: dashTarget,
        baseRotY,
        attackRotY,
        startedAt: now,
        durationMs: 920,
        impactFired: false,
        danio: ad.danio,
        esMuerte: ad.esMuerte,
        esSolar: esSolarAtq,
      };
    }
  }, [estado.ataqueDirecto, humano.lider, rival.lider]);

  // Cambiar cámara con transición suave
  const aplicarPreset = (p: PresetCamara) => {
    setPreset(p);
    camTransitionRef.current = {
      goalPos: new THREE.Vector3(...PRESETS_CAMARA[p].pos),
      goalTarget: new THREE.Vector3(...PRESETS_CAMARA[p].target),
      active: true,
    };
  };

  // Inicialización única de la escena Three.js
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setSinWebGL(true);
      return;
    }

    const gl = renderer.getContext();
    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
      isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x162247);
    scene.fog = new THREE.FogExp2(0x162247, 0.0155);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.5, 140);
    camera.position.set(...PRESETS_CAMARA.tactica.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...PRESETS_CAMARA.tactica.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = 1.15;
    controls.minAzimuthAngle = -0.7;
    controls.maxAzimuthAngle = 0.7;
    controls.minDistance = 11.5;
    controls.maxDistance = 30;
    controls.enablePan = false;
    controls.update();
    controlsRef.current = controls;

    const stopCamTransition = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', stopCamTransition);

    // Iluminación épica de alto contraste + luces puntuales en el río morado cósmico y ambos altares
    const hemi = new THREE.HemisphereLight(0xe0ecff, 0x3b2442, 1.15);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const key = new THREE.DirectionalLight(0xfff1cc, 2.35);
    key.position.set(12, 24, 13);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 58;
      key.shadow.camera.left = -16;
      key.shadow.camera.right = 16;
      key.shadow.camera.top = 18;
      key.shadow.camera.bottom = -18;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);
    keyLightRef.current = key;

    const rim = new THREE.DirectionalLight(0x93c5fd, 1.25);
    rim.position.set(-11, 14, -14);
    scene.add(rim);
    rimLightRef.current = rim;

    const riverLight = new THREE.PointLight(0xa855f7, 6.2, 20, 1.45);
    riverLight.position.set(0, 2.2, 0);
    scene.add(riverLight);
    riverLightRef.current = riverLight;

    const altarLeftLight = new THREE.PointLight(0xffb347, 5.4, 16, 1.4);
    altarLeftLight.position.set(-10.2, 5.2, 0);
    scene.add(altarLeftLight);
    altarLeftLightRef.current = altarLeftLight;

    const altarRightLight = new THREE.PointLight(0x7dd3fc, 5.4, 16, 1.4);
    altarRightLight.position.set(10.2, 5.2, 0);
    scene.add(altarRightLight);
    altarRightLightRef.current = altarRightLight;

    const mats = createSharedSceneMats();
    matsRef.current = mats;

    const stars = crearCieloEstrellado();
    scene.add(stars);

    // Isla flotante principal con mapas PBR realistas (color, relieve y rugosidad)
    const floorMaps = createArenaFloorMaps(true);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.085,
      roughnessMap: floorMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.06,
    });
    floorMatRef.current = floorMat;

    const arenaSlab = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.85, 21.8), floorMat);
    arenaSlab.position.y = -0.425;
    arenaSlab.receiveShadow = true;
    scene.add(arenaSlab);

    const rimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(15.85, 0.48, 22.45),
      new THREE.MeshStandardMaterial({ color: 0x3b334f, roughness: 0.68, metalness: 0.3 })
    );
    rimMesh.position.y = -0.78;
    scene.add(rimMesh);

    const cliffBase = new THREE.Mesh(
      new THREE.ConeGeometry(11.6, 5.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x22263e, roughness: 0.92, metalness: 0.06 })
    );
    cliffBase.rotation.x = Math.PI;
    cliffBase.rotation.y = Math.PI / 8;
    cliffBase.position.y = -3.82;
    scene.add(cliffBase);

    // Río mágico animado que fluye entre los dos altares griegos (puramente estético)
    const riverTex = createMagicalRiverTexture(0);
    const riverMat = new THREE.MeshBasicMaterial({
      map: riverTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    riverMatRef.current = riverMat;

    const riverPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 2.24), riverMat);
    riverPlane.rotation.x = -Math.PI / 2;
    riverPlane.position.set(0, 0.025, 0);
    riverPlane.renderOrder = 2;
    scene.add(riverPlane);

    // Bordes de espuma luminosa lavanda del río morado cósmico entre los altares
    [-1.1, 1.1].forEach((rz) => {
      const bankGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(16.4, 0.16),
        new THREE.MeshBasicMaterial({
          color: 0xe879f9,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        })
      );
      bankGlow.rotation.x = -Math.PI / 2;
      bankGlow.position.set(0, 0.032, rz);
      bankGlow.renderOrder = 3;
      scene.add(bankGlow);
    });

    // Pilares perimetrales en las 4 esquinas del jardín trasero
    [
      [-7.4, -10.55],
      [7.4, -10.55],
      [-7.4, 10.55],
      [7.4, 10.55],
    ].forEach(([cx, cz]) => {
      const turret = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.82, 1.85, 8),
        mats.darkSteel
      );
      turret.position.set(cx, 0.65, cz);
      turret.castShadow = true;
      scene.add(turret);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.72, 8), mats.gold);
      cap.position.set(cx, 1.92, cz);
      scene.add(cap);
    });

    // Cristales flotantes instanciados
    const crystals = crearCristalesFlotantes(true);
    scene.add(crystals);
    crystalsRef.current = crystals;

    // Grupo de decoración temática (árboles, braseros, islas, astrolabio)
    const decorGroup = new THREE.Group();
    scene.add(decorGroup);
    decorGroupRef.current = decorGroup;

    // Partículas sobre el río del Equinoccio
    const riverMotes = crearParticulasRio(true);
    scene.add(riverMotes);
    riverMotesRef.current = riverMotes;

    // Grupo dinámico de tablero
    const boardGroup = new THREE.Group();
    scene.add(boardGroup);
    boardGroupRef.current = boardGroup;

    // Grupo de proyectiles y efectos VFX 3D
    const vfxGroup = new THREE.Group();
    scene.add(vfxGroup);
    vfxGroupRef.current = vfxGroup;

    // Raycasting de clic (ignora arrastres > 6px)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(boardGroup.children, true);
      for (const hit of hits) {
        const meta = buscarHitMeta(hit.object);
        if (!meta) continue;
        const cb = callbacksRef.current;
        if (meta.kind === 'castle' && meta.jugadorIndice === 1) {
          cb.onClickPuebloRival();
          return;
        }
        if (meta.kind === 'building' && meta.jugadorIndice === 0 && meta.edificio) {
          setEdificioAbierto((prev) => (prev === meta.edificio ? null : meta.edificio!));
          return;
        }
        if (meta.kind === 'lane' && meta.carril !== undefined) {
          cb.onDesplegarEnCarril?.(meta.carril);
          return;
        }
        if (meta.kind === 'unit' && meta.uid) {
          cb.onClickUnidad(meta.jugadorIndice, meta.uid, Boolean(meta.esDefensa));
          return;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(entry.contentRect.width, 200);
        const nh = Math.max(entry.contentRect.height, 200);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    ro.observe(container);

    let rafId = 0;
    let alive = true;
    const clock = new THREE.Clock();
    let frameCount = 0;

    const animate = () => {
      if (!alive) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const nowMs = performance.now();
      frameCount += 1;

      if (camTransitionRef.current.active) {
        camera.position.lerp(camTransitionRef.current.goalPos, Math.min(1, dt * 6.5));
        controls.target.lerp(camTransitionRef.current.goalTarget, Math.min(1, dt * 6.5));
        if (
          camera.position.distanceTo(camTransitionRef.current.goalPos) < 0.06 &&
          controls.target.distanceTo(camTransitionRef.current.goalTarget) < 0.06
        ) {
          camTransitionRef.current.active = false;
        }
      }
      controls.update();

      // Pequeño punch de cámara al impactar golpe cuerpo a cuerpo
      if (cameraPunchRef.current) {
        const elapsed = (nowMs - cameraPunchRef.current.startedAt) / 220;
        if (elapsed >= 1) {
          cameraPunchRef.current = null;
        } else {
          const amp = (1 - elapsed) * cameraPunchRef.current.strength;
          camera.position.x += Math.sin(nowMs * 0.09) * amp;
          camera.position.y += Math.cos(nowMs * 0.11) * amp * 0.65;
        }
      }

      // Decoraciones vivas
      stars.rotation.y += dt * 0.012;
      crystals.rotation.y = Math.sin(t * 0.16) * 0.09;
      crystals.position.y = Math.sin(t * 0.85) * 0.28;

      if (riverMatRef.current?.map) {
        riverMatRef.current.map.offset.x = (riverMatRef.current.map.offset.x + dt * 0.16) % 1;
      }

      if (riverMotesRef.current) {
        const posArr = riverMotesRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < posArr.length; i += 3) {
          posArr[i] -= dt * 0.85;
          if (posArr[i] < -9.8) posArr[i] = 9.8;
          posArr[i + 1] += dt * 0.36;
          if (posArr[i + 1] > 2.0) posArr[i + 1] = 0.14;
        }
        riverMotesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      decorGroup.traverse((obj) => {
        if (obj.name === 'brazier_flame') {
          obj.scale.y = 0.88 + Math.sin(t * 11 + obj.position.x) * 0.2;
          obj.scale.x = 0.94 + Math.cos(t * 9 + obj.id) * 0.12;
        }
        if (obj.name === 'altar_rune_ring') {
          obj.rotation.z += dt * 0.32;
        }
        if (obj.name === 'astro_inner') {
          obj.rotation.x += dt * 0.35;
          obj.rotation.y += dt * 0.22;
        }
        if (obj.userData.skyIsland) {
          obj.position.y = obj.userData.baseY + Math.sin(t * 0.6 + obj.userData.phaseOffset) * 0.45;
          obj.rotation.y += dt * 0.08;
        }
      });

      // Animaciones vivas sobre piezas + COREOGRAFÍA PERSONA 3
      const melee = meleeAnimRef.current;
      let activeMeleeDone = false;

      boardGroup.traverse((obj) => {
        if (obj.name === 'crystal_orb') {
          obj.rotation.y += dt * 1.4;
          obj.position.y = 5.88 + Math.sin(t * 2.4) * 0.14;
        }
        if (obj.name === 'crystal_ring') {
          obj.rotation.z += dt * 1.1;
          obj.position.y = 5.88 + Math.sin(t * 2.4) * 0.14;
        }
        if (obj.name === 'castle_active_gem_ring') {
          const gs = 1 + Math.sin(t * 3.8) * 0.12;
          obj.scale.set(gs, gs, 1);
        }
        if (obj.name === 'floating_gem') {
          obj.rotation.y += dt * 2.1;
          obj.position.y = 0.86 + Math.sin(t * 3.0) * 0.06;
        }
        if (obj.name === 'flag') {
          obj.rotation.y = Math.sin(t * 3.2 + (obj.userData.phaseOffset ?? 0)) * 0.28;
        }
        if (obj.name === 'cape') {
          obj.rotation.x = 0.2 + Math.sin(t * 2.6 + (obj.userData.phaseOffset ?? 0)) * 0.08;
        }
        if (obj.name === 'wing_l') {
          obj.rotation.y = Math.sin(t * 14 + (obj.userData.phaseOffset ?? 0)) * 0.55;
        }
        if (obj.name === 'wing_r') {
          obj.rotation.y = -Math.sin(t * 14 + (obj.userData.phaseOffset ?? 0)) * 0.55;
        }
        if (obj.name === 'cosmic_ring') {
          obj.rotation.z += dt * 0.85;
        }
        if (obj.name === 'cosmic_star') {
          const ang = (obj.userData.starAngle ?? 0) + t * 1.65;
          obj.position.x = Math.cos(ang) * 0.62;
          obj.position.z = Math.sin(ang) * 0.62;
        }
        if (obj.name === 'cover_dome' && obj instanceof THREE.Mesh) {
          const mat = obj.material as THREE.MeshBasicMaterial;
          mat.opacity = 0.2 + Math.sin(t * 3.8) * 0.08;
        }
        if (obj.name === 'legendary_body') {
          const po = Number(obj.userData.phaseOffset ?? 0);
          obj.scale.y = 1 + Math.sin(t * 1.15 + po) * 0.044;
          obj.scale.x = 1 - Math.sin(t * 1.15 + po) * 0.015;
        }
        if (obj.name === 'legendary_tail') {
          obj.rotation.z = -1.15 + Math.sin(t * 0.95 + (obj.userData.phaseOffset ?? 0)) * 0.095;
        }
        if ((obj.name === 'ear_l' || obj.name === 'ear_r') && typeof obj.userData.baseRotZ === 'number') {
          const twitchPhase = Math.sin(t * 0.85 + (obj.name === 'ear_l' ? 0 : 1.7));
          const twitch = twitchPhase > 0.92 ? Math.sin(t * 28) * 0.12 : 0;
          obj.rotation.z = obj.userData.baseRotZ + twitch;
        }
        if (obj.name === 'legendary_aura') {
          obj.rotation.z += dt * 0.3;
          obj.position.y = 1.38 + Math.sin(t * 1.25) * 0.08;
        }
        if (obj.name === 'dream_orb') {
          const oi = Number(obj.userData.orbIndex ?? 0);
          const ang = t * (0.9 + oi * 0.25) + oi * ((Math.PI * 2) / 3);
          obj.position.x = 0.08 + Math.cos(ang) * (0.55 + oi * 0.16);
          obj.position.z = 0.92 + Math.sin(ang) * (0.45 + oi * 0.12);
          obj.position.y = 1.62 + oi * 0.28 + Math.sin(t * 2.1 + oi) * 0.16;
          const ds = 0.85 + Math.sin(t * 3.0 + oi * 1.4) * 0.22;
          obj.scale.setScalar(ds);
        }
        if (obj.name === 'sleep_z' && obj instanceof THREE.Sprite) {
          const zi = Number(obj.userData.zIndex ?? 0);
          const cycle = (t * 0.42 + zi * 0.33) % 1;
          obj.position.y = 1.35 + cycle * 1.65;
          obj.position.x = 0.28 + Math.sin(t * 1.8 + zi * 1.2) * 0.18 + cycle * 0.48;
          const zs = (0.64 - zi * 0.1) * (0.75 + Math.sin(cycle * Math.PI) * 0.4);
          obj.scale.setScalar(zs);
          (obj.material as THREE.SpriteMaterial).opacity = Math.sin(cycle * Math.PI) * 0.95;
        }
        if (obj.userData.pulse && obj instanceof THREE.Mesh) {
          const s = 1 + Math.sin(t * 4.5) * 0.07;
          obj.scale.set(s, s, 1);
        }
        if (obj.userData.hoverFairy) {
          obj.position.y = 0.18 + Math.sin(t * 3.4 + (obj.userData.phaseOffset ?? 0)) * 0.14;
        } else if (obj.name === 'unit_figure') {
          obj.scale.y = 1 + Math.sin(t * 2.2 + (obj.userData.phaseOffset ?? 0)) * 0.024;
        }

        // Posición y rotación base de la pieza
        if (obj.userData.unitUid && typeof obj.userData.baseX === 'number') {
          const uid = obj.userData.unitUid as string;
          const bx = obj.userData.baseX as number;
          const bz = obj.userData.baseZ as number;
          const bRotY = (obj.userData.baseRotY as number) ?? 0;
          const wPivot = obj.getObjectByName('weapon_pivot');

          if (melee && melee.attackerUid === uid) {
            const p = (nowMs - melee.startedAt) / melee.durationMs;
            if (p >= 1) {
              obj.position.set(bx, 0, bz);
              obj.rotation.set(0, bRotY, 0);
              if (wPivot) wPivot.rotation.x = 0;
              activeMeleeDone = true;
            } else if (p < 0.16) {
              // Fase 1: Preparación dramática (crouch + carga hacia atrás)
              const k = easeOutCubic(p / 0.16);
              obj.position.set(bx, -0.09 * k, bz);
              obj.rotation.set(-0.18 * k, bRotY + (melee.attackRotY - bRotY) * k, 0);
              if (wPivot) wPivot.rotation.x = -1.1 * k;
            } else if (p < 0.44) {
              // Fase 2: Dash veloz con inclinación ofensiva (Persona 3)
              const k = easeOutCubic((p - 0.16) / 0.28);
              obj.position.x = THREE.MathUtils.lerp(melee.from.x, melee.to.x, k);
              obj.position.z = THREE.MathUtils.lerp(melee.from.z, melee.to.z, k);
              obj.position.y = Math.sin(k * Math.PI) * 0.62;
              obj.rotation.set(0.28 * Math.sin(k * Math.PI), melee.attackRotY, 0);
              if (wPivot) wPivot.rotation.x = -1.15;
            } else if (p < 0.64) {
              // Fase 3: Tajo / Golpe descendente e impacto con hit-stop y punch de cámara
              const k = (p - 0.44) / 0.2;
              obj.position.set(melee.to.x, Math.sin(k * Math.PI) * 0.08, melee.to.z);
              obj.rotation.set(THREE.MathUtils.lerp(0.22, -0.06, k), melee.attackRotY, 0);
              if (wPivot) wPivot.rotation.x = THREE.MathUtils.lerp(-1.15, 1.65, easeOutCubic(k));
              if (!melee.impactFired) {
                melee.impactFired = true;
                const hitPos = melee.targetUid
                  ? unitPositionsRef.current.get(melee.targetUid) ?? melee.to
                  : new THREE.Vector3(0, 0, melee.to.z > 0 ? 7.45 : -7.45);
                spawnImpactBurst(
                  hitPos,
                  melee.esSolar ? 0xffcb66 : 0x7dd3fc,
                  melee.danio,
                  melee.esMuerte,
                  true,
                  melee.attackRotY
                );
                if (melee.targetUid) {
                  shakesRef.current.push({
                    uid: melee.targetUid,
                    startedAt: nowMs,
                    durationMs: melee.esMuerte ? 460 : 380,
                  });
                }
                cameraPunchRef.current = {
                  startedAt: nowMs,
                  strength: melee.esMuerte ? 0.34 : 0.19,
                };
              }
            } else {
              // Fase 4: Salto acrobático de retorno al pedestal original
              const k = easeInOutQuad((p - 0.64) / 0.36);
              obj.position.x = THREE.MathUtils.lerp(melee.to.x, bx, k);
              obj.position.z = THREE.MathUtils.lerp(melee.to.z, bz, k);
              obj.position.y = Math.sin(k * Math.PI) * 0.92;
              obj.rotation.set(-0.2 * Math.sin(k * Math.PI), THREE.MathUtils.lerp(melee.attackRotY, bRotY, k), 0);
              if (wPivot) wPivot.rotation.x = THREE.MathUtils.lerp(1.65, 0, k);
            }
          } else {
            // Aplicar zamarreo si la unidad fue golpeada recientemente
            const shake = shakesRef.current.find((s) => s.uid === uid);
            if (shake) {
              const sp = (nowMs - shake.startedAt) / shake.durationMs;
              if (sp < 1) {
                const amp = (1 - sp) * 0.28;
                obj.position.set(
                  bx + Math.sin(nowMs * 0.08) * amp,
                  0,
                  bz + Math.cos(nowMs * 0.09) * amp * 0.6
                );
                obj.rotation.y = bRotY;
              } else {
                obj.position.set(bx, 0, bz);
                obj.rotation.y = bRotY;
              }
            } else {
              obj.position.set(bx, 0, bz);
              obj.rotation.y = bRotY;
            }
            if (wPivot) wPivot.rotation.x = 0;
          }
        }
      });

      if (activeMeleeDone) {
        meleeAnimRef.current = null;
      }

      // Actualizar proyectiles 3D (flechas y orbes de hada)
      const nextProj: ProjectileAnim[] = [];
      for (const pr of projectilesRef.current) {
        const p = (nowMs - pr.startedAt) / pr.durationMs;
        if (p < 0) {
          pr.mesh.visible = false;
          nextProj.push(pr);
          continue;
        }
        pr.mesh.visible = true;
        if (p >= 1) {
          spawnImpactBurst(pr.to, pr.colorHex, pr.danio, pr.esMuerte, !pr.esHada, 0);
          if (pr.targetUid) {
            shakesRef.current.push({ uid: pr.targetUid, startedAt: nowMs, durationMs: 320 });
          }
          cameraPunchRef.current = { startedAt: nowMs, strength: pr.esMuerte ? 0.16 : 0.08 };
          vfxGroup.remove(pr.mesh);
          disposeObject3D(pr.mesh);
          continue;
        }
        const curr = new THREE.Vector3().lerpVectors(pr.from, pr.to, p);
        curr.y += Math.sin(p * Math.PI) * pr.arcHeight;
        // Mirar hacia adelante en el arco parabólico
        const pNext = Math.min(1, p + 0.04);
        const nextPos = new THREE.Vector3().lerpVectors(pr.from, pr.to, pNext);
        nextPos.y += Math.sin(pNext * Math.PI) * pr.arcHeight;
        pr.mesh.position.copy(curr);
        pr.mesh.lookAt(nextPos);
        if (pr.esHada) {
          pr.mesh.rotation.z += dt * 10;
        }
        nextProj.push(pr);
      }
      projectilesRef.current = nextProj;

      // Actualizar VFX de impacto (destello, doble anillo, doble tajo, chispas, texto pop `-X`)
      const nextFx: ImpactEffect[] = [];
      for (const fx of effectsRef.current) {
        const p = (nowMs - fx.startedAt) / fx.durationMs;
        if (p < 0) {
          fx.mesh.visible = false;
          nextFx.push(fx);
          continue;
        }
        fx.mesh.visible = true;
        if (p >= 1) {
          vfxGroup.remove(fx.mesh);
          disposeObject3D(fx.mesh);
          continue;
        }
        if (fx.kind === 'flash') {
          const s = 0.6 + easeOutCubic(p) * (fx.baseScale ?? 1.8);
          fx.mesh.scale.setScalar(s);
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = 1 - Math.pow(p, 0.75);
        } else if (fx.kind === 'ring') {
          const s = 0.48 + easeOutCubic(p) * (fx.baseScale ?? 2.3);
          fx.mesh.scale.set(s, s, 1);
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - p) * 0.95;
        } else if (fx.kind === 'slash') {
          const s = 0.68 + easeOutCubic(p) * (fx.baseScale ?? 1.5);
          fx.mesh.scale.set(s, s, 1);
          fx.mesh.rotation.z += dt * 9.5;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = 1 - Math.pow(p, 1.35);
        } else if (fx.kind === 'spark' && fx.velocity) {
          fx.velocity.y -= dt * 9.8;
          fx.mesh.position.addScaledVector(fx.velocity, dt);
          fx.mesh.rotation.x += dt * 10;
          fx.mesh.rotation.y += dt * 6;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = 1 - p;
        } else if (fx.kind === 'text') {
          fx.mesh.position.y += dt * 1.55;
          const pop = p < 0.14 ? 0.55 + (p / 0.14) * 0.85 : p < 0.28 ? 1.4 - ((p - 0.14) / 0.14) * 0.3 : 1.1;
          const sc = (fx.baseScale ?? 1) * pop;
          fx.mesh.scale.set(1.9 * sc, 0.95 * sc, 1);
          const m = (fx.mesh as THREE.Sprite).material as THREE.SpriteMaterial;
          m.opacity = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
        }
        nextFx.push(fx);
      }
      effectsRef.current = nextFx;

      // Limpiar zamarreos terminados
      shakesRef.current = shakesRef.current.filter((s) => nowMs - s.startedAt < s.durationMs);

      if (!isSoftwareGl || frameCount % 2 === 0) {
        renderer.render(scene, camera);
      }
    };

    animate();

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', stopCamTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      disposeObject3D(boardGroup);
      disposeObject3D(decorGroup);
      disposeObject3D(vfxGroup);
      disposeObject3D(stars);
      disposeObject3D(crystals);
      disposeObject3D(riverMotes);
      mats.stoneSolar.dispose();
      mats.stoneLunar.dispose();
      mats.gold.dispose();
      mats.silver.dispose();
      mats.darkSteel.dispose();
      mats.darkWood.dispose();
      mats.roofSolar.dispose();
      mats.roofLunar.dispose();
      mats.shadowDisc.dispose();
      mats.textures.forEach((tx) => tx.dispose());
      floorMat.map?.dispose();
      floorMat.bumpMap?.dispose();
      floorMat.roughnessMap?.dispose();
      floorMat.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  // Actualiza atmósfera, niebla, iluminación y decoraciones 3D con personalidad propia para cada una de las 4 fases
  useEffect(() => {
    const scene = sceneRef.current;
    const floorMat = floorMatRef.current;
    const key = keyLightRef.current;
    const hemi = hemiLightRef.current;
    const rim = rimLightRef.current;
    const crystals = crystalsRef.current;
    const decor = decorGroupRef.current;
    const motes = riverMotesRef.current;
    if (!scene || !floorMat || !key || !hemi || !rim || !decor) return;

    const faseNorm = ((estado.fase % 4) + 4) % 4;
    const atmo =
      faseNorm === 0
        ? {
            bg: 0x3b2640, // Amanecer cálido violeta-ámbar
            keyCol: 0xffe4b0,
            keyInt: 2.05,
            hemiCol: 0xffeed6,
            hemiGnd: 0x5c3723,
            rimCol: 0xff9e66,
            crysCol: 0xffcb66,
            crysEm: 0xff7b1a,
            moteCol: 0xffe484,
            esDiaDecor: true,
          }
        : faseNorm === 1
          ? {
              bg: 0x1c163a, // Crepúsculo índigo-amatista
              keyCol: 0xcabdff,
              keyInt: 1.55,
              hemiCol: 0xa78bfa,
              hemiGnd: 0x1d173d,
              rimCol: 0x818cf8,
              crysCol: 0xc4b5fd,
              crysEm: 0x6d28d9,
              moteCol: 0xddd6fe,
              esDiaDecor: false,
            }
          : faseNorm === 2
            ? {
                bg: 0x1d354d, // Mediodía solar brillante
                keyCol: 0xfff5d4,
                keyInt: 2.3,
                hemiCol: 0xe6fbff,
                hemiGnd: 0x3b5933,
                rimCol: 0xffd166,
                crysCol: 0x5eead4,
                crysEm: 0x0d9488,
                moteCol: 0x99f6e4,
                esDiaDecor: true,
              }
            : {
                bg: 0x081028, // Eclipse astral cobalto-plata
                keyCol: 0xa8dbff,
                keyInt: 1.48,
                hemiCol: 0x7dd3fc,
                hemiGnd: 0x0e1a3a,
                rimCol: 0x38bdf8,
                crysCol: 0x7dd3fc,
                crysEm: 0x0284c7,
                moteCol: 0xbae6fd,
                esDiaDecor: false,
              };

    scene.background = new THREE.Color(atmo.bg);
    scene.fog = new THREE.FogExp2(atmo.bg, 0.0135);

    const newFloorMaps = createArenaFloorMaps(faseNorm);
    floorMat.map?.dispose();
    floorMat.bumpMap?.dispose();
    floorMat.roughnessMap?.dispose();
    floorMat.map = newFloorMaps.map;
    floorMat.bumpMap = newFloorMaps.bumpMap;
    floorMat.roughnessMap = newFloorMaps.roughnessMap;
    floorMat.needsUpdate = true;

    if (riverMatRef.current) {
      riverMatRef.current.map?.dispose();
      riverMatRef.current.map = createMagicalRiverTexture(faseNorm);
      riverMatRef.current.needsUpdate = true;
    }

    key.color.setHex(atmo.keyCol);
    key.intensity = atmo.keyInt * 1.16;
    hemi.color.setHex(atmo.hemiCol);
    hemi.groundColor.setHex(atmo.hemiGnd);
    hemi.intensity = 1.15;
    rim.color.setHex(atmo.rimCol);
    rim.intensity = 1.25;

    if (riverLightRef.current) {
      riverLightRef.current.color.setHex(faseNorm === 2 ? 0xd946ef : 0xa855f7);
      riverLightRef.current.intensity = faseNorm === 3 ? 7.8 : 6.4;
    }
    if (altarLeftLightRef.current) {
      altarLeftLightRef.current.color.setHex(NATURALEZA_LIDER[humano.lider] === 'Día' ? 0xffb347 : 0x7dd3fc);
    }
    if (altarRightLightRef.current) {
      altarRightLightRef.current.color.setHex(NATURALEZA_LIDER[rival.lider] === 'Día' ? 0xffb347 : 0x7dd3fc);
    }

    if (crystals && crystals.material instanceof THREE.MeshStandardMaterial) {
      crystals.material.color.setHex(atmo.crysCol);
      crystals.material.emissive.setHex(atmo.crysEm);
    }
    if (motes && motes.material instanceof THREE.PointsMaterial) {
      motes.material.color.setHex(0xe9d5ff);
    }

    // Reconstruir decoraciones temáticas
    disposeObject3D(decor);
    decor.clear();
    const diaDecor = atmo.esDiaDecor;

    // Dos altares monumentales griegos elevados + 3 puentes arqueados ornamentados
    const mats = matsRef.current;
    if (mats) {
      const altarIzq = buildGreekAltar(NATURALEZA_LIDER[humano.lider] === 'Día', mats);
      altarIzq.position.set(-10.55, -0.15, 0);
      decor.add(altarIzq);

      const altarDer = buildGreekAltar(NATURALEZA_LIDER[rival.lider] === 'Día', mats);
      altarDer.position.set(10.55, -0.15, 0);
      altarDer.rotation.y = Math.PI;
      decor.add(altarDer);

      [-3.4, 0, 3.4].forEach((bx) => {
        const bridge = buildOrnateBridge(diaDecor, mats);
        bridge.position.set(bx, 0, 0);
        decor.add(bridge);
      });
    }

    // Jardines reales en la terraza trasera detrás de castillos y plaza del pueblo
    const gardenNorth = buildGardenProps(diaDecor);
    gardenNorth.position.set(0, 0, -9.95);
    decor.add(gardenNorth);

    const gardenSouth = buildGardenProps(diaDecor);
    gardenSouth.position.set(0, 0, 9.95);
    gardenSouth.rotation.y = Math.PI;
    decor.add(gardenSouth);

    // Árboles astrales bordeando los laterales de los carriles (sin tapar plaza ni jardines)
    const treeCoords: [number, number, number][] = [
      [-6.85, -4.9, 0.94],
      [-6.7, -2.55, 0.84],
      [6.85, -4.9, 0.92],
      [6.7, -2.55, 0.82],
      [-6.85, 4.9, 0.94],
      [-6.7, 2.55, 0.84],
      [6.85, 4.9, 0.92],
      [6.7, 2.55, 0.82],
    ];
    treeCoords.forEach(([x, z, s]) => {
      const t = buildAstralTree(diaDecor, s);
      t.position.set(x, 0, z);
      decor.add(t);
    });

    // Braseros con llamas en los puentes y entrada de las plazas del pueblo
    const brazierCoords: [number, number][] = [
      [-4.65, -1.25],
      [-1.58, -1.25],
      [1.58, -1.25],
      [4.65, -1.25],
      [-4.65, 1.25],
      [4.65, 1.25],
      [-6.15, -6.15],
      [6.15, -6.15],
      [-6.15, 6.15],
      [6.15, 6.15],
    ];
    brazierCoords.forEach(([x, z]) => {
      const b = buildBrazierPillar(diaDecor);
      b.position.set(x, 0, z);
      decor.add(b);
    });

    // Islas flotantes lejanas para profundidad épica
    const islands: [number, number, number, number][] = [
      [-15.2, 1.8, -11.2, 2.2],
      [15.8, 2.8, -8.8, 1.9],
      [-14.5, -0.8, 9.2, 1.6],
      [14.8, 0.6, 10.4, 1.75],
    ];
    islands.forEach(([x, y, z, r], i) => {
      const isl = buildFloatingSkyIsland(diaDecor, r);
      isl.position.set(x, y, z);
      isl.userData.skyIsland = true;
      isl.userData.baseY = y;
      isl.userData.phaseOffset = i * 1.7;
      decor.add(isl);
    });

    // Astrolabio celestial gigante en el horizonte rival
    const astro = buildAstrolabeRing(diaDecor);
    astro.position.set(0, 6.4, -27.5);
    decor.add(astro);
  }, [estado.fase, diaActual, humano.lider, rival.lider]);

  // Reconstruye dinámicamente las piezas 3D del tablero
  useEffect(() => {
    const group = boardGroupRef.current;
    const mats = matsRef.current;
    if (!group || !mats) return;

    disposeObject3D(group);
    group.clear();

    const newPosMap = new Map<string, THREE.Vector3>();
    const currentCovers = new Map<string, string>();
    const currentLent = new Map<string, string>();
    const idHadaActiva =
      modo.tipo === 'HADA' ? humano.mano[modo.indiceMano] : null;
    const targetsHadaRival =
      modo.tipo === 'HADA' && idHadaActiva ? objetivosRivalesHada(rival) : [];
    const sinDefRival = sinDefensasOperativas(rival);

    const atacanteActivo =
      modo.tipo === 'ATACAR'
        ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
        : modo.tipo === 'DIVIDIR_GEMELOS'
          ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
          : null;

    const renderSide = (j: EstadoJugador, idx: 0 | 1) => {
      const esSolar = NATURALEZA_LIDER[j.lider] === 'Día';
      const signoZ = idx === 0 ? 1 : -1;
      const castleZ = signoZ * 7.45;
      const defZ = signoZ * 4.75;
      const solZ = signoZ * 2.55;
      const solAvanzadoZ = -signoZ * 1.45;
      // Orientación corregida: jugador (idx=0 en +Z) mira hacia -Z (Math.PI); rival (idx=1 en -Z) mira hacia +Z (0)
      const faceCenterRotY = idx === 0 ? Math.PI : 0;

      // Legendario 3D DURMIENDO elevado sobre su altar griego monumental (flush en top step y=0.75)
      const legendary = buildLegendaryGuardian(esSolar, mats);
      if (idx === 0) {
        legendary.position.set(-10.55, 0.75, 0);
        legendary.rotation.y = Math.PI * 0.45;
      } else {
        legendary.position.set(10.55, 0.75, 0);
        legendary.rotation.y = -Math.PI * 0.55;
      }
      legendary.traverse((ch) => {
        if (ch.name === 'legendary_body' || ch.name === 'legendary_tail') {
          ch.userData.phaseOffset = idx * 1.9;
        }
      });
      group.add(legendary);

      // Estado físico de las 4 joyas en la fachada gótica del castillo
      const tipoJ = tipoJoyaActual(estado);
      const jewels: CastleJewelState[] = (
        ['Aries', 'Tauro', 'Cáncer', 'Leo'] as NombreTalisman[]
      ).map((nombre) => {
        const clave = `${nombre}-${tipoJ}` as const;
        if (j.joyasRotas[clave]) return { nombre, estado: 'rota' };
        if (j.talismanActivo === nombre) return { nombre, estado: 'activa' };
        if (j.talismanesGastados.includes(nombre)) return { nombre, estado: 'inactiva' };
        return { nombre, estado: 'vacia' };
      });

      // Castillo gótico central orientado hacia el río/campo de batalla
      const castle = buildCastle(esSolar, mats, jewels);
      castle.position.set(0, 0, castleZ);
      castle.rotation.y = faceCenterRotY;
      castle.userData.hitMeta = { kind: 'castle', jugadorIndice: idx } satisfies HitMeta;
      group.add(castle);

      // Resaltar castillo rival según la regla de carril del atacante
      const castilloAtacable =
        idx === 1 &&
        ((modo.tipo === 'ATACAR' &&
          atacanteActivo !== null &&
          puedeAtacarObjetivoPorCarril(atacanteActivo, rival, null)) ||
          (modo.tipo === 'DIVIDIR_GEMELOS' &&
            (atacanteActivo
              ? puedeAtacarObjetivoPorCarril(atacanteActivo, rival, null)
              : sinDefRival)));
      if (castilloAtacable) {
        const ring = crearAnilloSeleccion(
          modo.tipo === 'DIVIDIR_GEMELOS' && modo.primerObjetivoUid === null
            ? 0xfacc15
            : 0xf97316,
          2.45,
          0.95
        );
        ring.position.set(0, 0.05, castleZ);
        group.add(ring);
      }

      // Placa del castillo con vida
      const castleBadge = createUnitBadgeSprite({
        titulo: `Castillo ${j.lider}`,
        pv: j.pv,
        pvMax: REGLAS.pvPuebloInicial,
        borderColor: esSolar ? '#f5b841' : '#7ac2ff',
        tag:
          idx === 1 && modo.tipo === 'DIVIDIR_GEMELOS' && modo.primerObjetivoUid === null
            ? '1º · -3'
            : undefined,
        esRival: idx === 1,
      });
      castleBadge.scale.set(3.15, 1.12, 1);
      castleBadge.position.set(0, 6.85, castleZ);
      group.add(castleBadge);

      // Edificios del pueblo rodeando al castillo (orientados hacia la arena)
      (['Taller del Enano', 'Catedral', 'Campo de entrenamiento'] as NombreEdificio[]).forEach(
        (ed) => {
          const edActivo = j.residentesActivos.includes(ed);
          const edUsado = Boolean(j.edificiosUsados[ed]);
          const disponible = edActivo && !edUsado;
          const bMesh = buildVillageBuilding(ed, esSolar, edActivo, edUsado, mats);
          bMesh.position.set(EDIFICIOS_POS[ed], 0, castleZ + signoZ * 0.25);
          bMesh.rotation.y = faceCenterRotY;
          bMesh.userData.hitMeta = {
            kind: 'building',
            jugadorIndice: idx,
            edificio: ed,
          } satisfies HitMeta;
          group.add(bMesh);

          const bBadge = createUnitBadgeSprite({
            titulo: labelEdificioCorto(ed),
            pv: edUsado ? 0 : edActivo ? 1 : 0,
            borderColor: disponible ? '#fbbf24' : '#64748b',
            tag: !edActivo ? 'INACTIVO' : edUsado ? 'USADO' : 'LISTO',
            esRival: idx === 1,
          });
          bBadge.scale.set(1.85, 0.66, 1);
          bBadge.position.set(EDIFICIOS_POS[ed], 3.05, castleZ + signoZ * 0.25);
          group.add(bBadge);
        }
      );

      // Defensas agrupadas por carril (0, 1, 2)
      const defsByLane = new Map<Carril, typeof j.defensas>();
      j.defensas.forEach((def) => {
        const list = defsByLane.get(def.carril) ?? [];
        list.push(def);
        defsByLane.set(def.carril, list);
      });

      defsByLane.forEach((list, lane) => {
        const offsets = spreadOffsets(list.length, 1.05);
        list.forEach((def, i) => {
          const inutil = def.pv <= 0;
          const dx = LANES_X[lane] + offsets[i];
          const dMesh = buildDefenseMesh(def.id, esSolar, inutil, mats);
          dMesh.position.set(dx, 0, defZ);
          dMesh.rotation.y = faceCenterRotY;
          dMesh.userData.unitUid = def.uid;
          dMesh.userData.baseX = dx;
          dMesh.userData.baseZ = defZ;
          dMesh.userData.baseRotY = faceCenterRotY;
          dMesh.userData.hitMeta = {
            kind: 'unit',
            jugadorIndice: idx,
            uid: def.uid,
            esDefensa: true,
          } satisfies HitMeta;
          newPosMap.set(def.uid, new THREE.Vector3(dx, 0, defZ));

          const esObjetivoHada =
            idx === 1 && modo.tipo === 'HADA' && targetsHadaRival.some((t) => t.uid === def.uid);
          const esElegidoHada = idx === 1 && modo.tipo === 'HADA' && modo.elegidos.includes(def.uid);
          const esPrimeroGemelos =
            idx === 1 && modo.tipo === 'DIVIDIR_GEMELOS' && modo.primerObjetivoUid === def.uid;
          const enRangoCarril =
            !atacanteActivo || puedeAtacarObjetivoPorCarril(atacanteActivo, rival, def.uid);
          const esObjetivoAtaque =
            idx === 1 &&
            ((modo.tipo === 'ATACAR' && !inutil && enRangoCarril) ||
              modo.tipo === 'ARIETE' ||
              (modo.tipo === 'DIVIDIR_GEMELOS' && !inutil && !esPrimeroGemelos && enRangoCarril));
          const esObjetivoAliado =
            idx === 0 &&
            ((modo.tipo === 'TRIBUTO' && !inutil) ||
              (modo.tipo === 'MARTILLO' && inutil) ||
              (modo.tipo === 'EDIFICIO' && modo.accion === 'reparar' && inutil));

          if (esElegidoHada || esPrimeroGemelos) {
            dMesh.add(crearAnilloSeleccion(0xfacc15, 1.12, 0.98));
          } else if (esObjetivoHada || esObjetivoAtaque) {
            dMesh.add(crearAnilloSeleccion(0xf97316, 1.06));
          } else if (esObjetivoAliado) {
            dMesh.add(crearAnilloSeleccion(0x22d3ee, 1.06));
          }

          const badge = createUnitBadgeSprite({
            titulo: nombreCarta(def.id, NATURALEZA_LIDER[j.lider]),
            pv: Math.max(0, def.pv),
            pvMax: pvMaxEfectivos(j, def),
            escudo: def.escudo,
            borderColor: esPrimeroGemelos ? '#facc15' : inutil ? '#64748b' : colorHexPorCarta(def.id),
            tag: esPrimeroGemelos
              ? '1º · -3'
              : inutil
                ? 'ROTA'
                : def.id === 'torre'
                  ? 'AUTO -1'
                  : modo.tipo === 'DIVIDIR_GEMELOS' && idx === 1
                    ? modo.primerObjetivoUid === undefined
                      ? '-3'
                      : '2º · -3'
                    : undefined,
            esRival: idx === 1,
          });
          badge.scale.set(2.6, 0.92, 1);
          badge.position.set(0, 2.65, 0);
          dMesh.add(badge);
          group.add(dMesh);
        });
      });

      // Soldados y Hadas posicionados por carril y cruce de puente
      const solsByCell = new Map<string, typeof j.soldados>();
      j.soldados.forEach((sol) => {
        const key = `${sol.carril}_${sol.avanzado ? 1 : 0}`;
        const list = solsByCell.get(key) ?? [];
        list.push(sol);
        solsByCell.set(key, list);
      });

      const localSolPos = new Map<string, THREE.Vector3>();

      solsByCell.forEach((list) => {
        const offsets = spreadOffsets(list.length, 0.86);
        list.forEach((sol, i) => {
          const piece = buildUnitPiece(sol, esSolar, mats);
          const esHada =
            sol.id === 'helia' || sol.id === 'brisol' || sol.id === 'nyra' || sol.id === 'lunet';
          const baseX = LANES_X[sol.carril] + offsets[i];
          const rowZ = sol.avanzado ? solAvanzadoZ : solZ;
          const baseZ = sol.cubriendoUid ? rowZ - signoZ * 0.65 : rowZ;
          const baseRotY = faceCenterRotY;
          piece.position.set(baseX, 0, baseZ);
          piece.rotation.y = baseRotY;
          piece.userData.unitUid = sol.uid;
          piece.userData.baseX = baseX;
          piece.userData.baseZ = baseZ;
          piece.userData.baseRotY = baseRotY;
          piece.userData.hitMeta = {
            kind: 'unit',
            jugadorIndice: idx,
            uid: sol.uid,
            esDefensa: false,
          } satisfies HitMeta;
          const posVec = new THREE.Vector3(baseX, 0, baseZ);
          newPosMap.set(sol.uid, posVec);
          localSolPos.set(sol.uid, posVec);

          // Domo translúcido cian si el Guardián está cubriendo a un aliado (mismo carril)
          if (sol.cubriendoUid) {
            currentCovers.set(sol.uid, sol.cubriendoUid);
            const dome = new THREE.Mesh(
              new THREE.SphereGeometry(0.92, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
              new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.24,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            );
            dome.position.y = 0.08;
            dome.name = 'cover_dome';
            piece.add(dome);
          }

          if (sol.prestandoEscudoUid) {
            currentLent.set(sol.uid, sol.prestandoEscudoUid);
          }

          // Escudo proyectado flotante frente al aliado que tiene un escudo prestado (+3)
          if ((sol.escudoPrestado ?? 0) > 0) {
            const projShield = new THREE.Mesh(
              new THREE.BoxGeometry(0.76, 0.92, 0.08),
              new THREE.MeshBasicMaterial({
                color: 0x22d3ee,
                transparent: true,
                opacity: 0.42,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            );
            projShield.position.set(0, 0.72, 0.72);
            projShield.name = 'cover_dome';
            piece.add(projShield);

            const projRim = new THREE.Mesh(
              new THREE.EdgesGeometry(new THREE.BoxGeometry(0.76, 0.92, 0.08)),
              new THREE.LineBasicMaterial({ color: 0xfde047 })
            );
            projRim.position.set(0, 0.72, 0.72);
            piece.add(projRim);
          }

          const fig = piece.getObjectByName('unit_figure');
          if (fig) {
            fig.userData.phaseOffset = i * 1.15 + idx * 0.7;
            if (esHada) fig.userData.hoverFairy = true;
          }
          piece.traverse((ch) => {
            if (ch.name === 'cape' || ch.name === 'wing_l' || ch.name === 'wing_r') {
              ch.userData.phaseOffset = i * 1.3 + idx * 0.5;
            }
          });

          const seleccionado =
            idx === 0 &&
            ((modo.tipo === 'ATACAR' && modo.uidAtacante === sol.uid) ||
              (modo.tipo === 'DIVIDIR_GEMELOS' && modo.uidAtacante === sol.uid));
          const atacablePropio =
            idx === 0 && esMiTurno && modo.tipo === 'NINGUNO' && puedeAtacar(estado, humano, sol);
          const esObjetivoHada =
            idx === 1 && modo.tipo === 'HADA' && targetsHadaRival.some((t) => t.uid === sol.uid);
          const esElegidoHada = idx === 1 && modo.tipo === 'HADA' && modo.elegidos.includes(sol.uid);
          const esPrimeroGemelos =
            idx === 1 && modo.tipo === 'DIVIDIR_GEMELOS' && modo.primerObjetivoUid === sol.uid;
          const enRangoCarril =
            !atacanteActivo || puedeAtacarObjetivoPorCarril(atacanteActivo, rival, sol.uid);
          const esObjetivoAtaque =
            idx === 1 &&
            ((modo.tipo === 'ATACAR' && enRangoCarril) ||
              (modo.tipo === 'SOPOR' && sol.turnosDormido === 0) ||
              (modo.tipo === 'DIVIDIR_GEMELOS' && !esPrimeroGemelos && enRangoCarril));
          const esObjetivoCubrir =
            idx === 0 &&
            modo.tipo === 'CUBRIR' &&
            puedeCubrir(estado, humano, modo.uidProtector, sol.uid);
          const tipoCob = esObjetivoCubrir
            ? (() => {
                const prot = humano.soldados.find((s) => s.uid === (modo.tipo === 'CUBRIR' ? modo.uidProtector : ''));
                return prot ? tipoCoberturaPermitida(prot, sol) : null;
              })()
            : null;

          const esObjetivoAliado =
            idx === 0 &&
            (modo.tipo === 'TRIBUTO' ||
              (modo.tipo === 'TRASCENDER_CARTA' && !sol.trasciende) ||
              (modo.tipo === 'UNIR_GEMELOS' &&
                puedeUnirArqueros(estado, humano, modo.uidOrigen, sol.uid)) ||
              modo.tipo === 'JOYA' ||
              modo.tipo === 'PRESTADA' ||
              (modo.tipo === 'EDIFICIO' && modo.accion !== 'reparar'));

          if (seleccionado || esElegidoHada || esPrimeroGemelos) {
            piece.add(crearAnilloSeleccion(0xfacc15, 0.98, 0.98));
          } else if (esObjetivoHada || esObjetivoAtaque) {
            piece.add(crearAnilloSeleccion(0xf97316, 0.94, 0.92));
          } else if (esObjetivoCubrir) {
            piece.add(
              crearAnilloSeleccion(tipoCob === 'prestado' ? 0xfde047 : 0x38bdf8, 0.98, 0.96)
            );
          } else if (esObjetivoAliado) {
            piece.add(crearAnilloSeleccion(0x22d3ee, 0.94, 0.92));
          } else if (atacablePropio) {
            piece.add(crearAnilloSeleccion(0x4ade80, 0.86, 0.65));
          }

          const tituloUnidad =
            sol.nombrePropio ??
            (sol.arquerosGemelos
              ? 'Gemelos'
              : nombreCarta(sol.id, NATURALEZA_LIDER[j.lider]));

          const badgeTag = esPrimeroGemelos
            ? '1º · -3'
            : modo.tipo === 'DIVIDIR_GEMELOS' && idx === 1
              ? modo.primerObjetivoUid === undefined
                ? '-3'
                : '2º · -3'
              : esObjetivoCubrir
                ? tipoCob === 'prestado'
                  ? 'ESC. +3'
                  : 'CUBRE 6'
                : sol.cubriendoUid
                  ? '🛡 CUBRE'
                  : sol.prestandoEscudoUid
                    ? 'SIN ESC.'
                    : (sol.escudoPrestado ?? 0) > 0
                      ? `ESC +${sol.escudoPrestado}`
                      : sol.avanzado
                        ? 'PUENTE'
                        : sol.arquerosGemelos
                          ? 'GEMELOS'
                          : undefined;

          const badge = createUnitBadgeSprite({
            titulo: tituloUnidad,
            atq: ataqueEfectivoDe(estado, j, sol),
            pv: sol.pv,
            pvMax: pvMaxEfectivos(j, sol),
            escudo: sol.escudo,
            escudoPrestado: sol.escudoPrestado,
            borderColor: esPrimeroGemelos
              ? '#facc15'
              : sol.cubriendoUid
                ? '#38bdf8'
                : sol.prestandoEscudoUid || (sol.escudoPrestado ?? 0) > 0
                  ? '#22d3ee'
                  : colorHexPorCarta(sol.id),
            tag: badgeTag,
            esRival: idx === 1,
            dormido: sol.turnosDormido > 0,
          });
          badge.scale.set(2.45, 0.87, 1);
          badge.position.set(0, 2.38, 0);
          piece.add(badge);

          // Signos 3D flotantes sobre el personaje para mostrar aumentos, escudos y protecciones
          const unitSigns: { kind: StatusSignKind; text: string }[] = [];
          if (sol.bonusAtaque > 0) {
            unitSigns.push({ kind: 'atq', text: `+${sol.bonusAtaque}` });
          }
          if (sol.escudo > 0) {
            unitSigns.push({ kind: 'escudo', text: `+${sol.escudo}` });
          }
          if ((sol.escudoPrestado ?? 0) > 0) {
            unitSigns.push({ kind: 'prestado', text: `+${sol.escudoPrestado}` });
          }
          if (sol.mantoTrascender > 0) {
            unitSigns.push({ kind: 'manto', text: `+${sol.mantoTrascender}` });
          }
          if (sol.trasciende) {
            unitSigns.push({ kind: 'trasciende', text: 'TRAS' });
          }
          if (sol.inmune) {
            unitSigns.push({ kind: 'inmune', text: 'INM' });
          }

          if (unitSigns.length > 0) {
            const shown = unitSigns.slice(0, 3);
            shown.forEach((s, si) => {
              const sp = createStatusIconSprite(s.kind, s.text);
              const off = (si - (shown.length - 1) / 2) * 0.92;
              sp.position.set(off, 3.04, 0);
              piece.add(sp);
            });
            // Aura luminosa sutil bajo la unidad potenciada o escudada
            const auraColor = sol.bonusAtaque > 0 ? 0xfbbf24 : (sol.escudo > 0 || (sol.escudoPrestado ?? 0) > 0 || sol.mantoTrascender > 0) ? 0x38bdf8 : 0xc084fc;
            const auraRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.68, 0.045, 8, 28),
              new THREE.MeshBasicMaterial({
                color: auraColor,
                transparent: true,
                opacity: 0.72,
                depthWrite: false,
              })
            );
            auraRing.rotation.x = Math.PI / 2;
            auraRing.position.y = 0.24;
            piece.add(auraRing);
          }

          group.add(piece);
        });
      });

      // Vínculo visual luminoso (arco cian sólido) para cobertura total y (arco cian-dorado fino) para escudo prestado
      j.soldados.forEach((sol) => {
        if (sol.cubriendoUid) {
          const from = localSolPos.get(sol.uid);
          const to = localSolPos.get(sol.cubriendoUid);
          if (from && to) {
            const mid = new THREE.Vector3().lerpVectors(from, to, 0.5);
            mid.y += 1.45;
            const curve = new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(from.x, 0.9, from.z),
              mid,
              new THREE.Vector3(to.x, 0.9, to.z)
            );
            const tube = new THREE.Mesh(
              new THREE.TubeGeometry(curve, 18, 0.06, 8, false),
              new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.88,
              })
            );
            group.add(tube);
          }
        }
        if (sol.prestandoEscudoUid) {
          const from = localSolPos.get(sol.uid);
          const to = localSolPos.get(sol.prestandoEscudoUid);
          if (from && to) {
            const mid = new THREE.Vector3().lerpVectors(from, to, 0.5);
            mid.y += 1.9;
            const curve = new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(from.x, 1.05, from.z),
              mid,
              new THREE.Vector3(to.x, 1.05, to.z)
            );
            const tube = new THREE.Mesh(
              new THREE.TubeGeometry(curve, 22, 0.032, 8, false),
              new THREE.MeshBasicMaterial({
                color: 0x67e8f9,
                transparent: true,
                opacity: 0.82,
              })
            );
            group.add(tube);
          }
        }
      });
    };

    renderSide(rival, 1);
    renderSide(humano, 0);

    // === PLATAFORMAS 3D INTERACTIVAS PARA DESPLEGAR CARTA EN CARRIL (TOCAR CARTA -> TOCAR CARRIL) ===
    if (modo.tipo === 'DESPLEGAR') {
      const def = CARTAS[modo.idCarta];
      const padZ = def.tipo === 'defensa' ? 4.75 : 2.55;
      ([0, 1, 2] as Carril[]).forEach((c) => {
        const px = LANES_X[c];
        const padGroup = new THREE.Group();
        padGroup.position.set(px, 0.06, padZ);
        padGroup.userData.hitMeta = {
          kind: 'lane',
          jugadorIndice: 0,
          carril: c,
        } satisfies HitMeta;

        const padBase = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 0.09, 1.85),
          new THREE.MeshBasicMaterial({
            color: def.tipo === 'defensa' ? 0x3b82f6 : 0xfacc15,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          })
        );
        padGroup.add(padBase);

        const padBorder = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.15, 28),
          new THREE.MeshBasicMaterial({
            color: def.tipo === 'defensa' ? 0x93c5fd : 0xfef08a,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        padBorder.rotation.x = -Math.PI / 2;
        padBorder.position.y = 0.05;
        padBorder.userData.pulse = true;
        padGroup.add(padBorder);

        const lbl = buildDamageNumberSprite(
          c === 0 ? 'IZQ' : c === 1 ? 'CENTRO' : 'DER',
          def.tipo === 'defensa' ? '#93c5fd' : '#fef08a'
        );
        lbl.scale.set(1.5, 0.72, 1);
        lbl.position.y = 0.95;
        padGroup.add(lbl);

        group.add(padGroup);
      });
    }

    // Detectar nuevas coberturas y préstamos de escudo para disparar VFX claros
    const vfx = vfxGroupRef.current;
    if (vfx) {
      const emitBurst = (uid: string, colorHex: number, text: string) => {
        const pPos = newPosMap.get(uid);
        if (!pPos) return;
        const now = performance.now();
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.82, 28),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.95,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pPos.x, 0.16, pPos.z);
        vfx.add(ring);
        effectsRef.current.push({
          kind: 'ring',
          mesh: ring,
          startedAt: now,
          durationMs: 650,
          baseScale: 2.35,
        });
        const label = buildDamageNumberSprite(text, colorHex === 0x22d3ee ? '#67e8f9' : '#38bdf8');
        label.position.set(pPos.x, 2.85, pPos.z);
        vfx.add(label);
        effectsRef.current.push({
          kind: 'text',
          mesh: label,
          startedAt: now,
          durationMs: 1180,
        });
      };

      currentCovers.forEach((coveredUid, protectorUid) => {
        if (prevCoversRef.current.get(protectorUid) !== coveredUid) {
          emitBurst(protectorUid, 0x38bdf8, 'CUBRE +2');
        }
      });
      currentLent.forEach((targetUid, lenderUid) => {
        if (prevLentRef.current.get(lenderUid) !== targetUid) {
          emitBurst(targetUid, 0x22d3ee, 'ESCUDO +3');
        }
      });
    }
    prevCoversRef.current = currentCovers;
    prevLentRef.current = currentLent;

    // Conservar posiciones anteriores para unidades recién caídas durante animaciones en vuelo
    newPosMap.forEach((v, k) => unitPositionsRef.current.set(k, v));
  }, [estado, modo, esMiTurno, humano, rival]);

  // Acción contextual para el popup de edificio 3D
  const edificioAbiertoActivo = edificioAbierto
    ? humano.residentesActivos.includes(edificioAbierto)
    : false;
  const edificioAbiertoUsado = edificioAbierto
    ? Boolean(humano.edificiosUsados[edificioAbierto])
    : false;
  const descartesSoldado = useMemo(() => soldadosEnDescarte(humano), [humano]);
  const joyasRotas = useMemo(() => joyasRecuperables(estado, humano), [estado, humano]);

  const edActions = (ed: NombreEdificio) => {
    const activo = humano.residentesActivos.includes(ed);
    const usado = Boolean(humano.edificiosUsados[ed]);
    if (!activo || usado) {
      return (
        <p className="text-[11px] text-[#cbd5e1]">
          {usado ? 'Ya usaste este edificio en esta fase.' : 'Inactivo en esta fase.'}
        </p>
      );
    }
    if (ed === 'Taller del Enano') {
      const puedeRep = puedeUsarEdificio(estado, humano, 'reparar');
      return (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={!puedeRep}
            onClick={() => {
              onIniciarEdificio('reparar');
              setEdificioAbierto(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#3b82f6] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Reparar defensa rota ({REGLAS.costePueblo}h)
          </button>
          {puedeRep &&
            joyasRotas.map((clave) => (
              <button
                key={clave}
                type="button"
                onClick={() => {
                  onRecuperarJoyaEnEdificio(clave);
                  setEdificioAbierto(null);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#7c3aed] hover:bg-[#8b5cf6] text-white text-[11px] font-semibold cursor-pointer"
              >
                Recuperar {clave.replace('-', ' · ')}
              </button>
            ))}
        </div>
      );
    }
    if (ed === 'Catedral') {
      const puedeCur = puedeUsarEdificio(estado, humano, 'curar');
      const puedeTras = puedeUsarEdificio(estado, humano, 'trascender');
      const puedeRev = puedeUsarEdificio(estado, humano, 'revivir');
      return (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={!puedeCur}
            onClick={() => {
              onIniciarEdificio('curar');
              setEdificioAbierto(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#059669] hover:bg-[#10b981] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Curar soldado ({REGLAS.costePueblo}h)
          </button>
          <button
            type="button"
            disabled={!puedeTras}
            onClick={() => {
              onIniciarEdificio('trascender');
              setEdificioAbierto(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#7c3aed] hover:bg-[#8b5cf6] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Trascender ({REGLAS.costePueblo}h)
          </button>
          {puedeRev && descartesSoldado.length > 0 && (
            <div className="w-full flex flex-wrap gap-1 pt-1">
              {descartesSoldado.slice(0, 6).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onRevivirEnEdificio(id);
                    setEdificioAbierto(null);
                  }}
                  className="px-2 py-1 rounded-md bg-[#0d9488] hover:bg-[#14b8a6] text-white text-[10.5px] font-semibold cursor-pointer"
                >
                  Revivir {nombreCarta(id, NATURALEZA_LIDER[humano.lider])}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }
    const puedeRec = puedeUsarEdificio(estado, humano, 'reclutar');
    const puedeTor = puedeUsarEdificio(estado, humano, 'entregar_torre');
    return (
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={!puedeRec}
          onClick={() => {
            onIniciarEdificio('reclutar');
            setEdificioAbierto(null);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-[#d97706] hover:bg-[#f59e0b] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          Reclutar soldado ({REGLAS.costePueblo}h)
        </button>
        <button
          type="button"
          disabled={!puedeTor}
          onClick={() => {
            onIniciarEdificio('entregar_torre');
            setEdificioAbierto(null);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#3b82f6] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          Entregar Torre ({REGLAS.costePueblo}h)
        </button>
      </div>
    );
  };

  return (
    <section
      aria-label="Arena 3D de Equinoccio"
      className="relative flex-1 min-h-[260px] w-full rounded-2xl overflow-hidden border border-[#e2c680]/45 bg-[#0d1633] shadow-[0_12px_40px_rgba(0,0,0,0.5)] select-none"
    >
      {/* Lienzo WebGL 3D puro (sin backdrop-blur encima) */}
      <div ref={mountRef} className="absolute inset-0" />

      {sinWebGL && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d1633] text-[#f8f5ec] p-6 text-center">
          <p className="text-sm max-w-sm">
            Tu navegador no tiene aceleración WebGL activa. Usa el botón <strong>2D</strong> en la barra superior para jugar en vista clásica.
          </p>
        </div>
      )}

      {/* Guía de turno compacta arriba */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-10 pointer-events-none flex items-start justify-between gap-2">
        <div className="pointer-events-auto max-w-[70%] rounded-xl border border-[#e2c680]/35 bg-[#101830]/92 px-3 py-1.5 text-[11.5px] font-medium text-[#f8f5ec] shadow-lg">
          {textoGuia}
        </div>

        {/* Selector de cámara 3D */}
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#e2c680]/30 bg-[#101830]/92 p-1 shadow-lg">
          <Camera className="w-3.5 h-3.5 text-[#e5b34c] mx-1 hidden sm:block" />
          {(['tactica', 'cercana', 'baja'] as PresetCamara[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => aplicarPreset(p)}
              className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold capitalize cursor-pointer transition-colors ${
                preset === p
                  ? 'bg-[#e5b34c] text-[#171209]'
                  : 'text-[#e2e8f0] hover:bg-white/10'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Semicírculo compacto de horas (borde izquierdo) */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 z-10 pointer-events-none flex flex-col gap-1.5">
        <div
          className="w-11 h-14 rounded-r-full border border-l-0 border-[#93c5fd]/50 bg-[#101830]/90 flex flex-col items-center justify-center pr-1 shadow-lg"
          title={`Horas rival: ${rival.horas}`}
        >
          <span className="text-[9px] text-[#93c5fd] font-bold leading-none">IA</span>
          <span className="text-[15px] font-bold text-[#f8f5ec] tabular-nums leading-tight">
            {rival.horas}h
          </span>
        </div>
        <div
          className="w-11 h-14 rounded-r-full border border-l-0 border-[#fbbf24]/60 bg-[#101830]/90 flex flex-col items-center justify-center pr-1 shadow-lg"
          title={`Tus horas: ${humano.horas}`}
        >
          <span className="text-[9px] text-[#fbbf24] font-bold leading-none">TÚ</span>
          <span className="text-[15px] font-bold text-[#fff3d1] tabular-nums leading-tight">
            {humano.horas}h
          </span>
        </div>
      </div>

      {/* Popup contextual cuando se toca un edificio del pueblo en 3D */}
      {edificioAbierto && (
        <div className="absolute left-3 bottom-14 z-20 w-[260px] rounded-xl border border-[#e2c680]/45 bg-[#101830]/95 p-3 text-[#f8f5ec] shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-display text-sm font-bold text-[#ffe5a3]">
              {edificioAbierto}
              {!edificioAbiertoActivo && (
                <span className="ml-1.5 text-[10px] font-sans text-[#94a3b8]">(Inactivo)</span>
              )}
              {edificioAbiertoActivo && edificioAbiertoUsado && (
                <span className="ml-1.5 text-[10px] font-sans text-[#94a3b8]">(Usado)</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setEdificioAbierto(null)}
              aria-label="Cerrar edificio"
              className="p-0.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {edActions(edificioAbierto)}
        </div>
      )}

      {/* Tarjeta de estadísticas nítidas + desglose contable de la unidad seleccionada */}
      {(() => {
        const uidSel =
          modo.tipo === 'ATACAR' || modo.tipo === 'DIVIDIR_GEMELOS'
            ? modo.uidAtacante
            : modo.tipo === 'CUBRIR'
              ? modo.uidProtector
              : null;
        if (!uidSel) return null;
        const sel = humano.soldados.find((s) => s.uid === uidSel);
        if (!sel) return null;
        const atqBase = sel.arquerosGemelos
          ? REGLAS.ataqueArquerosGemelos
          : CARTAS[sel.id].ataque ?? 0;
        const bonoFase = bonoFaseDeLider(estado, humano);
        const bonoAries =
          humano.talismanActivo === 'Aries' && !humano.primerAtaqueAriesUsado
            ? REGLAS.bonoAriesPrimerAtaque
            : 0;
        const atqSel = ataqueEfectivoDe(estado, humano, sel);
        const pvMaxSel = pvMaxEfectivos(humano, sel);
        const nombreSel =
          sel.nombrePropio ??
          (sel.arquerosGemelos
            ? 'Arqueros gemelos'
            : nombreCarta(sel.id, NATURALEZA_LIDER[humano.lider]));
        const desgloseAtq: string[] = [`Base ${atqBase}`];
        if (sel.bonusAtaque > 0) desgloseAtq.push(`+${sel.bonusAtaque} bono`);
        if (bonoFase > 0) desgloseAtq.push(`+${bonoFase} fase`);
        if (bonoAries > 0) desgloseAtq.push(`+${bonoAries} Aries`);
        const pvBase = sel.pvMaxBase || CARTAS[sel.id].pv || 1;
        const bonoLeo = humano.talismanActivo === 'Leo' ? REGLAS.bonoLeoPvSoldado : 0;
        const bonoCob =
          sel.id === 'guardian' && sel.cubriendoUid ? REGLAS.bonoGuardianCubriendo : 0;
        const totalProt =
          sel.escudo + (sel.escudoPrestado ?? 0) + sel.mantoTrascender;
        return (
          <div className="absolute left-2.5 bottom-14 z-10 w-[258px] rounded-xl border border-[#e2c680]/65 bg-[#0c162c]/96 px-3 py-2.5 text-[#f8f5ec] shadow-[0_12px_32px_rgba(0,0,0,0.6)] pointer-events-auto">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[13.5px] font-bold truncate text-[#ffe8ad]">
                {nombreSel}
              </span>
              <span className="text-[10.5px] font-bold text-[#93c5fd] shrink-0">
                {nombreCarril(sel.carril)}
              </span>
            </div>

            <div className="mt-1.5 space-y-1 text-[11px] tabular-nums">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[#2b150c]/75 border border-[#f59e0b]/35 px-2 py-1">
                <span className="font-extrabold text-[#ffcb6b]">⚔ ATQ {atqSel}</span>
                <span className="text-[10px] text-[#fde68a]/90 truncate">
                  {desgloseAtq.join(' · ')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0d2a1f]/75 border border-[#4ade80]/30 px-2 py-1">
                <span className="font-extrabold text-[#86efac]">
                  ♥ PV {sel.pv}/{pvMaxSel}
                </span>
                <span className="text-[10px] text-[#bbf7d0]/90 truncate">
                  Base {pvBase}
                  {bonoLeo > 0 ? ` +${bonoLeo} Leo` : ''}
                  {bonoCob > 0 ? ` +${bonoCob} cub.` : ''}
                </span>
              </div>

              {(totalProt > 0 || sel.inmune || sel.trasciende) && (
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0b2540]/80 border border-[#38bdf8]/40 px-2 py-1 text-[10px] font-bold">
                  {sel.escudo > 0 && (
                    <span className="text-[#93c5fd]">Escudo +{sel.escudo}</span>
                  )}
                  {(sel.escudoPrestado ?? 0) > 0 && (
                    <span className="text-[#67e8f9]">Prest. +{sel.escudoPrestado}</span>
                  )}
                  {sel.mantoTrascender > 0 && (
                    <span className="text-[#e9d5ff]">Manto +{sel.mantoTrascender}</span>
                  )}
                  {sel.trasciende && (
                    <span className="text-[#fde047]">★ Trasciende</span>
                  )}
                  {sel.inmune && (
                    <span className="text-[#5eead4]">◎ Inmune</span>
                  )}
                </div>
              )}
            </div>

            <div className="mt-1.5 text-[10px] text-[#cbd5e1] leading-snug">
              {sel.cubriendoUid
                ? 'Cubriendo mismo carril (6 PV · no ataca)'
                : sel.prestandoEscudoUid
                  ? 'Prestando escudo (+3) · ataca libre'
                  : sel.avanzado
                    ? 'En territorio rival (puente cruzado)'
                    : sel.turnosDormido > 0
                      ? 'Dormido este turno'
                      : 'Listo para actuar'}
            </div>
          </div>
        );
      })()}

      {/* Barra inferior de acciones rápidas compacta */}
      <div className="absolute bottom-2 left-2 right-2 z-10 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {modo.tipo === 'DESPLEGAR' ? (
            <>
              <span className="px-2 py-1 rounded-lg border border-[#facc15]/55 bg-[#101830]/94 text-[10px] font-bold text-[#fef08a]">
                Carril:
              </span>
              {([0, 1, 2] as Carril[]).map((c) => (
                <button
                  key={`dep-${c}`}
                  type="button"
                  onClick={() => onDesplegarEnCarril?.(c)}
                  className="px-2 py-1 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#171209] text-[10.5px] font-extrabold cursor-pointer shadow"
                >
                  {c === 0 ? 'Izq' : c === 1 ? 'Cen' : 'Der'}
                </button>
              ))}
              {CARTAS[modo.idCarta].tipo !== 'defensa' && (
                <button
                  type="button"
                  disabled={
                    tributosAtaque.length <= modo.bonosAtq ||
                    humano.bonosUsadosRonda + modo.bonosAtq + modo.bonosDef >= REGLAS.maxBonosTierraPorRonda
                  }
                  onClick={() => onAjustarBonoPreDespliegue?.('aumento', 1)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#f6b85b]/80 bg-gradient-to-b from-[#9c2a1b] via-[#701a11] to-[#430f0a] hover:brightness-110 disabled:opacity-40 text-[10.5px] font-extrabold text-[#ffe7be] shadow-[0_3px_10px_rgba(234,88,12,0.4),inset_0_1px_0_rgba(255,235,190,0.45)] cursor-pointer disabled:cursor-not-allowed transition-all"
                >
                  <Swords className="w-3 h-3 text-[#ffd47a]" />
                  <span>+ATQ</span>
                  <span className="px-1 rounded bg-black/35 text-[#fef08a] tabular-nums">{modo.bonosAtq}</span>
                </button>
              )}
              <button
                type="button"
                disabled={
                  tributosDefensa.length <= modo.bonosDef ||
                  humano.bonosUsadosRonda + modo.bonosAtq + modo.bonosDef >= REGLAS.maxBonosTierraPorRonda
                }
                onClick={() => onAjustarBonoPreDespliegue?.('proteccion', 1)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#7dd3fc]/80 bg-gradient-to-b from-[#1a4c8a] via-[#123363] to-[#0b1f40] hover:brightness-110 disabled:opacity-40 text-[10.5px] font-extrabold text-[#dff4ff] shadow-[0_3px_10px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(186,230,253,0.48)] cursor-pointer disabled:cursor-not-allowed transition-all"
              >
                <Shield className="w-3 h-3 text-[#7dd3fc]" />
                <span>+ESC</span>
                <span className="px-1 rounded bg-black/35 text-[#bae6fd] tabular-nums">{modo.bonosDef}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={!esMiTurno || tributosAtaque.length === 0}
                onClick={() =>
                  tributosAtaque[0] && onSeleccionarTributo(tributosAtaque[0].indice)
                }
                title={`Aumento de ataque (${tributosAtaque.length} disponibles · ${humano.bonosUsadosRonda}/${REGLAS.maxBonosTierraPorRonda} usados esta ronda)`}
                className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#f5b95b]/80 bg-gradient-to-b from-[#8f2618] via-[#66180f] to-[#3d0d09] hover:brightness-115 active:translate-y-px disabled:opacity-38 text-[10.5px] font-extrabold text-[#ffebd0] shadow-[0_4px_12px_rgba(234,88,12,0.35),inset_0_1px_0_rgba(255,228,175,0.42)] cursor-pointer disabled:cursor-not-allowed transition-all"
              >
                <span className="w-4.5 h-4.5 rounded-lg bg-[#2e0c07]/85 border border-[#fbbf24]/50 flex items-center justify-center">
                  <Swords className="w-2.5 h-2.5 text-[#ffd26a]" />
                </span>
                <span className="font-display tracking-wide text-[10.5px]">ATQ</span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/40 border border-[#fbbf24]/30 text-[#fde047] tabular-nums leading-none">
                  {tributosAtaque.length}
                </span>
              </button>
              <button
                type="button"
                disabled={!esMiTurno || tributosDefensa.length === 0}
                onClick={() =>
                  tributosDefensa[0] && onSeleccionarTributo(tributosDefensa[0].indice)
                }
                title={`Protección extra (${tributosDefensa.length} disponibles · ${humano.bonosUsadosRonda}/${REGLAS.maxBonosTierraPorRonda} usados esta ronda)`}
                className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#7dd3fc]/80 bg-gradient-to-b from-[#1a4e8c] via-[#113563] to-[#0a2040] hover:brightness-115 active:translate-y-px disabled:opacity-38 text-[10.5px] font-extrabold text-[#e0f5ff] shadow-[0_4px_12px_rgba(56,189,248,0.32),inset_0_1px_0_rgba(186,230,253,0.45)] cursor-pointer disabled:cursor-not-allowed transition-all"
              >
                <span className="w-4.5 h-4.5 rounded-lg bg-[#081933]/85 border border-[#38bdf8]/50 flex items-center justify-center">
                  <Shield className="w-2.5 h-2.5 text-[#7dd3fc]" />
                </span>
                <span className="font-display tracking-wide text-[10.5px]">DEF</span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/40 border border-[#38bdf8]/30 text-[#bae6fd] tabular-nums leading-none">
                  {tributosDefensa.length}
                </span>
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 pointer-events-auto">
          {puedeAtacarPueblo && (
            <button
              type="button"
              onClick={callbacksRef.current.onClickPuebloRival}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#dc2626] hover:bg-[#ef4444] text-white text-[10.5px] font-bold shadow cursor-pointer"
            >
              <Castle className="w-3 h-3" />
              Castillo ({danioAlPueblo})
            </button>
          )}
          {puedeDividirGemelosSeleccionado && (
            <button
              type="button"
              onClick={onIniciarDividirGemelosSeleccionado}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#171209] text-[10.5px] font-extrabold shadow cursor-pointer"
            >
              <Users className="w-3 h-3" />
              3+3
            </button>
          )}
          {puedeUnirGemelosSeleccionado && (
            <button
              type="button"
              onClick={onIniciarUnirGemelosSeleccionado}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#16a34a] hover:bg-[#22c55e] text-white text-[10.5px] font-bold cursor-pointer"
            >
              <Users className="w-3 h-3" />
              Unir
            </button>
          )}
          {puedeCubrirSeleccionado && (
            <button
              type="button"
              onClick={onIniciarCubrirSeleccionado}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[10.5px] font-bold cursor-pointer"
            >
              <Shield className="w-3 h-3" />
              Cubrir
            </button>
          )}
          {esMiTurno &&
            modo.tipo === 'ATACAR' &&
            (() => {
              const sel = humano.soldados.find((s) => s.uid === modo.uidAtacante);
              if (!sel || (!sel.cubriendoUid && !sel.prestandoEscudoUid)) return null;
              return (
                <button
                  type="button"
                  onClick={() => onDejarDeCubrir(sel.uid)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0e7490] hover:bg-[#0891b2] text-[#ecfeff] text-[10.5px] font-bold cursor-pointer"
                >
                  <Shield className="w-3 h-3" />
                  {sel.prestandoEscudoUid ? 'Devolver (0h)' : 'Soltar (0h)'}
                </button>
              );
            })()}
          {orinDisponible && puedeUsarMartillo && (
            <button
              type="button"
              onClick={onClickMartillo}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-[10.5px] font-bold cursor-pointer"
              title="Martillo"
            >
              <Hammer className="w-3 h-3" />
              Mart.
            </button>
          )}
          {resucitadoraDisponible && puedeUsarResucitadora && (
            <button
              type="button"
              onClick={onClickResucitadora}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0d9488] hover:bg-[#14b8a6] text-white text-[10.5px] font-bold cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Rev.
            </button>
          )}
          {puedeSacrificarSeleccionado && (
            <button
              type="button"
              onClick={onSacrificarSeleccionado}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#7f1d1d] hover:bg-[#991b1b] text-[#fecaca] text-[10.5px] font-bold cursor-pointer"
            >
              <Flame className="w-3 h-3" />
              +1h
            </button>
          )}
          {esMiTurno &&
            modo.tipo === 'ATACAR' &&
            (() => {
              const sel = humano.soldados.find((s) => s.uid === modo.uidAtacante);
              if (!sel || sel.turnosDormido > 0) return null;
              return (
                <>
                  {/* Botón compacto desplegable para cambiar de carril (evita toques accidentales) */}
                  <div className="relative">
                    <button
                      type="button"
                      disabled={humano.horas < REGLAS.costeCambiarCarril}
                      onClick={() => setMenuCarrilAbierto((v) => !v)}
                      title={`Cambiar carril (${REGLAS.costeCambiarCarril}h)`}
                      className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors ${
                        menuCarrilAbierto
                          ? 'border-[#38bdf8] bg-[#0ea5e9] text-[#081226]'
                          : 'border-[#38bdf8]/45 bg-[#101830]/92 hover:bg-[#17284a] text-[#bae6fd]'
                      }`}
                    >
                      <span>⇄ {sel.carril === 0 ? 'I' : sel.carril === 1 ? 'C' : 'D'}</span>
                    </button>
                    {menuCarrilAbierto && (
                      <div className="absolute bottom-full right-0 mb-1.5 w-[138px] rounded-xl border border-[#38bdf8]/65 bg-[#0b1429]/98 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.7)] flex flex-col gap-1 z-30">
                        <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#93c5fd] px-1">
                          Mover ({REGLAS.costeCambiarCarril}h)
                        </div>
                        {([0, 1, 2] as Carril[]).map((c) => {
                          const esActual = sel.carril === c;
                          return (
                            <button
                              key={c}
                              type="button"
                              disabled={esActual || humano.horas < REGLAS.costeCambiarCarril}
                              onClick={() => {
                                setMenuCarrilAbierto(false);
                                onCambiarCarril(sel.uid, c);
                              }}
                              className={`w-full text-left px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer disabled:cursor-not-allowed transition-colors ${
                                esActual
                                  ? 'bg-[#38bdf8]/25 text-[#7dd3fc] border border-[#38bdf8]/50'
                                  : 'bg-white/6 hover:bg-[#38bdf8] hover:text-[#081226] text-[#e2e8f0] disabled:opacity-35'
                              }`}
                            >
                              {nombreCarril(c)}{esActual ? ' (actual)' : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={humano.horas < REGLAS.costeCruzarPuente}
                    onClick={() => onCruzarPuente(sel.uid)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0284c7] hover:bg-[#0ea5e9] disabled:opacity-40 text-white text-[10.5px] font-bold cursor-pointer disabled:cursor-not-allowed"
                    title={
                      sel.avanzado
                        ? `Regresar a tu lado (${REGLAS.costeCruzarPuente}h)`
                        : `Cruzar el puente (${REGLAS.costeCruzarPuente}h)`
                    }
                  >
                    {sel.avanzado ? 'Volver' : 'Puente'}
                  </button>
                </>
              );
            })()}
          {hayModo && (
            <button
              type="button"
              onClick={onCancelarModo}
              className="px-2 py-1 rounded-lg border border-white/25 bg-[#101830]/92 hover:bg-white/15 text-[10.5px] font-bold text-white cursor-pointer"
            >
              ✕
            </button>
          )}
          {esMiTurno && (
            <button
              type="button"
              onClick={onPasarTurno}
              className="px-2.5 py-1 rounded-lg border border-[#e5b34c]/60 bg-[#101830]/94 hover:bg-[#e5b34c] hover:text-[#171209] text-[10.5px] font-bold text-[#ffe29e] transition-colors cursor-pointer"
            >
              Pasar
            </button>
          )}
        </div>
      </div>

      {!edificioAbierto && (
        <div className="absolute top-12 right-2.5 z-10 pointer-events-none hidden sm:block text-[10px] text-[#cbd5e1]/80 bg-[#101830]/70 px-2 py-0.5 rounded-md">
          Arrastra para rotar · Rueda para zoom
        </div>
      )}
    </section>
  );
};
