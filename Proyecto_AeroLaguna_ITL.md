# Sistema web para la gestión y simulación de envíos internos con drones en el Instituto Tecnológico de La Laguna

**Tipo de proyecto:** Ingeniería  
**Institución:** Instituto Tecnológico de La Laguna  
**Producto desarrollado:** Prototipo funcional de plataforma web para gestión, monitoreo y simulación de envíos internos con drones

## a) Introducción

La transformación digital de los procesos institucionales ha impulsado el desarrollo de soluciones tecnológicas orientadas a mejorar la eficiencia, la trazabilidad y la toma de decisiones. En entornos como los campus universitarios, donde existen múltiples áreas académicas y administrativas distribuidas en un mismo espacio geográfico, el traslado de documentos, materiales ligeros y recursos de apoyo puede presentar demoras, falta de seguimiento y dependencia total de procesos manuales.

En este contexto, el presente proyecto propone el desarrollo de un sistema web para la gestión y simulación de envíos internos con drones dentro del Instituto Tecnológico de La Laguna, ubicado en Torreón, Coahuila. La solución integra una plataforma con control por roles, registro de solicitudes, monitoreo de entregas, administración de flota, gestión de incidencias y visualización en mapa de rutas simuladas entre puntos específicos del campus.

El valor del proyecto no radica únicamente en representar el desplazamiento de un dron sobre un mapa, sino en construir una base funcional que permita modelar un proceso logístico institucional completo: desde la solicitud del envío hasta su confirmación de recepción. Para ello se desarrolló una arquitectura web con frontend, backend, base de datos y reglas operativas que permiten acercar la experiencia de uso a un escenario realista, pero controlado y adecuado para fines académicos.

## b) Antecedentes

Las instituciones educativas requieren con frecuencia el traslado interno de documentación, materiales didácticos, insumos administrativos y pequeños paquetes entre oficinas, departamentos, laboratorios y áreas de atención. En muchos casos, dichos movimientos se realizan de forma manual, lo que dificulta conocer con exactitud quién solicitó el envío, en qué estado se encuentra, si ya fue entregado o si surgió alguna incidencia durante el proceso.

De manera paralela, el avance de tecnologías como el Internet, la geolocalización, las interfaces web interactivas y los sistemas de información ha facilitado la creación de plataformas capaces de centralizar operaciones, automatizar flujos y ofrecer monitoreo visual en tiempo real o cuasi real. En el ámbito de la logística, los drones han sido estudiados y adoptados como alternativa para el transporte de objetos ligeros en trayectos cortos, especialmente en escenarios donde la rapidez, la trazabilidad y la innovación tienen un papel importante.

En el caso del Instituto Tecnológico de La Laguna, una dificultad práctica para la simulación geográfica es que los mapas públicos no siempre identifican con claridad los edificios internos del campus. Por esta razón, el proyecto incorpora una estrategia de georreferenciación manual aproximada, asignando coordenadas específicas a puntos representativos como Dirección, Sistemas, Biblioteca, Créditos complementarios, Edificio 30 y Explanada. Esto permite generar una simulación visual más cercana a la realidad del campus, aun cuando los edificios no aparezcan etiquetados directamente en plataformas cartográficas públicas.

Asimismo, el proyecto retoma conceptos de sistemas cliente-servidor, bases de datos orientadas a documentos y mapas interactivos para construir un prototipo integral, donde cada módulo aporta una parte del flujo operativo: autenticación, creación de envíos, monitoreo de rutas, administración de drones y tratamiento de incidencias.

## c) Definición del problema de investigación o meta de ingeniería

### Problema

En el Instituto Tecnológico de La Laguna no existe una plataforma digital integral para modelar, registrar y dar seguimiento a envíos internos ligeros entre áreas del campus mediante una lógica de operación con drones. La ausencia de una solución de este tipo limita la trazabilidad de los traslados, dificulta el monitoreo del estado de cada envío y reduce la posibilidad de analizar un esquema de logística institucional innovador apoyado en tecnologías web y geoespaciales.

### Meta de ingeniería

Diseñar e implementar un sistema web funcional que permita gestionar solicitudes de envío dentro del campus, asignar rutas entre puntos previamente definidos, simular el recorrido de un dron en el mapa institucional, controlar el estado de la flota, registrar incidencias y evidenciar digitalmente la entrega de cada solicitud.

## d) Justificación

Este proyecto se justifica desde una perspectiva académica, tecnológica y operativa. En el plano académico, permite integrar conocimientos de desarrollo web, diseño de interfaces, bases de datos, lógica de negocio, autenticación, geolocalización y simulación computacional en un solo producto funcional. En el plano tecnológico, demuestra la viabilidad de crear una plataforma modular que sirva como base para futuras mejoras relacionadas con logística autónoma, monitoreo institucional y automatización de servicios internos.

Desde el punto de vista operativo, la propuesta ofrece beneficios claros: centraliza la información de los envíos, identifica responsables según rol, muestra el estado de cada solicitud, registra incidencias, y brinda una representación visual del trayecto del dron entre edificios del campus. Esto resulta especialmente útil para presentar de manera comprensible cómo podría funcionar un sistema de reparto interno en un entorno universitario.

También se justifica por su cercanía al contexto real del Instituto Tecnológico de La Laguna. En lugar de utilizar ubicaciones genéricas, el sistema trabaja con puntos del propio campus definidos por la autora de acuerdo con referencias visuales del mapa. Esto mejora la pertinencia del prototipo y fortalece su valor como proyecto aplicado, ya que la simulación se relaciona directamente con espacios reconocibles dentro de la institución.

## e) Objetivos

### Objetivo general

Desarrollar un sistema web para la gestión y simulación de envíos internos con drones en el Instituto Tecnológico de La Laguna, que permita registrar solicitudes, monitorear rutas entre puntos del campus, administrar la flota y controlar el ciclo completo de entrega.

### Objetivos específicos

- Diseñar una arquitectura cliente-servidor para separar la interfaz de usuario, la lógica de negocio y la persistencia de datos.
- Implementar autenticación con control de acceso por roles para estudiantes, docentes, dirección, operador, sistemas y administración.
- Desarrollar un módulo de creación y consulta de envíos con validaciones de origen, destino, peso, prioridad y estado.
- Integrar un mapa interactivo del campus con estaciones configuradas manualmente para representar ubicaciones aproximadas reales del Instituto Tecnológico de La Laguna.
- Simular el desplazamiento de un dron entre origen y destino mediante interpolación de coordenadas y seguimiento visual del progreso.
- Incorporar un módulo de administración de drones para controlar disponibilidad, batería, carga y asignación de envíos.
- Registrar incidencias operativas y técnicas derivadas de eventos como falta de drones disponibles o batería baja.
- Permitir la confirmación digital de recepción para generar evidencia del cierre del proceso de entrega.

## f) Metodología

La metodología seguida para el desarrollo del proyecto fue de tipo aplicada, incremental y orientada a prototipos. Primero se identificó el problema de logística interna dentro del campus y se definieron los actores principales que interactuarían con la plataforma. A partir de ello se delimitaron los casos de uso esenciales: iniciar sesión, crear solicitudes, revisar historial, preparar pedidos, iniciar rutas, monitorear el vuelo, gestionar incidencias y administrar estaciones, usuarios y drones.

Posteriormente se estableció la arquitectura tecnológica del sistema. Para el frontend se utilizó React con Vite, permitiendo construir una interfaz dinámica y modular. Para el backend se empleó Node.js con Express, encargado de la exposición de la API REST, la validación de reglas de negocio y la coordinación de la simulación. La persistencia se resolvió con MongoDB y Mongoose, debido a su flexibilidad para modelar usuarios, envíos, drones, incidencias, sesiones y configuraciones de estaciones.

En una fase posterior se definieron los datos del campus. Dado que los edificios internos no aparecen siempre identificados con detalle en servicios cartográficos públicos, se seleccionaron manualmente coordenadas aproximadas para seis puntos estratégicos del Instituto Tecnológico de La Laguna. Dichas coordenadas se integraron al sistema como estaciones fijas del mapa.

La simulación del vuelo se implementó calculando posiciones intermedias entre el punto de origen y el de destino con base en el tiempo transcurrido desde el inicio de la ruta. De esta manera, el sistema puede representar visualmente el avance del dron sin requerir un dron físico. Finalmente, se realizaron pruebas funcionales del flujo completo mediante usuarios de demostración, rutas simuladas y revisión de estados, incidencias y confirmaciones de entrega.

## g) Hipótesis

No aplica de forma estricta, ya que el presente trabajo corresponde a un proyecto de ingeniería y no a un proyecto de ciencias experimentales. Sin embargo, como supuesto de diseño se plantea que una plataforma web con simulación geográfica, control por roles y seguimiento de estados puede representar de manera funcional y comprensible un proceso de logística interna con drones dentro del campus del Instituto Tecnológico de La Laguna.

## h) Ejecución y construcción

La construcción del sistema se organizó en módulos.

**1. Arquitectura general.**  
Se desarrolló una aplicación web compuesta por un cliente en React y un servidor en Express. El frontend se encarga de la navegación, formularios, tablas, monitoreo y visualización del mapa. El backend procesa las solicitudes, valida datos, persiste la información y calcula la simulación del dron.

**2. Módulo de autenticación y sesiones.**  
Se implementó un sistema de autenticación con inicio de sesión, sesión persistente y control de acceso basado en roles. Esto permite que cada tipo de usuario visualice únicamente las funciones que le corresponden.

**3. Módulo de envíos.**  
El sistema permite crear solicitudes con origen, destino, descripción del paquete, peso, prioridad, área remitente y programación opcional. Los estados del envío siguen una secuencia controlada que impide saltos inválidos y permite distinguir entre pedido solicitado, preparado, en ruta, entregado o no enviado.

**4. Módulo de monitoreo.**  
Se desarrolló una pantalla de monitoreo que consulta periódicamente la información de envíos, incidencias y posición del dron. El usuario puede seleccionar una entrega y visualizar su ruta, progreso y etapa dentro del proceso logístico.

**5. Módulo de simulación de vuelo.**  
La simulación utiliza interpolación lineal entre coordenadas de origen y destino. Cuando un envío entra en estado "en ruta", el sistema asigna un dron disponible y calcula su avance de forma temporal. La duración de simulación configurada por defecto es de 90 segundos por trayecto.

**6. Módulo de flota.**  
Se configuró una flota inicial de tres drones de demostración. El sistema selecciona automáticamente una unidad disponible con batería suficiente, actualiza su estado mientras se encuentra en operación y descuenta batería al finalizar la entrega.

**7. Módulo de incidencias.**  
Se incorporó la posibilidad de registrar incidencias manuales y automáticas. Por ejemplo, si no hay drones disponibles o una unidad inicia con batería baja, el sistema genera un registro asociado al envío.

**8. Módulo geográfico del campus.**  
Se definieron seis estaciones con coordenadas aproximadas del Instituto Tecnológico de La Laguna:

- Dirección: 25.535284, -103.434889
- Sistemas (Ed. 19): 25.533290, -103.436044
- Biblioteca: 25.529266, -103.436096
- Créditos complementarios: 25.530027, -103.435825
- Edificio 30: 25.532824, -103.436841
- Explanada: 25.535141, -103.435321

Estas estaciones se muestran en un mapa interactivo y sirven como referencia para generar rutas simuladas dentro de la zona operativa del campus.

**9. Datos semilla para demostración.**  
El sistema incluye usuarios de prueba por rol, estaciones habilitadas y drones precargados. Esto facilita la validación funcional del proyecto y la preparación de demostraciones académicas.

## i) Resultados

Como resultado principal se obtuvo un prototipo funcional de software que integra en una misma plataforma los procesos esenciales de un sistema de logística interna con drones para el campus del Instituto Tecnológico de La Laguna.

Los resultados funcionales más relevantes son los siguientes:

- Se implementó una interfaz web con acceso diferenciado por roles institucionales.
- Se construyó una API para gestionar autenticación, estaciones, envíos, usuarios, drones e incidencias.
- Se logró representar en un mapa interactivo del campus seis puntos seleccionados manualmente por su relevancia dentro de la institución.
- Se implementó la simulación visual de rutas entre estaciones, mostrando el progreso del dron y el estado del pedido.
- Se integró un flujo completo de envío: solicitud, preparación, inicio de ruta, entrega y confirmación de recepción.
- Se incorporó administración de flota con asignación automática de dron disponible y control básico de batería.
- Se desarrolló un mecanismo de registro de incidencias tanto manual como automático.
- Se generó evidencia digital de entrega mediante confirmación del receptor.

Adicionalmente, el sistema cuenta con restricciones de operación que fortalecen la coherencia del prototipo, como el peso máximo permitido de 2 kg por envío, la validación de estaciones activas, la prevención de avances inválidos en los estados y la separación de privilegios según el rol de cada usuario.

Es importante señalar que, con base en la evidencia disponible en el repositorio, los resultados documentados son principalmente funcionales. Es decir, se puede demostrar que el sistema opera y cubre el flujo planteado, pero no se incluyen en el proyecto métricas formales de rendimiento, ensayos comparativos ni una batería documentada de pruebas automatizadas. Por ello, los resultados se presentan en términos de implementación lograda y capacidades operativas del prototipo.

## j) Conclusiones

El proyecto demuestra que es posible desarrollar una plataforma web capaz de modelar de forma clara y funcional un proceso de envíos internos con drones en un entorno universitario. La solución construida integra autenticación, control por roles, lógica de negocio, persistencia de datos, georreferenciación del campus, monitoreo visual y gestión básica de flota, lo que la convierte en un prototipo sólido para fines académicos y de demostración.

Uno de los aportes más importantes del trabajo es la adaptación del sistema al contexto real del Instituto Tecnológico de La Laguna. La selección manual de coordenadas aproximadas para edificios y zonas del campus permite que la simulación sea reconocible y pertinente, aun cuando los mapas públicos no presenten etiquetas detalladas de cada edificio. Esto fortalece la relación entre el desarrollo tecnológico y la realidad institucional donde se aplica.

También se concluye que la arquitectura elegida facilita la escalabilidad del proyecto. Al separar frontend, backend y base de datos, el sistema puede evolucionar en futuras etapas para incluir optimización de rutas, métricas de desempeño, integración con dispositivos físicos, notificaciones en tiempo real, paneles analíticos o validaciones más avanzadas.

Finalmente, el proyecto cumple con su propósito de ingeniería al traducir una necesidad institucional en una solución tecnológica funcional, demostrando competencias en análisis, diseño, construcción e integración de software aplicado a un problema concreto del entorno educativo.

## k) Referencias bibliográficas

- Docker Inc. (2026). *Docker Compose documentation*. Recuperado de https://docs.docker.com/compose/
- Express.js. (2026). *Express - Node.js web application framework*. Recuperado de https://expressjs.com/
- Leaflet. (2026). *Leaflet documentation*. Recuperado de https://leafletjs.com/
- MongoDB, Inc. (2026). *MongoDB documentation*. Recuperado de https://www.mongodb.com/docs/
- Mongoose. (2026). *Mongoose ODM documentation*. Recuperado de https://mongoosejs.com/docs/
- OpenStreetMap contributors. (2026). *OpenStreetMap*. Recuperado de https://www.openstreetmap.org/
- React. (2026). *React documentation*. Recuperado de https://react.dev/
- React Leaflet. (2026). *React Leaflet documentation*. Recuperado de https://react-leaflet.js.org/
- Vite. (2026). *Vite guide*. Recuperado de https://vite.dev/guide/
