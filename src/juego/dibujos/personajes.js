// Cada letra es un pixel de color. El punto es transparente.
// Todos usan la misma cabeza y cambian de accesorio.
export const cabeza = [
    '................',
    '................',
    '................',
    '..ooo......ooo..',
    '.obbboooooobbbo.',
    '.obbbbbbbbbbbbo.',
    '.obbffffffffbbo.',
    '..obokffffkobo..',
    '..obfwkffwkfbo..',
    '..obfrffffrfbo..',
    '...oobfoofboo...',
]

// El número de cada fila dice dónde va el accesorio
export const accesorios = {
    normal: {},
    gorra: {
        2: '....cccccccc....',
        3: '...cccccccccc...',
        4: '...cccccccccc...',
        5: '..CCCCCCCCCCCCCC',
    },
    lentes: {
        7: '...kkkkkkkkkk...',
        8: '....klk..klk....',
    },
    corona: {
        1: '....y..yy..y....',
        2: '....yy.yy.yy....',
        3: '....yyyyyyyy....',
        4: '....yryyyyry....',
    },
    audifonos: {
        3: '....kkkkkkkk....',
        4: '...k........k...',
        6: '.cc..........cc.',
        7: '.cc..........cc.',
        8: '.cc..........cc.',
    },
    bandana: {
        5: '.cccccccccccccc.',
        6: '..............cc',
    },
}

const fijos = {
    o: '#1a1026',
    f: '#ffe0b5',
    w: '#ffffff',
    k: '#1a1026',
    r: '#ff7a8a',
    l: '#6fe3ff',
    y: '#ffd23f',
    c: '#3fe0d0',
    C: '#148f86',
}

export const colores = {
    rojo: { b: '#ef3e4a', guante: '#ffb020', fondo: '#7a1230' },
    azul: { b: '#3b82f6', guante: '#ff5a5f', fondo: '#152a78' },
    verde: { b: '#2fbf5b', guante: '#ffd23f', fondo: '#0c5238' },
    amarillo: { b: '#f5b82e', guante: '#e5484d', fondo: '#7a4a08' },
    morado: { b: '#9b5cf6', guante: '#3fe0d0', fondo: '#42177d' },
    negro: { b: '#5b5878', guante: '#ef3e4a', fondo: '#26233f' },
}

// Si el equipo se llama "Verde", usa el verde. Si no, usa uno por turno.
export function colorDeEquipo(nombre, turno) {
    const texto = nombre.toLowerCase()
    const clave = Object.keys(colores).find((c) => texto.includes(c))
    const turnos = ['rojo', 'azul', 'amarillo', 'morado', 'verde', 'negro']
    return colores[clave ?? turnos[turno % turnos.length]]
}

function oscuro(hex) {
    const n = parseInt(hex.slice(1), 16)
    const parte = (v) => Math.round((n >> v & 255) * 0.65).toString(16).padStart(2, '0')
    return '#' + parte(16) + parte(8) + parte(0)
}

// Cada bloque es: x, y, ancho, alto, letra
const piernas = [
    [3, 16, 6, 4, 'o'], [4, 16, 4, 2, 's'], [4, 18, 4, 1, 'C'],
    [13, 16, 7, 4, 'o'], [14, 16, 4, 2, 'b'], [14, 18, 5, 1, 'C'],
]
const torso = [
    [2, 12, 5, 4, 'o'], [3, 13, 4, 2, 's'],
    [5, 11, 12, 7, 'o'], [6, 11, 10, 6, 'b'], [6, 11, 2, 6, 's'],
    [9, 12, 5, 3, 'f'], [6, 16, 10, 1, 'C'],
]
const brazos = {
    guardia: [
        [11, 10, 6, 5, 'o'], [12, 11, 4, 3, 'g'], [12, 11, 1, 1, 'w'],
        [16, 11, 4, 4, 'o'], [16, 12, 3, 2, 'b'],
        [18, 8, 5, 6, 'o'], [19, 9, 3, 4, 'g'], [19, 9, 1, 1, 'w'],
    ],
    golpe: [
        [9, 11, 6, 5, 'o'], [10, 12, 4, 3, 'g'], [10, 12, 1, 1, 'w'],
        [15, 10, 8, 4, 'o'], [15, 11, 8, 2, 'b'],
        [21, 9, 5, 6, 'o'], [22, 10, 3, 4, 'g'], [22, 10, 1, 1, 'w'],
    ],
    victoria: [
        [0, 9, 5, 6, 'o'], [1, 9, 3, 5, 's'],
        [-2, 4, 5, 6, 'o'], [-1, 5, 3, 4, 'g'], [-1, 5, 1, 1, 'w'],
        [17, 9, 5, 6, 'o'], [18, 9, 3, 5, 'b'],
        [19, 4, 5, 6, 'o'], [20, 5, 3, 4, 'g'], [20, 5, 1, 1, 'w'],
    ],
}

// La pose puede ser "guardia", "golpe" o "victoria"
export function pixeles(personaje, color, pose) {
    const paleta = { ...fijos, b: color.b, s: oscuro(color.b), g: color.guante }
    const extra = accesorios[personaje] ?? {}
    const dibujo = {}
    const pintar = (bloques) => bloques.forEach(([x, y, ancho, alto, letra]) => {
        for (let i = x; i < x + ancho; i++) for (let j = y; j < y + alto; j++) dibujo[`${i},${j}`] = letra
    })
    pintar(piernas)
    pintar(torso)
    cabeza.forEach((fila, y) => {
        for (let x = 0; x < 16; x++) {
            const encima = extra[y]?.[x] ?? '.'
            const letra = encima !== '.' ? encima : fila[x]
            if (letra !== '.') dibujo[`${x + 3},${y}`] = letra
        }
    })
    pintar(brazos[pose])
    return Object.entries(dibujo).map(([lugar, letra]) => {
        const [x, y] = lugar.split(',').map(Number)
        return { x, y, color: paleta[letra] }
    })
}
