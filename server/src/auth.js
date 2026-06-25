import { getDb } from './db.js';

function collection() {
  return getDb().collection('users');
}

export async function login(email, password) {
  if (!email || !password) throw new Error('Email and password are required');
  const user = await collection().findOne({ email });
  if (!user || user.password !== password) {
    throw new Error('Invalid email or password');
  }
  return { id: String(user._id), email: user.email };
}

export async function signup(email, password) {
  if (!email || !password) throw new Error('Email and password are required');
  const existing = await collection().findOne({ email });
  if (existing) {
    throw new Error('Email is already registered');
  }
  const result = await collection().insertOne({ email, password, createdAt: new Date() });
  return { id: String(result.insertedId), email };
}
