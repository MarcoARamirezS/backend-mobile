import { loginSchema, registerSchema } from './auth.schema.js'
import {
  getProfile,
  loginUser,
  registerUser
} from './auth.service.js'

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

    return res.json({
      user
    })
  } catch (error) {
    next(error)
  }
}