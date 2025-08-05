/**
 * Configuración global de la API
 */

const config = {
  // Puerto en el que se ejecutará la API (puede ser sobreescrito por la variable de entorno PORT)
  port: process.env.PORT || 3000,
  
  // La URL base se construye dinámicamente en tiempo de ejecución
  // pero puede ser sobreescrita por la variable de entorno API_BASE_URL
  getBaseUrl: function() {
    // Si hay una URL de API definida, usarla
    if (process.env.API_BASE_URL) {
      return process.env.API_BASE_URL;
    }
    
    // En desarrollo, intentamos obtener la IP del servidor automáticamente
    try {
      const { networkInterfaces } = require('os');
      const nets = networkInterfaces();
      
      for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
          // Saltamos direcciones no IPv4 o internas
          if (net.family === 'IPv4' && !net.internal) {
            return `http://${net.address}:${this.port}`;
          }
        }
      }
    } catch (e) {
      console.log('Error al obtener IP automáticamente:', e);
    }
    
    // Si todo falla, usamos localhost
    return `http://localhost:${this.port}`;
  }
};

module.exports = config;