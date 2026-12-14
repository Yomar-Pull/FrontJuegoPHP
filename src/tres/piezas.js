import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Las piezas con las que se arma todo lo 3D. Las formas y los colores repetidos se guardan para usarlos otra vez.
const colores = {}
const formas = {}

// "brillo" hace que el color se vea encendido, como una pantalla
export const color = (tono, brillo = 0) => (colores[`${tono}-${brillo}`] ??= new T.MeshLambertMaterial({ color: tono, emissive: brillo ? tono : '#000', emissiveIntensity: brillo }))

function pieza(padre, forma, material, x, y, z) {
    const nueva = new T.Mesh(forma, typeof material === 'string' ? color(material) : material)
    nueva.position.set(x, y, z)
    nueva.castShadow = true
    nueva.receiveShadow = true
    padre.add(nueva)
    return nueva
}

// "redondo" es cuánto se redondean las esquinas
export function caja(padre, [ancho, alto, fondo], material, [x, y, z] = [0, 0, 0], redondo = 0) {
    const clave = [ancho, alto, fondo, redondo].join()
    const radio = Math.min(redondo, ancho / 2.01, alto / 2.01, fondo / 2.01)
    formas[clave] ??= redondo ? new RoundedBoxGeometry(ancho, alto, fondo, 3, radio) : new T.BoxGeometry(ancho, alto, fondo)
    return pieza(padre, formas[clave], material, x, y, z)
}

// Una copa que se apoya en el punto que se le da
export function copa(padre, tono, lugar, tamaño = 1) {
    const nueva = grupo(padre, lugar)
    nueva.scale.setScalar(tamaño)
    caja(nueva, [0.42, 0.14, 0.34], '#3d2014', [0, 0.07, 0])
    caja(nueva, [0.12, 0.2, 0.12], tono, [0, 0.22, 0])
    caja(nueva, [0.46, 0.4, 0.36], tono, [0, 0.5, 0], 0.1)
    caja(nueva, [0.74, 0.1, 0.1], tono, [0, 0.6, 0])
    return nueva
}

export function tubo(padre, arriba, abajo, alto, material, [x, y, z]) {
    const clave = ['tubo', arriba, abajo, alto].join()
    formas[clave] ??= new T.CylinderGeometry(arriba, abajo, alto, 10)
    return pieza(padre, formas[clave], material, x, y, z)
}

// Junta varias piezas para moverlas o girarlas a la vez
export function grupo(padre, [x, y, z], giro = 0) {
    const nuevo = new T.Group()
    nuevo.position.set(x, y, z)
    nuevo.rotation.y = giro
    padre.add(nuevo)
    return nuevo
}

// Une todas las piezas de algo en una sola, con sus colores. Ya no mueve los brazos, pero se dibuja mucho más rápido.
// "sombra" es el color con el que se oscurece.
export function compactar(algo, sombra = '#ffffff') {
    const oscuro = new T.Color(sombra)
    algo.updateMatrixWorld(true)
    const partes = []
    algo.traverse(({ geometry, material, matrixWorld }) => {
        if (!geometry) return
        const parte = geometry.index ? geometry.toNonIndexed() : geometry.clone()
        parte.applyMatrix4(matrixWorld)
        const { r, g, b } = material.color.clone().multiply(oscuro)
        const tonos = Array.from({ length: parte.attributes.position.count }, () => [r, g, b]).flat()
        parte.setAttribute('color', new T.Float32BufferAttribute(tonos, 3))
        partes.push(parte)
    })
    return new T.Mesh(mergeGeometries(partes), new T.MeshLambertMaterial({ vertexColors: true }))
}

// Un material con pixel art: "pintar" recibe el lienzo para dibujar en él
export function pintado(ancho, alto, pintar, brillo = 0) {
    const lienzo = document.createElement('canvas')
    lienzo.width = ancho
    lienzo.height = alto
    pintar(lienzo.getContext('2d'))
    const textura = new T.CanvasTexture(lienzo)
    textura.magFilter = textura.minFilter = T.NearestFilter
    textura.generateMipmaps = false
    textura.colorSpace = T.SRGBColorSpace
    const encendido = brillo ? { emissive: '#ffffff', emissiveMap: textura, emissiveIntensity: brillo } : {}
    return new T.MeshLambertMaterial({ map: textura, ...encendido })
}
