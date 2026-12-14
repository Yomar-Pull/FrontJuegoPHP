import { useEffect, useRef, useState } from 'react'
import { crearJuego } from './crearJuego.js'

// El puente entre React y Phaser: React deja los datos en el "registry" del juego
// y la escena ("Inicio", "Sala" o "Pelea") se entera sola cuando cambian. alListo avisa cuando ya se ve.
export default function Lienzo({ escena, datos, alListo }) {
    const caja = useRef(null)
    const juego = useRef(null)
    const avisar = useRef(alListo)
    const [listo, setListo] = useState(false)

    useEffect(() => {
        juego.current = crearJuego(caja.current, escena)
        juego.current.events.once('lista', () => {
            setListo(true)
            avisar.current?.()
        })
        return () => juego.current.destroy(true)
    }, [escena])

    useEffect(() => {
        juego.current.registry.set('datos', datos)
    }, [datos])

    return <div ref={caja} className={listo ? 'lienzo' : 'lienzo cargando'} aria-hidden="true" />
}
