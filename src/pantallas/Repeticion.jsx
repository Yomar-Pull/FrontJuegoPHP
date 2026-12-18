import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import Oficina from '../componentes/Oficina.jsx'
import Tronera from '../componentes/Tronera.jsx'
import { colores } from '../juego/dibujos/personajes.js'
import { inicio } from '../rutas/direcciones.js'

// Una página para mirar la repetición del gol sin jugar una partida, como /celebraciones. No está en el menú.
const equipos = [
    { nombre: 'Equipo Rojo', color: colores.rojo, osos: ['corona', 'bandana', 'gorra'] },
    { nombre: 'Equipo Azul', color: colores.azul, osos: ['lentes', 'audifonos', 'normal'] },
]

export default function Repeticion() {
    const [vez, setVez] = useState(1)
    const [cual, setCual] = useState(0)
    const [viendo, setViendo] = useState(true)
    // Tronera vuelve a contar sus 5 segundos si cambia "terminar": por eso es siempre la misma función
    const terminar = useCallback(() => setViendo(false), [])
    const anota = equipos[cual]
    const rival = equipos[1 - cual]
    const tiro = {
        mundo: 'gol',
        numero: vez,
        titulo: '¡GOL!',
        texto: cual ? 'Equipo Rojo 0 - 1 Equipo Azul' : 'Equipo Rojo 1 - 0 Equipo Azul',
        nombre: anota.nombre,
        equipo: anota.color,
        rival: rival.color,
        osos: anota.osos,
    }
    const repetir = () => {
        setVez(vez + 1)
        setViendo(true)
    }

    // La repetición va fuera de .sala: ahí "position: relative" le ganaría a su "position: fixed"
    return (
        <>
            <main className="sala">
                <div className="escena">
                    <Oficina />
                    <section className="pizarra crear">
                        <h1>REPETICION DEL GOL</h1>
                        <div className="pruebas">
                            <button onClick={repetir}>VER OTRA VEZ</button>
                            <button onClick={() => { setCual(1 - cual); repetir() }}>ANOTA: {rival.nombre.toUpperCase()}</button>
                            <Link className="boton" to={inicio}>INICIO</Link>
                        </div>
                    </section>
                </div>
            </main>
            {viendo && <Tronera key={vez} mundo="gol" tiro={tiro} terminar={terminar} />}
        </>
    )
}
