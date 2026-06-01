# Herramientas y tecnologías del sistema Aero-Laguna Drones

**Instituto Tecnológico de La Laguna**  
**Proyecto de ingeniería — Plataforma web para gestión y simulación de envíos internos con drones**

**Autora:** Brianna Medrano  
**Fecha de elaboración:** 2026

---

## 1. Resumen ejecutivo

El sistema **Aero-Laguna Drones** es una aplicación web de arquitectura **cliente-servidor** desarrollada para el campus del ITL. Permite solicitar envíos entre edificios, dar seguimiento al recorrido simulado de un dron, registrar evidencia fotográfica de recogida y entrega, y administrar roles (estudiante, docente, dirección, operador, sistemas y administrador).

Este documento describe de forma ordenada **todas las herramientas, lenguajes, frameworks y servicios** utilizados en el desarrollo, con el fin de cumplir el requisito académico de documentar la metodología tecnológica del proyecto.

---

## 2. Arquitectura del sistema

| Capa | Responsabilidad | Ubicación en el proyecto |
| --- | --- | --- |
| Interfaz de usuario | Pantallas, mapas, formularios, menú lateral | Carpeta `client/` |
| API REST | Reglas de negocio, autenticación, envíos, fotos | Carpeta `server/` |
| Base de datos | Persistencia de usuarios, pedidos, drones, sesiones | MongoDB |
| Servicios externos | Mapas, rutas y Street View | Google Maps Platform |
| Almacenamiento de archivos | Fotos de recogida y entrega | `server/uploads/` |

**Flujo de comunicación en desarrollo:**

El navegador carga la aplicación React servida por **Vite** (puerto 5173). Las peticiones a `/api` y `/uploads` se redirigen al servidor **Express** (puerto 5002), que consulta **MongoDB** y, cuando aplica, guarda imágenes en disco.

---

## 3. Lenguajes y tecnologías base

| Elemento | Versión / tipo | Función en el proyecto |
| --- | --- | --- |
| JavaScript | ES Modules (ESM) | Lenguaje principal del frontend y backend |
| JSX | Extensión de JavaScript | Componentes de interfaz en React |
| HTML5 | Estándar web | Plantilla base (`client/index.html`) |
| CSS3 | Hojas de estilo | Diseño responsivo, panel lateral, tablas y mapas |
| Node.js | Entorno de ejecución | Servidor API y herramientas npm |

---

## 4. Herramientas de desarrollo y gestión

| Herramienta | Uso en Aero-Laguna |
| --- | --- |
| **npm** | Gestión de dependencias e instalación de paquetes |
| **package.json** | Scripts: `dev`, `bootstrap`, `mongo:up`, `start:dev` |
| **Concurrently** | Ejecutar API y cliente web simultáneamente |
| **dotenv** | Variables de entorno (MongoDB, puertos, claves API) |
| **Git** | Control de versiones del código fuente |
| **Docker Desktop** | Contenedor MongoDB local (`docker-compose.yml`) |
| **Docker Compose** | Orquestación del servicio `mongo:7` en puerto 27017 |
| **Editor / IDE** | Cursor (compatible con VS Code) para programar y depurar |
| **Terminal (macOS / zsh)** | Ejecución de servidores y comandos del proyecto |

---

## 5. Frontend (cliente web)

| Tecnología | Versión | Descripción |
| --- | --- | --- |
| React | 18.3 | Biblioteca para construir la interfaz por componentes |
| React DOM | 18.3 | Renderizado de la aplicación en el navegador |
| React Router DOM | 6.28 | Navegación entre rutas (`/inicio`, `/operador`, `/monitoreo`, etc.) |
| Vite | 5.4 | Servidor de desarrollo, empaquetado y recarga en caliente |
| @vitejs/plugin-react | 4.3 | Soporte JSX y Hot Module Replacement |

### 5.1 Mapas y geolocalización

| Tecnología | Función |
| --- | --- |
| Google Maps JavaScript API | Mapa principal, marcadores y visualización del campus |
| Google Directions API | Trazado de ruta entre origen y destino |
| Google Geocoding (lógica del cliente) | Ubicación de direcciones con respaldo local |
| Google Street View | Vista panorámica en puntos de recogida y entrega |
| Leaflet | 1.9 | Mapa alternativo con teselas OpenStreetMap |
| react-leaflet | 4.2 | Integración de Leaflet en componentes React |

### 5.2 Organización del código cliente

| Carpeta / archivo | Contenido |
| --- | --- |
| `src/pages/` | Pantallas: Login, Estudiante, Docente, Operador, Historial, Inicio |
| `src/components/` | Mapas, evidencia fotográfica, monitoreo, menú lateral |
| `src/hooks/` | Lógica reutilizable (posición del dron, alertas, datos del operador) |
| `src/context/AuthContext.jsx` | Estado de sesión del usuario autenticado |
| `src/api.js` | Cliente HTTP hacia la API REST |
| `public/images/` | Recursos estáticos (imagen del dron en el dashboard) |

---

## 6. Backend (servidor API)

| Tecnología | Versión | Descripción |
| --- | --- | --- |
| Node.js | — | Entorno de ejecución del servidor |
| Express | 4.21 | Framework HTTP y definición de rutas REST |
| Mongoose | 8.8 | ODM para modelar y consultar documentos en MongoDB |
| cors | 2.8 | Permite peticiones del navegador desde otro origen/puerto |
| dotenv | 16.4 | Carga de variables desde `server/.env` |

### 6.1 Módulos principales de la API

| Módulo | Ruta base | Responsabilidad |
| --- | --- | --- |
| Autenticación | `/api/auth` | Login, registro, sesiones, cierre de sesión |
| Envíos | `/api/shipments` | CRUD, estados, ruta, fotos, rechazo, entrega |
| Estaciones | `/api/stations` | Puntos del campus (origen / destino) |
| Drones | `/api/drones` | Flota, batería, asignación a envíos |
| Incidencias | `/api/incidents` | Avisos y reportes operativos |
| Usuarios | `/api/users` | Administración de cuentas y roles |

### 6.2 Modelos de datos (Mongoose)

| Modelo | Información que almacena |
| --- | --- |
| User | Cuentas, roles, credenciales |
| Session | Tokens de sesión activos |
| Shipment | Envíos, estados, fotos, simulación de ruta |
| Drone | Estado, batería, carga, envío asignado |
| Incident | Título, detalle, envío relacionado |
| StationConfig | Configuración de estaciones del campus |

---

## 7. Base de datos y persistencia

| Herramienta | Uso |
| --- | --- |
| MongoDB | Base de datos NoSQL orientada a documentos JSON |
| MongoDB Atlas | Opción en la nube (`mongodb+srv://`) para despliegue remoto |
| MongoDB local (Docker) | Desarrollo sin depender de internet (`127.0.0.1:27017`) |
| `scripts/prep-mongo.mjs` | Verificación automática de Mongo antes de iniciar |

**Colecciones principales:** usuarios, envíos, drones, incidencias, sesiones y configuración de estaciones.

---

## 8. Integraciones y servicios externos

| Servicio | Proveedor | Uso en el sistema |
| --- | --- | --- |
| Maps JavaScript API | Google | Mapa interactivo del campus |
| Directions API | Google | Ruta por calles entre estaciones |
| Street View | Google | Vista a nivel calle en origen y destino |
| OpenStreetMap | Comunidad OSM | Mapa de respaldo vía Leaflet |

La clave de Google se configura en `client/.env` como `VITE_GOOGLE_MAPS_API_KEY`. En desarrollo, Vite expone variables con prefijo `VITE_` al frontend.

---

## 9. Funcionalidades técnicas destacadas

| Funcionalidad | Implementación |
| --- | --- |
| Control por roles | Middleware de autenticación en Express; rutas protegidas en React |
| Simulación del dron | Interpolación lineal de coordenadas (`simulation.js` + cliente) |
| Evidencia fotográfica | Imágenes en Base64; almacenamiento en `uploads/pickups` y `uploads/deliveries` |
| Actualización en tiempo real | Polling periódico desde React hacia `/api/shipments/:id/drone-state` |
| Interfaz responsiva | CSS con media queries; menú lateral colapsable en móvil |
| Proxy de desarrollo | Vite redirige `/api` y `/uploads` al puerto 5002 |

---

## 10. Flujo operativo del operador (referencia)

| Paso | Estado del envío | Acción del operador |
| --- | --- | --- |
| 1 | solicitado | Tomar y subir foto de **recogida** en origen → preparado |
| 2 | preparado | Cargar paquete en dron y **despegar** → en_ruta |
| 3 | en_ruta | Monitorear mapa hasta destino (>85 % de ruta) |
| 4 | en destino | Tomar foto de **entrega** → entregado |

---

## 11. Scripts del proyecto (comandos útiles)

| Comando | Descripción |
| --- | --- |
| `npm run bootstrap` | Instala dependencias de raíz, servidor y cliente |
| `npm run mongo:up` | Levanta MongoDB con Docker |
| `npm run dev` | Inicia API y web en paralelo |
| `npm run start:dev` | Prepara Mongo local y luego ejecuta `dev` |
| `npm run build` (en client) | Genera versión de producción del frontend |

---

## 12. Documentación y entregables académicos

| Recurso | Formato | Propósito |
| --- | --- | --- |
| Proyecto_AeroLaguna_ITL.md | Markdown | Reporte integral del proyecto |
| Proyecto_AeroLaguna_ITL.pdf | PDF | Versión imprimible del reporte |
| Herramientas_Tecnologicas_AeroLaguna_ITL.md | Markdown | Este documento (herramientas) |
| build_project_pdf.py | Python 3 | Generación de PDF desde Markdown |
| build_herramientas_pdf.py | Python 3 | Generación de este PDF con tablas |

---

## 13. Nota sobre la carpeta `backend/`

En el repositorio existe una carpeta **`backend/`** con una estructura anterior del servidor. La versión **activa** y mantenida del sistema es **`server/` + `client/`**, que es la que se ejecuta con `npm run dev` desde la raíz del proyecto.

---

## 14. Conclusión

El desarrollo de Aero-Laguna Drones integra un stack web moderno y ampliamente documentado: **React y Vite** en el frontend, **Node.js y Express** en el backend, **MongoDB** como base de datos, **Docker** para entorno local, y **Google Maps Platform** para la capa geoespacial. Esta combinación permitió construir un prototipo funcional, escalable en diseño y adecuado para demostrar un proceso logístico institucional con simulación de drones en el campus del Instituto Tecnológico de La Laguna.

---

*Documento generado para fines académicos — Sistema Aero-Laguna Drones, ITL.*
