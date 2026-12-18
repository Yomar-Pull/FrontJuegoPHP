// Dibuja el cartel de cada juego (96 x 168) con los osos jugando.
import { bola, caja, dado, maquina, mezclar, torre } from './estadio.js'
import { animaciones, cuadro } from './oso.js'
import { osos } from './osos.js'
import { colores } from './personajes.js'

export const ANCHO = 96
export const ALTO = 168

const cielos = {
    billar: ['#0c3527', '#27a06a'],
    futbolin: ['#123a66', '#62b7e8'],
    jenga: ['#74300f', '#f2a552'],
    arcade: ['#0d2038', '#2fb8b0'],
    monopolio: ['#74191f', '#f07f55'],
}

// Colores para los juegos nuevos: cambian según el juego
const paletas = [
    ['#7a4a0c', '#ffd667'],
    ['#123a66', '#62b7e8'],
    ['#0c3527', '#37b378'],
    ['#74191f', '#f07f55'],
    ['#0d3440', '#3fc7bd'],
    ['#6b2f0c', '#f5ad5a'],
]
const claves = Object.keys(osos)
// Con ids seguidos salen colores y osos distintos
const paletaDe = (v) => paletas[(v + Math.floor(v / 6)) % 6]
const osoDe = (v, n) => claves[(v + Math.floor(v / 6) + n) % claves.length]

// x, y es el punto donde pisa el oso
function oso(c, clave, animacion, n, x, y, { grande = 1, espejo = false, color = colores.rojo } = {}) {
    const dibujo = cuadro(animacion, n % animaciones[animacion].poses.length, color, osos[clave])
    c.save()
    c.translate(Math.round(x), Math.round(y))
    c.scale(espejo ? -grande : grande, grande)
    c.drawImage(dibujo, -28, -59)
    c.restore()
}

function palo(c, x0, y0, x1, y1, color, grueso) {
    const pasos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (const [tono, g] of [['#1a1026', grueso + 2], [color, grueso]]) {
        c.fillStyle = tono
        for (let i = 0; i <= pasos; i++) c.fillRect(Math.round(x0 + ((x1 - x0) * i) / pasos - g / 2), Math.round(y0 + ((y1 - y0) * i) / pasos - g / 2), g, g)
    }
}

function billete(c, x, y) {
    caja(c, x, y, 18, 10, '#58b368', '#9be0a5')
    c.fillStyle = '#1f6b34'
    c.fillRect(x + 7, y + 3, 4, 4)
}

function casa(c, x, y, color) {
    caja(c, x, y + 8, 18, 14, color, '#ffffff')
    for (let i = 0; i < 9; i++) {
        c.fillStyle = '#1a1026'
        c.fillRect(x + 8 - i, y + i, 2 + i * 2, 1)
    }
    c.fillStyle = '#ffe684'
    c.fillRect(x + 7, y + 14, 4, 5)
}

function marciano(c, x, y, color) {
    c.fillStyle = color
    c.fillRect(x + 2, y, 6, 2)
    c.fillRect(x, y + 2, 10, 4)
    c.fillRect(x, y + 6, 2, 2)
    c.fillRect(x + 8, y + 6, 2, 2)
    c.fillStyle = '#0d2038'
    c.fillRect(x + 2, y + 3, 2, 2)
    c.fillRect(x + 6, y + 3, 2, 2)
}

const palos = {
    corazon: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
    diamante: ['...#...', '..###..', '.#####.', '.#####.', '..###..', '...#...'],
    pica: ['...#...', '..###..', '.#####.', '#######', '.##.##.', '..###..'],
}

function carta(c, x, y, palo, g = 1) {
    caja(c, x, y, 17 * g, 24 * g, '#fff8e8', '#ffffff')
    c.fillStyle = palo === 'pica' ? '#241b2e' : '#d5303c'
    palos[palo].forEach((fila, j) => [...fila].forEach((letra, i) => letra === '#' && c.fillRect(x + (5 + i) * g, y + (9 + j) * g, g, g)))
    c.fillRect(x + 2 * g, y + 2 * g, 2 * g, 4 * g)
    c.fillRect(x + 13 * g, y + 18 * g, 2 * g, 4 * g)
}

function ficha(c, x, y, color) {
    caja(c, x - 6, y - 8, 13, 9, color, '#ffffff')
    bola(c, x, y - 13, 4, color)
}

function vaso(c, x, y, color) {
    for (let i = 0; i < 14; i++) {
        const w = 5 + Math.floor(i / 4)
        c.fillStyle = '#1a1026'
        c.fillRect(x - w - 1, y - 14 + i, w * 2 + 2, 1)
        c.fillStyle = i < 2 ? '#ffffff' : color
        c.fillRect(x - w, y - 14 + i, w * 2, 1)
    }
    c.fillStyle = '#1a1026'
    c.fillRect(x - 6, y - 15, 12, 1)
}

function circulo(c, x, y, r, color) {
    c.fillStyle = color
    for (let j = -r; j <= r; j++) {
        const w = Math.round(Math.sqrt(r * r - j * j))
        c.fillRect(x - w, y + j, w * 2 + 1, 1)
    }
}

const sube = (t, fase = 0) => ((t + fase) % 8 < 4 ? 0 : 2)

const carteles = {
    billar(c, t) {
        palo(c, 90, 20, 8, 118, '#e0a45c', 3)
        bola(c, 20, 26, 12, '#1d1726')
        c.fillStyle = '#ffffff'
        c.fillRect(17, 23, 7, 7)
        c.fillStyle = '#1a1026'
        c.fillRect(19, 24, 3, 2)
        c.fillRect(19, 27, 3, 2)
        bola(c, 66, 22 + sube(t), 9, '#ffd23f', true)
        bola(c, 84, 54 + sube(t, 4), 7, '#ef3e4a')
        bola(c, 12, 58 + sube(t, 2), 7, '#3b82f6', true)
        caja(c, -2, 146, 100, 26, '#8a4b22', '#c27a3f')
        caja(c, -2, 152, 100, 26, '#148a4e', '#2aa866')
        oso(c, 'audifonos', 'musculos', Math.floor(t / 2), 46, 156, { grande: 2 })
        bola(c, 10 + ((t * 3) % 110), 161, 5, '#fff4dc')
    },
    futbolin(c, t) {
        for (let i = 0; i < 6; i++) {
            c.fillStyle = i & 1 ? '#2aa052' : '#23904a'
            c.fillRect(0, 60 + i * 18, ANCHO, 18)
        }
        c.fillStyle = '#ffffff'
        c.fillRect(0, 60, ANCHO, 2)
        for (let g = 0; g < 6.28; g += 0.03) c.fillRect(Math.round(48 + Math.cos(g) * 26), Math.round(114 + Math.sin(g) * 18), 1, 1)
        // Los osos son los muñecos de la mesa
        ;[['bandana', 62, 0, colores.azul, false], ['normal', 112, 2, colores.rojo, true], ['gorra', 162, 4, colores.azul, false]].forEach(([clave, y, fase, color, espejo]) => {
            const x = 48 + Math.round(Math.sin(t / 4 + fase) * 16)
            palo(c, -2, y - 13, 98, y - 13, '#aeb9cc', 3)
            oso(c, clave, 'guardia', t, x, y, { color, espejo })
            caja(c, x - 15, y - 17, 4, 9, '#1a1026', '#5b6478')
            caja(c, x + 13, y - 17, 4, 9, '#1a1026', '#5b6478')
        })
        bola(c, 48 + Math.round(Math.sin(t / 3) * 38), 132 + Math.round(Math.cos(t / 5) * 10), 6, '#ffffff')
    },
    jenga(c, t) {
        caja(c, -2, 156, 100, 14, '#6e3d18', '#a5683b')
        torre(c, 46 + (t % 4 < 2 ? 0 : 1), 157, 17)
        caja(c, 30, 98 + sube(t), 26, 8, '#e9b56c', '#ffdca0')
        oso(c, 'normal', 'salto', 6, 64, 44 - sube(t, 2), {})
        oso(c, 'gorra', 'gancho', t % 12 < 6 ? 0 : 3, 22, 157, { color: colores.azul })
        caja(c, 8, 30 + sube(t, 4), 22, 8, '#c07f38', '#e9b56c')
        caja(c, 4, 70 + sube(t, 1), 20, 8, '#d99a4e', '#f3c583')
        caja(c, 18, 52 + sube(t, 5), 8, 8, '#e9b56c', '#ffdca0')
    },
    arcade(c, t) {
        for (let i = 0; i < 4; i++) marciano(c, 10 + i * 20 + (t % 8 < 4 ? 0 : 3), 8, ['#7dff9a', '#ffd23f', '#ff5a5f', '#6fe3ff'][i])
        c.fillStyle = '#0a1526'
        c.fillRect(0, 150, ANCHO, 18)
        c.save()
        c.translate(14, 26)
        c.scale(2, 2)
        maquina(c, 0, 0, t)
        c.restore()
        oso(c, 'lentes', 'rapidos', t, 34, 163, {})
        oso(c, 'bandana', 'celebra', t, 76, 165, { color: colores.verde, espejo: true })
    },
    monopolio(c, t) {
        billete(c, 4, 14 + sube(t))
        billete(c, 70, 26 + sube(t, 3))
        billete(c, 34, 6 + sube(t, 5))
        billete(c, 72, 62 + sube(t, 1))
        billete(c, 2, 56 + sube(t, 6))
        caja(c, -2, 148, 100, 24, '#f3e3bf', '#ffffff')
        for (let i = 0; i < 5; i++) caja(c, -2 + i * 20, 148, 21, 8, ['#8a4b22', '#6fc3ef', '#ef3e4a', '#ffd23f', '#2fbf5b'][i], '#ffffff')
        casa(c, 74, 128, '#ef3e4a')
        casa(c, 4, 130, '#2fbf5b')
        oso(c, 'corona', 'celebra', Math.floor(t / 2), 46, 158, { grande: 2, color: colores.azul })
        dado(c, 6, 148 - sube(t), t >> 3)
        dado(c, 72, 148 - sube(t, 4), (t >> 3) + 1)
    },
    // Escenas para los juegos nuevos, según su tipo
    mesa(c, t, v) {
        c.save()
        c.translate(14, 14)
        c.scale(2, 2)
        dado(c, 0, t % 8 < 4 ? 0 : 1, t >> 3)
        dado(c, 17, t % 8 < 4 ? 13 : 12, (t >> 3) + 1)
        c.restore()
        oso(c, osoDe(v, 0), 'guardia', t, 22, 130)
        oso(c, osoDe(v, 1), 'guardia', t + 4, 74, 130, { espejo: true, color: colores.azul })
        caja(c, -2, 126, 100, 46, '#8a4b22', '#c27a3f')
        for (let f = 0; f < 3; f++) for (let k = 0; k < 8; k++) {
            c.fillStyle = (f + k) & 1 ? '#fff4dc' : '#c2452d'
            c.fillRect(k * 12, 131 + f * 12, 12, 12)
        }
        ficha(c, 18, 152, '#ef3e4a')
        ficha(c, 42 + (t % 16 < 8 ? 0 : 12), 164 - sube(t), '#3b82f6')
        ficha(c, 78, 148, '#2fbf5b')
    },
    cartas(c, t, v) {
        carta(c, 4, 10 + sube(t), 'corazon', 2)
        carta(c, 58, 6 + sube(t, 4), 'pica', 2)
        carta(c, 31, 22 + sube(t, 2), 'diamante', 2)
        caja(c, -2, 148, 100, 24, '#1d6b45', '#37a06d')
        oso(c, osoDe(v, 0), 'celebra', Math.floor(t / 2), 46, 160, { grande: 2 })
        carta(c, 2, 142 - sube(t), 'diamante')
        carta(c, 14, 146 - sube(t, 3), 'pica')
        carta(c, 76, 140 - sube(t, 5), 'corazon')
    },
    pelota(c, t, v) {
        caja(c, -2, 122, 100, 50, '#2f9a58', '#62c987')
        c.fillStyle = '#ffffff'
        c.fillRect(0, 128, ANCHO, 2)
        // Red
        for (let x = 0; x <= ANCHO; x += 6) c.fillRect(x, 88, 1, 36)
        for (let y = 88; y <= 124; y += 6) c.fillRect(0, y, ANCHO, 1)
        caja(c, -2, 84, 100, 5, '#fff4dc', '#ffffff')
        oso(c, osoDe(v, 0), 'salto', 6, 66, 74 - sube(t), { espejo: true, color: colores.azul })
        oso(c, osoDe(v, 1), 'patada', t % 14 < 7 ? 0 : 3, 28, 162)
        const salto = Math.abs(Math.sin(t / 4))
        bola(c, 76, 148 - Math.round(salto * 46), 10, '#ffffff')
        c.fillStyle = '#ff5a5f'
        c.fillRect(72, 147 - Math.round(salto * 46), 9, 3)
    },
    punteria(c, t, v) {
        ;[['#1a1026', 37], ['#fff4dc', 36], ['#d5303c', 29], ['#fff4dc', 21], ['#2f7fd0', 14], ['#ffd23f', 6]].forEach(([color, r]) => circulo(c, 48, 46, r, color))
        const dardo = (x, y) => {
            palo(c, x, y, x + 13, y + 13, '#c9d3e6', 2)
            caja(c, x + 11, y + 11, 9, 9, '#2fbf5b', '#8ff0ae')
        }
        dardo(49, 47)
        dardo(30, 30)
        const vuela = t % 10
        if (vuela < 6) dardo(70 - vuela * 4, 92 - vuela * 6)
        else dardo(54, 62)
        caja(c, -2, 152, 100, 20, '#8a4b22', '#c27a3f')
        oso(c, osoDe(v, 0), 'golpe', vuela < 3 ? 3 : 0, 24, 162)
        oso(c, osoDe(v, 3), 'celebra', t, 72, 164, { espejo: true, color: colores.azul })
    },
    videojuego(c, t, v) {
        caja(c, 6, 12, 84, 62, '#2b2433', '#5b5166')
        caja(c, 11, 17, 74, 48, '#16324a', '#6fe3ff')
        c.fillStyle = '#2fbf5b'
        c.fillRect(12, 56, 72, 8)
        c.fillStyle = '#ffd23f'
        ;[24, 44, 64].forEach((x, i) => (t + i * 3) % 12 < 9 && c.fillRect(x, 34, 5, 5))
        const x = 14 + ((t * 3) % 64)
        c.fillStyle = '#ff5a5f'
        c.fillRect(x, 48 - Math.round(Math.abs(Math.sin(t / 2)) * 12), 7, 8)
        caja(c, 34, 74, 28, 6, '#2b2433', '#5b5166')
        caja(c, 2, 80, 92, 10, '#8a4b22', '#c27a3f')
        caja(c, -2, 150, 100, 22, '#74331a', '#b0603a')
        oso(c, osoDe(v, 0), 'celebra', t, 24, 152, {})
        oso(c, osoDe(v, 1), 'celebra', t + 4, 72, 152, { espejo: true, color: colores.azul })
        // Mando
        caja(c, 28, 148, 40, 16, '#3a3346', '#6c617d')
        c.fillStyle = '#ffffff'
        c.fillRect(34, 154, 8, 3)
        c.fillRect(37, 151, 3, 8)
        c.fillStyle = '#ff5a5f'
        c.fillRect(56, 151, 4, 4)
        c.fillStyle = '#ffd23f'
        c.fillRect(60, 156, 4, 4)
    },
    destreza(c, t, v) {
        caja(c, -2, 152, 100, 20, '#8a4b22', '#c27a3f')
        const tonos = ['#ef3e4a', '#ffd23f', '#3b82f6', '#2fbf5b']
        for (let fila = 0; fila < 4; fila++) for (let k = 0; k <= fila; k++) vaso(c, 60 + k * 15 - fila * 7, 100 + fila * 17 + 1, tonos[(fila + k) % 4])
        vaso(c, 60 + (t % 8 < 4 ? 0 : 2), 78, '#fff4dc')
        oso(c, osoDe(v, 0), 'celebra', t % 8 < 4 ? 1 : 3, 20, 156)
        oso(c, osoDe(v, 2), 'salto', 6, 34, 62 - sube(t), { color: colores.azul })
        vaso(c, 14, 78 + sube(t, 2), '#ef3e4a')
        vaso(c, 82, 30 + sube(t, 5), '#ffd23f')
        vaso(c, 84, 60 + sube(t, 1), '#3b82f6')
        bola(c, 12, 24 + sube(t, 4), 7, '#2fbf5b')
    },
    // Una copa, para los que no tienen tipo
    otro(c, t, v) {
        caja(c, 16, 18, 64, 22, '#eeb022', '#ffe88a')
        c.fillStyle = '#b97a12'
        c.fillRect(21, 23, 6, 11)
        c.fillRect(69, 23, 6, 11)
        caja(c, 28, 10, 40, 40, '#ffd23f', '#fff3b8')
        caja(c, 42, 49, 12, 14, '#eeb022', '#ffd23f')
        caja(c, 30, 62, 36, 14, '#8a4b22', '#c27a3f')
        c.fillStyle = '#ffffff'
        c.fillRect(32 + (t % 10) * 3, 15, 3, 24)
        caja(c, -2, 150, 100, 22, '#8a4b22', '#c27a3f')
        oso(c, osoDe(v, 4), 'celebra', t, 22, 128, {})
        oso(c, osoDe(v, 2), 'celebra', t + 3, 78, 128, { color: colores.azul, espejo: true })
        oso(c, osoDe(v, 0), 'celebra', t + 5, 48, 164, { color: colores.verde })
    },
}

function crearCielo(estilo, variante) {
    const base = document.createElement('canvas')
    base.width = ANCHO
    base.height = ALTO
    const c = base.getContext('2d')
    const [oscuro, claro] = cielos[estilo] ?? paletaDe(variante)
    const tramado = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
    for (let y = 0; y < ALTO; y++) {
        for (let x = 0; x < ANCHO; x++) {
            const angulo = Math.atan2(y - 130, x - 48)
            const rayo = Math.floor((angulo + Math.PI) / (Math.PI / 10)) & 1 ? 0.14 : 0
            const estallido = Math.hypot(x - 48, y - 140) < 44 + 12 * Math.cos(angulo * 12) ? 0.3 : 0
            const nivel = (y / ALTO) * 0.65 + rayo + estallido
            c.fillStyle = mezclar(oscuro, claro, Math.min(1, Math.floor(nivel * 6 + tramado[(y % 4) * 4 + (x % 4)] / 16) / 6))
            c.fillRect(x, y, 1, 1)
        }
    }
    return base
}

export function crearCartel(lienzo, estilo, variante) {
    const c = lienzo.getContext('2d')
    const cielo = crearCielo(estilo, variante)
    c.imageSmoothingEnabled = false
    return (t) => {
        c.drawImage(cielo, 0, 0)
        carteles[estilo](c, t, variante)
    }
}
