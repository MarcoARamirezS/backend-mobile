# Fase 2 — Auth real con Firestore

## Objetivo

Agregar autenticación real al backend usando:

- Firebase Admin SDK.
- Firestore.
- JWT.
- bcryptjs.
- Zod.
- Arquitectura modular por capas.

Al finalizar esta fase existirán estos endpoints:

```txt
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

---

## Qué se construye en esta fase

En esta fase el alumno transforma el backend mínimo de la Fase 1 en un backend con autenticación real.

El backend podrá:

1. Registrar usuarios en Firestore.
2. Guardar contraseñas encriptadas.
3. Iniciar sesión con email y password.
4. Generar token JWT.
5. Proteger rutas privadas.
6. Consultar el perfil del usuario autenticado.

---

## Dependencias

Desde `backend/`:

```bash
npm install firebase-admin bcryptjs jsonwebtoken zod
```

| Paquete | Uso |
|---|---|
| firebase-admin | Conexión segura con Firebase/Firestore desde backend |
| bcryptjs | Encriptar y comparar contraseñas |
| jsonwebtoken | Crear y validar JWT |
| zod | Validar datos recibidos en el body |

---

## Estructura esperada

```txt
backend/
├── src/
│   ├── app.js
│   ├── config/
│   │   ├── env.js
│   │   └── firebase.js
│   ├── middlewares/
│   │   └── authMiddleware.js
│   ├── modules/
│   │   └── auth/
│   │       ├── auth.controller.js
│   │       ├── auth.repository.js
│   │       ├── auth.routes.js
│   │       ├── auth.schema.js
│   │       └── auth.service.js
│   └── utils/
│       └── httpError.js
```

---

## Paso 1 — Crear carpetas y archivos

```bash
mkdir -p src/config
mkdir -p src/middlewares
mkdir -p src/modules/auth
mkdir -p src/utils

touch src/config/env.js
touch src/config/firebase.js
touch src/utils/httpError.js
touch src/middlewares/authMiddleware.js

touch src/modules/auth/auth.schema.js
touch src/modules/auth/auth.repository.js
touch src/modules/auth/auth.service.js
touch src/modules/auth/auth.controller.js
touch src/modules/auth/auth.routes.js
```

---

## Paso 2 — Configurar Firebase

En Firebase Console:

1. Abrir el proyecto.
2. Ir a **Project settings**.
3. Abrir **Service accounts**.
4. Generar una nueva llave privada.
5. Copiar estos datos al `.env`:
   - `project_id`
   - `client_email`
   - `private_key`

---

## Paso 3 — Configurar `.env`

Archivo: `backend/.env`

```env
PORT=4000

JWT_SECRET=super_secret_mobile_app
JWT_EXPIRES_IN=7d

FIREBASE_PROJECT_ID=tu_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu_project_id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nTU_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"
```

La llave privada debe mantener los `\n`.

---

## Paso 4 — Configuración de entorno

Archivo: `src/config/env.js`

```js
import dotenv from 'dotenv'

dotenv.config()

export const env = {
  port: process.env.PORT || 4000,

  jwtSecret: process.env.JWT_SECRET || 'dev_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  }
}
```

---

## Paso 5 — Configurar Firebase Admin

Archivo: `src/config/firebase.js`

```js
import admin from 'firebase-admin'
import { env } from './env.js'

if (!env.firebase.projectId) throw new Error('FIREBASE_PROJECT_ID is required')
if (!env.firebase.clientEmail) throw new Error('FIREBASE_CLIENT_EMAIL is required')
if (!env.firebase.privateKey) throw new Error('FIREBASE_PRIVATE_KEY is required')

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: env.firebase.projectId,
      clientEmail: env.firebase.clientEmail,
      privateKey: env.firebase.privateKey
    })
  })
}

export const db = admin.firestore()
```

---

## Paso 6 — Utilidad de errores

Archivo: `src/utils/httpError.js`

```js
export class HttpError extends Error {
  constructor(statusCode, message, code = 'ERROR') {
    super(message)

    this.name = 'HttpError'
    this.statusCode = statusCode
    this.code = code
  }
}
```

---

## Paso 7 — Schema de Auth

Archivo: `src/modules/auth/auth.schema.js`

```js
import { z } from 'zod'

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener mínimo 2 caracteres'),
  email: z.string().trim().toLowerCase().email('Correo inválido'),
  password: z.string().min(6, 'La contraseña debe tener mínimo 6 caracteres')
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo inválido'),
  password: z.string().min(6, 'La contraseña debe tener mínimo 6 caracteres')
})
```

---

## Paso 8 — Repository de Auth

Archivo: `src/modules/auth/auth.repository.js`

```js
import { db } from '../../config/firebase.js'

const collection = db.collection('users')

export async function findUserByEmail(email) {
  const snapshot = await collection.where('email', '==', email).limit(1).get()

  if (snapshot.empty) return null

  const doc = snapshot.docs[0]

  return {
    id: doc.id,
    ...doc.data()
  }
}

export async function findUserById(id) {
  const doc = await collection.doc(id).get()

  if (!doc.exists) return null

  return {
    id: doc.id,
    ...doc.data()
  }
}

export async function createUser(data) {
  const now = new Date().toISOString()

  const ref = await collection.add({
    ...data,
    active: true,
    createdAt: now,
    updatedAt: now
  })

  const doc = await ref.get()

  return {
    id: doc.id,
    ...doc.data()
  }
}
```

---

## Paso 9 — Service de Auth

Archivo: `src/modules/auth/auth.service.js`

```js
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env.js'
import { HttpError } from '../../utils/httpError.js'
import { createUser, findUserByEmail, findUserById } from './auth.repository.js'

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    active: user.active
  }
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn
    }
  )
}

export async function registerUser(payload) {
  const exists = await findUserByEmail(payload.email)

  if (exists) {
    throw new HttpError(409, 'El correo ya está registrado', 'EMAIL_ALREADY_EXISTS')
  }

  const passwordHash = await bcrypt.hash(payload.password, 10)

  const user = await createUser({
    name: payload.name,
    email: payload.email,
    passwordHash
  })

  return {
    token: signToken(user),
    user: sanitizeUser(user)
  }
}

export async function loginUser(payload) {
  const user = await findUserByEmail(payload.email)

  if (!user) {
    throw new HttpError(401, 'Credenciales inválidas', 'INVALID_CREDENTIALS')
  }

  if (!user.active) {
    throw new HttpError(403, 'Usuario inactivo', 'USER_INACTIVE')
  }

  const validPassword = await bcrypt.compare(payload.password, user.passwordHash)

  if (!validPassword) {
    throw new HttpError(401, 'Credenciales inválidas', 'INVALID_CREDENTIALS')
  }

  return {
    token: signToken(user),
    user: sanitizeUser(user)
  }
}

export async function getProfile(userId) {
  const user = await findUserById(userId)

  if (!user) {
    throw new HttpError(404, 'Usuario no encontrado', 'USER_NOT_FOUND')
  }

  return sanitizeUser(user)
}
```

---

## Paso 10 — Controller de Auth

Archivo: `src/modules/auth/auth.controller.js`

```js
import { loginSchema, registerSchema } from './auth.schema.js'
import { getProfile, loginUser, registerUser } from './auth.service.js'

export async function register(req, res, next) {
  try {
    const payload = registerSchema.parse(req.body)
    const result = await registerUser(payload)

    return res.status(201).json(result)
  } catch (error) {
    next(error)
  }
}

export async function login(req, res, next) {
  try {
    const payload = loginSchema.parse(req.body)
    const result = await loginUser(payload)

    return res.json(result)
  } catch (error) {
    next(error)
  }
}

export async function me(req, res, next) {
  try {
    const user = await getProfile(req.user.sub)

    return res.json({ user })
  } catch (error) {
    next(error)
  }
}
```

---

## Paso 11 — Middleware de autenticación

Archivo: `src/middlewares/authMiddleware.js`

```js
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { HttpError } from '../utils/httpError.js'

export function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization

    if (!header || !header.startsWith('Bearer ')) {
      throw new HttpError(401, 'Sesión no autenticada', 'AUTH_UNAUTHORIZED')
    }

    const token = header.replace('Bearer ', '')
    const decoded = jwt.verify(token, env.jwtSecret)

    req.user = decoded

    next()
  } catch {
    next(new HttpError(401, 'Sesión no autenticada', 'AUTH_UNAUTHORIZED'))
  }
}
```

---

## Paso 12 — Routes de Auth

Archivo: `src/modules/auth/auth.routes.js`

```js
import { Router } from 'express'
import { authMiddleware } from '../../middlewares/authMiddleware.js'
import { login, me, register } from './auth.controller.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', authMiddleware, me)

export default router
```

---

## Paso 13 — Actualizar `src/app.js`

```js
import express from 'express'
import cors from 'cors'
import { ZodError } from 'zod'
import { env } from './config/env.js'
import authRoutes from './modules/auth/auth.routes.js'

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ ok: true, message: 'API Mobile Backend funcionando' })
})

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'mobile-backend', version: '1.0.0' })
})

app.use('/api/auth', authRoutes)

app.use((req, res) => {
  res.status(404).json({ ok: false, message: 'Ruta no encontrada', code: 'NOT_FOUND' })
})

app.use((error, req, res, next) => {
  console.error(error)

  if (error instanceof ZodError) {
    return res.status(400).json({
      ok: false,
      message: 'Error de validación',
      code: 'VALIDATION_ERROR',
      errors: error.flatten()
    })
  }

  return res.status(error.statusCode || 500).json({
    ok: false,
    message: error.message || 'Error interno del servidor',
    code: error.code || 'INTERNAL_SERVER_ERROR'
  })
})

app.listen(env.port, () => {
  console.log(`Backend running on http://localhost:${env.port}`)
})
```

---

## Pruebas

### Registro

```bash
curl -X POST http://localhost:4000/api/auth/register \
-H "Content-Type: application/json" \
-d '{
  "name": "Alumno Demo",
  "email": "alumno@test.com",
  "password": "123456"
}'
```

### Login

```bash
curl -X POST http://localhost:4000/api/auth/login \
-H "Content-Type: application/json" \
-d '{
  "email": "alumno@test.com",
  "password": "123456"
}'
```

### Perfil protegido

```bash
curl http://localhost:4000/api/auth/me \
-H "Authorization: Bearer TU_TOKEN"
```

---

## Evidencias requeridas

1. Registro exitoso.
2. Usuario creado en Firestore.
3. Password guardado como `passwordHash`.
4. Login exitoso.
5. Token devuelto.
6. `/api/auth/me` sin token mostrando error.
7. `/api/auth/me` con token mostrando usuario.

---

## Checklist

| Requisito | Estado |
|---|---|
| Firebase Admin configurado | ☐ |
| Variables `.env` configuradas | ☐ |
| Registro funcional | ☐ |
| Login funcional | ☐ |
| JWT generado | ☐ |
| Password encriptado | ☐ |
| Middleware protege `/me` | ☐ |
| Usuario visible en Firestore | ☐ |

---

## Errores comunes

### `Invalid PEM formatted message`

La llave privada está mal copiada. Mantén los `\n` y las comillas dobles.

### `PERMISSION_DENIED`

Verifica que el service account pertenezca al proyecto correcto y que Firestore esté habilitado.

### `Credenciales inválidas`

Revisa correo, contraseña y que el usuario exista en Firestore.

---

## Commit sugerido

```bash
git add .
git commit -m "feat: add firestore jwt authentication"
```
