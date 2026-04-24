# Fase 1 — Backend mínimo funcionando

## Objetivo

Crear un backend básico con **Node.js + Express** para comprobar que el servidor funciona antes de conectar Firebase, autenticación o la app móvil.

Al finalizar esta fase, el backend debe responder correctamente en:

```txt
GET http://localhost:4000/health
```

Respuesta esperada:

```json
{
  "ok": true,
  "service": "mobile-backend",
  "version": "1.0.0"
}
```

---

## Tecnologías usadas

| Tecnología | Uso |
|---|---|
| Node.js | Entorno de ejecución JavaScript |
| Express | Servidor HTTP y rutas |
| CORS | Permitir consumo desde app móvil |
| dotenv | Variables de entorno |
| nodemon | Reinicio automático en desarrollo |

---

## Estructura esperada

```txt
app-movil-fullstack/
└── backend/
    ├── src/
    │   └── app.js
    ├── .env
    ├── .gitignore
    ├── package.json
    └── package-lock.json
```

---

## Paso 1 — Crear proyecto

```bash
mkdir app-movil-fullstack
cd app-movil-fullstack
mkdir backend
cd backend
npm init -y
```

---

## Paso 2 — Instalar dependencias

```bash
npm install express cors dotenv
npm install -D nodemon
```

---

## Paso 3 — Configurar `package.json`

```json
{
  "name": "mobile-backend",
  "version": "1.0.0",
  "description": "Backend mínimo para app móvil iOS y Android",
  "type": "module",
  "main": "src/app.js",
  "scripts": {
    "dev": "nodemon src/app.js",
    "start": "node src/app.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^17.2.3",
    "express": "^5.1.0"
  },
  "devDependencies": {
    "nodemon": "^3.1.10"
  }
}
```

---

## Paso 4 — Crear archivos

```bash
mkdir src
touch src/app.js
touch .env
touch .gitignore
```

---

## Paso 5 — Configurar `.env`

```env
PORT=4000
```

---

## Paso 6 — Configurar `.gitignore`

```gitignore
node_modules
.env
.DS_Store
npm-debug.log
```

---

## Paso 7 — Crear servidor Express

Archivo: `src/app.js`

```js
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({
    ok: true,
    message: 'API Mobile Backend funcionando'
  })
})

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    service: 'mobile-backend',
    version: '1.0.0'
  })
})

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: 'Ruta no encontrada',
    code: 'NOT_FOUND'
  })
})

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`)
})
```

---

## Paso 8 — Ejecutar backend

```bash
npm run dev
```

Resultado esperado:

```txt
Backend running on http://localhost:4000
```

---

## Paso 9 — Probar endpoints

```bash
curl http://localhost:4000/health
```

Ruta inexistente:

```bash
curl http://localhost:4000/no-existe
```

Respuesta esperada:

```json
{
  "ok": false,
  "message": "Ruta no encontrada",
  "code": "NOT_FOUND"
}
```

---

## Evidencias requeridas

1. Terminal con `npm run dev` ejecutándose.
2. Navegador o Postman mostrando `/health`.
3. Prueba de ruta inexistente con `NOT_FOUND`.
4. Estructura del proyecto en VS Code.

---

## Checklist

| Requisito | Estado |
|---|---|
| Proyecto `backend` creado | ☐ |
| Dependencias instaladas | ☐ |
| `.env` creado | ☐ |
| `.gitignore` creado | ☐ |
| `src/app.js` creado | ☐ |
| `/health` responde | ☐ |
| Ruta inexistente responde 404 | ☐ |

---

## Errores comunes

### `Cannot use import statement outside a module`

Falta agregar en `package.json`:

```json
"type": "module"
```

### `EADDRINUSE: address already in use`

El puerto está ocupado. Cambia el puerto en `.env`:

```env
PORT=4001
```

### `nodemon: command not found`

Instala nodemon:

```bash
npm install -D nodemon
```

---

## Commit sugerido

```bash
git add .
git commit -m "feat: add minimal express backend"
```

---

## Resultado final

La Fase 1 termina cuando el backend responde:

```txt
http://localhost:4000/health
```

con:

```json
{
  "ok": true,
  "service": "mobile-backend",
  "version": "1.0.0"
}
```
