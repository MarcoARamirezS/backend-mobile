import { z } from 'zod'

export const registerSchema = z.object({
  name: z
    .string({
      required_error: 'El nombre es obligatorio'
    })
    .trim()
    .min(2, 'El nombre debe tener mínimo 2 caracteres'),

  email: z
    .string({
      required_error: 'El correo es obligatorio'
    })
    .trim()
    .toLowerCase()
    .email('Correo inválido'),

  password: z
    .string({
      required_error: 'La contraseña es obligatoria'
    })
    .min(6, 'La contraseña debe tener mínimo 6 caracteres')
})

export const loginSchema = z.object({
  email: z
    .string({
      required_error: 'El correo es obligatorio'
    })
    .trim()
    .toLowerCase()
    .email('Correo inválido'),

  password: z
    .string({
      required_error: 'La contraseña es obligatoria'
    })
    .min(6, 'La contraseña debe tener mínimo 6 caracteres')
})