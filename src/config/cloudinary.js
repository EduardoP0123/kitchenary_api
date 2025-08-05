const cloudinary = require('cloudinary').v2;

// Configuración de Cloudinary
cloudinary.config({
  cloud_name: 'dovmxqktt',  // Reemplaza con tus credenciales
  api_key: '577915172835778',        // Reemplaza con tus credenciales
  api_secret: '4wXnxdXfoyq8aHtobAIp9p2vbgs'   // Reemplaza con tus credenciales
});

module.exports = cloudinary;