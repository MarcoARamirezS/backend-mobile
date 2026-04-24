import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { HttpError } from '../utils/httpError.js'

export function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization

    if (!header || !header.startsWith('Bearer ')) {
      throw new HttpError(
        401,
        'Sesión no autenticada',
        'AUTH_UNAUTHORIZED'
      )
    }

    const token = header.replace('Bearer ', '')
    const decoded = jwt.verify(token, env.jwtSecret)

    req.user = decoded

    next()
  } catch {
    next(
      new HttpError(
        401,
        'Sesión no autenticada',
        'AUTH_UNAUTHORIZED'
      )
    )
  }
}