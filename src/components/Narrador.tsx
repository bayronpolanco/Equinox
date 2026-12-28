import React, { useEffect, useRef, useState } from 'react';
import { Feather, ScrollText, Volume2, VolumeX, X } from 'lucide-react';

/** Cada suceso del registro se cuenta como parte de una misma leyenda. */
const RELATOS: [number, RegExp, string[]][] = [
  [9, /Ganaste|Has ganado/, ['Y así terminó la guerra de los astros. Las murallas rivales callaron, y tu pueblo encendió hogueras que aún hoy arden en las canciones.']],
  [9, /Ganó el rival|El rival ha ganado/, ['Cayó la última piedra. Pero toda leyenda sabe que una derrota es solo la antesala de la revancha.']],
  [9, /Empate/, ['Ni el Sol ni la Luna reclamaron la corona. El cielo guardó silencio y aplazó el juicio.']],
  [8, /Comienza (.+?)\. Primer turno: (.+)\./, ['Antes de que existieran los reyes, existió el Equinoccio. Hoy comienza $1, y el destino concede el primer paso a $2.', 'Las constelaciones despiertan sobre dos pueblos enfrentados. Es $1, y $2 rompe la calma.']],
  [8, /Llega el Equinoccio/, ['El cielo se desgarra de oriente a poniente. El día y la noche pesan lo mismo, y los legendarios descienden a reclamar su trono.']],
  [7, /Cae el líder de (.+?):/, ['Un legendario se desploma como estrella fugaz. Sin guardián en el cielo, las murallas de $1 quedan desnudas.']],
  [7, /^(.+) de (.+) cae al descarte/, ['$1 hinca la rodilla y no vuelve a levantarse. En el bando de $2 nadie pronuncia palabra.', 'La luz abandona los ojos de $1. $2 guardará su nombre para cuando llegue la venganza.', '$1 ha librado su última batalla bajo el estandarte de $2.']],
  [7, /^(.+) de (.+) queda inutilizada/, ['Con un estruendo de piedra vieja, $1 se derrumba. El paso hacia $2 queda abierto entre el polvo.']],
  [6, /^(.+?): (.+?) ataca el castillo \((\d+)/, ['$2 cruza el campo sin hallar quien lo detenga y golpea las puertas del castillo. Las campanas cuentan $3 de daño.', 'Gritos en las almenas: $2 ha llegado hasta el corazón del pueblo y arranca $3 puntos a sus muros.']],
  [6, /Guardián cubre a (.+?) y absorbe (\d+)/, ['Cuando el golpe buscaba a $1, el Guardián se atravesó sin dudar y recibió $2 en su propio escudo.']],
  [6, /^(.+?): (.+?) hace (\d+) de daño a (.+)\./, ['$2 se abalanza sobre $4 bajo la mirada de los astros. El choque deja $3 de daño y un grito que hiela la sangre.', 'No hubo aviso: $2 descarga su furia contra $4 y le arrebata $3 de vida.', '$4 apenas alcanza a girar cuando $2 ya está encima. Son $3 heridas que no olvidará.']],
  [6, /Arqueros gemelos dividen/, ['Dos cuerdas vibran como una sola, y las flechas gemelas parten en busca de dos corazones.']],
  [6, /Ariete/, ['El ariete avanza gimiendo sobre sus ruedas. Cuando embiste, hasta las montañas lo escuchan.']],
  [5, /Cambio de fase: (.+)\./, ['La gran rueda del cielo gira otra vez. Comienza $1, y lo que ayer fue fuerza hoy puede ser flaqueza.']],
  [5, /^(.+) activa el talismán (.+)\./, ['$1 alza el talismán de $2. Allá arriba, una constelación entera abre los ojos.']],
  [5, /revive/, ['Donde todos lloraban una pérdida, un corazón vuelve a latir. La muerte, por esta vez, ha sido burlada.']],
  [4, /^(.+) invoca (.+)\./, ['Desde el polvo de las estrellas acude $2, fiel al llamado de $1.', 'Suena el cuerno de $1. $2 clava su estandarte en el campo y jura no retroceder.', 'El cielo destella: $2 ha respondido a la súplica de $1.']],
  [4, /^(.+) sacrifica (.+?) para/, ['$1 entrega a $2 a cambio de unas horas más. El tiempo, en esta guerra, se paga con sangre.']],
  [4, /trasciende/, ['Una luz más antigua que el mundo envuelve a un guerrero. Ya no es del todo mortal.']],
  [3, /forman Arqueros gemelos/, ['Dos arqueros respiran al mismo compás. Desde hoy se les conocerá como los gemelos.']],
  [3, /cubre a (.+?) \(/, ['El Guardián planta los pies delante de $1. Para pasar, habrá que derribarlo primero.']],
  [3, /repara|Protección|protege|absorbe|bloquea/, ['Los martillos cantan y los escudos brillan. Todavía no es hora de caer.']],
  [3, /cura/, ['Una brisa tibia recorre las filas y cierra lo que el acero abrió.']],
  [2, /pasa en esta ronda/, ['Se hace un silencio largo. A veces, esperar es la jugada más temible.']],
];

function narrar(lineas: string[], usadas: Set<string>): string[] {
  const sucesos: { peso: number; texto: string }[] = [];
  for (const linea of lineas) {
    for (const [peso, patron, frases] of RELATOS) {
      const m = linea.match(patron);
      if (!m) continue;
      const libres = frases.filter((f) => !usadas.has(f));
      const opciones = libres.length ? libres : frases;
      const frase = opciones[Math.floor(Math.random() * opciones.length)];
      usadas.add(frase);
      const texto = frase
        .replace(/\$(\d)/g, (_, n) => {
          const valor = m[Number(n)] ?? '';
          return valor === 'Tú' ? 'tu pueblo' : valor === 'Rival' ? 'el rival' : valor;
        })
        .replace(/\bde el\b/g, 'del')
        .replace(/\ba el\b/g, 'al')
        .replace(/(^|[.?!] )([a-záéíóú])/g, (_, a, b) => a + b.toUpperCase());
      sucesos.push({ peso, texto });
      break;
    }
  }
  // Como mucho los dos sucesos más importantes, en el orden en que ocurrieron.
  const elegidos = [...sucesos].sort((a, b) => b.peso - a.peso).slice(0, 2);
  return sucesos.filter((s) => elegidos.includes(s)).map((s) => s.texto);
}

interface NarradorProps {
  registro: string[];
  voz: boolean;
  onAlternarVoz: () => void;
}

export const Narrador: React.FC<NarradorProps> = ({ registro, voz, onAlternarVoz }) => {
  const [cronica, setCronica] = useState<string[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [escritas, setEscritas] = useState(0);
  const [sinLeer, setSinLeer] = useState(false);
  const previas = useRef<string[]>([]);
  const usadas = useRef(new Set<string>());
  const fin = useRef<HTMLDivElement>(null);
  const actual = cronica[cronica.length - 1] ?? '';

  useEffect(() => {
    // Las líneas nuevas entran al principio del registro.
    let nuevas = registro;
    const largo = Math.min(3, previas.current.length);
    if (largo) {
      const firma = previas.current.slice(0, largo).join('|');
      const corte = registro.findIndex((_, i) => registro.slice(i, i + largo).join('|') === firma);
      if (corte >= 0) nuevas = registro.slice(0, corte);
    }
    previas.current = registro;
    const pasajes = narrar([...nuevas].reverse(), usadas.current);
    if (!pasajes.length) return;
    setCronica((c) => [...c, pasajes.join(' ')].slice(-20));
    setEscritas(0);
    setSinLeer(true);
  }, [registro.join('|')]);

  // La pluma escribe letra por letra.
  useEffect(() => {
    if (escritas >= actual.length) return;
    const id = window.setTimeout(() => setEscritas((n) => n + 1), 28);
    return () => window.clearTimeout(id);
  }, [escritas, actual]);

  useEffect(() => {
    if (abierto) {
      setSinLeer(false);
      fin.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [abierto, escritas, cronica]);

  useEffect(() => {
    if (!actual || !voz || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const locucion = new SpeechSynthesisUtterance(actual);
    const voces = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('es'));
    const grave = voces.find((v) => /jorge|diego|carlos|pablo|juan|male|hombre/i.test(v.name)) ?? voces[0];
    if (grave) locucion.voice = grave;
    locucion.lang = grave?.lang ?? 'es-ES';
    locucion.pitch = 0.6;
    locucion.rate = 0.9;
    window.speechSynthesis.speak(locucion);
  }, [cronica, voz]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        aria-label="Crónica del narrador"
        className="eq-boton-cronica"
      >
        <Feather className="w-4 h-4" />
        {sinLeer && !abierto && <span className="eq-aviso-cronica" />}
      </button>

      {abierto && (
        <section className="eq-pergamino eq-anim-enter" aria-label="Crónica">
          <header className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1 font-display font-bold text-[12px]">
              <ScrollText className="w-3.5 h-3.5" /> Crónica
            </span>
            <span className="flex gap-1">
              <button type="button" onClick={onAlternarVoz} aria-label={voz ? 'Callar la voz' : 'Activar la voz'} className="p-1">
                {voz ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar crónica" className="p-1">
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </header>
          <div className="eq-pergamino-texto" aria-live="polite">
            {cronica.slice(0, -1).map((t, i) => (
              <p key={i} className="opacity-55 mb-1.5">{t}</p>
            ))}
            <p>
              {actual.slice(0, escritas)}
              {escritas < actual.length && <span className="eq-pluma">▍</span>}
            </p>
            <div ref={fin} />
          </div>
        </section>
      )}
    </>
  );
};
