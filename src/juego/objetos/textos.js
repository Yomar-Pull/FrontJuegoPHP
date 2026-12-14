const BORDE = '#1a1026'

// Texto con la letra del juego y borde oscuro
export function texto(escena, x, y, contenido, tamaño, opciones = {}) {
    const { color = '#ffffff', ancho, sombra = BORDE, borde = 8, caida = 6 } = opciones
    const t = escena.add.text(x, y, contenido, {
        fontFamily: '"Press Start 2P"',
        fontSize: Math.round(tamaño),
        color,
        align: 'center',
        lineSpacing: 4,
        resolution: escena.registry.get('nitidez'),
        padding: { x: borde / 2, y: borde / 2 },
    })
    if (borde) t.setStroke(BORDE, borde).setShadow(caida, caida, sombra, 0, true, true)
    if (ancho) t.setWordWrapWidth(ancho, true)
    return t
}

// El nombre de una persona, para poner debajo de su oso
export function letrero(escena, nombre, { fondo = BORDE, color } = {}) {
    const t = texto(escena, 0, 0, nombre, 13, { borde: 0, color }).setBackgroundColor(fondo).setOrigin(0.5, 0)
    t.nombre = nombre
    return t
}

// Con lugar de sobra el nombre va completo. Si hay poco, con letra más chica y cortado.
export const letreroCompleto = (t, ancho) => t.setFontSize(13).setPadding(8, 6).setWordWrapWidth(Math.min(ancho, 220), true).setText(t.nombre)
export function letreroCorto(t, ancho) {
    const letras = Math.floor((ancho - 16) / 10)
    const corto = t.nombre.length > letras ? `${t.nombre.slice(0, Math.max(1, letras - 1)).trim()}…` : t.nombre
    return t.setFontSize(10).setPadding(6, 6).setWordWrapWidth(null).setText(corto)
}
