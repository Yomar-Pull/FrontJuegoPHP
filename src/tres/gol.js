import * as T from 'three'
import { crearOso, gestos } from './oso.js'
import { caja, grupo, pintado, tubo } from './piezas.js'

// La cancha mide 12 x 6.8. El pasto está en y = 0, las barras encima y el piso más abajo.
// El equipo que hace el gol ataca hacia la derecha (x positivo): ahí está el arco del rival.
const LARGO = 6
const ANCHO = 3.4
const R = 0.22 // radio de la pelota
const BARRA = 1.05 // altura de las barras
const PISO = -1.8
const BOCA = 0.8 // medio ancho del arco
// Los cortes de cámara, en segundos. Duran lo mismo que la repetición del billar (ver .tronera en estilos.css)
const PATEA = 0.8
const ENTRA = 1.75
const ABRE = 2.35
export const DURA = 3

const limitar = (n) => Math.min(1, Math.max(0, n))
const suave = (n) => n * n * (3 - 2 * n)

// La pelota sale del pie del delantero y entra al arco, lejos del arquero
const inicio = new T.Vector3(3.05, R, 0)
const linea = new T.Vector3(LARGO, R, -0.4)
const fondo = new T.Vector3(LARGO + 0.85, R, -0.45)
const rumbo = linea.clone().sub(inicio).normalize()
const costado = new T.Vector3(-rumbo.z, 0, rumbo.x) // perpendicular, hacia el frente de la mesa

// Las barras de cada equipo: dónde van y cuántos muñecos tienen (arquero, defensas, medios y delanteros)
const barras = [[-5.2, 1], [-3.9, 2], [-0.6, 5], [2.6, 3]]
const filas = { 1: [0], 2: [-0.85, 0.85], 3: [-1.15, 0, 1.15], 5: [-2.4, -1.2, 0, 1.2, 2.4] }

// La repetición de un gol en el futbolín, como la de la bola en el billar: cuatro cortes de cámara en cámara lenta.
// Los datos que recibe de React, una sola vez:
// { equipo: { b, guante }, rival: { b, guante }, osos: [personaje] }
export function crearGol() {
    const escena = new T.Scene()
    escena.background = new T.Color('#0d0616')
    let obra = null

    return {
        escena,
        letreros: [],
        cambiar(datos) {
            obra ??= armar(escena, datos)
        },
        mover(t) {
            obra?.mover(t)
        },
        filmar(camara, t) {
            obra?.filmar(camara, t)
            return true
        },
    }
}

function armar(escena, { equipo, rival, osos = [] }) {
    iluminar(escena, equipo.b)
    caja(escena, [60, 0.4, 60], '#1f1230', [0, PISO - 0.2, 0])
    ponerMesa(escena)
    const cartel = ponerCartel(escena, equipo.b)

    // Las barras de los dos equipos. Las del rival están al revés: miran hacia el otro lado de la cancha
    const mias = barras.map(([x, cuantos]) => ponerBarra(escena, x, filas[cuantos], equipo.b, -1))
    const suyas = barras.map(([x, cuantos]) => ponerBarra(escena, -x, filas[cuantos], rival.b, 1))
    const delantero = mias[3]
    const arquero = suyas[0]

    const pelota = new T.Mesh(new T.IcosahedronGeometry(R, 1), pintado(16, 16, (c) => {
        c.fillStyle = '#fff6e0'
        c.fillRect(0, 0, 16, 16)
        c.fillStyle = '#1a1026'
        for (const [x, y] of [[2, 2], [10, 4], [5, 10], [12, 12]]) c.fillRect(x, y, 3, 3)
    }))
    pelota.castShadow = true
    escena.add(pelota)

    // El equipo que hizo el gol juega desde atrás de la mesa y festeja
    const testigos = osos.slice(0, 3).map((personaje, i) => {
        const oso = crearOso(escena, personaje, equipo)
        oso.position.set(LARGO - 3.6 + i * 1.6, PISO, -ANCHO - 1.6)
        return oso
    })

    const eje = new T.Vector3()
    const mira = new T.Vector3()

    return {
        mover(t) {
            // Las barras se mueven un poco, como cuando alguien las agarra
            ;[...mias, ...suyas].forEach((barra, i) => { barra.rotation.z = Math.sin(t * 3 + i * 1.3) * 0.12 })

            // El delantero se echa para atrás y patea: pasa por el medio justo cuando toca la pelota
            if (t < 0.55) delantero.rotation.z = -1.1 * suave(t / 0.55)
            else if (t < 0.95) delantero.rotation.z = -1.1 + 2 * ((t - 0.55) / 0.4)
            else delantero.rotation.z = 0.9 - 0.6 * suave(limitar((t - 0.95) / 0.8))

            // El arquero se tira para el otro lado
            const tira = suave(limitar((t - PATEA) / 0.5))
            arquero.position.z = tira * 0.6
            arquero.rotation.z = Math.sin(t * 3) * 0.12 + tira * 0.5

            // La pelota va en cámara lenta hasta la línea, entra, choca con la red y cae
            const va = limitar((t - PATEA) / (ENTRA - PATEA))
            pelota.position.lerpVectors(inicio, linea, va * (1.15 - 0.15 * va))
            const adentro = limitar((t - ENTRA) / 0.2)
            if (adentro > 0) pelota.position.lerpVectors(linea, fondo, adentro)
            const cae = limitar((t - ENTRA - 0.2) / 0.35)
            if (cae > 0) {
                pelota.position.x = fondo.x - Math.sin(cae * Math.PI) * 0.25
                pelota.position.y = R - cae * cae * 0.4
            }
            eje.set(rumbo.z, 0, -rumbo.x)
            pelota.quaternion.setFromAxisAngle(eje, -inicio.distanceTo(pelota.position) / R)

            // El cartel de GOL se prende y parpadea
            cartel.prender(t > ENTRA && Math.floor((t - ENTRA) * 8) % 2 === 0)

            testigos.forEach((oso, i) => {
                if (t < ENTRA + 0.2) gestos.juega(oso, t + i)
                else gestos.festeja(oso, t + i * 0.2)
            })
        },
        filmar(camara, t) {
            camara.near = 0.1
            camara.up.set(0, 1, 0)
            if (t < PATEA) {
                // 1. Detrás del delantero, bien abajo, acercándose. Va entre dos barras para que no la tape un muñeco
                const acerca = suave(t / PATEA)
                camara.fov = 42
                camara.position.set(0.9 + acerca * 0.9, 0.75 - acerca * 0.2, 1.2 - acerca * 0.45)
                mira.copy(inicio)
            } else if (t < ENTRA - 0.3) {
                // 2. Desde el costado, por encima de los muñecos, siguiendo la pelota en cámara lenta y ladeada
                const va = (t - PATEA) / (ENTRA - 0.3 - PATEA)
                camara.fov = 38
                camara.position.copy(pelota.position).addScaledVector(costado, 2.5 - va * 0.4).addScaledVector(rumbo, -0.6)
                camara.position.y = 1.95 - va * 0.3
                mira.copy(pelota.position).lerp(linea, 0.4)
                camara.up.set(Math.sin(0.2) * rumbo.z, Math.cos(0.2), -Math.sin(0.2) * rumbo.x)
            } else if (t < ABRE) {
                // 3. Desde adentro del arco: la pelota viene directo a la cámara y choca con la red
                const va = (t - ENTRA + 0.3) / (ABRE - ENTRA + 0.3)
                camara.fov = 46
                camara.position.set(LARGO + 1.15, 0.55 + va * 0.15, 0.45)
                mira.set(LARGO - 1.5, 0.2, -0.5)
            } else {
                // 4. Toda la mesa, con el cartel prendido y el equipo festejando
                const abre = suave(limitar((t - ABRE) / 0.4))
                camara.fov = 40
                camara.position.set(1 - abre * 2, 3.8 + abre, 6.8 + abre * 1.5)
                mira.set(3, 0.2, -1.4)
            }
            // La patada y el choque con la red sacuden la cámara un momento
            const sacude = Math.max(0, 1 - (t - PATEA) / 0.25) * (t >= PATEA ? 0.06 : 0) + Math.max(0, 1 - (t - ENTRA - 0.2) / 0.3) * (t >= ENTRA + 0.2 ? 0.07 : 0)
            camara.position.x += Math.sin(t * 93) * sacude
            camara.position.y += Math.cos(t * 71) * sacude
            camara.updateProjectionMatrix()
            camara.lookAt(mira)
        },
    }
}

// Una barra de lado a lado con sus muñecos colgando. Gira sobre su eje (rotation.z) para patear.
// "mango" dice de qué lado de la mesa está la manija: -1 atrás (mira a la derecha), 1 adelante (mira a la izquierda).
function ponerBarra(escena, x, lugares, tono, mango) {
    const barra = grupo(escena, [x, BARRA, 0])
    tubo(barra, 0.05, 0.05, ANCHO * 2 + 2.2, '#dfe6ee', [0, 0, 0]).rotation.x = Math.PI / 2
    tubo(barra, 0.13, 0.13, 0.9, '#1a1026', [0, 0, mango * (ANCHO + 1.4)]).rotation.x = Math.PI / 2
    for (const z of lugares) ponerMunieco(barra, z, tono).rotation.y = mango > 0 ? Math.PI : 0
    return barra
}

// Un muñeco de futbolín con cabeza de oso: la barra le pasa por los hombros y el pie casi toca el pasto
function ponerMunieco(barra, z, tono) {
    const munieco = grupo(barra, [0, 0, z])
    caja(munieco, [0.34, 0.3, 0.34], '#a8764a', [0, 0.14, 0], 0.08)
    for (const lado of [-1, 1]) caja(munieco, [0.1, 0.1, 0.08], '#a8764a', [0, 0.32, lado * 0.12])
    caja(munieco, [0.06, 0.06, 0.04], '#1a1026', [0.17, 0.16, 0])
    caja(munieco, [0.3, 0.5, 0.4], tono, [0, -0.28, 0], 0.05)
    caja(munieco, [0.3, 0.16, 0.4], '#1a1026', [0, -0.58, 0])
    caja(munieco, [0.36, 0.26, 0.32], '#fff6e0', [0.03, -0.82, 0], 0.05)
    return munieco
}

function ponerMesa(escena) {
    const madera = '#6b3a1f'
    caja(escena, [LARGO * 2 + 0.6, 1.2, ANCHO * 2 + 0.6], '#4a2514', [0, -0.65, 0], 0.08)
    caja(escena, [LARGO * 2, 0.1, ANCHO * 2], pintado(96, 56, (c) => {
        for (let i = 0; i < 8; i++) {
            c.fillStyle = i % 2 ? '#2d9a4b' : '#37ae58'
            c.fillRect(i * 12, 0, 12, 56)
        }
        c.strokeStyle = '#ffffff'
        c.strokeRect(1.5, 1.5, 93, 53)
        c.strokeRect(1.5, 16.5, 11, 23)
        c.strokeRect(83.5, 16.5, 11, 23)
        c.fillStyle = '#ffffff'
        c.fillRect(47, 1, 2, 54)
        c.beginPath()
        c.arc(48, 28, 9, 0, Math.PI * 2)
        c.stroke()
    }), [0, -0.05, 0])
    // Las paredes largas, de lado a lado
    for (const lado of [-1, 1]) caja(escena, [LARGO * 2 + 0.6, 1, 0.3], madera, [0, 0.4, lado * (ANCHO + 0.15)], 0.05)
    // Las paredes cortas, con el hueco del arco en el medio
    for (const lado of [-1, 1]) {
        const x = lado * (LARGO + 0.15)
        for (const z of [-1, 1]) caja(escena, [0.3, 1, ANCHO - BOCA + 0.3], madera, [x, 0.4, z * (BOCA + (ANCHO - BOCA + 0.3) / 2)], 0.05)
        caja(escena, [0.3, 0.25, BOCA * 2], madera, [x, 0.78, 0], 0.05)
        ponerArco(escena, lado)
    }
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) caja(escena, [0.7, 1.6, 0.7], '#3d2014', [x * (LARGO - 0.5), PISO + 0.8, z * (ANCHO - 0.5)])
}

// La caja del arco, detrás de la pared, con su red
function ponerArco(escena, lado) {
    const red = pintado(16, 16, (c) => {
        c.fillStyle = '#120a1c'
        c.fillRect(0, 0, 16, 16)
        c.fillStyle = '#d8d2e6'
        for (let i = 0; i < 16; i += 4) {
            c.fillRect(i, 0, 1, 16)
            c.fillRect(0, i, 16, 1)
        }
    })
    const x = lado * (LARGO + 0.85)
    caja(escena, [1.1, 0.1, BOCA * 2 + 0.2], '#120a1c', [x, -0.45, 0])
    caja(escena, [0.1, 1.2, BOCA * 2 + 0.2], red, [lado * (LARGO + 1.4), 0.15, 0])
    for (const z of [-1, 1]) caja(escena, [1.1, 1.2, 0.1], red, [x, 0.15, z * (BOCA + 0.1)])
}

// El cartel de GOL, colgado detrás del arco del rival. "prender" lo enciende con el color del equipo.
function ponerCartel(escena, tono) {
    const letras = (fondo, letra, brillo) => pintado(48, 16, (c) => {
        c.fillStyle = fondo
        c.fillRect(0, 0, 48, 16)
        c.fillStyle = letra
        c.font = '8px "Press Start 2P"'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText('GOL', 24, 9)
    }, brillo)
    const apagado = letras('#241a38', '#4a3d60', 0)
    const prendido = letras(tono, '#fff6e0', 1)
    const cartel = grupo(escena, [LARGO - 0.8, 2.6, -ANCHO - 0.4])
    for (const x of [-1.2, 1.2]) caja(cartel, [0.08, 2, 0.08], '#3a3244', [x, -1.3, 0])
    const panel = caja(cartel, [3, 1, 0.2], apagado, [0, 0, 0], 0.04)
    return {
        prender(si) {
            panel.material = si ? prendido : apagado
        },
    }
}

function iluminar(escena, tono) {
    const foco = new T.DirectionalLight('#fff1d6', 2.8)
    foco.position.set(1, 12, 3)
    foco.castShadow = true
    foco.shadow.mapSize.set(2048, 2048)
    foco.shadow.normalBias = 0.03
    Object.assign(foco.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, far: 30 })
    // Una luz del color del equipo, de costado, para que se note quién hizo el gol
    const borde = new T.DirectionalLight(tono, 1.8)
    borde.position.set(10, 3, -8)
    escena.add(new T.HemisphereLight('#8c7ab8', '#1a1026', 1.1), foco, borde)
}
