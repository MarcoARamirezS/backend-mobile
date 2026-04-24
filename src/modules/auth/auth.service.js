import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env.js'
import { HttpError } from '../../utils/httpError.js'
import {
  createUser,
  findUserByEmail,
  findUserById
} from './auth.repository.js'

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
    throw new HttpError(
      409,
      'El correo ya está registrado',
      'EMAIL_ALREADY_EXISTS'
    )
  }

  const passwordHash = await bcrypt.hash(payload.password, 10)

  const user = await createUser({
    name: payload.name,
    email: payload.email,
    passwordHash
  })

  const token = signToken(user)

  return {
    token,
    user: sanitizeUser(user)
  }
}

export async function loginUser(payload) {
  const user = await findUserByEmail(payload.email)

  if (!user) {
    throw new HttpError(
      401,
      'Credenciales inválidas',
      'INVALID_CREDENTIALS'
    )
  }

  if (!user.active) {
    throw new HttpError(
      403,
      'Usuario inactivo',
      'USER_INACTIVE'
    )
  }

  const validPassword = await bcrypt.compare(payload.password, user.passwordHash)

  if (!validPassword) {
    throw new HttpError(
      401,
      'Credenciales inválidas',
      'INVALID_CREDENTIALS'
    )
  }

  const token = signToken(user)

  return {
    token,
    user: sanitizeUser(user)
  }
}

export async function getProfile(userId) {
  const user = await findUserById(userId)

  if (!user) {
    throw new HttpError(
      404,
      'Usuario no encontrado',
      'USER_NOT_FOUND'
    )
  }

  return sanitizeUser(user)
}