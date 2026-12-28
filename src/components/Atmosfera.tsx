import React, { useMemo } from 'react';

/** Partículas ambientales: brasas de día, estrellas y nieve de noche. */
export const Atmosfera: React.FC<{ tipo: 'brasas' | 'nieve' | 'mixta' }> = ({ tipo }) => {
  const particulas = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        izquierda: (i * 37 + 11) % 100,
        tamano: 2 + ((i * 7) % 5),
        duracion: 7 + ((i * 13) % 9),
        retraso: -((i * 17) % 16),
        deriva: ((i * 29) % 80) - 40,
      })),
    []
  );

  return (
    <div className="eq-atmosfera" aria-hidden="true">
      {particulas.map((p, i) => {
        const brasa = tipo === 'brasas' || (tipo === 'mixta' && p.izquierda < 50);
        return (
          <span
            key={i}
            className={brasa ? 'eq-brasa' : 'eq-copo'}
            style={
              {
                left: `${p.izquierda}%`,
                width: p.tamano,
                height: p.tamano,
                animationDuration: `${p.duracion}s`,
                animationDelay: `${p.retraso}s`,
                '--deriva': `${p.deriva}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
};
