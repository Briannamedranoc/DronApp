# Aero-Laguna Drones

Prototipo web full stack para **gestión y simulación de envíos internos con drones** en el campus del Instituto Tecnológico de La Laguna (ITL).

Proyecto de portafolio académico: solicitudes de envío, panel de operador, monitoreo en mapa, evidencia fotográfica de recogida/entrega y control por roles.

## Stack

- **Frontend:** React 18, Vite, React Router, Google Maps / Leaflet
- **Backend:** Node.js, Express, Mongoose
- **Base de datos:** MongoDB (local con Docker o Atlas)
- **DevOps local:** Docker Compose, npm, Concurrently

## Requisitos

- Node.js 18+
- npm
- Docker Desktop (recomendado para MongoDB local)

## Instalación

```bash
git clone https://github.com/TU_USUARIO/aero-laguna-drones.git
cd aero-laguna-drones
npm run bootstrap
```

### Variables de entorno

Copia los ejemplos y **no subas tus archivos `.env` a GitHub**:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

En `server/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/aero-laguna
PORT=5002
```

En `client/.env` (opcional, para Google Maps):

```env
VITE_GOOGLE_MAPS_API_KEY=tu_clave_aqui
```

### Arrancar en desarrollo

```bash
npm run mongo:up    # Mongo con Docker
npm run dev         # API :5002 + web :5173
```

Abre **http://localhost:5173**

Alternativa con comprobación de Mongo:

```bash
npm run start:dev
```

## Roles de demo

Tras el seed inicial puedes usar cuentas de prueba (ver `server/src/seed.js` y `server/.env.example`). Cambia las contraseñas en producción.

## Estructura

```
client/     Interfaz React (Vite)
server/     API REST activa
backend/    Código legacy (no usar en dev)
```

## Documentación

- `Proyecto_AeroLaguna_ITL.md` — reporte del proyecto
- `Herramientas_Tecnologicas_AeroLaguna_ITL.md` — stack y herramientas

## Licencia

Proyecto académico / portafolio. Uso educativo.
