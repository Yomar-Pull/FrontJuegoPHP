import { useEffect, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'

// Una ventana con el QR del enlace para unirse: se escanea con la cámara del celular y abre ELIGE TU OSO con el código puesto
export default function CodigoQr({ enlace, codigo, cerrar }) {
    const ventana = useRef(null)

    useEffect(() => {
        const abierta = ventana.current
        abierta.showModal()
        return () => abierta.close()
    }, [])

    return (
        <dialog ref={ventana} className="terminar qr" aria-labelledby="qr-titulo" onCancel={(e) => { e.preventDefault(); cerrar() }} onClick={(e) => e.target === ventana.current && cerrar()}>
            <p id="qr-titulo" className="terminar-titulo">ESCANEA PARA UNIRTE</p>
            <QRCodeSVG value={enlace} size={512} level="M" marginSize={2} bgColor="#ffffff" fgColor="#1a1026" title={`QR para unirse con el código ${codigo}`} />
            <p>Apunta la cámara del celular al código. También pueden entrar con el código <b>{codigo}</b>.</p>
            <button type="button" onClick={cerrar} autoFocus>CERRAR</button>
        </dialog>
    )
}
