import React, { useEffect, useRef, useState } from 'react';
import {
  Sun,
  Moon,
  Volume2,
  Music,
  VolumeX,
  BookOpen,
  RotateCcw,
  Home,
  X,
  Hammer,
} from 'lucide-react';
import {
  AccionPueblo,
  CARTAS,
  ClaveJoya,
  EstadoPartida,
  EstadisticasLocales,
  EstiloVisual,
  EventoVisualPartida,
  IdCarta,
  ModoInteraccion,
  NATURALEZA_LIDER,
  NombreLider,
  NombreTalisman,
  PreferenciasUsuario,
  REGLAS,
  SignoEquinoccio,
  SignoPpt,
  TALISMANES,
  ataqueEfectivoDe,
  avanzarTurno,
  cartasSobrantes,
  claveJoyaDe,
  clonarPartida,
  crearNuevaPartida,
  cubrirUnidadAliada,
  dejarDeCubrir,
  descartarCarta,
  ejecutarAtaque,
  ejecutarAtaqueDivididoGemelos,
  ejecutarTurnoIA,
  ejecutarTurnoLiderIA,
  elegirTalisman,
  esDia,
  golpearEnCielo,
  iniciarRonda,
  invocarCarta,
  joyasRecuperables,
  limpiarAnimaciones,
  nombreCarta,
  nombreFase,
  objetivosDeHabilidadJoya,
  objetivosRequeridosHada,
  obtenerOrinDisponible,
  obtenerResucitadoraDisponible,
  pasarRonda,
  puedeAtacar,
  puedeUnirArqueros,
  puedeUsarAriete,
  puedeUsarHada,
  reproducirSonido,
  reproducirQuejido,
  reproducirZumbido,
  cambiarAmbiente,
  iniciarMusica,
  detenerMusica,
  resolverEquinoccio,
  resolverPptBatallaCielo,
  sacrificarUnidad,
  sinDefensasOperativas,
  soldadosAptosParaHada,
  soldadosEnDescarte,
  unirArquerosGemelos,
  tomarCartaDelMazo,
  usarAriete,
  usarCartaEnBatallaCielo,
  usarEdificioPueblo,
  usarHabilidadPrestada,
  usarHabilidadResucitadora,
  usarHada,
  usarJoyaActiva,
  usarMartilloOrin,
  usarTributoEnUnidad,
} from './game';
import { PlayerInfoBar } from './components/PlayerInfoBar';
import { UnifiedArena, InspeccionCampo } from './components/UnifiedArena';
import { ActionTray, PestanaBandeja } from './components/ActionTray';
import { Atmosfera } from './components/Atmosfera';
import { Narrador } from './components/Narrador';
import { TitleScreen } from './components/TitleScreen';
import { RulesModal } from './components/RulesModal';
import { GameModals } from './components/GameModals';
import { ActionSpotlight } from './components/ActionSpotlight';
import { CardArt } from './components/CardArt';
import { TalismanCrest } from './components/TalismanCrest';
import { DeckModal, TipoPila } from './components/DeckModal';
import { ClockTransition, EquinoxRadiance, EstadoReloj } from './components/ClockTransition';

const CLAVE_PREFS = 'equinox_preferencias_v1';
const CLAVE_STATS = 'equinox_estadisticas_v1';

const PREFS_DEFECTO: PreferenciasUsuario = {
  liderFavorito: 'Kopos',
  estilo: 'astrologico',
  sonidoActivo: true,
  musicaActiva: true,
  narradorActivo: true,
};

const STATS_DEFECTO: EstadisticasLocales = {
  partidasJugadas: 0,
  victorias: 0,
  derrotas: 0,
  empates: 0,
};

function normalizarLider(valor: string | undefined): NombreLider {
  if (valor === 'Neevas' || valor === 'Líder del Ocaso') return 'Neevas';
  return 'Kopos';
}

function leerLocal<T>(clave: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<PreferenciasUsuario>(() => {
    const cargadas = leerLocal(CLAVE_PREFS, PREFS_DEFECTO);
    return { ...cargadas, liderFavorito: normalizarLider(cargadas.liderFavorito) };
  });
  const [stats, setStats] = useState<EstadisticasLocales>(() =>
    leerLocal(CLAVE_STATS, STATS_DEFECTO)
  );
  const [estado, setEstado] = useState<EstadoPartida | null>(null);
  const [modo, setModo] = useState<ModoInteraccion>({ tipo: 'NINGUNO' });
  const [pestana, setPestana] = useState<PestanaBandeja>('mano');
  const [bandejaAbierta, setBandejaAbierta] = useState(false);
  const [reglasAbiertas, setReglasAbiertas] = useState(false);
  const [pilaAbierta, setPilaAbierta] = useState<{
    jugadorIndice: 0 | 1;
    tipo: TipoPila;
  } | null>(null);
  const [resucitarModal, setResucitarModal] = useState<{
    uid: string;
    elegidos: IdCarta[];
  } | null>(null);
  const [bannerFase, setBannerFase] = useState<{ texto: string; esSolar: boolean } | null>(null);
  const [spotlight, setSpotlight] = useState<EventoVisualPartida | null>(null);
  const [inspeccionTalisman, setInspeccionTalisman] = useState<NombreTalisman | null>(null);
  const [inspeccionUnidad, setInspeccionUnidad] = useState<InspeccionCampo | null>(null);
  const [inspeccionCarta, setInspeccionCarta] = useState<IdCarta | null>(null);
  const [arrastreMano, setArrastreMano] = useState<{ indiceMano: number; id: IdCarta } | null>(null);
  const [relojVisual, setRelojVisual] = useState<EstadoReloj | null>(null);
  const [resplandorAstral, setResplandorAstral] = useState<{
    uid: number;
    titulo: string;
    subtitulo: string;
  } | null>(null);

  const timerIARef = useRef<number | null>(null);
  const timerBannerRef = useRef<number | null>(null);
  const timerSpotlightRef = useRef<number | null>(null);
  const timerRelojRef = useRef<number | null>(null);
  const timerAstralRef = useRef<number | null>(null);
  const fasePreviaRef = useRef<number | null>(null);
  const rondaPreviaRef = useRef<number | null>(null);
  const subfasePreviaRef = useRef<EstadoPartida['subfase'] | null>(null);
  const ultimoSpotlightUidRef = useRef<number | null>(null);
  const finRegistradoRef = useRef(false);

  // Guarda preferencias y estadísticas en localStorage.
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_PREFS, JSON.stringify(prefs));
    } catch {
      // Ignora restricciones de almacenamiento.
    }
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_STATS, JSON.stringify(stats));
    } catch {
      // Ignora restricciones de almacenamiento.
    }
  }, [stats]);

  // Cancela temporizadores pendientes al desmontar.
  useEffect(() => {
    return () => {
      if (timerIARef.current !== null) {
        window.clearTimeout(timerIARef.current);
      }
      if (timerBannerRef.current !== null) {
        window.clearTimeout(timerBannerRef.current);
      }
      if (timerSpotlightRef.current !== null) {
        window.clearTimeout(timerSpotlightRef.current);
      }
      if (timerRelojRef.current !== null) {
        window.clearTimeout(timerRelojRef.current);
      }
      if (timerAstralRef.current !== null) {
        window.clearTimeout(timerAstralRef.current);
      }
    };
  }, []);

  // Destello rápido de ataque únicamente cuando hay interacción de combate.
  useEffect(() => {
    const evento = estado?.ultimaAccionVisual ?? null;
    if (!evento || evento.tipo !== 'interaccion' || evento.uid === ultimoSpotlightUidRef.current) {
      return;
    }
    ultimoSpotlightUidRef.current = evento.uid;
    setSpotlight(evento);
    if (timerSpotlightRef.current !== null) {
      window.clearTimeout(timerSpotlightRef.current);
    }
    timerSpotlightRef.current = window.setTimeout(() => setSpotlight(null), 500);
  }, [estado?.ultimaAccionVisual?.uid]);

  // Animación transitoria de reloj astronómico en cada ronda (12 -> 4 -> 8 -> 12)
  // y resplandor de pantalla completa al entrar en Equinoccio / Batalla Astral.
  useEffect(() => {
    if (!estado) {
      fasePreviaRef.current = null;
      rondaPreviaRef.current = null;
      subfasePreviaRef.current = null;
      return;
    }

    const esSolar = esDia(estado);
    const subPrev = subfasePreviaRef.current;
    const rondaPrev = rondaPreviaRef.current;

    const dispararReloj = (
      desdeGrados: number,
      hastaGrados: number,
      horaTexto: string,
      subtitulo: string,
      esEquinoccio = false
    ) => {
      setRelojVisual({
        uid: Date.now() + Math.floor(Math.random() * 1000),
        desdeGrados,
        hastaGrados,
        horaTexto,
        subtitulo,
        esSolar,
        esEquinoccio,
      });
      if (timerRelojRef.current !== null) {
        window.clearTimeout(timerRelojRef.current);
      }
      timerRelojRef.current = window.setTimeout(() => setRelojVisual(null), 3200);
    };

    const dispararResplandor = (titulo: string, subtitulo: string) => {
      setResplandorAstral({
        uid: Date.now() + Math.floor(Math.random() * 1000),
        titulo,
        subtitulo,
      });
      if (timerAstralRef.current !== null) {
        window.clearTimeout(timerAstralRef.current);
      }
      timerAstralRef.current = window.setTimeout(() => setResplandorAstral(null), 5700);
    };

    // Inicio de fase (12:00) únicamente DESPUÉS de elegir el talismán
    if (
      subPrev === 'ELEGIR_TALISMAN' &&
      (estado.subfase === 'JUGANDO' || estado.subfase === 'DESCARTE')
    ) {
      dispararReloj(0, 0, '12:00', `${nombreFase(estado)} · Primeras 4 horas`);
    } else if (
      estado.subfase === 'EQUINOCCIO' &&
      subPrev !== 'EQUINOCCIO'
    ) {
      // 8 -> 12 + resplandor astral de Equinoccio (3× más épico y prolongado)
      dispararReloj(240, 360, '12:00', '¡Equinoccio! Batalla Astral', true);
      dispararResplandor('¡EQUINOCCIO!', 'Se abre la Batalla Astral entre Legendarios');
      reproducirSonido('fase', prefs.sonidoActivo);
    } else if (
      estado.subfase === 'BATALLA_CIELO' &&
      subPrev !== 'BATALLA_CIELO'
    ) {
      dispararResplandor('BATALLA ASTRAL', 'Kopos vs Neevas');
      reproducirSonido('talisman', prefs.sonidoActivo);
    } else if (
      rondaPrev !== null &&
      estado.ronda !== rondaPrev &&
      estado.subfase !== 'EQUINOCCIO' &&
      estado.subfase !== 'BATALLA_CIELO' &&
      estado.subfase !== 'FIN' &&
      estado.subfase !== 'ELEGIR_TALISMAN'
    ) {
      if (estado.ronda === 1) {
        dispararReloj(0, 120, '4:00', `${nombreFase(estado)} · +4 horas`);
      } else if (estado.ronda === 2) {
        dispararReloj(120, 240, '8:00', `${nombreFase(estado)} · Últimas 4 horas`);
      } else if (estado.ronda === 0) {
        dispararReloj(0, 0, '12:00', `${nombreFase(estado)} · Inicio de fase`);
      }
    }

    if (fasePreviaRef.current !== null && fasePreviaRef.current !== estado.fase) {
      setBannerFase({
        texto: `${nombreFase(estado)} · ${esSolar ? 'Fuego Solar' : 'Cristales Lunares'}`,
        esSolar,
      });
      if (timerBannerRef.current !== null) {
        window.clearTimeout(timerBannerRef.current);
      }
      timerBannerRef.current = window.setTimeout(() => setBannerFase(null), 4500);
    }

    fasePreviaRef.current = estado.fase;
    rondaPreviaRef.current = estado.ronda;
    subfasePreviaRef.current = estado.subfase;
  }, [estado?.fase, estado?.ronda, estado?.subfase, estado?.empiezaDia, prefs.sonidoActivo]);

  // Registra el resultado de la partida una sola vez al llegar a FIN.
  useEffect(() => {
    if (!estado || estado.subfase !== 'FIN' || finRegistradoRef.current) return;
    finRegistradoRef.current = true;
    reproducirSonido(estado.ganador === 0 ? 'victoria' : 'derrota', prefs.sonidoActivo);
    setStats((prev) => ({
      partidasJugadas: prev.partidasJugadas + 1,
      victorias: prev.victorias + (estado.ganador === 0 ? 1 : 0),
      derrotas: prev.derrotas + (estado.ganador === 1 ? 1 : 0),
      empates: prev.empates + (estado.ganador === 'empate' ? 1 : 0),
    }));
  }, [estado, prefs.sonidoActivo]);

  // Turno automático de la IA en tierra con breve pausa para legibilidad.
  useEffect(() => {
    if (!estado || estado.subfase !== 'JUGANDO' || estado.activo !== 1) return;

    if (timerIARef.current !== null) {
      window.clearTimeout(timerIARef.current);
    }

    timerIARef.current = window.setTimeout(() => {
      setEstado((prev) => {
        if (!prev || prev.subfase !== 'JUGANDO' || prev.activo !== 1) return prev;
        const next = clonarPartida(prev);
        limpiarAnimaciones(next);
        const resultado = ejecutarTurnoIA(next);
        if (resultado === 'accion') {
          avanzarTurno(next);
        }
        return next;
      });
    }, 620);

    return () => {
      if (timerIARef.current !== null) {
        window.clearTimeout(timerIARef.current);
        timerIARef.current = null;
      }
    };
  }, [estado?.subfase, estado?.activo, estado?.ronda, estado?.fase, estado?.registro.length]);

  // Turno automático de la IA en la Batalla de Líderes en el Cielo.
  useEffect(() => {
    if (
      !estado ||
      estado.subfase !== 'BATALLA_CIELO' ||
      !estado.batalla ||
      estado.batalla.esperandoPpt ||
      estado.batalla.turno !== 1
    ) {
      return;
    }

    if (timerIARef.current !== null) {
      window.clearTimeout(timerIARef.current);
    }

    timerIARef.current = window.setTimeout(() => {
      setEstado((prev) => {
        if (
          !prev ||
          prev.subfase !== 'BATALLA_CIELO' ||
          !prev.batalla ||
          prev.batalla.esperandoPpt ||
          prev.batalla.turno !== 1
        ) {
          return prev;
        }
        const next = clonarPartida(prev);
        ejecutarTurnoLiderIA(next);
        return next;
      });
    }, 760);

    return () => {
      if (timerIARef.current !== null) {
        window.clearTimeout(timerIARef.current);
        timerIARef.current = null;
      }
    };
  }, [estado?.subfase, estado?.batalla?.turno, estado?.batalla?.esperandoPpt]);

  const limpiarTimer = () => {
    if (timerIARef.current !== null) {
      window.clearTimeout(timerIARef.current);
      timerIARef.current = null;
    }
    if (timerSpotlightRef.current !== null) {
      window.clearTimeout(timerSpotlightRef.current);
      timerSpotlightRef.current = null;
    }
    if (timerRelojRef.current !== null) {
      window.clearTimeout(timerRelojRef.current);
      timerRelojRef.current = null;
    }
    if (timerAstralRef.current !== null) {
      window.clearTimeout(timerAstralRef.current);
      timerAstralRef.current = null;
    }
  };

  const iniciarNuevaPartida = (liderElegido: NombreLider = prefs.liderFavorito) => {
    limpiarTimer();
    finRegistradoRef.current = false;
    ultimoSpotlightUidRef.current = null;
    setSpotlight(null);
    setRelojVisual(null);
    setResplandorAstral(null);
    setArrastreMano(null);
    setInspeccionUnidad(null);
    setInspeccionCarta(null);
    setInspeccionTalisman(null);
    setPilaAbierta(null);
    setBandejaAbierta(false);
    setModo({ tipo: 'NINGUNO' });
    setPestana('mano');
    setResucitarModal(null);
    setEstado(crearNuevaPartida(liderElegido));
  };

  const actualizarPartida = (
    fn: (next: EstadoPartida) => boolean | void,
    opciones?: { avanzar?: boolean; sonido?: Parameters<typeof reproducirSonido>[0] }
  ) => {
    setEstado((prev) => {
      if (!prev) return prev;
      const next = clonarPartida(prev);
      limpiarAnimaciones(next);
      const resultado = fn(next);
      if (resultado === false) return prev;
      if (opciones?.avanzar) avanzarTurno(next);
      if (opciones?.sonido) reproducirSonido(opciones.sonido, prefs.sonidoActivo);
      return next;
    });
  };

  // Música: cambia según la pantalla y la fase. El navegador exige un toque antes de sonar.
  const ambiente = !estado
    ? 'titulo'
    : estado.subfase === 'EQUINOCCIO' || estado.subfase === 'BATALLA_CIELO'
      ? 'batalla'
      : esDia(estado)
        ? 'dia'
        : 'noche';

  useEffect(() => {
    cambiarAmbiente(ambiente);
  }, [ambiente]);

  useEffect(() => {
    if (!prefs.musicaActiva) return;
    const arrancar = () => iniciarMusica();
    window.addEventListener('pointerdown', arrancar);
    window.addEventListener('keydown', arrancar);
    if (navigator.userActivation?.hasBeenActive) iniciarMusica();
    return () => {
      window.removeEventListener('pointerdown', arrancar);
      window.removeEventListener('keydown', arrancar);
      detenerMusica();
    };
  }, [prefs.musicaActiva]);

  // Cada ataque: zumbido, temblor de toda la pantalla, destello rojo y quejido.
  const [golpe, setGolpe] = useState<number | null>(null);
  const uidGolpe = estado?.ataqueDirecto?.uid;
  useEffect(() => {
    if (uidGolpe === undefined) return;
    setGolpe(uidGolpe);
    reproducirZumbido(prefs.sonidoActivo);
    reproducirQuejido(prefs.sonidoActivo);
    const raiz = document.getElementById('root');
    raiz?.classList.remove('eq-zumbido');
    void raiz?.offsetWidth;
    raiz?.classList.add('eq-zumbido');
    const id = window.setTimeout(() => {
      raiz?.classList.remove('eq-zumbido');
      setGolpe(null);
    }, 600);
    return () => window.clearTimeout(id);
  }, [uidGolpe]);

  // Sonido cósmico también cuando el rival despliega una carta.
  const unidadesRival = estado
    ? [...estado.jugadores[1].soldados, ...estado.jugadores[1].defensas].map((u) => u.uid)
    : [];
  const rivalPrevio = useRef<string[]>([]);
  useEffect(() => {
    if (unidadesRival.some((u) => !rivalPrevio.current.includes(u))) {
      reproducirSonido('invocar', prefs.sonidoActivo);
    }
    rivalPrevio.current = unidadesRival;
  }, [unidadesRival.join(',')]);

  const alternarMusica = () => setPrefs((p) => ({ ...p, musicaActiva: !p.musicaActiva }));

  // Pantalla de inicio
  if (!estado) {
    return (
      <>
        <TitleScreen
          lider={prefs.liderFavorito}
          estilo={prefs.estilo}
          estadisticas={stats}
          onCambiarLider={(liderFavorito) => setPrefs((p) => ({ ...p, liderFavorito }))}
          onCambiarEstilo={(estilo: EstiloVisual) => setPrefs((p) => ({ ...p, estilo }))}
          onIniciar={() => iniciarNuevaPartida()}
          onAbrirReglas={() => setReglasAbiertas(true)}
          musicaActiva={prefs.musicaActiva}
          onAlternarMusica={alternarMusica}
        />
        <RulesModal abierto={reglasAbiertas} onCerrar={() => setReglasAbiertas(false)} />
      </>
    );
  }

  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const diaActual = esDia(estado);
  const claseTema = `${diaActual ? 'theme-day' : 'theme-night'} ${
    prefs.estilo === 'clasico' ? 'theme-classic' : 'theme-astro'
  }`;

  const imagenFondo = diaActual
    ? '/src/assets/images/pixel_arena_solar_1798404763071.jpg'
    : '/src/assets/images/pixel_arena_lunar_1798404763596.jpg';

  // Guía de turno clara y contextual
  const textoGuia = (): string => {
    if (estado.subfase !== 'JUGANDO') return estado.registro[0] ?? '';
    if (estado.activo === 1) return 'Turno del rival...';
    if (modo.tipo === 'ATACAR') {
      return sinDefensasOperativas(rival)
        ? 'Arrastra o elige un soldado rival, o ataca directamente el castillo.'
        : 'Arrastra o elige un soldado o una defensa rival marcada en naranja.';
    }
    if (modo.tipo === 'CUBRIR') {
      return 'Elige al aliado que cubrirá el Guardián (pasa a tener 6 PV mientras cubre).';
    }
    if (modo.tipo === 'UNIR_GEMELOS') {
      return 'Toca otro Arquero aliado despierto para unirlos en Arqueros gemelos (6 / 3+3).';
    }
    if (modo.tipo === 'DIVIDIR_GEMELOS') {
      return modo.primerObjetivoUid === undefined
        ? 'Arqueros gemelos (3+3): elige el 1º objetivo rival.'
        : 'Arqueros gemelos (3+3): elige el 2º objetivo rival.';
    }
    if (modo.tipo === 'ARIETE') {
      return 'Ariete: elige la defensa rival (3 daño si está activa, o destruye si tiene 0 PV).';
    }
    if (modo.tipo === 'TRIBUTO') return 'Toca una unidad aliada para aplicar la carta gratuita.';
    if (modo.tipo === 'HADA') {
      const id = humano.mano[modo.indiceMano];
      const req = objetivosRequeridosHada(humano, id);
      return `Bendice a ${req} ${req === 1 ? 'soldado' : 'soldados'} (${modo.elegidos.length}/${req}).`;
    }
    if (modo.tipo === 'JOYA' || modo.tipo === 'PRESTADA') {
      return 'Elige el objetivo para activar la joya (o cancela).';
    }
    if (modo.tipo === 'MARTILLO') {
      return 'Repara una defensa en 0 PV o recupera una joya gastada.';
    }
    if (modo.tipo === 'EDIFICIO') {
      return 'Elige el objetivo para la acción del edificio (o cancela).';
    }
    const puedeAlgo =
      humano.soldados.some((s) => puedeAtacar(estado, humano, s)) ||
      humano.mano.some((id) =>
        CARTAS[id].tipo === 'hada'
          ? puedeUsarHada(estado, humano, id)
          : id === 'ariete'
            ? puedeUsarAriete(estado, humano)
            : CARTAS[id].tipo !== 'tributo' &&
              CARTAS[id].coste <= humano.horas
      );
    return puedeAlgo
      ? 'Tu turno: juega una carta, ataca con un soldado, usa una habilidad o pasa.'
      : 'Sin acciones con coste disponibles. Pulsa «Pasar».';
  };

  // Atacante actual para el botón directo "Atacar pueblo rival"
  const atacanteSeleccionado =
    modo.tipo === 'ATACAR'
      ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
      : null;
  const puedeAtacarPueblo = Boolean(
    atacanteSeleccionado &&
      puedeAtacar(estado, humano, atacanteSeleccionado) &&
      sinDefensasOperativas(rival)
  );
  const danioAlPueblo = atacanteSeleccionado
    ? ataqueEfectivoDe(estado, humano, atacanteSeleccionado)
    : 0;

  // Orin / Resucitadora seleccionados actualmente
  const orinSeleccionado =
    atacanteSeleccionado?.id === 'orin'
      ? obtenerOrinDisponible(humano, atacanteSeleccionado.uid)
      : null;
  const resucitadoraSeleccionada =
    atacanteSeleccionado?.id === 'resucitadora'
      ? obtenerResucitadoraDisponible(humano, atacanteSeleccionado.uid)
      : null;

  const handleLongPressUnidad = (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => {
    setInspeccionTalisman(null);
    setInspeccionCarta(null);
    setInspeccionUnidad((prev) =>
      prev &&
      prev.jugadorIndice === jugadorIndice &&
      prev.uid === uid &&
      prev.esDefensa === esDefensa
        ? null
        : { jugadorIndice, uid, esDefensa }
    );
  };

  const handleClickUnidad = (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => {
    if (estado.subfase !== 'JUGANDO' || estado.activo !== 0) {
      return;
    }

    // 0. Cubrir unidad aliada delante de otra (solo Guardián)
    if (modo.tipo === 'CUBRIR' && jugadorIndice === 0 && !esDefensa) {
      actualizarPartida(
        (next) => cubrirUnidadAliada(next, next.jugadores[0], modo.uidProtector, uid),
        { sonido: 'escudo' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0b. Unir dos Arqueros en Arqueros gemelos
    if (modo.tipo === 'UNIR_GEMELOS' && jugadorIndice === 0 && !esDefensa) {
      actualizarPartida(
        (next) => unirArquerosGemelos(next, next.jugadores[0], modo.uidOrigen, uid),
        { avanzar: false, sonido: 'invocar' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0c. Ariete contra defensa rival seleccionada
    if (modo.tipo === 'ARIETE' && jugadorIndice === 1 && esDefensa) {
      const idxAriete = modo.indiceMano;
      actualizarPartida(
        (next) => usarAriete(next, next.jugadores[0], idxAriete, uid),
        { avanzar: true, sonido: 'ataque' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0d. Ataque dividido 3+3 de Arqueros gemelos
    if (modo.tipo === 'DIVIDIR_GEMELOS' && jugadorIndice === 1) {
      if (modo.primerObjetivoUid === undefined) {
        reproducirSonido('seleccionar', prefs.sonidoActivo);
        setModo({ ...modo, primerObjetivoUid: uid });
        return;
      }
      const primero = modo.primerObjetivoUid;
      const uidAtacante = modo.uidAtacante;
      actualizarPartida(
        (next) => ejecutarAtaqueDivididoGemelos(next, next.jugadores[0], uidAtacante, primero, uid),
        { avanzar: true, sonido: 'ataque' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 1. Aplicar carta gratuita de tributo
    if (modo.tipo === 'TRIBUTO' && jugadorIndice === 0) {
      actualizarPartida(
        (next) => usarTributoEnUnidad(next, next.jugadores[0], modo.indiceMano, uid),
        { sonido: 'escudo' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 2. Seleccionar objetivos para hada
    if (modo.tipo === 'HADA' && jugadorIndice === 0 && !esDefensa) {
      const idHada = humano.mano[modo.indiceMano];
      if (!soldadosAptosParaHada(humano, idHada).some((s) => s.uid === uid)) return;
      const yaEsta = modo.elegidos.includes(uid);
      const nuevos = yaEsta
        ? modo.elegidos.filter((x) => x !== uid)
        : [...modo.elegidos, uid];
      const req = objetivosRequeridosHada(humano, idHada);
      if (nuevos.length === req) {
        actualizarPartida(
          (next) => usarHada(next, next.jugadores[0], modo.indiceMano, nuevos),
          { avanzar: true, sonido: 'curar' }
        );
        setInspeccionUnidad(null);
        setModo({ tipo: 'NINGUNO' });
      } else {
        setModo({ ...modo, elegidos: nuevos });
      }
      return;
    }

    // 3. Aplicar joya activa o prestada
    if (modo.tipo === 'JOYA' || modo.tipo === 'PRESTADA') {
      const prestada = modo.tipo === 'PRESTADA';
      actualizarPartida(
        (next) =>
          prestada
            ? usarHabilidadPrestada(next, next.jugadores[0], { uid })
            : usarJoyaActiva(next, next.jugadores[0], { uid }),
        { avanzar: true, sonido: 'talisman' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 4. Aplicar Martillo de Orin a defensa
    if (modo.tipo === 'MARTILLO' && jugadorIndice === 0 && esDefensa) {
      actualizarPartida(
        (next) => usarMartilloOrin(next, next.jugadores[0], modo.uidOrin, { uidDefensa: uid }),
        { avanzar: true, sonido: 'escudo' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 5. Aplicar acción de edificio del pueblo
    if (modo.tipo === 'EDIFICIO' && jugadorIndice === 0) {
      actualizarPartida(
        (next) => usarEdificioPueblo(next, next.jugadores[0], modo.accion, { uidUnidad: uid }),
        { avanzar: true, sonido: 'curar' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 6. Ejecutar ataque sobre unidad rival
    if (modo.tipo === 'ATACAR' && jugadorIndice === 1) {
      actualizarPartida(
        (next) => ejecutarAtaque(next, next.jugadores[0], modo.uidAtacante, uid),
        { avanzar: true, sonido: 'ataque' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 7. Seleccionar / deseleccionar soldado aliado (la descripción se abre solo al mantener pulsado)
    if (jugadorIndice === 0 && !esDefensa) {
      reproducirSonido('seleccionar', prefs.sonidoActivo);
      if (modo.tipo === 'ATACAR' && modo.uidAtacante === uid) {
        setModo({ tipo: 'NINGUNO' });
      } else {
        setModo({ tipo: 'ATACAR', uidAtacante: uid });
      }
      setInspeccionUnidad(null);
    }
  };

  return (
    <div className={`relative min-h-screen flex flex-col ${claseTema} text-[var(--eq-text)]`}>
      {/* Fondo astrológico pixel art luminoso y cósmico según la fase */}
      {prefs.estilo === 'astrologico' && (
        <>
          <div
            className="fixed inset-0 bg-cover bg-center eq-pixelated pointer-events-none brightness-[1.12] saturate-[1.1]"
            style={{ backgroundImage: `url('${imagenFondo}')` }}
            aria-hidden="true"
          />
          <div
            className={`fixed inset-0 pointer-events-none ${
              diaActual
                ? 'bg-gradient-to-b from-[#452459]/48 via-[#472814]/32 to-[#331a40]/56'
                : 'bg-gradient-to-b from-[#17286e]/48 via-[#26206b]/32 to-[#132259]/56'
            }`}
            aria-hidden="true"
          />
          <div className="fixed inset-0 eq-starfield pointer-events-none" aria-hidden="true" />
        </>
      )}

      <div className="eq-vineta" aria-hidden="true" />
      <Atmosfera tipo={diaActual ? 'brasas' : 'nieve'} />
      {golpe !== null && <div key={golpe} className="eq-destello-golpe" aria-hidden="true" />}
      <Narrador
        registro={estado.registro}
        voz={prefs.narradorActivo}
        onAlternarVoz={() => setPrefs((x) => ({ ...x, narradorActivo: !x.narradorActivo }))}
      />

      {/* Barra superior compacta */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-4 md:px-6 py-2.5 border-b border-[var(--eq-border)] bg-[var(--eq-surface)] backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-lg font-bold tracking-wider whitespace-nowrap shrink-0">
            EQUINOX
          </span>
          <span aria-hidden="true" className="opacity-35 hidden sm:inline">·</span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 tabular-nums">
            {diaActual ? <Sun className="w-4 h-4 text-[var(--eq-accent)]" /> : <Moon className="w-4 h-4 text-[var(--eq-accent)]" />}
            {nombreFase(estado)}
          </span>
          <span aria-hidden="true" className="opacity-35 hidden sm:inline">·</span>
          <span className="hidden sm:inline text-[13px] text-[var(--eq-text-muted)] whitespace-nowrap shrink-0 tabular-nums">
            Ronda {estado.ronda + 1} de {REGLAS.rondasPorFase}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setReglasAbiertas(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium hover:bg-white/10 whitespace-nowrap shrink-0"
            title="Reglamento"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Reglas</span>
          </button>
          <button
            type="button"
            onClick={alternarMusica}
            className={`p-2 rounded-lg hover:bg-white/10 shrink-0 ${prefs.musicaActiva ? '' : 'opacity-40'}`}
            aria-label={prefs.musicaActiva ? 'Quitar música' : 'Poner música'}
            title={prefs.musicaActiva ? 'Quitar música' : 'Poner música'}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, sonidoActivo: !p.sonidoActivo }))}
            className="p-2 rounded-lg hover:bg-white/10 shrink-0"
            aria-label={prefs.sonidoActivo ? 'Silenciar sonido' : 'Activar sonido'}
            title={prefs.sonidoActivo ? 'Silenciar sonido' : 'Activar sonido'}
          >
            {prefs.sonidoActivo ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => iniciarNuevaPartida()}
            className="p-2 rounded-lg hover:bg-white/10 shrink-0"
            aria-label="Reiniciar partida"
            title="Reiniciar partida"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              limpiarTimer();
              setEstado(null);
            }}
            className="p-2 rounded-lg hover:bg-white/10 shrink-0"
            aria-label="Volver al inicio"
            title="Volver al inicio"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mesa unificada estilo TFT: info rival arriba, arena a ancho completo con botones Atq/Def dentro del pueblo, info propia y espacio inferior para el botón fijo del pulgar derecho */}
      <main className={`relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-0 md:px-5 pt-2 pb-20 flex flex-col gap-2 min-h-0`}>
        {/* Barra superior (extremo rival) */}
        <PlayerInfoBar
          estado={estado}
          jugador={rival}
          esHumano={false}
          onAbrirPila={(tipo) => setPilaAbierta({ jugadorIndice: 1, tipo })}
          onLongPressTalisman={(nombre) => {
            setInspeccionUnidad(null);
            setInspeccionCarta(null);
            setInspeccionTalisman(nombre);
          }}
        />

        {/* Tablero unificado cara a cara a ancho completo */}
        <UnifiedArena
          estado={estado}
          modo={modo}
          textoGuia={textoGuia()}
          puedeAtacarPueblo={puedeAtacarPueblo}
          danioAlPueblo={danioAlPueblo}
          orinDisponible={Boolean(orinSeleccionado)}
          resucitadoraDisponible={Boolean(resucitadoraSeleccionada)}
          puedeUsarMartillo={Boolean(
            orinSeleccionado &&
              estado.activo === 0 &&
              humano.horas >= REGLAS.costeHabilidad &&
              (humano.defensas.some((d) => d.pv <= 0) ||
                joyasRecuperables(estado, humano).length > 0)
          )}
          puedeUsarResucitadora={Boolean(
            resucitadoraSeleccionada &&
              estado.activo === 0 &&
              humano.horas >= REGLAS.costeHabilidad &&
              soldadosEnDescarte(humano).length > 0 &&
              humano.soldados.length < REGLAS.maxSoldados
          )}
          puedeSacrificarSeleccionado={Boolean(
            atacanteSeleccionado &&
              estado.activo === 0 &&
              estado.subfase === 'JUGANDO' &&
              humano.horas < REGLAS.horasMaximas
          )}
          puedeCubrirSeleccionado={Boolean(
            atacanteSeleccionado &&
              atacanteSeleccionado.id === 'guardian' &&
              estado.activo === 0 &&
              estado.subfase === 'JUGANDO' &&
              atacanteSeleccionado.turnosDormido === 0 &&
              humano.soldados.length > 1
          )}
          puedeUnirGemelosSeleccionado={Boolean(
            atacanteSeleccionado &&
              atacanteSeleccionado.id === 'lancero' &&
              !atacanteSeleccionado.arquerosGemelos &&
              estado.activo === 0 &&
              estado.subfase === 'JUGANDO' &&
              atacanteSeleccionado.turnosDormido === 0 &&
              humano.soldados.some((s) => puedeUnirArqueros(estado, humano, atacanteSeleccionado.uid, s.uid))
          )}
          puedeDividirGemelosSeleccionado={Boolean(
            atacanteSeleccionado &&
              atacanteSeleccionado.arquerosGemelos &&
              puedeAtacar(estado, humano, atacanteSeleccionado)
          )}
          arrastreMano={arrastreMano}
          inspeccionUnidad={inspeccionUnidad}
          onCerrarInspeccionUnidad={() => setInspeccionUnidad(null)}
          onSacrificarSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            const uidSac = atacanteSeleccionado.uid;
            setModo({ tipo: 'NINGUNO' });
            setInspeccionUnidad((prev) => (prev?.uid === uidSac ? null : prev));
            actualizarPartida(
              (next) => sacrificarUnidad(next, next.jugadores[0], uidSac),
              { avanzar: false, sonido: 'sacrificio' }
            );
          }}
          onIniciarCubrirSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'CUBRIR', uidProtector: atacanteSeleccionado.uid });
          }}
          onIniciarUnirGemelosSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'UNIR_GEMELOS', uidOrigen: atacanteSeleccionado.uid });
          }}
          onIniciarDividirGemelosSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'DIVIDIR_GEMELOS', uidAtacante: atacanteSeleccionado.uid });
          }}
          onIniciarCubrirUnidad={(uidProtector) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'CUBRIR', uidProtector });
          }}
          onIniciarUnirGemelos={(uidOrigen) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'UNIR_GEMELOS', uidOrigen });
          }}
          onUnirArqueros={(uidOrigen, uidDestino) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida(
              (next) => unirArquerosGemelos(next, next.jugadores[0], uidOrigen, uidDestino),
              { avanzar: false, sonido: 'invocar' }
            );
          }}
          onCubrirUnidad={(uidProtector, uidCubierta) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida(
              (next) => cubrirUnidadAliada(next, next.jugadores[0], uidProtector, uidCubierta),
              { avanzar: false, sonido: 'escudo' }
            );
          }}
          onDejarDeCubrir={(uidProtector) => {
            actualizarPartida(
              (next) => dejarDeCubrir(next, next.jugadores[0], uidProtector),
              { avanzar: false, sonido: 'seleccionar' }
            );
          }}
          onSoltarCartaMano={(indiceMano, idCarta, uidAliadoObjetivo) => {
            setArrastreMano(null);
            setModo({ tipo: 'NINGUNO' });
            const def = CARTAS[idCarta];
            if (def.tipo === 'hada') {
              if (uidAliadoObjetivo && objetivosRequeridosHada(humano, idCarta) === 1) {
                actualizarPartida(
                  (next) => usarHada(next, next.jugadores[0], indiceMano, [uidAliadoObjetivo]),
                  { avanzar: true, sonido: 'curar' }
                );
              } else {
                setModo({
                  tipo: 'HADA',
                  indiceMano,
                  elegidos: uidAliadoObjetivo ? [uidAliadoObjetivo] : [],
                });
              }
              return;
            }
            if (idCarta === 'ariete') {
              if (rival.defensas.length > 1) {
                reproducirSonido('seleccionar', prefs.sonidoActivo);
                setModo({ tipo: 'ARIETE', indiceMano });
              } else {
                actualizarPartida((next) => usarAriete(next, next.jugadores[0], indiceMano), {
                  avanzar: true,
                  sonido: 'ataque',
                });
              }
              return;
            }
            actualizarPartida((next) => invocarCarta(next, next.jugadores[0], indiceMano), {
              avanzar: true,
              sonido: 'invocar',
            });
          }}
          onAtacarPorArrastre={(uidAtacante, uidObjetivo) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida(
              (next) => ejecutarAtaque(next, next.jugadores[0], uidAtacante, uidObjetivo),
              { avanzar: true, sonido: 'ataque' }
            );
          }}
          onSacrificarUnidad={(uidSac) => {
            setModo((prev) =>
              (prev.tipo === 'ATACAR' && prev.uidAtacante === uidSac) ||
              (prev.tipo === 'CUBRIR' && prev.uidProtector === uidSac) ||
              (prev.tipo === 'MARTILLO' && prev.uidOrin === uidSac) ||
              (prev.tipo === 'RESUCITAR' && prev.uidResucitadora === uidSac)
                ? { tipo: 'NINGUNO' }
                : prev
            );
            actualizarPartida(
              (next) => sacrificarUnidad(next, next.jugadores[0], uidSac),
              { avanzar: false, sonido: 'sacrificio' }
            );
          }}
          onClickUnidad={handleClickUnidad}
          onLongPressUnidad={handleLongPressUnidad}
          onClickPuebloRival={() => {
            if (modo.tipo === 'DIVIDIR_GEMELOS') {
              if (modo.primerObjetivoUid === undefined) {
                reproducirSonido('seleccionar', prefs.sonidoActivo);
                setModo({ ...modo, primerObjetivoUid: null });
                return;
              }
              const primero = modo.primerObjetivoUid;
              const uidAtacante = modo.uidAtacante;
              actualizarPartida(
                (next) =>
                  ejecutarAtaqueDivididoGemelos(next, next.jugadores[0], uidAtacante, primero, null),
                { avanzar: true, sonido: 'ataque' }
              );
              setInspeccionUnidad(null);
              setModo({ tipo: 'NINGUNO' });
              return;
            }
            if (modo.tipo !== 'ATACAR') return;
            actualizarPartida(
              (next) => ejecutarAtaque(next, next.jugadores[0], modo.uidAtacante, null),
              { avanzar: true, sonido: 'ataque' }
            );
            setInspeccionUnidad(null);
            setModo({ tipo: 'NINGUNO' });
          }}
          onIniciarEdificio={(accion: AccionPueblo) => {
            setInspeccionUnidad(null);
            if (accion === 'reclutar' || accion === 'entregar_torre') {
              setModo({ tipo: 'NINGUNO' });
              actualizarPartida(
                (next) => usarEdificioPueblo(next, next.jugadores[0], accion, {}),
                { avanzar: true, sonido: 'invocar' }
              );
              return;
            }
            setModo((prev) =>
              prev.tipo === 'EDIFICIO' && prev.accion === accion
                ? { tipo: 'NINGUNO' }
                : { tipo: 'EDIFICIO', accion }
            );
          }}
          onRevivirEnEdificio={(idCarta) => {
            actualizarPartida(
              (next) => usarEdificioPueblo(next, next.jugadores[0], 'revivir', { idCarta }),
              { avanzar: true, sonido: 'curar' }
            );
            setModo({ tipo: 'NINGUNO' });
          }}
          onRecuperarJoyaEnEdificio={(claveJoya: ClaveJoya) => {
            actualizarPartida(
              (next) => usarEdificioPueblo(next, next.jugadores[0], 'reparar', { claveJoya }),
              { avanzar: true, sonido: 'talisman' }
            );
            setModo({ tipo: 'NINGUNO' });
          }}
          onClickMartillo={() => {
            if (!orinSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'MARTILLO', uidOrin: orinSeleccionado.uid });
          }}
          onClickMartilloUnidad={(uidOrin) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'MARTILLO', uidOrin });
          }}
          onClickResucitadora={() => {
            if (!resucitadoraSeleccionada) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setResucitarModal({ uid: resucitadoraSeleccionada.uid, elegidos: [] });
          }}
          onClickResucitadoraUnidad={(uidResucitadora) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setResucitarModal({ uid: uidResucitadora, elegidos: [] });
          }}
          onSeleccionarTributo={(indice) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setInspeccionUnidad(null);
            setModo((prev) =>
              prev.tipo === 'TRIBUTO' && prev.indiceMano === indice
                ? { tipo: 'NINGUNO' }
                : { tipo: 'TRIBUTO', indiceMano: indice }
            );
          }}
          onLongPressCarta={(id) => {
            setInspeccionTalisman(null);
            setInspeccionUnidad(null);
            setInspeccionCarta(id);
          }}
          onCancelarModo={() => setModo({ tipo: 'NINGUNO' })}
          onPasarTurno={() => {
            setInspeccionUnidad(null);
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida((next) => pasarRonda(next, next.jugadores[0]));
          }}
        />

        {/* Submenú flotante de recuperación de joyas cuando el Martillo está activo */}
        {modo.tipo === 'MARTILLO' && (
          <div className="eq-info-bar w-full rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 eq-anim-enter">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
              <Hammer className="w-3.5 h-3.5 text-[var(--eq-accent)]" />
              Martillo de {nombreCarta('orin', NATURALEZA_LIDER[humano.lider])}: toca una defensa rota en el tablero o recupera una joya gastada.
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {joyasRecuperables(estado, humano).map((clave) => (
                <button
                  key={clave}
                  type="button"
                  onClick={() => {
                    actualizarPartida(
                      (next) =>
                        usarMartilloOrin(next, next.jugadores[0], modo.uidOrin, {
                          claveJoya: clave,
                        }),
                      { avanzar: true, sonido: 'talisman' }
                    );
                    setModo({ tipo: 'NINGUNO' });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#2f63a8] hover:bg-[#3c78c7] text-white text-[11px] font-semibold cursor-pointer"
                >
                  Recuperar {clave.replace('-', ' · ')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setModo({ tipo: 'NINGUNO' })}
                className="px-2.5 py-1 rounded-lg border border-[var(--eq-border-strong)] text-[11px] font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Barra inferior (extremo del jugador con Medallón de Talismán y botones de Joyas) */}
        <PlayerInfoBar
          estado={estado}
          jugador={humano}
          esHumano={true}
          modoJoyaActivo={modo.tipo === 'JOYA'}
          modoPrestadaActivo={modo.tipo === 'PRESTADA'}
          onAbrirPila={(tipo) => setPilaAbierta({ jugadorIndice: 0, tipo })}
          onClickJoyaActiva={() => {
            if (!humano.talismanActivo) return;
            const clave = claveJoyaDe(estado, humano.talismanActivo);
            const obj = objetivosDeHabilidadJoya(estado, humano, clave);
            if (obj.instantaneo) {
              setModo({ tipo: 'NINGUNO' });
              actualizarPartida(
                (next) => usarJoyaActiva(next, next.jugadores[0], {}),
                { avanzar: true, sonido: 'talisman' }
              );
              return;
            }
            setModo((prev) => (prev.tipo === 'JOYA' ? { tipo: 'NINGUNO' } : { tipo: 'JOYA' }));
          }}
          onClickHabilidadPrestada={() => {
            if (!humano.habilidadPrestada) return;
            const obj = objetivosDeHabilidadJoya(estado, humano, humano.habilidadPrestada);
            if (obj.instantaneo) {
              setModo({ tipo: 'NINGUNO' });
              actualizarPartida(
                (next) => usarHabilidadPrestada(next, next.jugadores[0], {}),
                { avanzar: true, sonido: 'talisman' }
              );
              return;
            }
            setModo((prev) =>
              prev.tipo === 'PRESTADA' ? { tipo: 'NINGUNO' } : { tipo: 'PRESTADA' }
            );
          }}
          onLongPressTalisman={(nombre) => {
            setInspeccionUnidad(null);
            setInspeccionCarta(null);
            setInspeccionTalisman(nombre);
          }}
        />

        {/* Bandeja inferior desplegable (no quita espacio al tablero) */}
        <ActionTray
          estado={estado}
          humano={humano}
          abierta={bandejaAbierta}
          pestana={pestana}
          onToggleAbierta={() => setBandejaAbierta((v) => !v)}
          onCerrar={() => setBandejaAbierta(false)}
          onCambiarPestana={setPestana}
          modo={modo}
          onInvocar={(indice) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida((next) => invocarCarta(next, next.jugadores[0], indice), {
              avanzar: true,
              sonido: 'invocar',
            });
          }}
          onUsarAriete={(indice) => {
            if (rival.defensas.length > 1) {
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({ tipo: 'ARIETE', indiceMano: indice });
              return;
            }
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida((next) => usarAriete(next, next.jugadores[0], indice), {
              avanzar: true,
              sonido: 'ataque',
            });
          }}
          onSeleccionarHada={(indice) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo((prev) =>
              prev.tipo === 'HADA' && prev.indiceMano === indice
                ? { tipo: 'NINGUNO' }
                : { tipo: 'HADA', indiceMano: indice, elegidos: [] }
            );
          }}
          onAplicarJoyaEnDescarte={(idCarta, prestada) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida(
              (next) =>
                prestada
                  ? usarHabilidadPrestada(next, next.jugadores[0], { idCarta })
                  : usarJoyaActiva(next, next.jugadores[0], { idCarta }),
              { avanzar: true, sonido: 'curar' }
            );
          }}
          onLongPressCarta={(id) => {
            setInspeccionTalisman(null);
            setInspeccionUnidad(null);
            setInspeccionCarta(id);
          }}
          onIniciarArrastreMano={(indiceMano, id) => setArrastreMano({ indiceMano, id })}
          onTerminarArrastreMano={() => setArrastreMano(null)}
        />
      </main>

      {/* Menú flotante para Mazo restante y Descarte (sin ocupar espacio en mesa) */}
      <DeckModal
        abierto={pilaAbierta}
        jugador={pilaAbierta ? estado.jugadores[pilaAbierta.jugadorIndice] : null}
        onCerrar={() => setPilaAbierta(null)}
        onLongPressCarta={(id) => {
          setInspeccionTalisman(null);
          setInspeccionUnidad(null);
          setInspeccionCarta(id);
        }}
      />

      {/* Descripción flotante compacta para cartas fuera del campo (mano, mazo, descarte o botones de pueblo) */}
      {inspeccionCarta && (() => {
        const def = CARTAS[inspeccionCarta];
        const nat = NATURALEZA_LIDER[humano.lider];
        const nombreVisible = nombreCarta(def.id, nat);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/52 backdrop-blur-[2px] eq-anim-fade"
            onClick={() => setInspeccionCarta(null)}
          >
            <div
              className="eq-board-panel w-full max-w-[340px] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-3.5 shadow-2xl eq-anim-enter"
              role="dialog"
              aria-label={`Descripción de ${nombreVisible}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 ${
                      def.id === 'campeon'
                        ? 'eq-card-cat-campeon'
                        : def.id === 'lancero' || def.id === 'guardian'
                          ? 'eq-card-cat-comun'
                          : def.tipo === 'defensa'
                            ? 'eq-card-cat-defensa'
                            : def.id === 'ariete' ||
                                def.id === 'orin' ||
                                def.id === 'resucitadora' ||
                                def.tipo === 'hada'
                              ? 'eq-card-cat-especial'
                              : nat === 'Día'
                                ? 'eq-card-solar'
                                : 'eq-card-lunar'
                    }`}
                  >
                    <CardArt id={def.id} naturalezaLider={nat} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold leading-tight truncate">
                      {nombreVisible}
                    </div>
                    <div className="text-[12px] text-[var(--eq-text-muted)] tabular-nums mt-0.5">
                      {def.tipo === 'soldado'
                        ? `${def.coste}h · ATQ ${def.ataque} · PV ${def.pv}`
                        : def.tipo === 'defensa'
                          ? `Defensa · ${def.coste}h · PV ${def.pv}`
                          : def.tipo === 'hada'
                            ? `Hada (${def.raza}) · ${def.coste}h`
                            : def.tipo === 'especial'
                              ? `Especial · ${def.coste}h`
                              : 'Potenciador gratuito (0h)'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspeccionCarta(null)}
                  aria-label="Cerrar descripción"
                  className="p-1 rounded-md hover:bg-white/15 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-[var(--eq-text-muted)]">
                {def.descripcion}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Descripción flotante del talismán (sin desplazar el tablero) */}
      {inspeccionTalisman && (() => {
        const t = TALISMANES[inspeccionTalisman];
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/52 backdrop-blur-[2px] eq-anim-fade"
            onClick={() => setInspeccionTalisman(null)}
          >
            <div
              className="eq-board-panel w-full max-w-[400px] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-4 shadow-2xl eq-anim-enter"
              role="dialog"
              aria-label={`Descripción del talismán ${t.nombre}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <TalismanCrest nombre={t.nombre} esSolar={diaActual} tamano="sm" />
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold leading-tight">
                      {t.nombre}
                    </div>
                    <div className="text-[11px] text-[var(--eq-text-muted)]">
                      Tributo: {t.tributoPorTurno === 'aumento' ? 'Ataque' : 'Protección'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspeccionTalisman(null)}
                  aria-label="Cerrar descripción del talismán"
                  className="p-1 rounded-md hover:bg-white/15 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 space-y-1.5 text-[12px] text-[var(--eq-text-muted)] leading-snug">
                <p><strong className="text-[var(--eq-text)]">Pasivo:</strong> {t.pasivoDescripcion}</p>
                <p><strong className="text-[#ffd87a]">Solar:</strong> {t.solarDescripcion}</p>
                <p><strong className="text-[#9ee0ff]">Lunar:</strong> {t.lunarDescripcion}</p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modales de flujo de partida */}
      <GameModals
        estado={estado}
        resucitarModal={resucitarModal}
        onElegirInicial={(id) => {
          actualizarPartida((next) => {
            if (!tomarCartaDelMazo(next.jugadores[0], id)) return false;
            iniciarRonda(next);
          }, { sonido: 'invocar' });
        }}
        onDescartar={(indice) => {
          actualizarPartida((next) => {
            const ok = descartarCarta(next, next.jugadores[0], indice);
            if (!ok) return false;
            if (cartasSobrantes(next.jugadores[0]) <= 0) {
              next.subfase = 'JUGANDO';
            }
          });
        }}
        onElegirTalisman={(nombre: NombreTalisman) => {
          actualizarPartida((next) => {
            if (!elegirTalisman(next, next.jugadores[0], nombre)) return false;
            next.activo = next.primeroEnFase;
            next.subfase =
              cartasSobrantes(next.jugadores[0]) > 0 ? 'DESCARTE' : 'JUGANDO';
          }, { sonido: 'talisman' });
        }}
        onResolverEquinoccio={(signo: SignoEquinoccio) => {
          actualizarPartida((next) => {
            resolverEquinoccio(next, signo);
          }, { sonido: 'fase' });
        }}
        onResolverPptCielo={(signo: SignoPpt) => {
          actualizarPartida((next) => {
            resolverPptBatallaCielo(next, signo);
          }, { sonido: 'talisman' });
        }}
        onCartaCielo={(id) => {
          actualizarPartida(
            (next) => usarCartaEnBatallaCielo(next, next.jugadores[0], id),
            { sonido: 'escudo' }
          );
        }}
        onGolpeCielo={(objetivo) => {
          actualizarPartida(
            (next) => golpearEnCielo(next, next.jugadores[0], objetivo),
            { sonido: 'ataque' }
          );
        }}
        onToggleResucitar={(id) => {
          setResucitarModal((prev) => {
            if (!prev) return null;
            const ya = prev.elegidos.includes(id);
            if (ya) {
              return { ...prev, elegidos: prev.elegidos.filter((x) => x !== id) };
            }
            const max = Math.min(2, REGLAS.maxSoldados - humano.soldados.length);
            if (prev.elegidos.length >= max) return prev;
            return { ...prev, elegidos: [...prev.elegidos, id] };
          });
        }}
        onConfirmarResucitar={() => {
          if (!resucitarModal) return;
          const { uid, elegidos } = resucitarModal;
          setResucitarModal(null);
          setModo({ tipo: 'NINGUNO' });
          actualizarPartida(
            (next) => usarHabilidadResucitadora(next, next.jugadores[0], uid, elegidos),
            { avanzar: true, sonido: 'curar' }
          );
        }}
        onCancelarResucitar={() => setResucitarModal(null)}
        onReiniciar={() => iniciarNuevaPartida()}
        onVolverInicio={() => {
          limpiarTimer();
          setEstado(null);
        }}
      />

      <RulesModal abierto={reglasAbiertas} onCerrar={() => setReglasAbiertas(false)} />

      {/* Destello rápido y compacto de ataque solo cuando hay combate */}
      <ActionSpotlight evento={spotlight} />

      {/* Reloj astronómico transitorio al avanzar las 4 horas de cada ronda (12 -> 4 -> 8 -> 12) */}
      <ClockTransition reloj={relojVisual} />

      {/* Resplandor astral en toda la pantalla que anuncia Equinoccio y Batalla Astral */}
      <EquinoxRadiance
        activo={resplandorAstral}
        onSaltar={() => {
          if (timerAstralRef.current !== null) {
            window.clearTimeout(timerAstralRef.current);
            timerAstralRef.current = null;
          }
          setResplandorAstral(null);
        }}
      />

      {/* Banner cinematográfico al cambiar entre fase Solar y Lunar */}
      {bannerFase && (
        <div
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4 eq-anim-fade"
          aria-live="polite"
        >
          <div
            className={`px-7 py-4 rounded-2xl border-2 backdrop-blur-md text-center shadow-2xl ${
              bannerFase.esSolar
                ? 'border-[#ffcf70] bg-[#2e1808]/90 text-[#fff3d1] shadow-[0_0_40px_rgba(255,152,38,0.55)]'
                : 'border-[#9ed0ff] bg-[#09152e]/90 text-[#ebf4ff] shadow-[0_0_40px_rgba(110,180,255,0.55)]'
            }`}
          >
            <div className="font-display text-2xl sm:text-3xl font-bold tracking-wide">
              {bannerFase.texto}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
