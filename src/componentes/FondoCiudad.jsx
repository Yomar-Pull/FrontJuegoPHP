import { useEffect, useRef } from 'react'
import { crearCiudad } from '../juego/dibujos/ciudad.js'

// La ciudad vista desde arriba, quieta detrás de la pantalla, con los autos andando
export default function FondoCiudad() {
    const lienzo = useRef(null)

    useEffect(() => {
        const canvas = lienzo.current
        let cuadro = 0
        let dibujar = () => {}
        // El tamaño de cada pixel depende del alto de la pantalla, igual que en el inicio
        function medir() {
            // Al cambiar de pantalla puede llegar un último aviso de tamaño
            if (!canvas.isConnected) return
            const { width, height } = canvas.getBoundingClientRect()
            const pixel = Math.max(1.5, Math.round((height / 260) * 2) / 2)
            dibujar = crearCiudad(canvas, Math.ceil(width / pixel), Math.ceil(height / pixel))
            dibujar(cuadro)
        }
        const observador = new ResizeObserver(medir)
        observador.observe(canvas)
        medir()
        const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
        const reloj = quieto ? 0 : setInterval(() => dibujar(++cuadro), 120)
        return () => {
            observador.disconnect()
            clearInterval(reloj)
        }
    }, [])

    return <canvas ref={lienzo} className="fondo-ciudad" aria-hidden="true" />
}
