import admin from 'firebase-admin'
import { env } from './env.js'

if (!env.firebase.projectId) {
  throw new Error('FIREBASE_PROJECT_ID is required')
}

if (!env.firebase.clientEmail) {
  throw new Error('FIREBASE_CLIENT_EMAIL is required')
}

if (!env.firebase.privateKey) {
  throw new Error('FIREBASE_PRIVATE_KEY is required')
}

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