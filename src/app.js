import express from 'express'
import cors from 'cors'
import { ZodError } from 'zod'
import { env } from './config/env.js'
import authRoutes from './modules/auth/auth.routes.js'

const app = express()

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

app.use('/api/auth', authRoutes)

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: 'Ruta no encontrada',
    code: 'NOT_FOUND'
  })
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