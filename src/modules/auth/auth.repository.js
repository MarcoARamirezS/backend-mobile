import { db } from '../../config/firebase.js'

const collection = db.collection('users')

export async function findUserByEmail(email) {
  const snapshot = await collection
    .where('email', '==', email)
    .limit(1)
    .get()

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