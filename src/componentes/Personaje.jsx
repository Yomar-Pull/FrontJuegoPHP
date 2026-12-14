import { useEffect, useRef } from 'react'
import { ALTO, ANCHO, animaciones, cuadro, ESCALA } from '../juego/dibujos/oso.js'
import { osoDe } from '../juego/dibujos/osos.js'

// pasos: animaciones en orden, por ejemplo "golpe salto guardia".
// Al terminar se queda repitiendo la última, o todas si se pide "repite".
export default function Personaje({ personaje, color, pasos, vez = 0, desfase = 0, repite = false }) {
    const lienzo = useRef(null)

    useEffect(() => {
        const canvas = lienzo.current
        const oso = osoDe(personaje)
        // Cada oso puede tener su propio golpe y su propia celebración
        const lista = pasos.split(' ').map((paso) => oso[paso] ?? paso)
        let paso = 0
        let numero = 0
        let reloj

        function pintar() {
            const { ms, poses } = animaciones[lista[paso]]
            const c = canvas.getContext('2d')
            c.clearRect(0, 0, ANCHO, ALTO)
            c.drawImage(cuadro(lista[paso], numero, color, oso), 0, 0)
            canvas.style.setProperty('--alto', poses[numero].alto * ESCALA)
            canvas.style.setProperty('--avanza', poses[numero].avanza * ESCALA)
            return ms[numero]
        }

        function seguir() {
            const espera = pintar()
            numero++
            if (numero === animaciones[lista[paso]].poses.length) {
                numero = 0
                if (paso < lista.length - 1) paso++
                else if (repite) paso = 0
            }
            reloj = setTimeout(seguir, espera)
        }

        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            paso = lista.length - 1
            pintar()
            return
        }
        pintar()
        reloj = setTimeout(seguir, desfase)
        return () => clearTimeout(reloj)
    }, [personaje, color, pasos, vez, desfase, repite])

    return (
        <div className="oso">
            <canvas ref={lienzo} width={ANCHO} height={ALTO} aria-hidden="true" />
        </div>
    )
}
