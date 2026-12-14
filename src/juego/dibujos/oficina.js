// La sala de descanso de la oficina (320 x 180)
import { bola, caja, maquina } from './estadio.js'

export const ANCHO = 320
export const ALTO = 180
export const SUELO = 108

const ventanas = [[44, 26], [216, 26]]
const VIDRIO = 60

function planta(c, x, base) {
    c.fillStyle = '#3d6b34'
    for (const [dx, alto, lado] of [[-9, 24, -1], [-4, 32, -1], [0, 36, 1], [5, 30, 1], [10, 22, 1]]) {
        for (let j = 0; j < alto; j++) {
            c.fillStyle = j % 5 < 2 ? '#4f8a43' : '#3d6b34'
            const w = 2 + Math.round(3 * Math.sin((j / alto) * Math.PI))
            c.fillRect(x + Math.round((dx * j) / alto) - (lado < 0 ? w : 0), base - 12 - j, w, 1)
        }
    }
    caja(c, x - 8, base - 14, 17, 15, '#c2693f', '#e08c5c')
}

function crearBase() {
    const base = document.createElement('canvas')
    base.width = ANCHO
    base.height = ALTO
    const c = base.getContext('2d')
    // Pared
    c.fillStyle = '#f1dfb9'
    c.fillRect(0, 0, ANCHO, SUELO)
    c.fillStyle = '#ead4a6'
    for (let x = 0; x < ANCHO; x += 16) c.fillRect(x, 0, 8, SUELO)
    c.fillStyle = '#c99f68'
    c.fillRect(0, SUELO - 26, ANCHO, 26)
    c.fillStyle = '#b78a52'
    for (let x = 4; x < ANCHO; x += 20) c.fillRect(x, SUELO - 21, 14, 16)
    c.fillStyle = '#8a5a30'
    c.fillRect(0, SUELO - 28, ANCHO, 3)
    c.fillRect(0, SUELO - 3, ANCHO, 4)
    // Piso de alfombra
    for (let y = SUELO + 1, fila = 0; y < ALTO; y += 12, fila++) {
        for (let k = 0; k < 14; k++) {
            c.fillStyle = (fila + k) & 1 ? '#8da7a0' : '#97b1a9'
            c.fillRect(k * 24, y, 24, 12)
        }
    }
    c.fillStyle = '#7f988f'
    for (let i = 0; i < 220; i++) c.fillRect((i * 71) % ANCHO, SUELO + 3 + ((i * 41) % 68), 2, 1)
    return base
}

function ventana(c, x, y, t) {
    caja(c, x - 3, y - 3, VIDRIO + 6, 62, '#8a5a30', '#b98552')
    c.fillStyle = '#9ed8f0'
    c.fillRect(x, y, VIDRIO, 56)
    c.save()
    c.beginPath()
    c.rect(x, y, VIDRIO, 56)
    c.clip()
    c.fillStyle = '#ffffff'
    for (let i = 0; i < 2; i++) {
        const n = x - 24 + ((Math.floor(t / 3) + i * 62) % 120)
        c.fillRect(n, y + 8 + i * 9, 20, 4)
        c.fillRect(n + 4, y + 5 + i * 9, 11, 4)
    }
    // Edificios
    for (let i = 0; i < 8; i++) {
        const alto = 18 + ((i * 17) % 24)
        c.fillStyle = ['#7aa6c2', '#6890ad', '#88b3cc'][i % 3]
        c.fillRect(x + i * 12 - 2, y + 56 - alto, 11, alto)
        c.fillStyle = '#ffe9a8'
        for (let v = 0; v < alto - 6; v += 5) if ((i + v) % 3) c.fillRect(x + i * 12 + (v % 2 ? 1 : 5), y + 60 - alto + v, 2, 2)
    }
    c.restore()
    c.fillStyle = '#8a5a30'
    c.fillRect(x + VIDRIO / 2 - 1, y, 3, 56)
    c.fillRect(x, y + 27, VIDRIO, 2)
    // Persiana
    for (let i = 0; i < 3; i++) caja(c, x - 1, y - 2 + i * 4, VIDRIO + 2, 4, '#f7ecd2', '#ffffff')
}

// Mueble bajo con puertas
function mueble(c, x, ancho, puertas) {
    const w = Math.floor((ancho - 4) / puertas)
    caja(c, x, 80, ancho, 34, '#a8703f', '#c98f58')
    for (let i = 0; i < puertas; i++) caja(c, x + 2 + i * w, 86, w - 1, 24, '#b98149', '#d6a068')
    caja(c, x - 3, 75, ancho + 6, 7, '#efe6d6', '#ffffff')
}

// Café y tazas
function cafe(c, t) {
    mueble(c, 48, 40, 2)
    caja(c, 49, 52, 20, 24, '#3a3542', '#645d70')
    caja(c, 52, 64, 14, 9, '#171420', '#2d2836')
    caja(c, 56, 67, 7, 7, '#ffffff', '#ffffff')
    c.fillStyle = t % 6 < 3 ? '#ff5a5f' : '#7dff9a'
    c.fillRect(63, 55, 3, 3)
    c.fillStyle = '#ffffff'
    for (let i = 0; i < 3; i++) c.fillRect(59 + Math.round(Math.sin((t + i * 4) / 2) * 2), 62 - ((t + i * 5) % 14), 2, 2)
    for (let i = 0; i < 2; i++) caja(c, 72 + i * 9, 69, 7, 7, ['#ef3e4a', '#3b82f6'][i], '#ffffff')
}

// Microondas y fruta
function microondas(c, t) {
    mueble(c, 220, 40, 2)
    caja(c, 221, 58, 28, 18, '#d8d3cc', '#f4f1ec')
    caja(c, 224, 61, 16, 12, t % 40 < 24 ? '#e0a03c' : '#26323c', '#4a5f6e')
    c.fillStyle = '#7dff9a'
    c.fillRect(243, 61, 4, 3)
    bola(c, 256, 72, 3, '#ef3e4a')
}

// Impresora, sobre el mueble del centro
function impresora(c, t) {
    mueble(c, 114, 92, 4)
    caja(c, 136, 58, 48, 18, '#c9ced6', '#f1f4f6')
    caja(c, 142, 48, 36, 11, '#8a95a5', '#aeb6c2')
    caja(c, 144, 64, 32, 5, '#2a2433', '#4a4258')
    const hoja = Math.min(9, t % 24)
    c.fillStyle = '#ffffff'
    c.fillRect(148, 67, 24, hoja)
    c.fillStyle = t % 24 < 10 ? '#ffd23f' : '#7dff9a'
    c.fillRect(178, 61, 3, 3)
}

// Corcho con notas
function corcho(c) {
    caja(c, 283, 30, 34, 26, '#c98f58', '#e0b07c')
    ;[['#ffe9a8', 286, 33], ['#ff8ab0', 297, 35], ['#b8f3ff', 307, 33], ['#7dff9a', 288, 44], ['#ffffff', 301, 45]].forEach(([tono, x, y]) => {
        c.fillStyle = tono
        c.fillRect(x, y, 7, 7)
        c.fillStyle = '#d5303c'
        c.fillRect(x + 3, y, 1, 1)
    })
}

function dispensador(c, x, t) {
    caja(c, x, 78, 20, 40, '#eef3f6', '#ffffff')
    caja(c, x + 2, 52, 16, 27, '#7fd0f2', '#c4ecfb')
    c.fillStyle = '#ffffff'
    c.fillRect(x + 7, 74 - ((t * 2) % 18), 3, 3)
    c.fillRect(x + 11, 70 - ((t + 6) % 14), 2, 2)
    c.fillStyle = '#3b82f6'
    c.fillRect(x + 5, 88, 4, 3)
    c.fillStyle = '#ef3e4a'
    c.fillRect(x + 11, 88, 4, 3)
}

function expendedora(c, x, t) {
    caja(c, x, 58, 36, 64, '#c2452d', '#e26a4f')
    caja(c, x + 3, 62, 22, 44, '#2a2433', '#4a4258')
    const tonos = ['#ffd23f', '#3fe0d0', '#ff8ab0', '#7dff9a']
    for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) {
        c.fillStyle = tonos[(f + k) % 4]
        c.fillRect(x + 6 + k * 6, 65 + f * 10, 4, 7)
    }
    c.fillStyle = t % 8 < 4 ? '#7dff9a' : '#ffd23f'
    c.fillRect(x + 28, 68, 4, 6)
    caja(c, x + 4, 109, 20, 8, '#1a1026', '#3a3346')
}

// Mesa con pizza, computadora y café
function mesa(c, t) {
    c.fillStyle = 'rgb(0 0 0 / .18)'
    c.fillRect(112, 168, 96, 5)
    for (const x of [120, 194]) caja(c, x, 152, 7, 20, '#6e3d18', '#8a5530')
    caja(c, 108, 144, 104, 11, '#b0703a', '#d89c60')
    // Pizza
    caja(c, 116, 138, 30, 8, '#e8d4a8', '#fff3d6')
    caja(c, 118, 134, 26, 6, '#e0a03c', '#f5c96a')
    c.fillStyle = '#d5303c'
    for (const x of [122, 129, 136]) c.fillRect(x, 135, 4, 2)
    // Computadora
    caja(c, 154, 124, 28, 19, '#4a5361', '#8a95a5')
    caja(c, 156, 126, 24, 14, '#16324a', '#3fa7d6')
    c.fillStyle = '#7dff9a'
    for (let i = 0; i < 3; i++) c.fillRect(159, 129 + i * 4, 5 + ((t + i * 5) % 13), 2)
    caja(c, 150, 142, 36, 4, '#aeb6c2', '#e3e8ee')
    // Taza
    caja(c, 194, 137, 9, 9, '#ffffff', '#ffffff')
    c.fillStyle = '#ffffff'
    for (let i = 0; i < 2; i++) c.fillRect(197 + Math.round(Math.sin((t + i * 5) / 2) * 2), 134 - ((t + i * 6) % 12), 2, 2)
}

export function crearOficina(lienzo, conMesa) {
    const c = lienzo.getContext('2d')
    const base = crearBase()
    return (t) => {
        c.drawImage(base, 0, 0)
        ventanas.forEach(([x, y], i) => ventana(c, x, y, t + i * 40))
        // Reloj: siempre es la hora del descanso
        bola(c, 24, 42, 10, '#ffffff')
        c.fillStyle = '#1a1026'
        c.fillRect(24, 35, 1, 8)
        c.fillRect(24, 42, t % 2 ? 6 : 5, 1)
        corcho(c)
        cafe(c, t)
        impresora(c, t)
        microondas(c, t)
        dispensador(c, 90, t)
        expendedora(c, 6, t)
        maquina(c, 280, 60, t)
        planta(c, 270, 122)
        if (conMesa) {
            // Al fondo, para que las sillas queden delante
            c.save()
            c.translate(0, -28)
            mesa(c, t)
            c.restore()
        }
    }
}
