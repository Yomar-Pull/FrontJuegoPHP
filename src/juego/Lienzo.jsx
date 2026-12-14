import { useEffect, useRef } from 'react'
import { crearJuego } from './crearJuego.js'

// El puente entre React y Phaser: React deja la partida en el "registry" del juego
// y la escena se entera sola cuando cambia.
export default function Lienzo({ partida }) {
    const caja = useRef(null)
    const juego = useRef(null)

    useEffect(() => {
        juego.current = crearJuego(caja.current)
        return () => juego.current.destroy(true)
    }, [])

    useEffect(() => {
        juego.current.registry.set('partida', partida)
    }, [partida])

    return <div ref={caja} className="lienzo" aria-hidden="true" />
}
