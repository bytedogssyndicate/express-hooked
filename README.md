# Express-Hooked

Express-Hooked es una extensión para Express.js que proporciona un sistema de hooks y filtros para extender la funcionalidad de Express. Esta extensión permite ejecutar callbacks en diferentes puntos del ciclo de vida de las solicitudes, ofreciendo una manera flexible de extender la funcionalidad de Express.

Repositorio: https://gitlab.com/bytedogssyndicate1/express-hooked

## Instalación

Para usar Express-Hooked, simplemente copia los archivos al directorio adecuado en tu proyecto y requiere el módulo:

```javascript
const ExpressHooked = require('./expressed/hooked/express-hooked');
```

## Uso Básico

### Inicialización

```javascript
const express = require('express');
const ExpressHooked = require('./expressed/hooked/express-hooked');

const app = express();
const expressHooks = new ExpressHooked(app);

// Iniciar la integración de hooks
expressHooks.init();
```

### Registro de Hooks

Puedes registrar acciones (acciones que no modifican datos) y filtros (funciones que modifican datos):

```javascript
// Registrar una acción
expressHooks.addAction('request_started', (req, res, next) => {
  console.log(`Solicitud recibida: ${req.method} ${req.url}`);
  next();
});

// Registrar un filtro
expressHooks.addFilter('modify_response_data', (data) => {
  return {
    ...data,
    processedBy: 'ExpressHooked',
    timestamp: new Date().toISOString()
  };
});
```

### Hooks Predefinidos

El sistema viene con varios hooks predefinidos que se disparan en diferentes momentos del ciclo de vida de las solicitudes:

- `request_started`: Se dispara al inicio de cada solicitud
- `request_processed`: Se dispara después de procesar la solicitud
- `response_sent`: Se dispara después de enviar la respuesta
- `error_occurred`: Se dispara cuando ocurre un error

### Hooks Específicos por Ruta

También puedes registrar hooks específicos para rutas particulares:

```javascript
// Registrar un hook antes de procesar una ruta específica
expressHooks.addRouteHook('/api/users', 'before', (req, res, next) => {
  console.log('Antes de procesar /api/users');
  next();
});

// Registrar un hook después de procesar una ruta específica
expressHooks.addRouteHook('/api/users', 'after', (req, res, data) => {
  console.log('Después de procesar /api/users');
});
```

### Uso en Rutas

Para aplicar filtros a los datos de respuesta:

```javascript
app.get('/', (req, res) => {
  let responseData = { message: 'Hola Mundo!' };
  responseData = expressHooks.applyFilters('modify_response_data', responseData);
  
  res.json(responseData);
});
```

## API

### Constructor

`new ExpressHooked(app)` - Crea una nueva instancia del sistema de hooks para Express, asociándolo con la aplicación Express especificada.

### Métodos

#### `init()`
Inicia la integración con Express, añadiendo los middlewares necesarios para disparar los hooks en los puntos apropiados del ciclo de vida de las solicitudes.

#### `addAction(hookName, callback, priority, acceptedArgs, identifier)`
Registra una acción que se ejecutará cuando se dispare el hook especificado.

#### `addFilter(hookName, callback, priority, acceptedArgs, identifier)`
Registra un filtro que puede modificar datos cuando se dispare el hook especificado.

#### `doAction(hookName, ...args)`
Dispara una acción específica, ejecutando todos los callbacks registrados para ese hook.

#### `applyFilters(hookName, value, ...additionalArgs)`
Aplica un filtro específico, pasando un valor a través de todos los callbacks registrados para ese hook.

#### `addRouteHook(route, hookType, callback, priority, acceptedArgs, identifier)`
Registra un hook específico para una ruta particular. `hookType` puede ser `'before'` o `'after'`.

#### `addRouteMiddleware(method, route, ...middlewares)`
Agrega middlewares específicos para una ruta y método HTTP particular.

#### `extendExpressMethod(methodName, wrapperFn)`
Extiende un método de Express con funcionalidad adicional.

## Licencia

Apache 2.0