import { useEffect, useRef } from 'react'
import { ALTO, ANCHO, crearEscena } from '../juego/dibujos/estadio.js'

export default function Fondo({ color, escena, turno }) {
    const lienzo = useRef(null)

    useEffect(() => {
        const dibujar = crearEscena(lienzo.current, color, escena)
        let cuadro = 0
        dibujar(cuadro)
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const reloj = setInterval(() => dibujar(++cuadro), 120)
        return () => clearInterval(reloj)
    }, [color, escena])

    return <canvas ref={lienzo} width={ANCHO} height={ALTO} className={`fondo fondo${turno}`} aria-hidden="true" />
}
