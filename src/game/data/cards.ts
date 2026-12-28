import { DefinicionCarta, IdCarta, Naturaleza, NombreLider, SignoEquinoccio, SignoPpt } from '../types';

/**
 * EQUINOX — Catálogo de cartas y recetas de mazo.
 *
 * Mazo total por jugador = 30 cartas:
 * - Soldados (19): 7 Lanceros + 6 Guardianes + 4 Campeones + 1 Orin + 1 Resucitadora
 * - Defensas (5): 5 Murallas
 * - Especiales (6): 2 Arietes + 4 Hadas (según la naturaleza del líder)
 *   Total = 19 + 5 + 6 = 30 cartas exactas.
 */
export const CARTAS: Record<IdCarta, DefinicionCarta> = {
  lancero: {
    id: 'lancero',
    nombre: 'Arquero',
    tipo: 'soldado',
    coste: 1,
    ataque: 2,
    pv: 3,
    descripcion: 'Arquero hermano de dos flechas (2 daño). Superpón 2 arqueros para formar Arqueros gemelos: 6 de daño (o 3 y 3 entre 2 rivales).',
    copiasEnMazo: 7,
  },
  guardian: {
    id: 'guardian',
    nombre: 'Guardián',
    tipo: 'soldado',
    coste: 2,
    ataque: 2,
    pv: 4,
    descripcion: 'Única unidad que puede cubrir a un aliado. Mientras cubre tiene 6 PV; si no cubre, tiene 4 PV.',
    copiasEnMazo: 5,
  },
  campeon: {
    id: 'campeon',
    nombre: 'Orión',
    tipo: 'soldado',
    coste: 3,
    ataque: 5,
    pv: 6,
    descripcion: 'Campeón estelar Orión: atacante principal de alto impacto.',
    copiasEnMazo: 4,
  },
  orin: {
    id: 'orin',
    nombre: 'Fronkr / Yekto',
    tipo: 'soldado',
    coste: 2,
    ataque: 1,
    pv: 4,
    descripcion: 'Enano guerrero (Fronkr solar / Yekto lunar). +3 daño a defensas. Martillo (1h): repara defensa o recupera joya; duerme.',
    copiasEnMazo: 1,
  },
  resucitadora: {
    id: 'resucitadora',
    nombre: 'Resucitadora',
    tipo: 'soldado',
    coste: 3,
    ataque: 1,
    pv: 4,
    descripcion: 'Entra al campo con +2 de protección. Habilidad (1h): revive 1 soldado completo o 2 con la mitad de PV; duerme.',
    copiasEnMazo: 1,
  },
  muralla: {
    id: 'muralla',
    nombre: 'Muralla',
    tipo: 'defensa',
    coste: 4,
    ataque: 0,
    pv: 6,
    descripcion: 'Defensa mayor. Mientras esté operativa, tus soldados reciben 1 daño menos y tu pueblo está protegido.',
    copiasEnMazo: 3,
  },
  torre: {
    id: 'torre',
    nombre: 'Torre',
    tipo: 'defensa',
    coste: 2,
    ataque: 0,
    pv: 3,
    descripcion: 'Defensa menor de despliegue rápido. Protege tu pueblo y reduce en 1 el daño recibido.',
    copiasEnMazo: 3,
  },
  ariete: {
    id: 'ariete',
    nombre: 'Ariete',
    tipo: 'especial',
    coste: 2,
    descripcion: 'Inflige 3 de daño a una defensa rival operativa sin destruirla, o la destruye definitivamente si ya está inutilizada (0 PV).',
    copiasEnMazo: 2,
  },
  helia: {
    id: 'helia',
    nombre: 'Mia',
    tipo: 'hada',
    raza: 'Día',
    coste: 1,
    valorBendicion: 2,
    objetivosHada: 1,
    descripcion: 'Hada de Kopos (Sol): +2 de ataque este turno a 1 soldado que no haya atacado.',
    copiasEnMazo: 2,
  },
  brisol: {
    id: 'brisol',
    nombre: 'Lua',
    tipo: 'hada',
    raza: 'Día',
    coste: 1,
    valorBendicion: 1,
    objetivosHada: 2,
    descripcion: 'Hada de Kopos (Sol): +1 de ataque este turno a 2 soldados que no hayan atacado.',
    copiasEnMazo: 2,
  },
  nyra: {
    id: 'nyra',
    nombre: 'Midna',
    tipo: 'hada',
    raza: 'Noche',
    coste: 1,
    valorBendicion: 2,
    objetivosHada: 1,
    descripcion: 'Hada de Neevas (Luna): +2 de protección a 1 soldado.',
    copiasEnMazo: 2,
  },
  lunet: {
    id: 'lunet',
    nombre: 'Nina',
    tipo: 'hada',
    raza: 'Noche',
    coste: 1,
    valorBendicion: 1,
    objetivosHada: 2,
    descripcion: 'Hada de Neevas (Luna): +1 de protección a 2 soldados.',
    copiasEnMazo: 2,
  },
  aumento: {
    id: 'aumento',
    nombre: 'Aumento',
    tipo: 'tributo',
    coste: 0,
    descripcion: 'Gratis: suma +1 de ataque a un soldado (o +1 al líder en el cielo).',
    copiasEnMazo: 0,
  },
  proteccion: {
    id: 'proteccion',
    nombre: 'Protección',
    tipo: 'tributo',
    coste: 0,
    descripcion: 'Gratis: absorbe 1 de daño en una unidad o defensa (o en tu líder en el cielo).',
    copiasEnMazo: 0,
  },
};

/** Naturaleza correspondiente a cada líder legendario. */
export const NATURALEZA_LIDER: Record<NombreLider, Naturaleza> = {
  Kopos: 'Día',
  Neevas: 'Noche',
};

/** Premio de cartas al ganar el Equinoccio según el líder. */
export const PREMIOS_EQUINOCCIO: Record<NombreLider, IdCarta[]> = {
  Kopos: ['aumento', 'aumento', 'aumento'],
  Neevas: ['aumento', 'aumento', 'proteccion'],
};

/** Reglas del desafío piedra-papel-tijera del Equinoccio. */
export const SIGNOS_EQUINOCCIO: SignoEquinoccio[] = ['Sol', 'Luna', 'Estrella'];

export const SIGNO_VENCE_A: Record<SignoEquinoccio, SignoEquinoccio> = {
  Sol: 'Estrella',
  Estrella: 'Luna',
  Luna: 'Sol',
};

/** Piedra, Papel o Tijera en la Batalla Astral entre jefes. */
export const SIGNOS_PPT: SignoPpt[] = ['Piedra', 'Papel', 'Tijera'];

export const PPT_VENCE_A: Record<SignoPpt, SignoPpt> = {
  Piedra: 'Tijera',
  Papel: 'Piedra',
  Tijera: 'Papel',
};

export const LISTA_CARTAS_MAZO: IdCarta[] = Object.values(CARTAS)
  .filter((c) => c.copiasEnMazo > 0)
  .map((c) => c.id);

/**
 * Devuelve el nombre visible de una carta según la naturaleza de su líder.
 * Fronkr (enano solar de Kopos) y Yekto (enano lunar de Neevas).
 */
export function nombreCarta(id: IdCarta, naturaleza?: Naturaleza): string {
  if (id === 'orin') {
    if (naturaleza === 'Día') return 'Fronkr';
    if (naturaleza === 'Noche') return 'Yekto';
    return 'Fronkr / Yekto';
  }
  return CARTAS[id].nombre;
}
