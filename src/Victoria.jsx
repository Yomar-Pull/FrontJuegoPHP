import { useState } from 'react'
import Personaje from './Personaje.jsx'

const papelitos = Array.from({ length: 48 }, (_, n) => ({
    left: `${(n * 37) % 100}%`,
    background: ['#ffd23f', '#ff5a5f', '#3fe0d0', '#ffffff'][n % 4],
    animationDelay: `${1 + ((n * 13) % 30) / 10}s`,
    animationDuration: `${2 + (n % 5) * 0.4}s`,
}))

export default function Victoria({ equipo, color }) {
    const [abierta, setAbierta] = useState(true)
    if (!abierta) return null

    return (
        <div className="victoria-pantalla" role="dialog" aria-label={`Ganó ${equipo.nombre}`} style={{ '--equipo': color.b, '--fondo': color.fondo }}>
            <div className="rayos" />
            <div className="campeones">
                {equipo.participantes.map((p, i) => (
                    <div key={p.id} className="campeon" style={{ '--turno': i }}>
                        <Personaje personaje={p.personaje} color={color} pasos="golpe salto celebra celebra" desfase={2600 + i * 200} repite />
                        <span>{p.nombre}</span>
                    </div>
                ))}
            </div>
            <p className="gana-nombre">{equipo.nombre}</p>
            <p className="gana-texto">
                {[...'¡GANADOR!'].map((letra, i) => <b key={i} style={{ '--turno': i }}>{letra}</b>)}
            </p>
            {papelitos.map((estilo, n) => <i key={n} className="papelito" style={estilo} />)}
            <button onClick={() => setAbierta(false)}>CONTINUAR</button>
        </div>
    )
}
