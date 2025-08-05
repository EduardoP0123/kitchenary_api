// Endpoint mejorado para valoraciones
router.post('/', async (req, res) => {
  try {
    const { id_receta, id_usuario, valor } = req.body;
    console.log(`Valoración recibida: receta=${id_receta}, usuario=${id_usuario}, valor=${valor}`);
    
    // Verificar si ya existe una valoración
    const existe = await sql.query`
      SELECT * FROM Valoracion WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
    `;
    
    let esNueva = false;
    
    if (existe.recordset.length > 0) {
      // Actualizar valoración existente
      await sql.query`
        UPDATE Valoracion SET valor = ${valor}, fecha = ${new Date()}
        WHERE id_receta = ${id_receta} AND id_usuario = ${id_usuario}
      `;
    } else {
      // Insertar nueva valoración
      await sql.query`
        INSERT INTO Valoracion (id_receta, id_usuario, valor)
        VALUES (${id_receta}, ${id_usuario}, ${valor})
      `;
      esNueva = true;
    }
    
    // Calcular promedio y actualizar receta
    const promedio = await sql.query`
      SELECT AVG(CAST(valor AS FLOAT)) as promedio FROM Valoracion WHERE id_receta = ${id_receta}
    `;
    
    const promedioValor = promedio.recordset[0].promedio || 0;
    
    await sql.query`
      UPDATE Receta SET valoracion_promedio = ${promedioValor}
      WHERE id_receta = ${id_receta}
    `;
    
    res.json({ 
      success: true, 
      promedio: promedioValor,
      es_nueva: esNueva
    });
  } catch (error) {
    console.error('Error en endpoint de valoraciones:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});