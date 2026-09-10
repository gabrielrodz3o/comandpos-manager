# Revisión de ComandPOS Manager · 9 septiembre 2026

La app tiene una buena base: información diaria, reportes agrupados, operación, asistente, filtros y componentes visuales compartidos. La siguiente mejora debe centrarse en la confianza de los datos y en simplificar la navegación. No hace falta rehacer toda la interfaz.

Alcance: revisión del código de arranque, sesión, navegación, Hoy, hubs de reportes y operación; inspección de Hoy en simulador iOS. No es una auditoría completa del backend ni de todos los flujos transaccionales. Las mejoras de la tabla se implementaron en la segunda entrega, además del loading 3D de la primera. La validación disponible se detalla al final.

## Prioridades

| Prioridad | Hallazgo y evidencia | Mejora propuesta y criterio de aceptación |
| --- | --- | --- |
| Alta | **Un error puede parecer ausencia de ventas.** `app/(tabs)/today.tsx:77` convierte `summary` ausente en cero y muestra “Sin actividad aún”; no consume el `error` que entrega `src/hooks/useTodaySnapshot.ts`. | Separar carga, error sin datos, caché desactualizada y cero real. Un fallo de red debe mostrar explicación y Reintentar; nunca RD$0 como dato confirmado. |
| Alta | **La fecha de actualización no corresponde al dato.** `today.tsx:59` actualiza `now` cada 30 segundos y lo imprime como “Actualizado” en la línea 111. | Usar `dataUpdatedAt` de la consulta y señalar datos guardados o fallo de actualización. Si falla una petición, la hora debe permanecer igual. |
| Alta | **La caché persiste entre sesiones.** `app/_layout.tsx` usa una clave fija y un buster por versión. `useAuthStore.logout` elimina token/usuario, y el cierre desde Ajustes restablece empresa, pero no limpia React Query ni su persistencia. | Aislar caché por servidor y usuario, cancelar peticiones y limpiar caché al salir o perder acceso. Verificar con dos cuentas que compartan IDs de empresa. Riesgo deducido del código; no se intentó acceder a información de otra cuenta. |
| Media | **Seis pestañas y accesos repetidos.** `app/(tabs)/_layout.tsx` mantiene Hoy, Dashboard, Reportes, Comandi, Operación y Ajustes. Hoy también repite accesos principales. | Evaluar cuatro destinos principales y acceso contextual a Comandi/Ajustes. Probar tareas habituales y legibilidad en un teléfono pequeño antes de cambiar navegación. |
| Media | **Carga y ceros no se distinguen en Operación.** `app/(tabs)/operations/index.tsx` calcula pendientes, empleados y existencias desde `data ?? []`. | Mostrar skeleton o “—” hasta disponer de datos; error recuperable por bloque. No afirmar cero pendientes durante una consulta fallida. |
| Media | **Reconexión nativa incompleta.** `app/_layout.tsx` conecta AppState con `focusManager`, pero no hay integración de conectividad con `onlineManager`. | Conectar el estado real de red y mostrar estado sin conexión. Probar modo avión y regreso de red manteniendo la app abierta. AppState por sí solo no comunica reconexión. |
| Media | **Jerarquía y legibilidad.** Hoy repite utilidad dentro del hero y como KPI, y usa muchos textos de 11 px. Reportes mezcla español con “Menu Engineering”, “Cash Over/Short” y “Performance”. | Priorizar ventas, margen y alertas accionables; dar más espacio al contexto de sucursal/fecha, aumentar textos secundarios y unificar términos en español. Validar fuente grande, VoiceOver y pantallas pequeñas. |
| Media | **Persistencia del token.** `src/store/useAuthStore.ts` incluye el token en AsyncStorage. | Evaluar migración del token a almacenamiento seguro nativo, con recuperación de sesión y manejo de errores de lectura. Mantener las preferencias no sensibles en AsyncStorage. |

## Primera mejora implementada: loading 3D

- Fondo original verde que evoluciona a verde profundo con iluminación esmeralda.
- Dos órbitas inclinadas, puntos luminosos y halo que respira, construidos con SVG y Reanimated existentes.
- Monograma con mayor grosor en la intro, giro de presentación, barras elevadas en secuencia y acabado con luz y sombra.
- Marca, lema y estado de preparación; indicador indeterminado sin porcentajes ficticios.
- Mismo tiempo mínimo de coreografía: 1.250 ms más salida de unos 340 ms. La hidratación sigue determinando cuándo puede salir.
- Modo reducido sin giros ni bucles; limpieza explícita de animaciones al desmontar y callback final actualizado sin reiniciar la salida por renders del padre.
- No se añadieron paquetes ni se modificaron los cambios previos de sesión, widgets o actualizaciones.

Archivos: `src/components/brand/BrandIntro.tsx`, `BrandAtmosphere.tsx`, `BrandMark3D.tsx`.

## Compatibilidad y comprobaciones

Se consultó la [documentación exacta de Expo 56](https://docs.expo.dev/versions/v56.0.0/), incluyendo [Reanimated](https://docs.expo.dev/versions/v56.0.0/sdk/reanimated/) y [SVG](https://docs.expo.dev/versions/v56.0.0/sdk/svg/), como indica AGENTS.md. El proyecto instalado sigue en Expo 54; esta mejora usa las APIs ya instaladas y no implica una migración de SDK.

- `npm run typecheck`: correcto.
- Pruebas existentes de monograma y matrices: 2 suites, 10 pruebas correctas.
- `git diff --check`: correcto.
- Arranque en frío en Expo Go, simulador iPhone 17 Pro Max / iOS 26.5: entrada 3D visible y transición a Hoy confirmadas en grabación. Captura: `/private/tmp/comandpos-loading-3d.png`; video de la intro: `/private/tmp/comandpos-loading-3d.mp4`.
- Pendiente validación en Android y en dispositivos físicos, incluyendo rendimiento y transición desde el splash de una compilación de distribución.


## Segunda entrega: mejoras implementadas (1.0.7)

| Hallazgo | Resolución |
| --- | --- |
| Error mostrado como cero ventas | Hoy distingue carga, error sin datos, datos guardados y cero confirmado; incluye recuperación por bloque. Una respuesta sin resumen válido se trata como error. |
| Hora de actualización ficticia | Se muestra `dataUpdatedAt`; el error de refresco conserva la hora anterior. Las cajas tienen su propia hora y los widgets reciben la hora del dato, no la del render. El día se recalcula mientras la pantalla permanece abierta. |
| Caché entre sesiones | Clave por servidor, usuario e instancia de sesión; QueryClient independiente. Logout y cambio de servidor cancelan peticiones, invalidan lecturas pendientes y eliminan escrituras demoradas. La caché antigua sin identidad se descarta. Core y Comandi rechazan respuestas de una sesión anterior. El widget se limpia al salir. |
| Navegación saturada | Cuatro pestañas: Hoy, Resumen, Reportes y Operación. Comandi/Ajustes están en las cabeceras y conservan sus rutas. Se añadieron retornos explícitos y protección de rutas sin sesión. Se quitaron los accesos repetidos en Hoy. |
| Ceros no confirmados en Operación | Indicadores de carga/conexión/error por bloque, reintento independiente y “—” para contadores no confirmados. Se contempla también el estado de la consulta de almacenes. |
| Reconexión | Expo Network alimenta `onlineManager`; AppState conserva el refresco al volver al primer plano. Aviso de desconexión y reanudación automática de consultas pausadas. |
| Jerarquía y legibilidad | Utilidad se muestra una sola vez en Hoy; contexto de empresa/sucursal separado de la hora. Etiquetas más legibles, botones de cabecera/retorno de 44 puntos, cabeceras adaptables a texto grande y traducción de títulos de reportes. No se calcula visualmente un crecimiento del 100% cuando ayer tuvo cero ventas. |
| Token en AsyncStorage | SecureStore en iOS/Android; AsyncStorage conserva metadatos sin token. Migración de la sesión antigua, operaciones serializadas, errores recuperables y rechazo de credenciales huérfanas o de otro servidor/usuario. En web el token solo se conserva en memoria. |

La sesión revocada se cierra inmediatamente, antes de esperar que el usuario descarte el aviso. El arranque espera la lectura de los almacenes y ya no fuerza una autenticación restaurada mediante un temporizador fijo.

### Comprobaciones de la segunda entrega

- TypeScript sin errores.
- 15 suites / 101 pruebas correctas: geometría, normalización financiera, migración de sesión, fallos de almacenamiento, dos cuentas con el mismo ID de empresa, cancelación de peticiones, caché con operaciones en vuelo, desconexión/reconexión y conservación de fecha ante errores.
- Bundles de producción generados para iOS y Android con Expo export. Esto comprueba el empaquetado de JavaScript/Hermes, no sustituye una compilación nativa.
- Simulador iPhone 17 Pro Max, Expo Go: sesión existente migrada y pantallas Hoy/Operación verificadas. Texto de accesibilidad grande comprobado; se corrigió la cabecera y se restauró el tamaño original del simulador.
- Capturas: `/private/tmp/comandpos-improvements-after.png`, `/private/tmp/comandpos-operations-after.png`, `/private/tmp/comandpos-operations-large-fixed.png`.
- Reconexión validada mediante pruebas de integración de React Query; falta la prueba de modo avión en dispositivo físico. No había un dispositivo Android conectado. Tampoco se ha realizado una auditoría completa con VoiceOver.

### Instalación

Se añadieron `expo-secure-store` y `expo-network` en las versiones compatibles que resolvió Expo para el SDK 54 instalado. `app.json` incluye el plugin de SecureStore y la versión **1.0.7**. Como `runtimeVersion` depende de `appVersion`, el nuevo runtime queda separado del 1.0.6, que no contiene estos módulos nativos. Se requiere generar e instalar una nueva compilación nativa para distribuir esta entrega; no se publicó una actualización OTA ni se desplegó.

Referencias consultadas: [SecureStore, Expo 56](https://docs.expo.dev/versions/v56.0.0/sdk/securestore/), [Network, Expo 56](https://docs.expo.dev/versions/v56.0.0/sdk/network/), [React Query en React Native](https://tanstack.com/query/latest/docs/framework/react/react-native).
