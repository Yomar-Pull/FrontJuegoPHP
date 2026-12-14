import { useEffect, useRef } from 'react'
import { ALTO, ANCHO, crearCartel } from '../juego/dibujos/carteles.js'

export default function Cartel({ estilo, variante, activo }) {
    const lienzo = useRef(null)
    const dibujar = useRef(null)

    useEffect(() => {
        dibujar.current = crearCartel(lienzo.current, estilo, variante)
        dibujar.current(0)
    }, [estilo, variante])

    // Solo se mueve el cartel elegido
    useEffect(() => {
        if (!activo || matchMedia('(prefers-reduced-motion: reduce)').matches) return
        let cuadro = 0
        const reloj = setInterval(() => dibujar.current(++cuadro), 120)
        return () => clearInterval(reloj)
    }, [activo, estilo, variante])

    return <canvas ref={lienzo} width={ANCHO} height={ALTO} aria-hidden="true" />
}
