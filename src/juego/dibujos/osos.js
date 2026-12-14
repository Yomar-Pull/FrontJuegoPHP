// Los seis osos. La clave es el valor de "personaje" que guarda la API.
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
}

export const osoDe = (personaje) => osos[personaje] ?? osos.normal
