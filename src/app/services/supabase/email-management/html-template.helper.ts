
export function acceptClientHtml(fullNameClient: string): string {
    const stringReturn =`
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <link href="https://fonts.googleapis.com/css2?family=Epilogue:wght@400;700&display=swap" rel="stylesheet">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Epilogue', sans-serif;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td align="center" style="padding: 40px 0;">
                    <table border="0" cellpadding="0" cellspacing="0" width="550" style="background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.05);">
                        
                        <!-- Línea de acento superior (Igual a la de rechazo para consistencia) -->
                        <tr>
                            <td height="56" style="background-color: #64b5f6; line-height: 12px; font-size: 1px;">&nbsp;</td>
                        </tr>

                        <!-- Header Unificado -->
                        <tr>
                            <td align="center" style="padding: 45px 20px 20px 20px;">
                                <img src="https://mailsend-email-assets.mailtrap.io/agb3hx8pekhtm2t0kg9qzai4e5xt.png" alt="Aperture" width="130" style="display: block; border: 0;">
                            </td>
                        </tr>

                        <!-- Content -->
                        <tr>
                            <td style="padding: 0 50px 45px 50px; text-align: center;">
                                <h1 style="color: #1976d2; font-size: 26px; margin: 0 0 15px 0; font-weight: 700; letter-spacing: -0.5px;">
                                    ¡Tu cuenta está lista!
                                </h1>
                                <p style="font-size: 17px; color: #333333; margin-bottom: 20px;">
                                    ¡Excelentes noticias, <strong>${fullNameClient}</strong>!
                                </p>
                                
                                <p style="font-size: 15px; color: #666666; line-height: 1.7; margin: 0 0 35px 0;">
                                    Tu perfil ha sido <span style="color: #1976d2; font-weight: bold;">validado y aceptado</span> por nuestro equipo de supervisión. Ya puedes acceder a todas las funcionalidades del restaurante.
                                </p>

                                <!-- Botón Estilizado y Redondeado -->
                                <table border="0" cellpadding="0" cellspacing="0" align="center">
                                </table>
                            </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                            <td align="center" style="padding: 30px; background-color: #fafafa; border-top: 1px solid #eeeeee;">
                                <p style="color: #aaaaaa; font-size: 12px; margin: 0; letter-spacing: 1px; text-transform: uppercase;">
                                    Bienvenidos a la experiencia Aperture
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>`

    return stringReturn;
}

export function rejectClientHtml(fullNameClient: string, motiveOfReject : string): string {
    const stringReturn =`
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <link href="https://fonts.googleapis.com/css2?family=Epilogue:wght@400;700&display=swap" rel="stylesheet">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Epilogue', sans-serif;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td align="center" style="padding: 40px 0;">
                    <table border="0" cellpadding="0" cellspacing="0" width="550" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.05);">
                        
                        <!-- Línea de acento superior (Más grande) -->
                        <tr>
                            <td height="56" style="background-color: #bf5a67; line-height: 12px; font-size: 1px;">&nbsp;</td>
                        </tr>

                        <!-- Header Unificado en Blanco -->
                        <tr>
                            <td align="center" style="padding: 40px 20px 30px 20px;">
                                <img src="https://mailsend-email-assets.mailtrap.io/agb3hx8pekhtm2t0kg9qzai4e5xt.png" alt="Aperture" width="130" style="display: block; border: 0;">
                            </td>
                        </tr>

                        <!-- Content -->
                        <tr>
                            <td style="padding: 0 50px 40px 50px; text-align: center;">
                                <h1 style="color: #bf5a67; font-size: 24px; margin: 0 0 15px 0; font-weight: 700;">Estado de Solicitud</h1>
                                <p style="font-size: 16px; color: #333333; margin-bottom: 25px;">Hola <strong>${fullNameClient}</strong>,</p>
                                
                                <p style="font-size: 15px; color: #666666; line-height: 1.6; margin: 0;">
                                    Lamentamos informarte que tu registro en <span style="color: #bf5a67; font-weight: bold;">Aperture Restaurante</span> no ha sido aprobado por el siguiente motivo:
                                </p>

                                <!-- Caja de motivo estilizada -->
                                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top: 30px;">
                                    <tr>
                                        <td style="padding: 25px; background-color: #fffafa; border: 1px dashed #bf5a67; border-radius: 8px; color: #bf5a67; font-style: italic; font-size: 15px;">
                                            "${motiveOfReject}"
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                            <td align="center" style="padding: 30px; background-color: #fafafa; border-top: 1px solid #eeeeee;">
                                <p style="color: #aaaaaa; font-size: 12px; margin: 0; letter-spacing: 1px;">&copy; 2026 APERTURE RESTAURANTE</p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `

    return stringReturn;
}