// La cuenta que entró en este navegador: { token, user }. El token lo da Sanctum.
const clave = 'cuenta'

export function leerCuenta() {
    try {
        return JSON.parse(localStorage.getItem(clave))
    } catch {
        return null
    }
}

export const guardarCuenta = (cuenta) => localStorage.setItem(clave, JSON.stringify(cuenta))
export const borrarCuenta = () => localStorage.removeItem(clave)
