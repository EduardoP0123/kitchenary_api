const { sql } = require('../config/database');
const nodemailer = require('nodemailer');

//.env 
//dotenv 

// Configuración del servicio de correo (necesitarás instalar nodemailer)
const transporter = nodemailer.createTransport({
  service: 'gmail', // Puedes usar otro servicio si lo prefieres
  auth: {
    user: 'tuapp@gmail.com', // ¡Cambia esto por tu email real!
    pass: 'tucontraseña' // ¡Cambia esto por tu contraseña real!
  }
});

// Generar código aleatorio de 6 dígitos
function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Solicitar restablecimiento de contraseña
const requestPasswordReset = async (req, res) => {
  const { correo } = req.body;
  
  try {
    // Verificar si el usuario existe
    const userCheck = await sql.query`
      SELECT id_usuario FROM Usuario WHERE correo = ${correo}
    `;
    
    if (userCheck.recordset.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'No existe un usuario con ese correo electrónico' 
      });
    }
    
    // Generar código de verificación
    const codigo = generateVerificationCode();
    const expiracion = new Date(Date.now() + 30 * 60000); // Expira en 30 minutos
    
    // Guardar código en la base de datos (primero verificamos si ya existe)
    const checkResetCode = await sql.query`
      SELECT * FROM CodigosRestablecimiento WHERE id_usuario = ${userCheck.recordset[0].id_usuario}
    `;
    
    if (checkResetCode.recordset.length > 0) {
      // Actualizar código existente
      await sql.query`
        UPDATE CodigosRestablecimiento 
        SET codigo = ${codigo}, expiracion = ${expiracion} 
        WHERE id_usuario = ${userCheck.recordset[0].id_usuario}
      `;
    } else {
      // Insertar nuevo código
      await sql.query`
        INSERT INTO CodigosRestablecimiento (id_usuario, codigo, expiracion)
        VALUES (${userCheck.recordset[0].id_usuario}, ${codigo}, ${expiracion})
      `;
    }
    
    // Enviar email con el código
    const mailOptions = {
      from: 'kitchenary@app.com',
      to: correo,
      subject: 'Restablecimiento de contraseña - Kitchenary',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #FA851D;">Kitchenary - Restablecimiento de contraseña</h2>
          <p>Has solicitado restablecer tu contraseña. Usa el siguiente código para continuar:</p>
          <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; letter-spacing: 5px; font-weight: bold;">
            ${codigo}
          </div>
          <p>Este código expirará en 30 minutos.</p>
          <p>Si no solicitaste restablecer tu contraseña, puedes ignorar este correo.</p>
        </div>
      `
    };
    
    // En producción, descomentar esto:
    // await transporter.sendMail(mailOptions);
    
    // Por ahora, solo devolvemos éxito y el código (en producción NO mostrar el código)
    res.json({ 
      success: true, 
      message: 'Código de verificación enviado al correo',
      codigo: codigo // En producción, elimina esta línea
    });
    
  } catch (error) {
    console.error('Error al solicitar restablecimiento:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Verificar código
const verifyCode = async (req, res) => {
  const { correo, codigo } = req.body;
  
  try {
    // Obtener el usuario
    const user = await sql.query`
      SELECT id_usuario FROM Usuario WHERE correo = ${correo}
    `;
    
    if (user.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }
    
    const userId = user.recordset[0].id_usuario;
    
    // Verificar el código
    const verifyResult = await sql.query`
      SELECT * FROM CodigosRestablecimiento 
      WHERE id_usuario = ${userId} 
      AND codigo = ${codigo}
      AND expiracion > ${new Date()}
    `;
    
    if (verifyResult.recordset.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Código inválido o expirado' 
      });
    }
    
    // Código válido
    res.json({ 
      success: true, 
      message: 'Código verificado correctamente',
      userId: userId
    });
    
  } catch (error) {
    console.error('Error al verificar código:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cambiar contraseña
const resetPassword = async (req, res) => {
  const { userId, nuevaContraseña } = req.body;
  
  try {
    // Actualizar contraseña
    await sql.query`
      UPDATE Usuario 
      SET contraseña = ${nuevaContraseña} 
      WHERE id_usuario = ${userId}
    `;
    
    // Eliminar código usado
    await sql.query`
      DELETE FROM CodigosRestablecimiento 
      WHERE id_usuario = ${userId}
    `;
    
    res.json({ 
      success: true, 
      message: 'Contraseña actualizada correctamente' 
    });
    
  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  requestPasswordReset,
  verifyCode,
  resetPassword
};