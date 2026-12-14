// La ciudad de afuera, vista desde arriba: techos, calles, sombras y un parque
const CALLE = 26
const VEREDA = 5
export const SOMBRA = 0.62

// Siempre da el mismo número para el mismo lugar
const azar = (n) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5) % 1
const entre = (n, a, b) => a + Math.floor(azar(n) * (b - a + 1))

function capa(W, H) {
    const lienzo = document.createElement('canvas')
    lienzo.width = W
    lienzo.height = H
    return [lienzo, lienzo.getContext('2d')]
}

// Corta un largo en manzanas separadas por calles
function cortes(largo, semilla, minimo, maximo) {
    const manzanas = []
    for (let pos = -entre(semilla, 8, 24), n = 0; pos < largo; n++) {
        const tam = entre(semilla + n * 7, minimo, maximo)
        manzanas.push({ pos, tam })
        pos += tam + CALLE
    }
    return manzanas
}

// Las capas quietas, para poner una encima de otra, y por dónde anda cada auto
export function crearCapas(W, H) {
    const [suelo, s] = capa(W, H)
    const [sombras, m] = capa(W, H)
    const [techos, c] = capa(W, H)
    const en = (ctx) => (x, y, w, h, tono) => {
        ctx.fillStyle = tono
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
    }
    const p = en(s)
    const q = en(c)
    const columnas = cortes(W, 11, 66, 96)
    const filas = cortes(H, 47, 48, 66)

    // Calles con su línea amarilla
    p(0, 0, W, H, '#a98b78')
    for (let i = 0; i < (W * H) / 60; i++) p(azar(i) * W, azar(i + 999) * H, 2, 1, i % 2 ? '#b39582' : '#9f826f')
    for (const { pos, tam } of columnas) p(pos + tam + CALLE / 2, 0, 1, H, '#d9b04c')
    for (const { pos, tam } of filas) p(0, pos + tam + CALLE / 2, W, 1, '#d9b04c')
    // Cruces, sin línea y con paso de peatones
    for (const a of columnas) for (const b of filas) {
        const x = a.pos + a.tam
        const y = b.pos + b.tam
        p(x, y, CALLE, CALLE, '#a98b78')
        for (let k = VEREDA + 1; k < CALLE - VEREDA - 1; k += 4) {
            p(x + k, y - 1, 2, 5, '#e8d9c4')
            p(x + k, y + CALLE - 4, 2, 5, '#e8d9c4')
            p(x - 1, y + k, 5, 2, '#e8d9c4')
            p(x + CALLE - 4, y + k, 5, 2, '#e8d9c4')
        }
    }

    // Cada objeto alto deja una sombra hacia abajo y a la derecha
    const sombra = (x, y, w, h, alto) => {
        m.fillStyle = '#2b2440'
        for (let i = 0; i <= alto; i++) m.fillRect(Math.round(x + i), Math.round(y + i), w, h)
    }
    const disco = (ctx, x, y, r, tono) => {
        ctx.fillStyle = tono
        for (let j = -r; j <= r; j++) {
            const w = Math.round(Math.sqrt(r * r - j * j))
            ctx.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1)
        }
    }

    function arbol(x, y, r) {
        for (let i = 2; i <= r + 4; i++) disco(m, x + i, y + i, r - 1, '#2b2440')
        disco(c, x, y, r, '#4a5a2c')
        disco(c, x - 1, y - 1, r - 1, '#6f8238')
        disco(c, x - 2, y - 2, Math.max(1, r - 4), '#a3ad55')
        for (let k = 0; k < 4; k++) q(x - r + 2 + azar(x + k * 3) * r, y - r + 2 + azar(y + k * 5) * r, 2, 1, '#d8d488')
    }

    function parque(x, y, w, h, n) {
        p(x - 1, y - 1, w + 2, h + 2, '#6b7a30')
        p(x, y, w, h, '#93a03c')
        for (let i = 0; i < (w * h) / 26; i++) p(x + azar(n + i) * (w - 4), y + azar(n + i + 500) * (h - 2), entre(i, 2, 5), 1, i % 3 ? '#869334' : '#a3ae48')
        // Caminos
        const camino = '#f0bd8c'
        for (let i = 0; i < w; i++) p(x + i, y + h * 0.55 + Math.sin(i / 13 + n) * h * 0.12, 1, 4, camino)
        for (let i = 0; i < h; i++) p(x + w * 0.42 + Math.sin(i / 17 + n) * w * 0.14, y + i, 4, 1, camino)
        for (let i = 0; i < (w * h) / 210; i++) {
            const ax = x + 7 + azar(n + i * 3) * (w - 18)
            const ay = y + 7 + azar(n + i * 5 + 70) * (h - 16)
            const cruza = Math.abs(ay - (y + h * 0.55 + Math.sin((ax - x) / 13 + n) * h * 0.12)) < 8 || Math.abs(ax - (x + w * 0.42 + Math.sin((ay - y) / 17 + n) * w * 0.14)) < 8
            if (!cruza) arbol(ax, ay, entre(n + i, 5, 7))
        }
    }

    const techosTonos = [['#a5786a', '#94695d'], ['#9a8f8b', '#8a807d'], ['#b58a6c', '#a37a5f'], ['#8d93a0', '#7e8492'], ['#b7a084', '#a69075']]
    const bordes = ['#e6d6ab', '#e3e4df', '#d9c295', '#cfe3df']
    function edificio(x, y, w, h, n) {
        const alto = entre(n, 9, 19)
        const [tono, oscuro] = techosTonos[entre(n + 1, 0, techosTonos.length - 1)]
        const borde = bordes[entre(n + 2, 0, bordes.length - 1)]
        sombra(x, y, w, h, alto)
        q(x, y, w, h, '#2f2739')
        q(x + 1, y + 1, w - 2, h - 2, borde)
        q(x + 1, y + h - 2, w - 2, 1, '#8f7d68')
        q(x + w - 2, y + 1, 1, h - 2, '#8f7d68')
        // El borde da sombra hacia adentro
        q(x + 3, y + 3, w - 6, h - 6, '#4b3d45')
        q(x + 5, y + 5, w - 8, h - 8, tono)
        for (let i = 0; i < (w * h) / 130; i++) q(x + 6 + azar(n + i * 2) * (w - 18), y + 6 + azar(n + i * 3 + 40) * (h - 16), entre(n + i, 3, 8), entre(n + i + 9, 2, 5), i % 2 ? oscuro : borde + '30')
        // Divisiones del techo
        if (w > 44 && azar(n + 5) > 0.4) {
            const dx = Math.round(x + w * (0.4 + azar(n + 6) * 0.2))
            q(dx, y + 2, 2, h - 4, borde)
            q(dx + 2, y + 5, 2, h - 8, '#4b3d45')
        }
        // Aire acondicionado, claraboyas y tanques
        for (let i = 0; i < Math.max(1, Math.floor((w * h) / 420)); i++) {
            const ax = Math.round(x + 8 + azar(n + i * 11) * (w - 22))
            const ay = Math.round(y + 7 + azar(n + i * 13 + 5) * (h - 19))
            const tipo = entre(n + i, 0, 3)
            if (tipo === 3) {
                q(ax, ay, 9, 6, '#3f5f8a')
                q(ax + 1, ay + 1, 7, 4, '#6fa3cf')
                q(ax + 1, ay + 1, 3, 1, '#c9e6f5')
                q(ax + 4, ay, 1, 6, '#3f5f8a')
            } else if (tipo === 2) {
                disco(c, ax + 6, ay + 6, 3, '#4b3d45')
                disco(c, ax + 4, ay + 4, 3, '#b98552')
                disco(c, ax + 3, ay + 3, 1, '#dcb27a')
            } else {
                q(ax + 2, ay + 2, 8, 7, '#4b3d45')
                q(ax, ay, 8, 6, '#b9c0c6')
                q(ax, ay, 8, 1, '#eef1f3')
                q(ax + 2, ay + 2, 3, 3, '#77808a')
            }
        }
    }

    columnas.forEach((a, i) => filas.forEach((b, j) => {
        const n = i * 37 + j * 91 + 5
        // Vereda
        p(a.pos - VEREDA, b.pos - VEREDA, a.tam + VEREDA * 2, b.tam + VEREDA * 2, '#8b6f5f')
        p(a.pos - VEREDA + 1, b.pos - VEREDA + 1, a.tam + VEREDA * 2 - 2, b.tam + VEREDA * 2 - 2, '#e2b68c')
        for (let k = 0; k < a.tam; k += 9) p(a.pos + k, b.pos - VEREDA + 1, 1, b.tam + VEREDA * 2 - 2, '#cfa27a')
        // El parque grande va a la izquierda y hay otros más chicos
        if ((i === 0 && j < 3) || azar(n) > 0.86) {
            parque(a.pos, b.pos, a.tam, b.tam, n)
            return
        }
        // La manzana se divide en edificios
        const partes = a.tam > 80 ? 2 + (azar(n + 8) > 0.6 ? 1 : 0) : azar(n + 8) > 0.45 ? 2 : 1
        let x = a.pos
        for (let k = 0; k < partes; k++) {
            const w = k === partes - 1 ? a.pos + a.tam - x : Math.floor(a.tam / partes) + entre(n + k, -5, 5)
            if (w > 20 && azar(n + k * 4) > 0.9) parque(x, b.pos, w - 2, b.tam, n + k)
            else if (b.tam > 54 && azar(n + k + 20) > 0.5) {
                const mitad = Math.floor(b.tam / 2)
                edificio(x, b.pos, w - 1, mitad - 1, n + k * 3)
                edificio(x, b.pos + mitad, w - 1, b.tam - mitad, n + k * 3 + 1)
            } else edificio(x, b.pos, w - 1, b.tam, n + k * 3)
            x += w
        }
    }))

    // Autos en las dos direcciones de cada calle
    const autos = []
    const agregar = (calles, largo, vertical) => calles.forEach(({ pos, tam }, i) => {
        for (let k = 0; k < 3; k++) {
            const n = i * 13 + k * 5 + (vertical ? 100 : 0)
            const regresa = k % 2 === 1
            const carril = Math.round(pos + tam + CALLE / 2 + (regresa !== vertical ? -7 : 2))
            autos.push({ carril, largo: largo + 40, desde: azar(n) * largo, rapidez: 1 + (i % 2), regresa, vertical, color: pinturas[n % pinturas.length] })
        }
    })
    agregar(columnas, H, true)
    agregar(filas, W, false)
    return { suelo, sombras, techos, autos }
}

const pinturas = ['#d5404a', '#e9edf0', '#3f78c9', '#f0c23f', '#e58a3a', '#5aa07a']

// Auto visto desde arriba. Mide 11 x 6, o 6 x 11 si es vertical
export function auto(c, x, y, color, vertical) {
    const r = (dx, dy, w, h, tono) => {
        c.fillStyle = tono
        if (vertical) c.fillRect(x + dy, y + dx, h, w)
        else c.fillRect(x + dx, y + dy, w, h)
    }
    r(0, 0, 11, 6, '#2b2440')
    r(1, 1, 9, 4, color)
    r(3, 1, 2, 4, '#2f4356')
    r(7, 1, 1, 4, '#2f4356')
    r(1, 1, 9, 1, '#ffffff55')
}

export function crearCiudad(lienzo, W, H) {
    lienzo.width = W
    lienzo.height = H
    const c = lienzo.getContext('2d')
    const { suelo, sombras, techos, autos } = crearCapas(W, H)

    return (t) => {
        c.drawImage(suelo, 0, 0)
        for (const a of autos) {
            const d = Math.round((a.desde + t * a.rapidez) % a.largo) - 20
            const avance = a.regresa ? a.largo - 40 - d : d
            if (a.vertical) auto(c, a.carril, avance, a.color, true)
            else auto(c, avance, a.carril, a.color, false)
        }
        c.globalAlpha = SOMBRA
        c.drawImage(sombras, 0, 0)
        c.globalAlpha = 1
        c.drawImage(techos, 0, 0)
    }
}
