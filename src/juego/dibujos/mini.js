// Osos chiquitos (32 x 34) para ver la oficina desde arriba.
// mira: 'abajo' (de frente), 'arriba' (de espaldas) o 'lado' (hacia la derecha)
import { mezclar } from './estadio.js'

export const ANCHO = 32
export const ALTO = 34
const OJO = '#2a1410'
const guardados = new Map()

export function mini(oso, color, mira, gesto = '', manos = 0) {
    const clave = [oso.nombre, color.b, mira, gesto, manos].join()
    if (!guardados.has(clave)) guardados.set(clave, dibujar(oso, color, mira, gesto, manos))
    return guardados.get(clave)
}

function dibujar(oso, color, mira, gesto, manos) {
    const lienzo = document.createElement('canvas')
    lienzo.width = ANCHO
    lienzo.height = ALTO
    const c = lienzo.getContext('2d')
    const p = (x, y, tono, w = 1, h = 1) => {
        c.fillStyle = tono
        c.fillRect(x, y, w, h)
    }
    const tela = [mezclar(color.b, '#1a1026', 0.7), mezclar(color.b, '#1a1026', 0.4), mezclar(color.b, '#1a1026', 0.2), color.b, mezclar(color.b, '#ffffff', 0.3)]
    // Paleta: borde, sombra oscura, sombra, base y luz
    const redondo = (cx, cy, rx, ry, tonos) => {
        for (const [extra, borde] of [[1, true], [0, false]]) {
            for (let y = -ry - extra; y <= ry + extra; y++) {
                const w = Math.round((rx + extra) * Math.sqrt(Math.max(0, 1 - (y / (ry + extra + 0.4)) ** 2)))
                p(cx - w, cy + y, borde ? tonos[0] : tonos[y > ry * 0.45 ? 2 : 3], w * 2 + 1)
            }
        }
        if (rx > 4) p(cx - Math.round(rx / 2), cy - ry + 2, tonos[4], 3, 2)
    }

    const pelo = oso.pelo
    const patas = oso.patas ?? pelo
    const orejas = oso.orejas ?? pelo
    const lado = mira === 'lado'
    const espaldas = mira === 'arriba'
    const serio = oso.serio

    // Cuerpo con camisa del color del equipo
    redondo(16, 26, 7, 5, tela)
    if (!espaldas) {
        const x = lado ? 18 : 15
        p(x - 2, 21, '#ffffff', 7, 2)
        p(x, 22, tela[1], 3, 6)
    }
    redondo(8, 26 - (manos % 2), 2, 2, patas)
    redondo(24, 26 - ((manos + 1) % 2), 2, 2, patas)

    // Cabeza
    for (const x of lado ? [8, 21] : [8, 24]) {
        redondo(x, 6, 3, 3, orejas)
        if (!espaldas) p(x - 1, 5, (oso.adentro ?? oso.claro)[2], 3, 3)
    }
    redondo(16, 13, 9, 8, pelo)

    if (!espaldas) {
        const [a, b, hocico] = lado ? [16, 22, 21] : [11, 20, 16]
        if (oso.ojeras) {
            redondo(a, 13, 2, 2, [oso.ojeras[2], '', oso.ojeras[2], oso.ojeras[2], ''])
            redondo(b + 1, 13, 2, 2, [oso.ojeras[2], '', oso.ojeras[2], oso.ojeras[2], ''])
        }
        for (let y = -2; y <= 2; y++) p(hocico - (Math.abs(y) === 2 ? 2 : 4), 17 + y, oso.claro[3], Math.abs(y) === 2 ? 5 : 9)
        p(hocico - 1, 15, OJO, 3, 2)
        if (gesto === 'feliz') {
            p(hocico - 1, 18, OJO, 3, 2)
            p(hocico, 19, '#ff7a8a')
        } else p(serio ? hocico - 2 : hocico, 18, OJO, serio ? 5 : 1)
        const ojo = oso.ojeras ? '#ffffff' : OJO
        for (const x of [a, b]) {
            if (gesto === 'dormido' || gesto === 'parpadeo') p(x - 1, 13, ojo, 3)
            else if (gesto === 'feliz') {
                p(x - 1, 13, ojo)
                p(x, 12, ojo)
                p(x + 1, 13, ojo)
            } else {
                p(x - 1, 12, OJO, 3, 3)
                p(x - 1, 12, '#ffffff')
            }
        }
        if (serio) {
            p(a - 3, 9, pelo[0], 3, 2)
            p(a, 10, pelo[0], 2, 2)
            p(b + 1, 9, pelo[0], 3, 2)
            p(b - 1, 10, pelo[0], 2, 2)
        } else {
            p(a - 3, 16, '#f29a93', 2)
            p(b + 2, 16, '#f29a93', 2)
        }
    }

    // Accesorios
    if (oso.ropa === 'cinta') {
        p(8, 7, tela[2], 17, 3)
        p(8, 7, tela[3], 17, 1)
        const x = espaldas ? 14 : 3
        p(x, 7, tela[0], 5, 5)
        p(x + 1, 8, tela[3], 3, 2)
        p(x, 11, tela[2], 2, 3)
    }
    if (oso.ropa === 'lentes' && !espaldas) {
        for (const x of lado ? [16, 22] : [11, 20]) {
            c.strokeStyle = tela[3]
            c.strokeRect(x - 2.5, 10.5, 6, 6)
        }
        p(lado ? 19 : 15, 12, tela[3], 2)
    }
    if (oso.ropa === 'gorra') {
        redondo(16, 7, 8, 4, tela)
        if (!espaldas) {
            p(lado ? 18 : 9, 10, tela[0], lado ? 11 : 15, 2)
            p(lado ? 18 : 10, 10, tela[2], lado ? 10 : 13, 1)
        }
    }
    if (oso.ropa === 'corona') {
        p(10, 2, '#8a5208', 13, 6)
        p(11, 4, '#ffd23f', 11, 3)
        for (const x of [11, 16, 21]) p(x - (x === 21 ? 1 : 0), 1, '#ffd23f', 2, 4)
        p(16, 5, tela[3], 2, 2)
    }
    if (oso.ropa === 'bufanda') {
        p(10, 21, tela[1], 13, 3)
        p(10, 21, tela[3], 13, 2)
    }
    return lienzo
}
