// Dibuja el estadio en una imagen chiquita (320 x 180) que luego se agranda.
export const ANCHO = 320
export const ALTO = 180
const PISO = 122

const numeros = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export function mezclar(a, b, cuanto) {
    const x = numeros(a)
    const y = numeros(b)
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * cuanto).toString(16).padStart(2, '0')).join('')
}

export function bola(c, x, y, r, color, franja) {
    for (let j = -r; j <= r; j++) {
        const w = Math.floor(Math.sqrt(r * r - j * j + r * 0.6))
        c.fillStyle = '#1a1026'
        c.fillRect(x - w - 1, y + j, w * 2 + 3, 1)
        c.fillStyle = franja && Math.abs(j) > r / 2 ? '#fff4dc' : color
        c.fillRect(x - w, y + j, w * 2 + 1, 1)
    }
    c.fillStyle = '#1a1026'
    c.fillRect(x - 2, y - r - 1, 5, 1)
    c.fillRect(x - 2, y + r + 1, 5, 1)
    c.fillStyle = '#ffffff'
    c.fillRect(x - Math.ceil(r / 2), y - Math.ceil(r / 2), 2, 2)
}

export function caja(c, x, y, w, h, color, luz) {
    c.fillStyle = '#1a1026'
    c.fillRect(x, y, w, h)
    c.fillStyle = color
    c.fillRect(x + 1, y + 1, w - 2, h - 2)
    c.fillStyle = luz
    c.fillRect(x + 1, y + 1, w - 2, 1)
}

export function dado(c, x, y, t) {
    caja(c, x, y, 18, 18, '#fff4dc', '#ffffff')
    c.fillStyle = '#b81f4c'
    const puntos = t % 2 ? [[3, 3], [12, 12], [8, 8]] : [[3, 3], [12, 12], [12, 3], [3, 12]]
    puntos.forEach(([a, b]) => c.fillRect(x + a, y + b, 3, 3))
}

export function torre(c, x, base, pisos) {
    for (let i = 0; i < pisos; i++) {
        const y = base - (i + 1) * 7
        const mueve = i === 4 ? 4 : 0
        if (i % 2) {
            caja(c, x + mueve, y, 42, 7, '#d99a4e', '#f3c583')
        } else {
            for (let k = 0; k < 3; k++) if (!(i === 6 && k === 1)) caja(c, x + k * 14, y, 14, 7, '#c07f38', '#e9b56c')
        }
    }
}

export function maquina(c, x, y, t) {
    caja(c, x, y, 34, 62, '#33205c', '#6a45b0')
    caja(c, x + 3, y + 3, 28, 9, t % 4 < 2 ? '#ffd23f' : '#ff5a5f', '#ffffff')
    caja(c, x + 4, y + 15, 26, 20, '#0c1b33', '#3fe0d0')
    c.fillStyle = '#7dff9a'
    for (let i = 0; i < 4; i++) c.fillRect(x + 7 + i * 5 + (t % 2), y + 20, 3, 3)
    c.fillRect(x + 12 + (t % 6), y + 30, 5, 2)
    caja(c, x - 2, y + 38, 38, 8, '#4b3187', '#8c66d6')
    c.fillStyle = '#ff5a5f'
    c.fillRect(x + 6, y + 35, 3, 5)
    c.fillStyle = '#ffd23f'
    c.fillRect(x + 20, y + 40, 3, 3)
    c.fillRect(x + 26, y + 40, 3, 3)
}

function pisoTablero(c, a, b) {
    let y = PISO
    for (let fila = 0; y < ALTO; fila++) {
        const alto = 3 + fila * 2
        const ancho = 14 + fila * 7
        for (let k = -14; k < 14; k++) {
            c.fillStyle = (k + fila) & 1 ? a : b
            c.fillRect(160 + k * ancho, y, ancho, alto)
        }
        y += alto
    }
}

function pisoFuga(c, fondo, linea) {
    c.fillStyle = fondo
    c.fillRect(0, PISO, ANCHO, ALTO - PISO)
    c.fillStyle = linea
    for (let k = -14; k <= 14; k++) {
        for (let y = PISO; y < ALTO; y++) c.fillRect(Math.round(160 + k * (14 + (y - PISO) * 0.75)), y, 1, 1)
    }
    for (let i = 0, y = PISO; y < ALTO; i++, y += 2 + i * 2) c.fillRect(0, y, ANCHO, 1)
}

const pisos = {
    billar(c, e) {
        c.fillStyle = mezclar('#148a4e', e.b, 0.28)
        c.fillRect(0, PISO, ANCHO, ALTO - PISO)
        c.fillStyle = mezclar('#0f7440', e.b, 0.28)
        for (let y = PISO + 14; y < ALTO; y += 4) for (let x = (y % 8) * 2; x < ANCHO; x += 16) c.fillRect(x, y, 2, 1)
        caja(c, -2, PISO - 4, ANCHO + 4, 13, '#8a4b22', '#c27a3f')
        c.fillStyle = '#ffe684'
        for (let x = 20; x < ANCHO; x += 40) c.fillRect(x, PISO + 1, 4, 3)
        ;[2, 160, 318].forEach((x) => bola(c, x, PISO + 7, 8, '#0d0817'))
    },
    futbolin(c, e) {
        for (let i = 0; i < 16; i++) {
            c.fillStyle = mezclar(i & 1 ? '#2aa052' : '#23904a', e.b, 0.25)
            c.fillRect(i * 20, PISO, 20, ALTO - PISO)
        }
        c.fillStyle = '#ffffff'
        c.fillRect(0, PISO + 3, ANCHO, 2)
        for (let a = 0; a < 6.28; a += 0.02) c.fillRect(Math.round(160 + Math.cos(a) * 46), Math.round(158 + Math.sin(a) * 18), 2, 1)
    },
    jenga(c, e) {
        for (let y = PISO, i = 0; y < ALTO; y += 9, i++) {
            c.fillStyle = mezclar(i & 1 ? '#9a5f2c' : '#aa6d35', e.b, 0.28)
            c.fillRect(0, y, ANCHO, 9)
            c.fillStyle = '#4b2a16'
            c.fillRect(0, y, ANCHO, 1)
            for (let x = (i * 37) % 60; x < ANCHO; x += 60) c.fillRect(x, y, 1, 9)
        }
    },
    arcade(c, e) {
        pisoFuga(c, mezclar('#150a24', e.b, 0.22), mezclar(e.b, '#ffffff', 0.35))
    },
    mesa(c, e) {
        pisoTablero(c, mezclar('#fff4dc', e.b, 0.3), mezclar('#3a1a4a', e.b, 0.35))
    },
    arena(c, e) {
        pisoTablero(c, mezclar(e.b, '#ffffff', 0.12), mezclar(e.b, '#150a24', 0.45))
    },
}

// Cosas que se mueven, según el juego
const objetos = {
    billar(c, t) {
        const x = (t * 2) % 400 - 40
        bola(c, 112, 168, 6, '#ffd23f')
        bola(c, 206, 166, 6, '#3b82f6', true)
        bola(c, x, 156, 6, '#fff4dc')
        bola(c, 16, 62 + (t % 8 < 4 ? 0 : 1), 9, '#ef3e4a')
        bola(c, 304, 62 + (t % 8 < 4 ? 1 : 0), 9, '#9b5cf6', true)
    },
    futbolin(c, t) {
        ;[[138, 1], [184, -1]].forEach(([x0, s]) => {
            const x = x0 + Math.round(Math.sin(t / 5) * 10 * s)
            c.fillStyle = '#c9d3e6'
            c.fillRect(0, 136, ANCHO, 2)
            caja(c, x - 5, 130, 10, 18, s > 0 ? '#ff5a5f' : '#3b82f6', '#ffffff')
            bola(c, x, 127, 4, '#ffe0b5')
        })
        bola(c, 160 + Math.round(Math.sin(t / 4) * 110), 164, 5, '#ffffff')
        bola(c, 16, 62 + (t % 8 < 4 ? 0 : 1), 9, '#ffffff')
        bola(c, 304, 62 + (t % 8 < 4 ? 1 : 0), 9, '#ffffff')
    },
    jenga(c, t) {
        ;[[104, 62], [184, 60]].forEach(([x, y], i) => {
            caja(c, x, y + (((t >> 2) + i) % 2), 34, 9, '#d99a4e', '#f3c583')
        })
    },
    arcade(c, t) {
        maquina(c, 12, 72, t)
        maquina(c, 274, 72, t + 2)
        ;[[10, 46, '#ffd23f'], [296, 46, '#7dff9a']].forEach(([x, y, color], i) => {
            caja(c, x, y + (((t >> 2) + i) % 2) * 2, 14, 14, color, '#ffffff')
        })
    },
    mesa(c, t) {
        dado(c, 10, 54 + (t % 8 < 4 ? 0 : 2), t >> 3)
        dado(c, 292, 54 + (t % 8 < 4 ? 2 : 0), (t >> 3) + 1)
        ;[[120, '#ef3e4a'], [200, '#3b82f6']].forEach(([x, color]) => {
            caja(c, x - 7, 160, 15, 12, color, '#ffffff')
            bola(c, x, 155, 5, color)
        })
    },
    arena() {},
}

// Dibuja lo que no se mueve
function crearBase(color, escena) {
    const base = document.createElement('canvas')
    base.width = ANCHO
    base.height = ALTO
    const c = base.getContext('2d')
    const cielo = mezclar(color.fondo, '#0b0616', 0.45)
    const brillo = mezclar(color.fondo, color.b, 0.75)
    const tramado = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
    for (let y = 0; y < PISO; y++) {
        for (let x = 0; x < ANCHO; x++) {
            const angulo = Math.atan2(y - 90, x - 160)
            const rayo = Math.floor((angulo + Math.PI) / (Math.PI / 12)) & 1 ? 0.16 : 0
            const nivel = (y / PISO) * 0.7 + rayo
            const paso = Math.floor(nivel * 6 + tramado[(y % 4) * 4 + (x % 4)] / 16) / 6
            c.fillStyle = mezclar(cielo, brillo, Math.min(1, paso))
            c.fillRect(x, y, 1, 1)
        }
    }
    pisos[escena](c, color)
    return base
}

// Cada persona del público
function publico(c, color, t) {
    for (let fila = 0; fila < 3; fila++) {
        const tono = mezclar(color.fondo, '#0b0616', 0.75 - fila * 0.22)
        for (let k = 0; k < 34; k++) {
            const x = k * 10 - (fila % 2) * 5
            const salta = (k * 7 + fila * 3 + (t >> 1)) % 5 === 0 ? 2 : 0
            const y = 82 + fila * 12 - salta
            c.fillStyle = tono
            c.fillRect(x + 1, y, 6, 6)
            c.fillRect(x - 1, y + 6, 10, 18)
            if (salta) {
                c.fillRect(x - 2, y - 2, 2, 9)
                c.fillRect(x + 8, y - 2, 2, 9)
            }
        }
    }
    // Destellos de cámaras
    c.fillStyle = '#ffffff'
    const x = (t * 53) % ANCHO
    const y = 84 + (t * 17) % 30
    if (t % 3 === 0) {
        c.fillRect(x - 2, y, 5, 1)
        c.fillRect(x, y - 2, 1, 5)
    }
}

export function crearEscena(lienzo, color, escena) {
    const c = lienzo.getContext('2d')
    const base = crearBase(color, escena)
    return (t) => {
        c.drawImage(base, 0, 0, ANCHO, PISO, 0, 0, ANCHO, PISO)
        publico(c, color, t)
        c.drawImage(base, 0, PISO - 4, ANCHO, ALTO - PISO + 4, 0, PISO - 4, ANCHO, ALTO - PISO + 4)
        // Las torres de jenga son más altas que el piso
        if (escena === 'jenga') {
            torre(c, 8, PISO + 12, 11)
            torre(c, 270, PISO + 12, 11)
        }
        objetos[escena](c, t)
    }
}
