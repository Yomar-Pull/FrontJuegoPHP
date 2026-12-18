import { useState } from 'react'
import { Link } from 'react-router'
import Victoria from '../componentes/Victoria.jsx'
import { inicio } from '../rutas/direcciones.js'
import { celebraciones } from '../tres/celebraciones.js'

// Una página para mirar cada celebración sin jugar una partida. No está en el menú.
const nombres = ['Ana', 'Luis', 'Marta', 'Pedro', 'Sofía', 'Diego', 'Carla', 'Bruno']
const personajes = ['normal', 'bandana', 'corona', 'gorra', 'audifonos', 'lentes', 'koala', 'pandarojo', 'peluche', 'negro']
const juegos = ['Futbolín', 'Billar', 'Arcade', 'Jenga gigante', 'Monopolio']
const claves = Object.keys(celebraciones)

const armarEquipo = (nombre, puntos, desde, cuantos) => ({
    id: nombre,
    nombre,
    puntaje: { valor: puntos },
    participantes: Array.from({ length: cuantos }, (_, i) => ({ id: i, nombre: nombres[(desde + i) % 8], personaje: personajes[(desde + i) % personajes.length] })),
})

export default function Celebraciones() {
    const [clave, setClave] = useState(claves[0])
    const [cuantos, setCuantos] = useState(3)
    const [juego, setJuego] = useState(0)
    const [vez, setVez] = useState(0)
    const { empate, sirve } = celebraciones[clave]

    // Si esa celebración no sirve para tantos osos, usa la primera cantidad que sí
    const ganan = sirve(cuantos) ? cuantos : [1, 2, 3].find(sirve)
    const equipos = [armarEquipo('Equipo Rojo', 5, 0, empate ? Math.min(3, ganan) : ganan), armarEquipo('Equipo Azul', empate ? 5 : 3, 4, Math.min(3, ganan))]
    const cambiar = (poner) => (valor) => {
        poner(valor)
        setVez(vez + 1)
    }

    return (
        <main className="pantalla">
            <Victoria key={vez} equipos={equipos} ganador={empate ? null : equipos[0]} juego={{ nombre: juegos[juego] }} numero={0} espera={0} celebracion={clave}>
                <div className="pruebas">
                    {claves.map((c) => <button key={c} aria-pressed={c === clave} onClick={() => cambiar(setClave)(c)}>{celebraciones[c].nombre}</button>)}
                    <button onClick={() => cambiar(setCuantos)(cuantos >= 8 ? 3 : cuantos + 1)} disabled={!sirve(4)}>OSOS: {ganan}</button>
                    <button onClick={() => cambiar(setJuego)((juego + 1) % juegos.length)}>JUEGO: {juegos[juego]}</button>
                    <button onClick={() => setVez(vez + 1)}>REPETIR</button>
                    <Link className="boton" to={inicio}>INICIO</Link>
                </div>
            </Victoria>
        </main>
    )
}
