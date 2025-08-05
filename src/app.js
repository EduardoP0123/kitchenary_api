const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/database');
const routes = require('./routes');
const config = require('./config/api_config');
const os = require('os');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Conectar a la base de datos
connectDB();

// Hacer que la carpeta uploads sea accesible públicamente
app.use('/uploads', express.static('uploads'));
app.use('/temp-uploads', express.static('temp-uploads'));

// Rutas principales
app.use('/api', routes);

// Ruta raíz con información de la API
app.get('/', (req, res) => {
  const baseUrl = config.getBaseUrl();
  res.send(`
    <html>
      <head><title>API Kitchenary</title></head>
      <body style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px;">
        <h1>API Kitchenary funcionando!</h1>
        <p>La API está ejecutándose correctamente en el puerto ${config.port}</p>
        <p>URL base de la API: <code>${baseUrl}</code></p>
        <p>Para usar en la app Flutter, configura esta URL en la aplicación.</p>
      </body>
    </html>
  `);
});

// Escuchar en todas las interfaces de red (0.0.0.0)
const PORT = config.port;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor Kitchenary corriendo en puerto ${PORT}`);
  
  // Mostrar todas las IPs disponibles para facilitar la conexión
  const interfaces = os.networkInterfaces();
  console.log('Direcciones IP disponibles:');
  
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`- http://${net.address}:${PORT}`);
      }
    }
  }
  
  console.log(`- http://localhost:${PORT}`);
});