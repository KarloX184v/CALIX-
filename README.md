# CALIX AI — módulo integrado

## Qué incluye
- Chat de texto con Groq.
- Generador de rutinas, analizador de progreso, entrenador inteligente,
  analizador de habilidades, Recovery AI y recomendaciones de ejercicios.
- Historial local por perfil y personalidad configurable.
- Contexto de sesiones y habilidades guardadas en CALIX.
- Backend Node.js: la clave Groq permanece en el servidor.

## Requisitos
- Node.js 20 o superior.
- Una clave API de Groq. No la pegues en `public/index.html`, en el JavaScript
  del navegador ni en un chat.

## Instalación
1. Extrae la carpeta `CALIX_AI`.
2. Abre una terminal dentro de esa carpeta.
3. Ejecuta `npm install`.
4. Copia `.env.example` y nombra la copia `.env`.
5. Abre `.env` y pega tu clave después de `GROQ_API_KEY=`.
6. Guarda `.env`. No lo compartas ni lo subas a GitHub.
7. Ejecuta `npm start`.
8. Abre `http://localhost:3000` en el navegador.

## Importante
- No abras `public/index.html` con `file://`; usa la dirección local del paso 8.
- La clave solo la lee `server.js` desde el entorno del servidor.
- El navegador llama a `/api/chat`, nunca directamente a Groq.
- El historial de chat se guarda en el almacenamiento local del navegador.
- Para publicar la app en internet, despliega el servidor en un servicio confiable
  y configura `GROQ_API_KEY` como variable secreta del servicio. Usa HTTPS.
- El inicio de sesión de la Fase 1 sigue siendo local y es solo un prototipo,
  no un sistema de cuentas seguro para producción.
- La IA puede equivocarse: no sustituye a un entrenador, adulto responsable ni
  profesional de salud. No sigas consejos que impliquen entrenar con dolor.

## Ajustes
El modelo se puede cambiar con `GROQ_MODEL` en `.env`. El valor inicial es
`llama-3.3-70b-versatile`; consulta la lista oficial de modelos de Groq si deja
de estar disponible.
