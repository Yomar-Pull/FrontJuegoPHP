// Dibuja a los osos. Cada pose son números: dónde van las manos, los pies, la cabeza...
// Con esos números se pintan los pixeles, las luces y los bordes.
export const ANCHO = 78
export const ALTO = 62
export const ESCALA = 0.52
const CENTRO = 28
const SUELO = 59

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
function mezclar(a, b, cuanto) {
    const x = rgb(a)
    const y = rgb(b)
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * cuanto).toString(16).padStart(2, '0')).join('')
}

// De oscuro a claro. El primero es el borde.
const rampa = (color) => [
    mezclar(color, '#1a0a1e', 0.75),
    mezclar(color, '#2a0f3a', 0.45),
    mezclar(color, '#2a0f3a', 0.18),
    color,
    mezclar(color, '#fff1c9', 0.25),
]
const BLANCO = ['#3a3048', '#cfc8dc', '#e6e1ee', '#ffffff', '#ffffff']
const GRIS = ['#1f1b26', '#3d3847', '#524c5e', '#6a6377', '#857d93']
const ORO = ['#6b3a08', '#c98a14', '#eeb022', '#ffd23f', '#ffe88a']
const HOJA = ['#1d4a1a', '#2f7a2a', '#3f9a38', '#5fbf4a', '#8ad86a']
const NARIZ = ['#0e0b12', '#1f1a26', '#2a2433', '#3a3346', '#4a4258']
const PARCHE = ['#1f3a5a', '#5a9ad0', '#7ab4e2', '#9fd3ff', '#c4e6ff']
const TINTA = '#2a1410'

function crearHoja() {
    const color = new Array(ANCHO * ALTO).fill(null)
    const parte = new Array(ANCHO * ALTO).fill('')

    // Pinta una forma. "dentro" dice si el pixel está y hacia dónde mira su superficie.
    function forma(x0, y0, x1, y1, tonos, nombre, dentro, conBorde = true) {
        const visitar = (extra, pintar) => {
            for (let y = Math.max(0, Math.floor(y0 - 2)); y <= Math.min(ALTO - 1, Math.ceil(y1 + 2)); y++) {
                for (let x = Math.max(0, Math.floor(x0 - 2)); x <= Math.min(ANCHO - 1, Math.ceil(x1 + 2)); x++) {
                    const n = dentro(x, y, extra)
                    if (n) pintar(x, y, n)
                }
            }
        }
        if (conBorde) visitar(1, (x, y) => { color[y * ANCHO + x] = tonos[0]; parte[y * ANCHO + x] = 'borde' })
        visitar(0, (x, y, [nx, ny]) => {
            const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
            const luz = -0.5 * nx - 0.65 * ny + 0.57 * nz
            const tono = luz > 0.97 ? 4 : luz > 0.1 ? 3 : luz > -0.3 ? 2 : 1
            color[y * ANCHO + x] = tonos[tono]
            parte[y * ANCHO + x] = nombre
        })
    }

    function elipse(cx, cy, rx, ry, tonos, nombre = '', conBorde = true) {
        forma(cx - rx, cy - ry, cx + rx, cy + ry, tonos, nombre, (x, y, e) => {
            const nx = (x - cx) / (rx + e)
            const ny = (y - cy) / (ry + e)
            return nx * nx + ny * ny <= 1 ? [(x - cx) / rx, (y - cy) / ry] : null
        }, conBorde)
    }

    // Un brazo o pierna: va de "a" a "b" y se dobla hacia un lado
    function tubo(a, b, r1, r2, doblez, tonos, nombre = '') {
        const largo = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        const mx = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / largo) * doblez
        const my = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / largo) * doblez
        const pasos = []
        for (let i = 0; i <= 60; i++) {
            const t = i / 60
            const u = 1 - t
            pasos.push([u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1], r1 + (r2 - r1) * t])
        }
        const xs = pasos.map((p) => p[0])
        const ys = pasos.map((p) => p[1])
        const r = Math.max(r1, r2)
        forma(Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r, tonos, nombre, (x, y, e) => {
            let mejor = null
            let menor = 1
            for (const [px, py, pr] of pasos) {
                const d = Math.hypot(x - px, y - py) / (pr + e)
                if (d <= menor) { menor = d; mejor = [(x - px) / pr, (y - py) / pr] }
            }
            return mejor
        })
    }

    function punto(x, y, c, w = 1, h = 1) {
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            const px = Math.round(x) + i
            const py = Math.round(y) + j
            if (px >= 0 && py >= 0 && px < ANCHO && py < ALTO) { color[py * ANCHO + px] = c; parte[py * ANCHO + px] = 'detalle' }
        }
    }

    // Cambia el color de una parte ya pintada y conserva sus sombras
    function teñir(nombre, de, a, cumple) {
        for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
            const i = y * ANCHO + x
            if (parte[i] !== nombre || !cumple(x, y)) continue
            const tono = de.indexOf(color[i])
            if (tono >= 0) color[i] = a[tono]
        }
    }

    return { color, elipse, tubo, punto, teñir }
}

const normal = {
    x: 0, y: 0, giro: 0, espejo: false, alto: 0, avanza: 0,
    cadera: 0, panza: 0, aplasta: 0,
    cabeza: [0, 0],
    manoA: [31, -35], manoB: [-2, -29],
    codoA: 5, codoB: 6,
    pieA: [13, 0], pieB: [-12, 0],
    ojos: 'punto', boca: 'sonrisa', cinta: 0, estrella: null, gotas: 0, sudor: 0,
    sentado: false, oficina: false, soloSilla: false, objeto: '', humo: 0,
}

const dibujoCorona = [
    '.#....#....#.',
    '#l#..#l#..#l#',
    '#lo##llo##lo#',
    '#looollooood#',
    '#loeoleeooed#',
    '#looooeeoood#',
    '#ddddddddddd#',
    '.###########.',
]

function dibujarPose(p, color, oso) {
    const h = crearHoja()
    const PELO = oso.pelo
    const CLARO = oso.claro
    const PATAS = oso.patas ?? PELO
    const ropa = oso.ropa
    const serio = oso.serio
    // En la oficina no usa guantes y lleva corbata
    const oficina = p.sentado || p.oficina
    const f = serio ? 1 : 0
    const EQUIPO = rampa(color.b)
    const GUANTE = rampa(color.guante)
    const k = (n) => n * ESCALA
    const cx = CENTRO + k(p.x)
    const sy = SUELO + k(p.y)
    const a = p.aplasta
    const hx = cx + k(p.cadera)
    const panza = k(p.panza)
    const cuerpo = { x: hx, y: sy - 12 + a * 2.5, rx: 9.5 + f * 2 + a * 2, ry: 9.5 + f * 0.5 - a * 2.5 }
    const cab = { x: Math.round(cx + 1 + k(p.cabeza[0])), y: Math.round(sy - 29 + a * 7 + k(p.cabeza[1])), rx: 14.4 + a, ry: 11.6 - a }
    const homA = [hx + 7 + f * 3, cuerpo.y - 4]
    const homB = [hx - 7 - f * 3, cuerpo.y - 4]
    // Las manos en alto se abren para no chocar con la cabezota
    const abre = (mano) => (mano[1] < -55 ? 5 : 0)
    const manoA = [cx + k(p.manoA[0]) + abre(p.manoA), sy + k(p.manoA[1] + a * 9)]
    const manoB = [cx + k(p.manoB[0]) - abre(p.manoB), sy + k(p.manoB[1] + a * 9)]
    const pieA = [cx + k(p.pieA[0]) - 1, sy - 2 + k(p.pieA[1])]
    const pieB = [cx + k(p.pieB[0]) + 1, sy - 2 + k(p.pieB[1])]

    const brazo = (hom, mano, codo) => {
        h.tubo(hom, mano, 3.4 + f * 1.5, 2.8 + f, k(codo), PATAS)
        guante(mano)
    }
    const guante = (mano) => {
        if (oficina) return h.elipse(mano[0], mano[1], 3.4 + f * 0.5, 3.2 + f * 0.5, PATAS)
        h.elipse(mano[0], mano[1], 4.6 + f * 0.8, 4.4 + f * 0.8, GUANTE)
        h.punto(mano[0] - 2, mano[1] - 2, '#ffffff', 2, 1)
    }

    const cinta = k(p.cinta)
    // Silla de oficina
    if (p.sentado) {
        h.tubo([cx - 2, SUELO - 8], [cx - 2, SUELO - 4], 1.5, 1.5, 0, GRIS)
        h.tubo([cx - 12, SUELO - 2], [cx + 9, SUELO - 2], 1.2, 1.2, 0, GRIS)
        for (const x of [-12, -2, 9]) h.elipse(cx + x, SUELO - 1, 1.6, 1.4, GRIS)
        h.tubo([cx - 12, SUELO - 34], [cx - 10, SUELO - 16], 7, 6, 0, EQUIPO)
        h.tubo([cx + 2, SUELO - 34], [cx + 2, SUELO - 16], 7, 6, 0, EQUIPO)
        h.tubo([cx - 13, SUELO - 10], [cx + 11, SUELO - 10], 2.6, 2.6, 0, EQUIPO)
        if (p.soloSilla) return h.color
    }
    // Capa del rey
    if (ropa === 'corona') {
        h.tubo([hx - 3, cuerpo.y - 5], [hx - 11 - Math.abs(cinta), sy - 6 - cinta], 5, 6.5, 0, BLANCO)
        h.tubo([hx - 3, cuerpo.y - 5], [hx - 11 - Math.abs(cinta), sy - 9 - cinta], 5, 6.5, 0, EQUIPO)
    }

    // Cola, piernas cortas y pies
    h.elipse(hx - 10 - a, cuerpo.y + 3, 2.4, 2.4, PELO)
    for (const [lado, pie] of [[5, pieA], [-5, pieB]]) {
        h.tubo([hx + lado, cuerpo.y + 5], pie, 4 + f, 3.4, 0, PATAS)
        h.elipse(pie[0] + 1, pie[1], 4.4, 2.6, PATAS)
    }

    // Cuerpo y calzoncillo de lunares
    h.elipse(cuerpo.x, cuerpo.y, cuerpo.rx, cuerpo.ry, PELO, 'cuerpo')
    const cintura = Math.round(cuerpo.y + 2 + a)
    if (ropa === 'karate') {
        // Traje de karate con solapas y cinturón negro
        h.teñir('cuerpo', PELO, EQUIPO, () => true)
        for (let i = 0; i < 7; i++) {
            h.punto(cuerpo.x - 4 + i, cintura - 7 + i, '#ffffff', 2, 1)
            h.punto(cuerpo.x + 7 - i, cintura - 7 + i, '#ffffff', 2, 1)
        }
        h.teñir('cuerpo', EQUIPO, new Array(5).fill('#2a2433'), (x, y) => y === cintura + 1 || y === cintura + 2)
        h.punto(cuerpo.x + 1, cintura + 1, '#2a2433', 3, 3); h.punto(cuerpo.x, cintura + 4, '#2a2433', 2, 2); h.punto(cuerpo.x + 3, cintura + 4, '#2a2433', 2, 2)
    } else {
        h.teñir('cuerpo', PELO, EQUIPO, (x, y) => y > cintura)
        h.teñir('cuerpo', [...PELO, ...EQUIPO], new Array(10).fill('#ffffff'), (x, y) => y === cintura + 1)
        if (!serio) for (const [x, y] of [[-5, 4], [0, 4], [5, 4], [-2, 6], [3, 6]]) h.punto(cuerpo.x + x, cintura + y - 1, '#ffffff')
        h.elipse(cuerpo.x + 1 + panza, cuerpo.y - 2 + a, 6.5 + a, 5.5 - a, CLARO, 'panza', false)
        if (serio) {
            // Pecho marcado y cinturón de campeón
            h.punto(cuerpo.x - 4 + panza, cintura - 4, PELO[1], 5, 1); h.punto(cuerpo.x + 2 + panza, cintura - 4, PELO[1], 5, 1)
            h.punto(cuerpo.x + 1 + panza, cintura - 7, PELO[1], 1, 8)
            h.teñir('cuerpo', [...PELO, ...EQUIPO, '#ffffff'], new Array(11).fill('#2a2433'), (x, y) => y >= cintura + 1 && y <= cintura + 3)
            h.teñir('panza', [...CLARO, ...EQUIPO, '#ffffff'], new Array(11).fill('#2a2433'), (x, y) => y >= cintura + 1 && y <= cintura + 3)
            h.punto(cuerpo.x - 3, cintura, ORO[0], 8, 6); h.punto(cuerpo.x - 2, cintura + 1, ORO[3], 6, 4)
            h.punto(cuerpo.x - 2, cintura + 1, ORO[4], 4, 1); h.punto(cuerpo.x, cintura + 2, EQUIPO[2], 2, 2)
        }
        // El malayo solo tiene una media luna en el pecho
        if (ropa === 'gorra') h.elipse(cuerpo.x + 1 + panza, cuerpo.y - 4 + a, 4.6 + a, 4.6 - a, PELO, '', false)
        h.teñir('panza', CLARO, EQUIPO, (x, y) => y > cintura + 1)
        h.teñir('panza', CLARO, new Array(5).fill('#ffffff'), (x, y) => y === cintura + 1)
    }

    // El brazo levantado va detrás de la cabeza
    const arriba = p.manoB[1] < -55
    brazo(homA, manoA, p.codoA)
    if (arriba) brazo(homB, manoB, p.codoB)

    // Bufanda o cuello blanco de la capa
    if (ropa === 'bufanda' && !oficina) {
        h.tubo([hx - 6, cuerpo.y - 4], [hx - 14, cuerpo.y + 1 + cinta], 2.4, 2.2, 0, EQUIPO)
        h.elipse(hx + 1, cuerpo.y - 5, 9.5, 3.4, EQUIPO)
    }
    if (ropa === 'corona') {
        h.elipse(hx + 1, cuerpo.y - 5, 9.5, 3.2, BLANCO)
        for (const x of [-6, -2, 3, 7]) h.punto(hx + x, cuerpo.y - 3, '#3a3048')
    }

    // Moño del peluche, también en la oficina
    if (ropa === 'moño') {
        h.elipse(hx - 3, cuerpo.y - 5, 3.4, 2.6, EQUIPO)
        h.elipse(hx + 5, cuerpo.y - 5, 3.4, 2.6, EQUIPO)
        h.elipse(hx + 1, cuerpo.y - 5, 1.8, 1.8, EQUIPO)
        h.punto(hx + 1, cuerpo.y - 6, EQUIPO[4])
    }

    // Corbata
    if (oficina && ropa !== 'karate' && ropa !== 'moño') {
        h.elipse(hx + 1, cuerpo.y - 5, 7, 2.2, BLANCO)
        h.punto(hx, cuerpo.y - 5, EQUIPO[1], 4, 2)
        h.punto(hx, cuerpo.y - 3, EQUIPO[2], 4, 5)
        h.punto(hx + 1, cuerpo.y + 2, EQUIPO[2], 2, 2)
        h.punto(hx + 1, cuerpo.y - 3, EQUIPO[4], 1, 4)
    }

    // Puntas de la cinta
    if (ropa === 'cinta') {
        h.tubo([cab.x - 13, cab.y - 4], [cab.x - 19, cab.y - 4 + cinta], 1.5, 1.5, 0, EQUIPO)
        h.tubo([cab.x - 13, cab.y - 3], [cab.x - 17, cab.y + 1 + cinta], 1.5, 1.2, 0, EQUIPO)
    }

    // Orejas redondas y cabeza grande. Las del koala son grandes y peludas
    const oreja = oso.orejasGrandes ? 1.45 : 1
    for (const ox of [-9.5, 10.5]) {
        const lado = ox < 0 ? -1 : 1
        const x = cab.x + ox + (oreja > 1 ? lado * 2.5 : 0)
        h.elipse(x, cab.y - 9 + a * 2 + (oreja > 1 ? 1.5 : 0), 4.8 * oreja, 4.6 * oreja, oso.orejas ?? PELO)
        h.elipse(x, cab.y - 8.5 + a * 2 + (oreja > 1 ? 1.5 : 0), 2.6 * oreja, 2.6 * oreja, oso.adentro ?? CLARO, '', false)
    }
    h.elipse(cab.x, cab.y, cab.rx, cab.ry, PELO, 'cabeza')
    if (ropa === 'cinta') h.teñir('cabeza', PELO, EQUIPO, (x, y) => {
        const dx = (x - cab.x) / cab.rx
        const yc = y - cab.y + 7 - Math.floor(dx * dx * 2 + 0.4)
        return yc >= 0 && yc < 3
    })
    if (ropa === 'cinta') h.elipse(cab.x - 13, cab.y - 4, 1.8, 1.8, EQUIPO)
    if (ropa === 'gorra') {
        // Cara clara del malayo y su gorra
        h.elipse(cab.x + 3, cab.y + 3.5, 10.4, 6.6, CLARO, '', false)
        h.elipse(cab.x + 12, cab.y - 4.5, 7.5, 1.8, EQUIPO)
        h.elipse(cab.x, cab.y - 8.5, 11.5, 6.2, EQUIPO)
        h.punto(cab.x + 4, cab.y - 10, '#ffffff', 4, 3)
        for (let i = -9; i < 11; i++) h.punto(cab.x + i, cab.y - 4, EQUIPO[1])
    }
    if (ropa === 'corona') {
        const y = cab.y - 11 + Math.round(a * 2)
        const letras = { '#': ORO[0], l: ORO[4], o: ORO[3], d: ORO[1], e: EQUIPO[3] }
        dibujoCorona.forEach((fila, n) => [...fila].forEach((letra, i) => {
            if (letras[letra]) h.punto(cab.x - 6 + i, y - 6 + n, letras[letra])
        }))
    }
    if (ropa === 'hoja') {
        // Hoja de eucalipto en la cabeza, un poco de lado
        h.elipse(cab.x - 3, cab.y - 12 + Math.round(a * 2), 5, 2.2, HOJA)
        h.punto(cab.x - 7, cab.y - 12 + Math.round(a * 2), HOJA[1], 7, 1)
        h.punto(cab.x + 2, cab.y - 13 + Math.round(a * 2), HOJA[0], 2, 1)
    }
    if (ropa === 'gorro') {
        // Gorro de lana del color del equipo, con borde tejido y pompón
        h.elipse(cab.x, cab.y - 7, 13.6, 6.6, EQUIPO)
        for (let i = -12; i < 13; i++) h.punto(cab.x + i, cab.y - 3, (i % 2 ? EQUIPO[1] : EQUIPO[2]), 1, 2)
        h.elipse(cab.x, cab.y - 14, 2.8, 2.6, BLANCO)
    }
    if (ropa === 'moño') {
        // Parche cosido en la cabeza
        h.punto(cab.x - 9, cab.y - 8, PARCHE[3], 5, 5)
        h.punto(cab.x - 8, cab.y - 7, PARCHE[4], 2, 2)
        for (const [x, y] of [[-10, -8], [-10, -5], [-7, -9], [-4, -9], [-4, -6], [-7, -3]]) h.punto(cab.x + x, cab.y + y, TINTA)
    }
    if (oso.ojeras) {
        h.elipse(cab.x - 4, cab.y + 2, 4, 4, oso.ojeras, '', false)
        h.elipse(cab.x + 10.6, cab.y + 2, 3, 4, oso.ojeras, '', false)
    }
    if (ropa === 'antifaz') {
        // Antifaz de ninja del color del equipo, con las puntas atrás
        h.punto(cab.x - 13, cab.y - 2, EQUIPO[2], 27, 5)
        h.punto(cab.x - 13, cab.y - 2, EQUIPO[3], 27, 1)
        h.tubo([cab.x - 13, cab.y], [cab.x - 19, cab.y + 2 + cinta], 1.5, 1.2, 0, EQUIPO)
    }
    if (ropa === 'lentes') {
        for (const [x, ancho] of [[-8, 8], [7, 7]]) {
            h.punto(cab.x + x + 1, cab.y - 2, EQUIPO[3], ancho - 2, 8)
            h.punto(cab.x + x, cab.y - 1, EQUIPO[3], ancho, 6)
            h.punto(cab.x + x + 1, cab.y - 1, CLARO[4], ancho - 2, 6)
        }
        h.punto(cab.x, cab.y, EQUIPO[3], 7, 1)
        h.punto(cab.x - 13, cab.y, EQUIPO[2], 5, 1)
    }

    // Hocico, nariz chiquita y boca
    const bx = cab.x + 3
    const by = cab.y + 5
    h.elipse(bx + 0.5, by, 5.6, 4.2, CLARO, 'hocico', false)
    if (serio) {
        if (p.boca === 'abierta') {
            // Aprieta los dientes
            h.punto(bx - 3, by, TINTA, 8, 4); h.punto(bx - 2, by + 1, '#ffffff', 6, 2)
            h.punto(bx, by + 1, '#c4beb8', 1, 2); h.punto(bx + 2, by + 1, '#c4beb8', 1, 2)
        } else {
            h.punto(bx - 2, by + 1, TINTA, 6, 1); h.punto(bx - 3, by + 2, TINTA)
        }
    } else if (p.boca === 'abierta') {
        h.punto(bx - 2, by, TINTA, 6, 3); h.punto(bx - 1, by + 3, TINTA, 4, 1); h.punto(bx - 1, by + 2, '#ff8a9c', 4, 1); h.punto(bx, by + 1, '#ff8a9c', 2, 1)
    } else if (p.boca === 'o') {
        h.punto(bx, by + 1, TINTA, 2, 2)
    } else if (p.boca === 'triste') {
        h.punto(bx - 1, by + 2, TINTA, 4, 1); h.punto(bx - 2, by + 3, TINTA); h.punto(bx + 3, by + 3, TINTA)
    } else {
        h.punto(bx - 2, by, TINTA); h.punto(bx - 1, by + 1, TINTA); h.punto(bx, by, TINTA, 2, 1); h.punto(bx + 2, by + 1, TINTA); h.punto(bx + 3, by, TINTA)
    }
    if (oso.narizGrande) {
        // La nariz grande del koala
        h.elipse(bx + 0.5, by - 2, 3.6, 2.8, NARIZ, '', false)
        h.punto(bx - 1, by - 4, '#8a8496', 2, 1)
    } else {
        h.punto(bx - 1, by - 3, TINTA, 4, 2); h.punto(bx, by - 1, TINTA, 2, 1); h.punto(bx - 1, by - 3, '#8a6a64')
    }

    // Ojitos de botón
    const ey = cab.y + 1
    const linea = oso.ojeras ? '#ffffff' : TINTA
    for (const [x, lado] of [[cab.x - 5, 1], [cab.x + 10, -1]]) {
        if (serio) {
            // Mirada firme y cejas gruesas. Nunca llora
            const firme = p.ojos === 'fuerza' || p.ojos === 'triste' || p.ojos === 'cerrados'
            h.punto(x, ey + 1, TINTA, 3, firme ? 1 : 2)
            if (!firme) h.punto(x + (lado === 1 ? 2 : 0), ey + 1, '#ffffff')
            for (let i = 0; i < 6; i++) {
                const baja = lado === 1 ? i : 5 - i
                h.punto(x - 2 + i, ey - 3 + Math.floor(baja / 2), '#2a2624', 1, 2)
            }
        } else if (p.ojos === 'feliz') {
            h.punto(x - 1, ey + 1, linea); h.punto(x, ey, linea, 2, 1); h.punto(x + 2, ey + 1, linea)
        } else if (p.ojos === 'fuerza') {
            const f = lado === 1 ? x : x + 2
            h.punto(f - lado, ey - 1, linea); h.punto(f, ey, linea); h.punto(f + lado, ey + 1, linea)
            h.punto(f, ey + 2, linea); h.punto(f - lado, ey + 3, linea)
        } else if (p.ojos === 'cerrados') {
            h.punto(x - 1, ey + 1, linea, 4, 1)
        } else if (p.ojos === 'triste') {
            h.punto(x - 1, ey, linea); h.punto(x, ey + 1, linea, 2, 1); h.punto(x + 2, ey, linea)
            h.punto(x, ey + 3, '#8fe6ff', 1, 2)
        } else {
            const alto = p.ojos === 'grandes' ? 5 : 4
            h.punto(x, ey - 1, TINTA, 3, alto)
            h.punto(x, ey - 1, '#ffffff', oso.ojeras ? 2 : 1, oso.ojeras ? 2 : alto - 3)
            h.punto(x + 2, ey + alto - 2, '#7a5046')
        }
    }
    // Cachetes rosados
    if (serio) {
        // Cicatriz
        for (let i = 0; i < 4; i++) h.punto(cab.x - 10 + i, cab.y + 7 - i, '#c0626b')
        h.punto(cab.x - 9, cab.y + 5, '#c0626b'); h.punto(cab.x - 8, cab.y + 6, '#c0626b')
    } else {
        h.punto(cab.x - 8, cab.y + 5, '#f2958b', 3, 2)
        h.punto(cab.x + 10, cab.y + 5, '#f2958b', 2, 2)
    }

    if (p.manoA[1] < -55) guante(manoA)
    if (arriba) guante(manoB)
    else brazo(homB, manoB, p.codoB)

    // Lo que tiene en la mano
    const ox = Math.round(manoA[0])
    const oy = Math.round(manoA[1])
    if (p.objeto === 'cafe') {
        h.punto(ox - 3, oy - 6, '#3a3048', 9, 8); h.punto(ox - 2, oy - 5, '#ffffff', 6, 6); h.punto(ox + 5, oy - 4, '#ffffff', 1, 3)
        h.punto(ox - 2, oy - 3, EQUIPO[3], 6, 2)
        if (p.humo) { h.punto(ox + 6 + (p.humo % 2), oy - 8 - p.humo, '#ffffff', 1, 2); h.punto(ox + 8 - (p.humo % 2), oy - 11 - p.humo, '#ffffff', 1, 2) }
    }
    if (p.objeto === 'celular') {
        h.punto(ox - 2, oy - 8, '#1a1026', 7, 11); h.punto(ox - 1, oy - 7, p.humo % 2 ? '#6fe3ff' : '#b8f3ff', 5, 8)
        h.punto(ox, oy - 5, '#ff5a5f', 2, 2); h.punto(ox + 1, oy - 2, '#ffd23f', 2, 1)
    }
    if (p.objeto === 'sueño') {
        // Burbuja que crece y se achica con la respiración
        const r = [2, 3, 4, 5, 4, 3][p.humo]
        const bx = Math.round(cab.x + 8 + r)
        const by = Math.round(cab.y + 7)
        h.elipse(bx, by, r, r, ['#4f9fc4', '#7fc9e6', '#a9dff2', '#c9eefb', '#ffffff'])
        h.punto(bx - 2, by - 2, '#ffffff', 2, 1)
    }

    if (p.sudor) for (const [x, y] of [[-15, -8], [-18, -2], [15, -9]]) {
        h.punto(cab.x + x, cab.y + y - p.sudor, '#8fe6ff', 1, 2)
    }
    if (p.estrella) estrella(h, cx + k(p.estrella[0]), sy + k(p.estrella[1]), Math.round(k(p.estrella[2])))
    if (p.gotas) for (let i = 0; i < 3; i++) {
        const g = p.gotas + i * 2.1
        estrella(h, cab.x + Math.cos(g) * 12, cab.y - 13 + Math.sin(g) * 3, 2)
    }
    return h.color
}

function estrella(h, x, y, r) {
    for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) {
        const angulo = Math.atan2(j, i)
        const borde = r * (0.62 + 0.38 * Math.cos(angulo * 8))
        const d = Math.hypot(i, j)
        if (d <= borde + 1) h.punto(x + i, y + j, d > borde - 0.3 ? '#8a3b08' : d < borde * 0.55 ? '#ffffff' : '#ffd23f')
    }
}

const pose = (cambios) => ({ ...normal, ...cambios })

// Cada animación: sus poses y cuántos milisegundos dura cada una
const sentado = (cambios) => pose({ sentado: true, y: -20, manoA: [24, -26], manoB: [-14, -24], pieA: [20, 6], pieB: [-2, 6], boca: 'sonrisa', ...cambios })

const caminar = (n) => {
    const giro = (n / 8) * Math.PI * 2
    const [va, sube] = [Math.cos(giro), Math.sin(giro)]
    return pose({
        oficina: true, alto: Math.abs(sube) * 4, cabeza: [2, 0], panza: va, cinta: 2 + sube * 2,
        pieA: [4 + va * 15, -Math.max(0, sube) * 9], pieB: [2 - va * 15, -Math.max(0, -sube) * 9],
        manoA: [16 - va * 12, -24], manoB: [-10 + va * 12, -24], codoA: 4, codoB: 4,
    })
}

export const animaciones = {
    camina: { ms: new Array(8).fill(75), poses: [0, 1, 2, 3, 4, 5, 6, 7].map(caminar) },
    // De pie junto a la cafetera
    toma: {
        ms: [420, 420, 220, 640, 260, 420],
        poses: [
            pose({ oficina: true, objeto: 'cafe', humo: 1, manoA: [24, -26], manoB: [-14, -22] }),
            pose({ oficina: true, objeto: 'cafe', humo: 2, manoA: [24, -26], manoB: [-14, -22], aplasta: 0.06 }),
            pose({ oficina: true, objeto: 'cafe', manoA: [20, -36], manoB: [-14, -22], cabeza: [1, 0] }),
            pose({ oficina: true, objeto: 'cafe', manoA: [18, -44], manoB: [-14, -22], cabeza: [-2, -1], ojos: 'cerrados' }),
            pose({ oficina: true, objeto: 'cafe', manoA: [20, -36], manoB: [-14, -22] }),
            pose({ oficina: true, objeto: 'cafe', humo: 1, manoA: [24, -26], manoB: [-14, -22], ojos: 'feliz' }),
        ],
    },
    silla: { ms: [1000], poses: [pose({ sentado: true, soloSilla: true })] },
    // En la sala de descanso
    cafe: {
        ms: [420, 420, 420, 220, 620, 260, 420, 180],
        poses: [
            sentado({ objeto: 'cafe', humo: 1 }),
            sentado({ objeto: 'cafe', humo: 2, aplasta: 0.06 }),
            sentado({ objeto: 'cafe', humo: 3 }),
            sentado({ objeto: 'cafe', manoA: [20, -36], cabeza: [1, 0] }),
            sentado({ objeto: 'cafe', manoA: [18, -44], cabeza: [-2, -1], ojos: 'cerrados' }),
            sentado({ objeto: 'cafe', manoA: [20, -36] }),
            sentado({ objeto: 'cafe', humo: 1, ojos: 'feliz', aplasta: 0.06 }),
            sentado({ objeto: 'cafe', humo: 2 }),
        ],
    },
    celular: {
        ms: [500, 300, 500, 140, 300, 220, 220, 220],
        poses: [
            sentado({ objeto: 'celular', manoA: [22, -32], manoB: [10, -28], humo: 1 }),
            sentado({ objeto: 'celular', manoA: [22, -33], manoB: [10, -28], humo: 2, cabeza: [1, 1] }),
            sentado({ objeto: 'celular', manoA: [22, -32], manoB: [10, -28], humo: 1, cabeza: [1, 1], aplasta: 0.06 }),
            sentado({ objeto: 'celular', manoA: [22, -32], manoB: [10, -28], humo: 1, ojos: 'cerrados' }),
            sentado({ objeto: 'celular', manoA: [22, -33], manoB: [10, -28], humo: 2, ojos: 'grandes', boca: 'o' }),
            sentado({ objeto: 'celular', manoA: [22, -32], manoB: [10, -28], humo: 1, ojos: 'feliz', boca: 'abierta', cabeza: [0, -2], panza: 1 }),
            sentado({ objeto: 'celular', manoA: [22, -32], manoB: [10, -28], humo: 2, ojos: 'feliz', boca: 'abierta', panza: -1 }),
            sentado({ objeto: 'celular', manoA: [22, -32], manoB: [10, -28], humo: 1, ojos: 'feliz', boca: 'abierta', cabeza: [0, -2], panza: 1 }),
        ],
    },
    siesta: {
        ms: [500, 500, 500, 500, 500, 500],
        poses: [0, 1, 2, 3, 4, 5].map((n) => sentado({ objeto: 'sueño', humo: n, ojos: 'cerrados', boca: 'o', aplasta: [0, 0.06, 0.12, 0.12, 0.06, 0][n], cabeza: [-4, [0, 1, 2, 3, 2, 1][n]], manoA: [12, -24], manoB: [-8, -22] })),
    },
    guardia: {
        ms: [150, 130, 130, 150, 130, 130, 90, 130],
        poses: [
            pose({}),
            pose({ aplasta: 0.08, panza: 1, cinta: 1 }),
            pose({ aplasta: 0.18, panza: 1, cinta: 3, manoB: [-1, -28] }),
            pose({ aplasta: 0.22, cinta: 4, cabeza: [1, 1], manoA: [32, -34] }),
            pose({ aplasta: 0.14, panza: -1, cinta: 2 }),
            pose({ aplasta: 0.05, panza: -1 }),
            pose({ ojos: 'cerrados', cinta: -1 }),
            pose({ cinta: -2, manoA: [31, -37], manoB: [-2, -31] }),
        ],
    },
    golpe: {
        ms: [110, 130, 60, 60, 110, 110, 90],
        poses: [
            pose({ x: -3, cadera: -2, aplasta: 0.2, cabeza: [-4, 1], manoA: [8, -36], codoA: 9, manoB: [10, -38], ojos: 'fuerza', boca: 'triste' }),
            pose({ x: -6, cadera: -4, aplasta: 0.35, cabeza: [-7, 2], manoA: [-22, -38], codoA: -8, manoB: [16, -38], ojos: 'fuerza', boca: 'triste', sudor: 1, cinta: 5 }),
            pose({ avanza: 6, x: 2, cadera: 1, cabeza: [4, 0], manoA: [36, -42], codoA: 0, manoB: [-16, -34], pieA: [18, 0], ojos: 'fuerza', boca: 'abierta', cinta: -3 }),
            pose({ avanza: 10, x: 6, cadera: 3, cabeza: [6, 1], manoA: [53, -43], codoA: 0, manoB: [-22, -32], pieA: [19, 0], pieB: [-18, 0], ojos: 'fuerza', boca: 'abierta', cinta: -5, estrella: [61, -44, 12] }),
            pose({ avanza: 10, x: 6, cadera: 3, cabeza: [6, 1], manoA: [51, -42], codoA: 0, manoB: [-22, -31], pieA: [19, 0], pieB: [-18, 0], ojos: 'fuerza', boca: 'abierta', panza: 3, cinta: -3, estrella: [60, -44, 8] }),
            pose({ avanza: 4, x: 3, cadera: 1, cabeza: [3, 0], manoA: [38, -40], manoB: [-10, -32], panza: -3, boca: 'sonrisa' }),
            pose({ x: 1, manoA: [30, -40], manoB: [0, -33], panza: 2 }),
        ],
    },
    // Panda: patada giratoria
    patada: {
        ms: [130, 70, 70, 60, 120, 90, 110],
        poses: [
            pose({ aplasta: 0.35, cabeza: [-2, 1], manoA: [22, -38], manoB: [-14, -36], ojos: 'fuerza' }),
            pose({ alto: 6, espejo: true, manoA: [20, -36], manoB: [2, -36], ojos: 'fuerza' }),
            pose({ alto: 10, espejo: true, aplasta: 0.2, manoA: [24, -40], manoB: [-20, -44], pieA: [24, -14], ojos: 'fuerza' }),
            pose({ alto: 8, avanza: 10, cadera: 2, cabeza: [-7, 0], manoA: [10, -44], manoB: [-30, -44], pieA: [50, -24], ojos: 'fuerza', boca: 'abierta', estrella: [62, -26, 12] }),
            pose({ alto: 4, avanza: 10, cadera: 2, cabeza: [-7, 0], manoA: [10, -42], manoB: [-30, -40], pieA: [49, -24], ojos: 'fuerza', boca: 'abierta', estrella: [61, -26, 8] }),
            pose({ avanza: 4, aplasta: 0.2, manoA: [26, -36], manoB: [-16, -34], pieA: [24, -6] }),
            pose({ manoA: [30, -37], manoB: [-4, -31], ojos: 'feliz' }),
        ],
    },
    // Polar: golpe al piso con los dos puños
    pisoton: {
        ms: [120, 110, 60, 80, 130, 100, 100],
        poses: [
            pose({ aplasta: 0.3, manoA: [24, -24], manoB: [-18, -24], ojos: 'fuerza' }),
            pose({ alto: 18, aplasta: -0.15, manoA: [22, -82], manoB: [-20, -82], ojos: 'fuerza', boca: 'abierta', cinta: -6 }),
            pose({ alto: 8, avanza: 6, manoA: [38, -50], manoB: [20, -50], ojos: 'fuerza', boca: 'abierta', cinta: -8 }),
            pose({ avanza: 8, aplasta: 0.7, cabeza: [4, 0], manoA: [42, -18], manoB: [24, -17], ojos: 'fuerza', boca: 'abierta', cinta: 8, estrella: [58, -10, 13] }),
            pose({ avanza: 8, aplasta: 0.6, cabeza: [4, 0], manoA: [42, -18], manoB: [24, -17], ojos: 'fuerza', boca: 'abierta', panza: 3, cinta: 3, estrella: [66, -14, 8] }),
            pose({ avanza: 3, aplasta: 0.3, manoA: [34, -24], manoB: [10, -22], panza: -3 }),
            pose({ manoA: [31, -34], manoB: [0, -29], panza: 2, ojos: 'feliz' }),
        ],
    },
    // Polar: celebra mostrando los músculos
    musculos: {
        ms: [160, 260, 160, 260, 160, 160, 420],
        poses: [
            pose({ aplasta: 0.2, manoA: [26, -30], manoB: [-24, -30] }),
            pose({ cadera: -2, manoA: [40, -54], codoA: 26, manoB: [-28, -24], codoB: -10 }),
            pose({ aplasta: 0.12, manoA: [28, -32], manoB: [-26, -32] }),
            pose({ cadera: 2, manoA: [30, -24], codoA: 10, manoB: [-40, -54], codoB: -26 }),
            pose({ aplasta: 0.2, manoA: [28, -28], manoB: [-26, -28] }),
            pose({ alto: 5, aplasta: -0.08, manoA: [40, -54], codoA: 26, manoB: [-40, -54], codoB: -26, boca: 'abierta', cinta: 6 }),
            pose({ manoA: [40, -54], codoA: 26, manoB: [-40, -54], codoB: -26, boca: 'abierta', cinta: 3, panza: 1 }),
        ],
    },
    // De anteojos: muchos golpes rápidos
    rapidos: {
        ms: [110, 60, 60, 60, 60, 60, 60, 100],
        poses: [
            pose({ x: -4, aplasta: 0.25, manoA: [10, -36], manoB: [6, -34], ojos: 'fuerza', sudor: 1 }),
            ...[0, 1, 2].flatMap((n) => [
                pose({ avanza: 4 + n * 3, x: 3, cabeza: [3, 0], manoA: [46, -44], manoB: [-8, -32], codoA: 0, ojos: 'fuerza', boca: 'abierta', estrella: [56, -46, 8 + n * 2] }),
                pose({ avanza: 4 + n * 3, x: 4, cadera: 2, cabeza: [4, 1], manoA: [18, -36], manoB: [40, -32], codoB: 0, ojos: 'fuerza', boca: 'abierta', panza: 2, estrella: [52, -32, 8 + n * 2] }),
            ]),
            pose({ manoA: [30, -36], manoB: [-2, -30], sudor: 2, boca: 'o' }),
        ],
    },
    // Malayo: gancho hacia arriba
    gancho: {
        ms: [120, 120, 60, 70, 130, 80, 100],
        poses: [
            pose({ aplasta: 0.3, x: -2, manoA: [18, -24], manoB: [8, -36], ojos: 'fuerza' }),
            pose({ aplasta: 0.55, x: -4, cadera: -3, cabeza: [-3, 1], manoA: [4, -14], manoB: [14, -36], ojos: 'fuerza', sudor: 1 }),
            pose({ avanza: 6, x: 2, manoA: [40, -34], manoB: [-12, -32], ojos: 'fuerza', boca: 'abierta' }),
            pose({ avanza: 10, alto: 14, aplasta: -0.15, cabeza: [-3, -2], manoA: [30, -78], manoB: [-16, -30], pieA: [12, -4], ojos: 'fuerza', boca: 'abierta', estrella: [42, -86, 12] }),
            pose({ avanza: 10, alto: 20, aplasta: -0.15, cabeza: [-3, -2], manoA: [28, -80], manoB: [-18, -30], pieA: [12, -6], ojos: 'feliz', boca: 'abierta', estrella: [42, -88, 8] }),
            pose({ avanza: 5, alto: 6, manoA: [28, -60], manoB: [-14, -32], ojos: 'feliz' }),
            pose({ aplasta: 0.25, manoA: [30, -32], manoB: [-2, -28] }),
        ],
    },
    // Rey: salta y aplasta
    aplastar: {
        ms: [130, 70, 110, 60, 110, 110, 100],
        poses: [
            pose({ aplasta: 0.7, manoA: [26, -22], manoB: [-24, -22], ojos: 'fuerza' }),
            pose({ alto: 30, avanza: 6, aplasta: -0.15, manoA: [24, -70], manoB: [-22, -70], ojos: 'feliz', boca: 'abierta', cinta: -6 }),
            pose({ alto: 52, avanza: 14, manoA: [34, -62], manoB: [-30, -62], pieA: [18, -6], pieB: [-16, -6], ojos: 'feliz', boca: 'abierta', cinta: 8 }),
            pose({ alto: 18, avanza: 20, aplasta: 0.2, manoA: [34, -40], manoB: [-30, -40], pieA: [18, -8], pieB: [-16, -8], ojos: 'fuerza', boca: 'abierta', cinta: 12 }),
            pose({ avanza: 20, aplasta: 0.9, manoA: [34, -24], manoB: [-30, -24], pieA: [18, 0], pieB: [-17, 0], ojos: 'fuerza', boca: 'abierta', panza: 3, estrella: [50, -8, 13] }),
            pose({ avanza: 14, aplasta: 0.5, manoA: [30, -28], manoB: [-26, -28], panza: -3, estrella: [58, -10, 8] }),
            pose({ avanza: 4, manoA: [31, -35], manoB: [-6, -30], ojos: 'feliz', panza: 2 }),
        ],
    },
    dano: {
        ms: [70, 90, 110, 110, 110, 110, 130],
        poses: [
            pose({ x: -2, cabeza: [-5, -1], ojos: 'grandes', boca: 'o', manoA: [26, -50], manoB: [-20, -50], estrella: [22, -62, 9] }),
            pose({ x: -8, cadera: 3, cabeza: [-9, 0], ojos: 'triste', boca: 'abierta', manoA: [26, -56], manoB: [-28, -52], pieA: [14, -5], panza: 4, sudor: 2 }),
            pose({ x: -10, cadera: 4, aplasta: 0.25, cabeza: [-7, 2], ojos: 'triste', boca: 'triste', manoA: [24, -34], manoB: [-28, -30], panza: -4, gotas: 0.1 }),
            pose({ x: -9, cadera: 1, aplasta: 0.2, cabeza: [2, 2], ojos: 'triste', boca: 'triste', manoA: [22, -24], manoB: [-22, -22], panza: 3, gotas: 1 }),
            pose({ x: -8, cadera: -1, aplasta: 0.2, cabeza: [-4, 2], ojos: 'triste', boca: 'triste', manoA: [22, -24], manoB: [-22, -22], panza: -2, gotas: 2 }),
            pose({ x: -6, aplasta: 0.12, cabeza: [2, 1], ojos: 'triste', boca: 'triste', manoA: [23, -28], manoB: [-16, -26], panza: 1, gotas: 3 }),
            pose({ x: -3, ojos: 'cerrados', boca: 'o', cabeza: [0, 1] }),
        ],
    },
    salto: {
        ms: [110, 60, 80, 70, 70, 70, 70, 60, 120, 100],
        poses: [
            pose({ aplasta: 0.8, ojos: 'fuerza', boca: 'triste', manoA: [26, -22], manoB: [-24, -22] }),
            pose({ alto: 14, aplasta: -0.2, ojos: 'feliz', boca: 'abierta', manoA: [22, -78], manoB: [-20, -78], cinta: 6 }),
            pose({ alto: 34, aplasta: 0.2, ojos: 'feliz', boca: 'abierta', manoA: [24, -34], manoB: [-20, -34], pieA: [12, -10], pieB: [-8, -10] }),
            pose({ alto: 46, giro: 1, aplasta: 0.3, ojos: 'grandes', boca: 'o', manoA: [22, -30], manoB: [-16, -30], pieA: [10, -10], pieB: [-8, -10] }),
            pose({ alto: 52, giro: 2, aplasta: 0.3, ojos: 'grandes', boca: 'o', manoA: [22, -30], manoB: [-16, -30], pieA: [10, -10], pieB: [-8, -10] }),
            pose({ alto: 46, giro: 3, aplasta: 0.3, ojos: 'grandes', boca: 'o', manoA: [22, -30], manoB: [-16, -30], pieA: [10, -10], pieB: [-8, -10] }),
            pose({ alto: 30, ojos: 'grandes', boca: 'abierta', manoA: [30, -66], manoB: [-28, -66], pieA: [18, -3], pieB: [-16, -3], cinta: -8 }),
            pose({ alto: 10, ojos: 'grandes', boca: 'abierta', manoA: [30, -62], manoB: [-28, -62], cinta: -8 }),
            pose({ aplasta: 0.9, ojos: 'triste', boca: 'triste', manoA: [30, -26], manoB: [-28, -26], pieA: [18, 0], pieB: [-17, 0], panza: 2, gotas: 0.5 }),
            pose({ aplasta: 0.3, ojos: 'cerrados', boca: 'sonrisa', manoA: [26, -30], manoB: [-22, -30], panza: -3 }),
        ],
    },
    mareo: {
        ms: [130, 130, 130, 130],
        poses: [0.1, 1, 2, 3].map((gotas, i) => pose({
            cadera: [4, 0, -4, 0][i], aplasta: 0.25, cabeza: [[-6, 2], [0, 3], [5, 2], [0, 3]][i], panza: [-2, 0, 2, 0][i],
            ojos: 'triste', boca: 'triste', manoA: [24, -24], manoB: [-22, -22], gotas,
        })),
    },
    celebra: {
        ms: [120, 120, 120, 120, 120, 120, 120, 180],
        poses: [
            pose({ cadera: -5, cabeza: [4, 0], ojos: 'feliz', boca: 'abierta', manoA: [26, -80], manoB: [-24, -46], panza: 3, pieB: [-14, -3] }),
            pose({ cadera: 0, aplasta: 0.2, ojos: 'feliz', boca: 'sonrisa', manoA: [28, -62], manoB: [-26, -62], panza: -2 }),
            pose({ cadera: 5, cabeza: [-4, 0], ojos: 'feliz', boca: 'abierta', manoA: [30, -46], manoB: [-20, -80], panza: -3, pieA: [15, -3] }),
            pose({ cadera: 0, aplasta: 0.2, ojos: 'feliz', boca: 'sonrisa', manoA: [28, -62], manoB: [-26, -62], panza: 2 }),
            pose({ cadera: -6, cabeza: [4, 0], ojos: 'punto', boca: 'sonrisa', manoA: [26, -80], manoB: [-24, -46], panza: 4, pieB: [-14, -5] }),
            pose({ cadera: 6, cabeza: [-4, 0], ojos: 'punto', boca: 'sonrisa', manoA: [30, -46], manoB: [-20, -80], panza: -4, pieA: [15, -5] }),
            pose({ aplasta: 0.4, ojos: 'fuerza', boca: 'triste', manoA: [24, -30], manoB: [-20, -30] }),
            pose({ alto: 8, aplasta: -0.15, ojos: 'feliz', boca: 'abierta', manoA: [27, -84], manoB: [-24, -84], cinta: 5, pieA: [16, 0], pieB: [-16, 0] }),
        ],
    },
}

// Guarda los cuadros ya dibujados para no repetir el trabajo
const guardados = {}
export function cuadro(animacion, numero, color, oso) {
    const clave = [oso.nombre, animacion, numero, color.b, color.guante].join()
    if (guardados[clave]) return guardados[clave]
    const p = animaciones[animacion].poses[numero]
    const pixeles = dibujarPose(p, color, oso)
    const lienzo = document.createElement('canvas')
    lienzo.width = ANCHO
    lienzo.height = ALTO
    const c = lienzo.getContext('2d')
    // Las vueltas en el aire giran el dibujo alrededor de la panza
    const gx = CENTRO + Math.round(p.x * ESCALA)
    const gy = SUELO - 24
    pixeles.forEach((valor, i) => {
        if (!valor) return
        let x = i % ANCHO
        let y = Math.floor(i / ANCHO)
        if (p.espejo) x = 2 * gx - x
        for (let g = 0; g < p.giro; g++) [x, y] = [gx - (y - gy), gy + (x - gx)]
        c.fillStyle = valor
        c.fillRect(x, y, 1, 1)
    })
    return (guardados[clave] = lienzo)
}
