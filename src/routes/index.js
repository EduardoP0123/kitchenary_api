const express = require('express');
const router = express.Router();
const { sql } = require('../config/database');
const passwordResetController = require('../controllers/passwordResetController');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const cloudinary = require('../config/cloudinary');

// Configurar CORS
router.use(cors());

// Configurar multer para almacenar temporalmente
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../temp-uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// Límite para imágenes grandes
router.use(express.json({limit: '50mb'}));
router.use(express.urlencoded({extended: true, limit: '50mb'}));

// Ruta de login
router.post('/login', async (req, res) => {
    const { correo, contraseña } = req.body;
    try {
        const result = await sql.query`
            SELECT * FROM Usuario WHERE correo = ${correo} AND contraseña = ${contraseña}
        `;
        if (result.recordset.length > 0) {
            res.json({ success: true, usuario: result.recordset[0] });
        } else {
            res.status(401).json({ success: false, message: 'Credenciales incorrectas' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Ruta de registro
router.post('/register', async (req, res) => {
    const { nombre_usuario, correo, contraseña } = req.body;
    try {
        
        const existe = await sql.query`
            SELECT * FROM Usuario WHERE correo = ${correo}
        `;
        if (existe.recordset.length > 0) {
            return res.status(400).json({ success: false, message: 'El correo ya está registrado' });
        }

        await sql.query`
            INSERT INTO Usuario (nombre_usuario, correo, contraseña)
            VALUES (${nombre_usuario}, ${correo}, ${contraseña})
        `;
        res.json({ success: true, message: 'Usuario registrado correctamente' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// NUEVA FUNCIÓN: Subir imagen a Cloudinary
async function uploadToCloudinary(imagePath) {
  try {
    // Subir a Cloudinary
    const result = await cloudinary.uploader.upload(imagePath, {
      folder: 'kitchenary_recipes',
      use_filename: true,
      unique_filename: true,
    });
    
    // Eliminar archivo temporal si existe
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
    
    return result.secure_url;
  } catch (error) {
    console.error('Error al subir a Cloudinary:', error);
    throw error;
  }
}

// Ruta para guardar receta con imagen - MODIFICADA para usar Cloudinary e ingredientes
router.post('/recetas', upload.single('imagen'), async (req, res) => {
  try {
    const { titulo, descripcion, tiempo_preparacion, pasos, id_categoria, id_usuario, ingredientes } = req.body;
    
    console.log('Recibido en /recetas:');
    console.log('id_usuario:', id_usuario);
    console.log('titulo:', titulo);
    
    let imagenUrl = null;
    
    // Si hay imagen, subir a Cloudinary
    if (req.file) {
      imagenUrl = await uploadToCloudinary(req.file.path);
    }

    if (!id_usuario) {
      return res.status(400).json({ success: false, message: 'Falta el id_usuario' });
    }

    // Insertar en la base de datos la URL de Cloudinary
    const result = await sql.query`
      INSERT INTO Receta (titulo, descripcion, imagen, tiempo_preparacion, pasos, ingredientes, id_categoria, fecha_creacion, id_usuario)
      VALUES (${titulo}, ${descripcion}, ${imagenUrl}, ${parseInt(tiempo_preparacion)}, ${pasos}, ${ingredientes}, ${parseInt(id_categoria)}, ${new Date()}, ${parseInt(id_usuario)})
      SELECT SCOPE_IDENTITY() AS id
    `;
    
    const recetaId = result.recordset[0].id;
    
    res.json({ 
      success: true, 
      message: 'Receta guardada correctamente', 
      receta: {
        id: recetaId,
        titulo,
        descripcion,
        imagen: imagenUrl,
        tiempo_preparacion,
        ingredientes,
        pasos,
        id_usuario
      }
    });
  } catch (error) {
    console.error('Error al guardar receta:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Ruta para obtener todas las recetas
router.get('/recetas', async (req, res) => {
  try {
    const result = await sql.query`
      SELECT r.*, u.correo as correo_usuario, u.nombre_usuario
      FROM Receta r
      LEFT JOIN Usuario u ON r.id_usuario = u.id_usuario
      ORDER BY r.fecha_creacion DESC
    `;
    
    // Log para depuración
    console.log('Recetas obtenidas:', result.recordset.length);
    if (result.recordset.length > 0) {
      console.log('Primera receta:', result.recordset[0].id_receta, 
                  'Usuario:', result.recordset[0].id_usuario, 
                  'Nombre:', result.recordset[0].nombre_usuario);
    }
    
    res.json({ success: true, recetas: result.recordset });
  } catch (error) {
    console.error('Error al obtener recetas:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Ruta para obtener una receta por ID
router.get('/recetas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await sql.query`
      SELECT r.*, u.correo as correo_usuario, u.nombre_usuario
      FROM Receta r
      LEFT JOIN Usuario u ON r.id_usuario = u.id_usuario
      WHERE r.id_receta = ${id}
    `;
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    }
    
    res.json({ success: true, receta: result.recordset[0] });
  } catch (error) {
    console.error('Error al obtener receta:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// COMENTARIOS: Agregar comentario
router.post('/comentarios', async (req, res) => {
  try {
    const { id_receta, id_usuario, texto } = req.body;
    await sql.query`
      INSERT INTO Comentario (id_receta, id_usuario, texto)
      VALUES (${id_receta}, ${id_usuario}, ${texto})
    `;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// COMENTARIOS: Obtener comentarios de una receta
router.get('/comentarios/:id_receta', async (req, res) => {
  try {
    const { id_receta } = req.params;
    console.log(`Solicitando comentarios para receta: ${id_receta}`);
    
    const result = await sql.query`
      SELECT c.*, u.nombre_usuario
      FROM Comentario c
      JOIN Usuario u ON c.id_usuario = u.id_usuario
      WHERE c.id_receta = ${id_receta}
      ORDER BY c.fecha DESC
    `;
    console.log(`Comentarios encontrados: ${result.recordset.length}`);
    
    res.json({ success: true, comentarios: result.recordset });
  } catch (error) {
    console.error('Error en endpoint de comentarios:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// VALORACIONES: Agregar o actualizar valoración
router.post('/valoraciones', async (req, res) => {
  try {
    const { id_receta, id_usuario, valor } = req.body;

    // Verifica si ya existe una valoración
    const existe = await sql.query`
      SELECT * FROM Valoracion WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
    `;

    if (existe.recordset.length > 0) {
      // Actualiza la valoración existente (sin 'fecha')
      await sql.query`
        UPDATE Valoracion SET valoracion = ${valor}
        WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
      `;
    } else {
      // Inserta nueva valoración
      await sql.query`
        INSERT INTO Valoracion (id_receta, id_usuario, valoracion)
        VALUES (${id_receta}, ${id_usuario}, ${valor})
      `;
    }

    // Calcula el promedio y la cantidad de valoraciones
    const promedio = await sql.query`
      SELECT AVG(CAST(valoracion AS FLOAT)) as promedio, COUNT(*) as cantidad
      FROM Valoracion WHERE id_receta = ${id_receta}
    `;
    const promedioValor = promedio.recordset[0].promedio || 0;
    const cantidadValoraciones = promedio.recordset[0].cantidad || 0;

    // Actualiza el promedio en la receta
    await sql.query`
      UPDATE Receta SET valoracion_promedio = ${promedioValor}
      WHERE id_receta = ${id_receta}
    `;

    res.json({
      success: true,
      promedio: promedioValor,
      cantidad: cantidadValoraciones
    });
  } catch (error) {
    console.error('Error en endpoint de valoraciones:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// VALORACIONES: Obtener valoración de usuario
router.get('/valoraciones/:id_receta/:id_usuario', async (req, res) => {
  try {
    const { id_receta, id_usuario } = req.params;
    const result = await sql.query`
      SELECT valoracion FROM Valoracion WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
    `;
    res.json({ success: true, rating: result.recordset[0]?.valoracion || 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// VALORACIONES: Obtener promedio de valoración de una receta
router.get('/valoraciones/promedio/:id_receta', async (req, res) => {
  try {
    const { id_receta } = req.params;
    const result = await sql.query`
      SELECT AVG(CAST(valoracion AS FLOAT)) as promedio FROM Valoracion WHERE id_receta = ${id_receta}
    `;
    res.json({ success: true, promedio: result.recordset[0].promedio || 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// FOLLOW: Verificar si sigue
router.get('/seguimiento/:id_usuario/:id_seguidor', async (req, res) => {
  try {
    const { id_usuario, id_seguidor } = req.params;
    const result = await sql.query`
      SELECT * FROM Seguimiento WHERE id_usuario = ${id_usuario} AND id_seguidor = ${id_seguidor}
    `;
    res.json({ success: true, following: result.recordset.length > 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// FOLLOW: Seguir/dejar de seguir
router.post('/seguimiento/toggle', async (req, res) => {
  try {
    const { id_usuario, id_seguidor } = req.body;
    const existe = await sql.query`
      SELECT * FROM Seguimiento WHERE id_usuario = ${id_usuario} AND id_seguidor = ${id_seguidor}
    `;
    if (existe.recordset.length > 0) {
      await sql.query`
        DELETE FROM Seguimiento WHERE id_usuario = ${id_usuario} AND id_seguidor = ${id_seguidor}
      `;
      res.json({ success: true, following: false });
    } else {
      await sql.query`
        INSERT INTO Seguimiento (id_usuario, id_seguidor) VALUES (${id_usuario}, ${id_seguidor})
      `;
      res.json({ success: true, following: true });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// USUARIO: Obtener info de usuario
router.get('/usuarios/:id_usuario', async (req, res) => {
  try {
    const { id_usuario } = req.params;
    const result = await sql.query`
      SELECT * FROM Usuario WHERE id_usuario = ${id_usuario}
    `;
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }
    
    // Contar seguidores
    const seguidores = await sql.query`
      SELECT COUNT(*) as total FROM Seguimiento WHERE id_usuario = ${id_usuario}
    `;
    
    // Contar seguidos
    const seguidos = await sql.query`
      SELECT COUNT(*) as total FROM Seguimiento WHERE id_seguidor = ${id_usuario}
    `;
    
    // Contar recetas
    const recetas = await sql.query`
      SELECT COUNT(*) as total FROM Receta WHERE id_usuario = ${id_usuario}
    `;
    
    const usuario = {
      ...result.recordset[0],
      seguidores: seguidores.recordset[0].total,
      seguidos: seguidos.recordset[0].total,
      recetas: recetas.recordset[0].total
    };
    
    res.json({ success: true, usuario });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Rutas de restablecimiento de contraseña
router.post('/reset-password/request', passwordResetController.requestPasswordReset);
router.post('/reset-password/verify', passwordResetController.verifyCode);
router.post('/reset-password/update', passwordResetController.resetPassword);

// 1. Endpoint para obtener detalles completos de una receta
router.get('/recetas/detalle/:id_receta', async (req, res) => {
  try {
    const { id_receta } = req.params;
    console.log(`Solicitando detalles completos para receta: ${id_receta}`);
    
    const result = await sql.query`
      SELECT r.*, 
             (SELECT COUNT(*) FROM Valoracion WHERE id_receta = r.id_receta) AS contador_valoraciones
      FROM Receta r
      WHERE r.id_receta = ${id_receta}
    `;
    
    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Receta no encontrada'
      });
    }
    
    console.log(`Receta encontrada: ${result.recordset[0].titulo}`);
    
    res.json({
      success: true,
      receta: result.recordset[0]
    });
  } catch (error) {
    console.error('Error en endpoint de detalles de receta:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 2. Endpoint mejorado para valoraciones
router.post('/valoraciones', async (req, res) => {
  try {
    const { id_receta, id_usuario, valor } = req.body;

    // Verifica si ya existe una valoración
    const existe = await sql.query`
      SELECT * FROM Valoracion WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
    `;

    if (existe.recordset.length > 0) {
      // Actualiza la valoración existente (sin 'fecha')
      await sql.query`
        UPDATE Valoracion SET valoracion = ${valor}
        WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
      `;
    } else {
      // Inserta nueva valoración
      await sql.query`
        INSERT INTO Valoracion (id_receta, id_usuario, valoracion)
        VALUES (${id_receta}, ${id_usuario}, ${valor})
      `;
    }

    // Calcula el promedio y la cantidad de valoraciones
    const promedio = await sql.query`
      SELECT AVG(CAST(valoracion AS FLOAT)) as promedio, COUNT(*) as cantidad
      FROM Valoracion WHERE id_receta = ${id_receta}
    `;
    const promedioValor = promedio.recordset[0].promedio || 0;
    const cantidadValoraciones = promedio.recordset[0].cantidad || 0;

    // Actualiza el promedio en la receta
    await sql.query`
      UPDATE Receta SET valoracion_promedio = ${promedioValor}
      WHERE id_receta = ${id_receta}
    `;

    res.json({
      success: true,
      promedio: promedioValor,
      cantidad: cantidadValoraciones
    });
  } catch (error) {
    console.error('Error en endpoint de valoraciones:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. Endpoint mejorado para comentarios
router.get('/comentarios/:id_receta', async (req, res) => {
  try {
    const { id_receta } = req.params;
    console.log(`Solicitando comentarios para receta: ${id_receta}`);
    
    const result = await sql.query`
      SELECT c.*, u.nombre_usuario
      FROM Comentario c
      JOIN Usuario u ON c.id_usuario = u.id_usuario
      WHERE c.id_receta = ${id_receta}
      ORDER BY c.fecha DESC
    `;
    console.log(`Comentarios encontrados: ${result.recordset.length}`);
    
    res.json({ 
      success: true, 
      comentarios: result.recordset 
    });
  } catch (error) {
    console.error('Error en endpoint de comentarios:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      comentarios: [] 
    });
  }
});

// VALORACIONES: Obtener valoración de usuario por receta (corregido)
router.get('/valoraciones/usuario/:id_usuario/receta/:id_receta', async (req, res) => {
  try {
    const { id_receta, id_usuario } = req.params;
    const result = await sql.query`
      SELECT valoracion FROM Valoracion WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
    `;
    if (result.recordset.length > 0) {
      res.json({ 
        success: true, 
        valoracion: { 
          valor: result.recordset[0].valoracion 
        }
      });
    } else {
      res.json({ 
        success: true, 
        valoracion: null 
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message,
      valoracion: null 
    });
  }
});

// SEGUIDORES: Obtener lista de seguidores de un usuario
router.get('/usuarios/:id_usuario/seguidores', async (req, res) => {
  try {
    const { id_usuario } = req.params;
    
    // Consulta los seguidores con información detallada
    const result = await sql.query`
      SELECT u.* 
      FROM Usuario u
      JOIN Seguimiento s ON u.id_usuario = s.id_seguidor
      WHERE s.id_usuario = ${id_usuario}
      ORDER BY u.nombre_usuario
    `;
    
    console.log(`Obteniendo seguidores para usuario ${id_usuario}: ${result.recordset.length}`);
    
    res.json({ 
      success: true, 
      seguidores: result.recordset 
    });
  } catch (error) {
    console.error('Error al obtener seguidores:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      seguidores: [] 
    });
  }
});

// SEGUIDOS: Obtener lista de usuarios que sigue
router.get('/usuarios/:id_usuario/seguidos', async (req, res) => {
  try {
    const { id_usuario } = req.params;
    
    // Consulta los usuarios seguidos con información detallada
    const result = await sql.query`
      SELECT u.* 
      FROM Usuario u
      JOIN Seguimiento s ON u.id_usuario = s.id_usuario
      WHERE s.id_seguidor = ${id_usuario}
      ORDER BY u.nombre_usuario
    `;
    
    console.log(`Obteniendo seguidos por usuario ${id_usuario}: ${result.recordset.length}`);
    
    res.json({ 
      success: true, 
      seguidos: result.recordset 
    });
  } catch (error) {
    console.error('Error al obtener seguidos:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      seguidos: [] 
    });
  }
});

// Recetas recientes
router.get('/recetas/recientes', async (req, res) => {
  try {
    const result = await sql.query`
      SELECT r.*, u.nombre_usuario
      FROM Receta r
      JOIN Usuario u ON r.id_usuario = u.id_usuario
      ORDER BY r.fecha_creacion DESC
      OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY
    `;
    res.json({ success: true, recetas: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Recetas recomendadas (por promedio de valoración)
router.get('/recetas/recomendadas', async (req, res) => {
  try {
    const result = await sql.query`
      SELECT r.*, u.nombre_usuario
      FROM Receta r
      JOIN Usuario u ON r.id_usuario = u.id_usuario
      ORDER BY r.valoracion_promedio DESC, r.fecha_creacion DESC
      OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY
    `;
    res.json({ success: true, recetas: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;