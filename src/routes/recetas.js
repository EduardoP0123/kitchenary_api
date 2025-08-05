// Agregar este endpoint en tu archivo de rutas correspondiente
router.get('/detalle/:id_receta', async (req, res) => {
  try {
    const { id_receta } = req.params;
    console.log(`Solicitando detalles para receta: ${id_receta}`);
    
    // Asegúrate de que en la consulta SQL obtienes todos los campos necesarios
    // Particularmente pasos/instrucciones e ingredientes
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
    
    // Log para depurar
    console.log(`Receta encontrada: ${result.recordset[0].titulo}`);
    console.log(`Pasos: ${result.recordset[0].pasos}`);
    console.log(`Ingredientes: ${result.recordset[0].ingredientes}`);
    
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