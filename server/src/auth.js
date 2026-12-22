import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { SignJWT, jwtVerify } from 'jose';
import { getDb } from './db.js';

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;
const MIN_PASSWORD_LENGTH = 8;
const TOKEN_TTL = '7d';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
}
const jwtSecret = new TextEncoder().encode(process.env.JWT_SECRET);

function collection() {
  return getDb().collection('users');
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${key.toString('hex')}`;
}

async function matchesHash(password, stored) {
  const [salt, key] = stored.split(':');
  const actual = await scryptAsync(password, salt, KEY_LENGTH);
  return timingSafeEqual(Buffer.from(key, 'hex'), actual);
}

// Replaces a plain-text password left over from older versions with a hash.
export async function upgradeLegacyPassword(user) {
  await collection().updateOne(
    { _id: user._id, password: user.password },
    { $set: { passwordHash: await hashPassword(user.password) }, $unset: { password: '' } }
  );
}

async function checkPassword(user, password) {
  if (user.passwordHash) return matchesHash(password, user.passwordHash);
  if (typeof user.password !== 'string' || user.password !== password) return false;
  await upgradeLegacyPassword(user);
  return true;
}

function requireCredentials(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new Error('Email and password are required');
  }
}

async function toSession(id, email) {
  const userId = String(id);
  const token = await new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setExpirationTime(TOKEN_TTL)
    .sign(jwtSecret);
  return { id: userId, email, token };
}

export async function login(email, password) {
  requireCredentials(email, password);
  const user = await collection().findOne({ email });
  if (!user || !(await checkPassword(user, password))) {
    throw new Error('Invalid email or password');
  }
  return toSession(user._id, user.email);
}

export async function signup(email, password) {
  requireCredentials(email, password);
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  if (await collection().findOne({ email })) {
    throw new Error('Email is already registered');
  }
  const passwordHash = await hashPassword(password);
  const result = await collection().insertOne({ email, passwordHash, createdAt: new Date() });
  return toSession(result.insertedId, email);
}

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  try {
    if (scheme !== 'Bearer') throw new Error('Missing token');
    const { payload } = await jwtVerify(token, jwtSecret, { algorithms: ['HS256'] });
    req.userId = payload.sub;
  } catch {
    return res.status(401).json({ error: 'Please sign in again' });
  }
  next();
}
