import { lazy, Suspense, useEffect, useRef } from 'react'

const Lienzo3D = lazy(() => import('../tres/Lienzo3D.jsx'))

// Torneo de canchitas: cuando termina un partido, el fixture en 3D con el sello del ganador sobre su casilla,
// y la cámara se va al partido que sigue (mundo "sello", ver tres/sello.js). Dura unos 4 segundos;
// al cerrarse empieza la entrada del partido siguiente. Se puede saltar con un toque. Si el 3D no carga, se cierra sola igual.
// "sello" trae lo que necesita el 3D y además: titulo, marcador, sigue (texto del partido que sigue) y color.
export default function Sello({ sello, terminar }) {
    const hueco = useRef(null)

    useEffect(() => {
        const reloj = setTimeout(terminar, 7000)
        return () => clearTimeout(reloj)
    }, [terminar])

    return (
        <div
            ref={hueco}
            className="sello"
            role="status"
            style={{ '--equipo': sello.color }}
            onClick={terminar}
            onAnimationEnd={(e) => e.animationName === 'sello-fin' && terminar()}
        >
            <Suspense fallback={null}><Lienzo3D mundo="sello" hueco={hueco} datos={sello} /></Suspense>
            <p className="sello-arriba">FIXTURE</p>
            <i className="sello-destello" />
            <p className="sello-texto">
                <b>{sello.titulo}</b>
                <span>{sello.marcador}</span>
            </p>
            {sello.sigue && <p className="sello-sigue"><small>SIGUE</small>{sello.sigue}</p>}
        </div>
    )
}
