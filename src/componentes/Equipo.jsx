import Bolas from './Bolas.jsx'

export const puntosDe = (equipo) => Number(equipo.puntaje?.valor ?? 0)

// Los botones de un equipo. Solo los ve quien "anota"; los espectadores no. Los osos y los números los dibuja Phaser,
// por eso aquí también van escritos para los lectores de pantalla.
// En billar ("bolas") van las bolas del equipo: todos las ven, y quien anota las marca. "modo" es "todos" o "bola8".
export default function Equipo({ equipo, gana, terminada, empate, ocupado, anota, cambiar, bolas, modo, corrige, marcar }) {
    const puntos = puntosDe(equipo)
    const nombres = equipo.participantes.map((p) => p.nombre).join(', ')

    return (
        <section className="mando" aria-label={equipo.nombre}>
            <p className="solo-lector" role="status">{equipo.nombre}: {puntos} {puntos === 1 ? 'punto' : 'puntos'}</p>
            <p className="solo-lector">{nombres ? `Juegan ${nombres}` : 'Sin jugadores'}</p>
            <div className="botones">
                {terminada ? (
                    (gana || empate) && <b className="cartel">{gana ? '¡GANADOR!' : '¡EMPATE!'}</b>
                ) : bolas ? (
                    <Bolas bolas={bolas} modo={modo} equipoId={equipo.id} puedeMarcar={anota} puedeCorregir={corrige} ocupado={ocupado} marcar={marcar} />
                ) : anota && (
                    <>
                        <button disabled={ocupado || puntos < 1} onClick={() => cambiar(equipo, -1)} aria-label={`Quitar un punto a ${equipo.nombre}`}>-1</button>
                        <button disabled={ocupado} onClick={() => cambiar(equipo, 1)} aria-label={`Sumar un punto a ${equipo.nombre}`}>+1</button>
                    </>
                )}
            </div>
        </section>
    )
}
