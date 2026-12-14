import { useEffect, useRef } from 'react'
import { ALTO, ANCHO, crearOficina } from '../juego/dibujos/oficina.js'

// Sin mesa queda el piso libre para más osos
export default function Oficina({ mesa = true }) {
    const lienzo = useRef(null)

    useEffect(() => {
        // En el celular no hay lugar para la mesa
        const dibujar = crearOficina(lienzo.current, mesa && !matchMedia('(max-width: 600px)').matches)
        let cuadro = 0
        dibujar(cuadro)
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const reloj = setInterval(() => dibujar(++cuadro), 150)
        return () => clearInterval(reloj)
    }, [mesa])

    return <canvas ref={lienzo} width={ANCHO} height={ALTO} className="oficina" aria-hidden="true" />
}
