import { caja, color, grupo, pintado } from './piezas.js'
import { crearOso, gestos } from './oso.js'
import { colores } from '../juego/dibujos/personajes.js'

const RITMO = 1.5 // segundos entre golpe y golpe
const CHISPAS = 12
export const PISO = 1 // la altura de la lona
const BLANCO = '#fff6e0'
const DORADO = '#ffd23f'

function lona(c) {
    c.fillStyle = '#f3e3c0'
    c.fillRect(0, 0, 64, 64)
    c.strokeStyle = '#c2222e'
    c.lineWidth = 6
    c.strokeRect(3, 3, 58, 58)
    c.fillStyle = '#ffd23f'
    c.beginPath()
    for (let i = 0; i < 10; i++) {
        const radio = i % 2 ? 7 : 17
        const giro = (i * Math.PI) / 5 - Math.PI / 2
        c.lineTo(32 + Math.cos(giro) * radio, 32 + Math.sin(giro) * radio)
    }
    c.fill()
}

// "borde" es la distancia del centro a las cuerdas
export function ponerRing(padre, lugar, borde = 2.9) {
    const ring = grupo(padre, lugar)
    const lado = borde * 2 + 0.6
    caja(ring, [lado - 0.2, 0.85, lado - 0.2], '#7a1230', [0, 0.42, 0])
    caja(ring, [lado, 0.15, lado], pintado(64, 64, lona), [0, PISO - 0.075, 0])
    const esquinas = [['#ef3e4a', -1, 1], [BLANCO, 1, 1], ['#3b82f6', 1, -1], [BLANCO, -1, -1]]
    for (const [tono, x, z] of esquinas) {
        caja(ring, [0.34, 2, 0.34], tono, [x * borde, PISO + 1, z * borde], 0.06)
        caja(ring, [0.42, 0.2, 0.42], DORADO, [x * borde, PISO + 2.08, z * borde], 0.06)
    }
    ;['#ef3e4a', BLANCO, '#3b82f6'].forEach((tono, i) => {
        const y = PISO + 0.6 + i * 0.55
        for (const donde of [-borde, borde]) {
            caja(ring, [borde * 2, 0.1, 0.1], tono, [0, y, donde])
            caja(ring, [0.1, 0.1, borde * 2], tono, [donde, y, 0])
        }
    })
    return ring
}

// Cuadraditos dorados que saltan desde un punto. "avance" va de 0 a 1; fuera de eso no se ven.
export function crearChispas(padre, tamaño = 1) {
    const chispas = Array.from({ length: CHISPAS }, () => caja(padre, [0.14 * tamaño, 0.14 * tamaño, 0.14 * tamaño], color(DORADO, 1)))
    return (avance, [x, y, z] = [0, 0, 0]) => chispas.forEach((chispa, i) => {
        chispa.visible = avance > 0 && avance < 1
        const giro = (i / CHISPAS) * Math.PI * 2
        chispa.position.set(x + Math.cos(giro) * avance * tamaño, y + Math.sin(giro) * avance * tamaño, z + Math.sin(i * 3) * avance * tamaño)
    })
}

// Dos osos que se turnan para golpear
export function crearPelea(ring) {
    const osos = [crearOso(ring, 'normal', colores.rojo), crearOso(ring, 'bandana', colores.azul)]
    osos.forEach((oso, i) => {
        oso.piso = PISO
        oso.position.set(i ? 0.98 : -0.98, PISO, 0)
        oso.rotation.y = ((i ? -1 : 1) * Math.PI) / 2
    })
    const chispas = crearChispas(ring)

    return {
        mover(t, festejan) {
            const turno = t % RITMO
            const primero = Math.floor(t / RITMO) % 2
            const [pega, recibe] = [osos[primero], osos[1 - primero]]
            const golpe = turno / 0.42
            if (festejan) osos.forEach((oso) => gestos.festeja(oso, t))
            else {
                gestos.golpe(pega, t, golpe)
                gestos.dano(recibe, t, golpe * 1.6 - 0.6)
            }
            // Las chispas salen de la cara del que recibe
            chispas(festejan ? 0 : (turno - 0.2) / 0.5, [primero ? -0.5 : 0.5, PISO + 1.9, 0])
        },
    }
}
