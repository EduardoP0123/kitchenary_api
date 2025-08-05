// Endpoint mejorado para obtener comentarios
router.get('/:id_receta', async (req, res) => {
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

// Endpoint para añadir comentarios
router.post('/', async (req, res) => {
  try {
    const { id_receta, id_usuario, texto } = req.body;
    console.log(`Añadiendo comentario: receta=${id_receta}, usuario=${id_usuario}`);
    
    const result = await sql.query`
      INSERT INTO Comentario (id_receta, id_usuario, texto, fecha)
      OUTPUT INSERTED.*
      VALUES (${id_receta}, ${id_usuario}, ${texto}, ${new Date()})
    `;
    
    // Obtener nombre de usuario para la respuesta
    const userResult = await sql.query`
      SELECT nombre_usuario FROM Usuario WHERE id_usuario = ${id_usuario}
    `;
    
    const comentarioInsertado = {
      ...result.recordset[0],
      nombre_usuario: userResult.recordset[0]?.nombre_usuario || 'Usuario'
    };
    
    res.json({
      success: true,
      comentario: comentarioInsertado
    });
  } catch (error) {
    console.error('Error añadiendo comentario:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});