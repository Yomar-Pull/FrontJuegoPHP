import { useEffect, useRef, useState } from 'react'
import { crearMundo } from './crearMundo.js'

// El puente entre React y Three.js. "mundo" es cuál dibujar ("sala" o "victoria"), "datos" lo que necesita
// y "hueco" la ref del elemento que marca la parte libre de la pantalla.
export default function Lienzo3D({ mundo, datos, hueco }) {
    const caja = useRef(null)
    const dibujo = useRef(null)
    const [listo, setListo] = useState(false)

    useEffect(() => {
        try {
            dibujo.current = crearMundo(caja.current, mundo, hueco.current, () => setListo(true))
        } catch (problema) {
            // Sin 3D en el navegador queda el color de fondo, y los botones funcionan igual
            console.warn('No se pudo dibujar en 3D', problema)
        }
        return () => {
            dibujo.current?.destruir()
            dibujo.current = null
        }
    }, [mundo, hueco])

    useEffect(() => {
        dibujo.current?.poner(datos)
    }, [datos])

    return <div ref={caja} className={listo ? 'lienzo' : 'lienzo cargando'} aria-hidden="true" />
}
