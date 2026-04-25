
/**
 * Parsea una imagen en BASE64 a formato BINARIO. Útil para subir a supabase una imagen
 * tomada por capacitor-camera.
 * @param base64 La imagen en base64
 * @returns La imagen en Blob (Binary Large Object)
 */
export function base64ToBlob(base64: string): Blob{
    const byteString = atob(base64.split(',')[1]);
    const mimeString = base64.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mimeString });
}