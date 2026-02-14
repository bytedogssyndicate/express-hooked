/**
 * Sistema de Hooks para Express
 * Basado en el sistema de hooks independiente
 * 
 * @author Benjamin Sanchez Cardenas
 * @license Apache 2.0
 */

// Importar el sistema de hooks independiente
const HookSystem = require('./hooks');

class ExpressHooked extends HookSystem {
  constructor(app) {
    super();
    
    // Almacenar la aplicación Express
    this.app = app;
    
    // Registrar hooks predeterminados para eventos de Express
    this._registerDefaultHooks();
    
    // Añadir el sistema de hooks a la aplicación Express
    if (this.app) {
      this.app.locals.hooks = this;
    }
  }

  /**
   * Registra hooks predeterminados para eventos de Express
   * @private
   */
  _registerDefaultHooks() {
    // Hooks para eventos de solicitud
    this.addAction('request_started', (req, res, next) => {
      // Este hook se ejecuta al inicio de cada solicitud
      req.startTime = Date.now();
      req.hookData = {}; // Objeto para almacenar datos entre hooks
      next();
    }, 5); // Alta prioridad para inicialización temprana
    
    this.addAction('request_processed', (req, res) => {
      // Este hook se ejecuta después de procesar la solicitud
      if (req.startTime) {
        const duration = Date.now() - req.startTime;
        req.duration = duration;
        console.log(`Request ${req.method} ${req.url} took ${duration}ms`);
      }
    }, 15); // Baja prioridad para ejecución tardía
    
    this.addAction('response_sent', (req, res) => {
      // Este hook se ejecuta después de enviar la respuesta
      console.log(`Response sent for ${req.method} ${req.url}. Status: ${res.statusCode}`);
    });
  }

  /**
   * Middleware para disparar hooks al inicio de la solicitud
   * @returns {Function} Middleware de Express
   */
  requestStartedMiddleware() {
    return (req, res, next) => {
      // Disparar hook al inicio de la solicitud
      this.doAction('request_started', req, res, next);
    };
  }

  /**
   * Middleware para disparar hooks al finalizar la solicitud
   * @returns {Function} Middleware de Express
   */
  requestProcessedMiddleware() {
    return (req, res, next) => {
      // Guardar la función original de res.end
      const originalEnd = res.end;
      
      // Sobrescribir res.end para capturar cuando se envía la respuesta
      res.end = function(chunk, encoding, callback) {
        // Disparar hook antes de enviar la respuesta
        this.doAction('request_processed', req, res);
        
        // Llamar a la función original
        const result = originalEnd.call(res, chunk, encoding, callback);
        
        // Disparar hook después de enviar la respuesta
        setImmediate(() => {
          this.doAction('response_sent', req, res);
        });
        
        return result;
      }.bind(this);
      
      next();
    };
  }

  /**
   * Middleware para manejar errores y disparar hooks correspondientes
   * @returns {Function} Middleware de Express
   */
  errorHandlerMiddleware() {
    return (err, req, res, next) => {
      // Disparar hook cuando ocurre un error
      this.doAction('error_occurred', err, req, res, next);
      
      // Continuar con el manejo de errores de Express
      next(err);
    };
  }

  /**
   * Middleware para disparar hooks antes de procesar la ruta
   * @param {string} route - Ruta específica
   * @returns {Function} Middleware de Express
   */
  routeProcessingMiddleware(route) {
    return (req, res, next) => {
      // Disparar hook antes de procesar la ruta específica
      this.doAction(`before_route_${route}`, req, res, next);
      next();
    };
  }

  /**
   * Middleware para disparar hooks después de procesar la ruta
   * @param {string} route - Ruta específica
   * @returns {Function} Middleware de Express
   */
  routeProcessedMiddleware(route) {
    return (req, res, next) => {
      // Guardar la función original de res.send
      const originalSend = res.send;
      
      // Sobrescribir res.send para capturar cuando se envía la respuesta para una ruta específica
      res.send = function(data) {
        // Disparar hook antes de enviar la respuesta para la ruta específica
        this.doAction(`after_route_${route}`, req, res, data);
        
        // Llamar a la función original
        return originalSend.call(res, data);
      }.bind(this);
      
      next();
    };
  }

  /**
   * Método para iniciar la integración con Express
   */
  init() {
    // Añadir middleware para hooks al inicio de la solicitud
    this.app.use(this.requestStartedMiddleware());
    
    // Añadir middleware para hooks al procesar la solicitud
    this.app.use(this.requestProcessedMiddleware());
    
    // Añadir middleware para manejo de errores
    this.app.use(this.errorHandlerMiddleware());
  }

  /**
   * Método para registrar un hook específico para una ruta
   * @param {string} route - Ruta específica
   * @param {string} hookType - Tipo de hook ('before' o 'after')
   * @param {Function} callback - Callback a ejecutar
   * @param {number} priority - Prioridad del callback
   * @param {number} acceptedArgs - Número de argumentos aceptados
   * @param {string} [identifier] - Identificador opcional
   */
  addRouteHook(route, hookType, callback, priority = 10, acceptedArgs = 1, identifier = null) {
    if (!['before', 'after'].includes(hookType)) {
      throw new Error('hookType debe ser "before" o "after"');
    }
    
    // Determinar el nombre del hook según el tipo
    const hookName = hookType === 'before' 
      ? `before_route_${route.replace(/\//g, '_')}` 
      : `after_route_${route.replace(/\//g, '_')}`;
      
    this.addAction(hookName, callback, priority, acceptedArgs, identifier);
  }

  /**
   * Método para registrar un middleware específico para una ruta
   * @param {string} method - Método HTTP (GET, POST, etc.)
   * @param {string} route - Ruta específica
   * @param {...Function} middlewares - Middlewares a aplicar
   */
  addRouteMiddleware(method, route, ...middlewares) {
    // Añadir middlewares antes de la ruta específica
    this.app[method.toLowerCase()](route, ...middlewares);
  }

  /**
   * Método para extender la funcionalidad de Express con hooks
   * @param {string} methodName - Nombre del método a extender
   * @param {Function} wrapperFn - Función que envuelve la funcionalidad original
   */
  extendExpressMethod(methodName, wrapperFn) {
    if (this.app && typeof this.app[methodName] === 'function') {
      const originalMethod = this.app[methodName];
      this.app[methodName] = wrapperFn(originalMethod);
    }
  }
}

module.exports = ExpressHooked;