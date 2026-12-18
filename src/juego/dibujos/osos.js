// Los osos. La clave es el valor de "personaje" que guarda la API (el back tiene la misma lista).
// Los colores van de oscuro (borde) a claro.
const CREMA = ['#3d2014', '#d9b58a', '#ecd0a6', '#f8e3c0', '#fdeed3']
const OSCURO = ['#1c1724', '#37303f', '#463d50', '#554b60', '#675c72']

export const osos = {
    normal: {
        nombre: 'Pardo', ropa: 'cinta', golpe: 'golpe', ataque: 'Puñetazo',
        pelo: ['#3d2014', '#8c5630', '#a5683b', '#ba7b48', '#c88c57'], claro: CREMA,
    },
    bandana: {
        nombre: 'Panda', ropa: 'karate', golpe: 'patada', ataque: 'Patada giratoria',
        pelo: ['#2a2433', '#c3bccf', '#dcd7e6', '#f7f4fb', '#ffffff'], claro: ['#2a2433', '#dcd7e6', '#ece8f2', '#ffffff', '#ffffff'],
        patas: OSCURO, orejas: OSCURO, adentro: OSCURO, ojeras: OSCURO,
    },
    audifonos: {
        nombre: 'Polar', ropa: 'bufanda', golpe: 'pisoton', ataque: 'Golpe al piso', celebra: 'musculos', serio: true,
        pelo: ['#34302e', '#cbc6c0', '#e6e2dd', '#faf9f7', '#ffffff'], claro: ['#34302e', '#d8d3cc', '#ebe7e1', '#f1eee9', '#f7f5f1'],
        adentro: ['#34302e', '#a8a19a', '#bfb8b1', '#cbc6c0', '#d8d3cc'],
    },
    lentes: {
        nombre: 'De anteojos', ropa: 'lentes', golpe: 'rapidos', ataque: 'Golpes rápidos',
        pelo: ['#241612', '#4a3128', '#5d3f33', '#70503f', '#82604d'], claro: CREMA,
    },
    gorra: {
        nombre: 'Malayo', ropa: 'gorra', golpe: 'gancho', ataque: 'Gancho',
        pelo: ['#1d151b', '#42353c', '#51434a', '#625259', '#75646b'], claro: ['#3d2014', '#cf9450', '#e3ab63', '#f2c17c', '#f9d297'],
    },
    corona: {
        nombre: 'Rey', ropa: 'corona', golpe: 'aplastar', ataque: 'Salto aplastante',
        pelo: ['#4a2a18', '#c08a55', '#d6a268', '#e8ba80', '#f3cd99'], claro: ['#4a2a18', '#ecd0a6', '#f6e2c2', '#fff3dd', '#fff9ee'],
    },
    // Orejas grandes y peludas, nariz grande y una hoja de eucalipto
    koala: {
        nombre: 'Koala', ropa: 'hoja', golpe: 'gancho', ataque: 'Golpe dormilón', orejasGrandes: true, narizGrande: true,
        pelo: ['#2b2a30', '#7d7b86', '#94929e', '#aaa8b3', '#bfbdc7'], claro: ['#3a3846', '#d9d7e0', '#e8e6ee', '#f4f3f8', '#ffffff'],
    },
    // Naranja, cara blanca, patas oscuras y antifaz de ninja
    pandarojo: {
        nombre: 'Panda rojo', ropa: 'antifaz', golpe: 'patada', ataque: 'Cola giratoria',
        pelo: ['#4a1a0c', '#b4471c', '#cf5a24', '#e2702f', '#ef8a45'], claro: ['#4a1a0c', '#f2e6dc', '#f8efe7', '#ffffff', '#ffffff'],
        patas: ['#1c1012', '#3a2024', '#4a2a2e', '#5a3438', '#6a3e42'], adentro: ['#4a1a0c', '#f2e6dc', '#f8efe7', '#ffffff', '#ffffff'],
    },
    // Oso de peluche con moño y un parche cosido en la cabeza
    peluche: {
        nombre: 'Peluche', ropa: 'moño', golpe: 'aplastar', ataque: 'Abrazo de oso',
        pelo: ['#5a2a22', '#b46e58', '#c7836b', '#d89a82', '#e6b19b'], claro: ['#5a2a22', '#f6dcd0', '#fae8e0', '#fff3ee', '#fff9f6'],
    },
    // Negro con hocico café y gorro de lana. Las ojeras oscuras hacen que sus ojos brillen
    negro: {
        nombre: 'Oso negro', ropa: 'gorro', golpe: 'pisoton', ataque: 'Doble puño',
        pelo: ['#0e0b12', '#24202b', '#2f2a37', '#3b3544', '#484152'], claro: ['#3d2014', '#b98b5e', '#c99c6e', '#d6ad80', '#e2bf94'],
        ojeras: ['#0e0b12', '#1a1620', '#1f1a26', '#24202b', '#2a2532'],
    },
}

export const osoDe = (personaje) => osos[personaje] ?? osos.normal
