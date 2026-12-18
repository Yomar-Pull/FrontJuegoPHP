import { lazy, Suspense, useEffect, useRef } from 'react'

const Lienzo3D = lazy(() => import('../tres/Lienzo3D.jsx'))

// La repetición en 3D cuando una bola entra (mundo "tronera") o cuando hay gol en el futbolín (mundo "gol"):
// unos 3 segundos, como un golpe especial, y vuelve la pelea.
// Las franjas, los destellos y el texto empiezan cuando el 3D ya dibujó (ver .tronera en estilos.css).
// Se puede saltar con un toque. Si el 3D no carga, se cierra sola igual.
export default function Tronera({ tiro, terminar, mundo = 'tronera' }) {
    const hueco = useRef(null)

    useEffect(() => {
        const reloj = setTimeout(terminar, 5000)
        return () => clearTimeout(reloj)
    }, [terminar])

    return (
        <div
            ref={hueco}
            className="tronera"
            role="status"
            style={{ '--equipo': tiro.equipo.b }}
            onClick={terminar}
            onAnimationEnd={(e) => e.animationName === 'tronera-fin' && terminar()}
        >
            <Suspense fallback={null}><Lienzo3D mundo={mundo} hueco={hueco} datos={tiro} /></Suspense>
            <i className="tronera-franja" />
            <i className="tronera-franja abajo" />
            <i className="tronera-destello" />
            <p className="tronera-texto">
                <b>{tiro.titulo}</b>
                <span>{tiro.texto}</span>
            </p>
        </div>
    )
}
