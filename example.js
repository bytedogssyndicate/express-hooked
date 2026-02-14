/**
 * Ejemplo de uso del sistema de hooks para Express
 * 
 * Este archivo demuestra cómo integrar y usar el sistema de hooks
 * en una aplicación Express.
 */

// Importar Express
const express = require('express');

// Importar el sistema de hooks para Express
const ExpressHooked = require('./express-hooked');

// Crear una aplicación Express
const app = express();
const port = 3031;

// Inicializar ExpressHooked con la aplicación
const expressHooks = new ExpressHooked(app);

// Registrar algunos hooks de ejemplo
expressHooks.addAction('request_started', (req, res, next) => {
  console.log(`[HOOK-ACTIVADO] request_started: ${req.method} ${req.url}`);
  next();
});

expressHooks.addAction('request_processed', (req, res) => {
  console.log(`[HOOK-ACTIVADO] request_processed: ${req.method} ${req.url}`);
});

expressHooks.addAction('response_sent', (req, res) => {
  console.log(`[HOOK-ACTIVADO] response_sent: ${req.method} ${req.url} - Status: ${res.statusCode}`);
});

// El filtro debe recibir req como parte de los argumentos adicionales
// Pero en este caso, vamos a simplificarlo para que no dependa de req
expressHooks.addFilter('modify_response_data', (data) => {
  console.log('[FILTER-INICIO] modify_response_data con datos:', JSON.stringify(data));
  const originalData = JSON.parse(JSON.stringify(data)); // Copia profunda
  
  // Agregar información adicional a la respuesta
  let newData;
  if (typeof data === 'object') {
    newData = {
      ...data,
      processedBy: 'ExpressHooked',
      timestamp: new Date().toISOString()
    };
  } else {
    newData = data;
  }
  
  console.log('[FILTER-FINAL] modify_response_data - Antes:', JSON.stringify(originalData), 'Después:', JSON.stringify(newData));
  return newData;
});

// Middleware para parsear JSON
app.use(express.json());

// Ruta de ejemplo
app.get('/', (req, res) => {
  // Aplicar filtro a los datos de respuesta
  let responseData = { message: 'Hola Mundo!' };
  responseData = expressHooks.applyFilters('modify_response_data', responseData);
  
  res.json(responseData);
});

// Ruta de ejemplo con parámetros
app.get('/user/:id', (req, res) => {
  const userId = req.params.id;
  
  // Simular obtención de datos de usuario
  const userData = {
    id: userId,
    name: `Usuario ${userId}`,
    email: `user${userId}@example.com`
  };
  
  // Aplicar filtro a los datos de respuesta
  const responseData = expressHooks.applyFilters('modify_response_data', userData);
  
  res.json(responseData);
});

// Ruta POST de ejemplo
app.post('/user', (req, res) => {
  const userData = req.body;
  
  // Simular creación de usuario
  const newUser = {
    id: Date.now(), // ID temporal para el ejemplo
    ...userData
  };
  
  // Aplicar filtro a los datos de respuesta
  const responseData = expressHooks.applyFilters('modify_response_data', newUser);
  
  res.status(201).json(responseData);
});

// Ruta con hook específico para la ruta
app.get('/products', (req, res) => {
  // Simular datos de productos
  const products = [
    { id: 1, name: 'Producto 1', price: 10.99 },
    { id: 2, name: 'Producto 2', price: 24.99 },
    { id: 3, name: 'Producto 3', price: 5.49 }
  ];
  
  // Aplicar filtro a los datos de respuesta
  const responseData = expressHooks.applyFilters('modify_response_data', { products });
  
  res.json(responseData);
});

// Ruta que simula un error para probar el manejo de errores
app.get('/error', (req, res) => {
  // Disparar un error para probar el middleware de manejo de errores
  const error = new Error('Este es un error simulado para probar el manejo de errores');
  error.status = 500;
  throw error; // Esto será capturado por el middleware de manejo de errores de Express
});

// Middleware de manejo de errores
app.use((err, req, res, next) => {
  console.error('Error capturado:', err.message);
  res.status(err.status || 500).json({
    error: true,
    message: err.message,
    processedBy: 'ExpressHooked Error Handler'
  });
});

// Registrar un hook específico para una ruta
expressHooks.addRouteHook('/user/:id', 'before', (req, res, next) => {
  console.log(`Accediendo al perfil del usuario: ${req.params.id}`);
  next();
});

// Iniciar la integración de hooks
expressHooks.init();

// Iniciar el servidor
app.listen(port, () => {
  console.log(`Servidor Express corriendo en http://localhost:${port}`);
  console.log('Sistema de hooks integrado correctamente.');
  console.log('\nPrueba las siguientes rutas:');
  console.log('- GET http://localhost:' + port + '/');
  console.log('- GET http://localhost:' + port + '/user/123');
  console.log('- POST http://localhost:' + port + '/user (con cuerpo JSON)');
  console.log('- GET http://localhost:' + port + '/products');
  console.log('- GET http://localhost:' + port + '/error (para probar manejo de errores)');
});