// Hashes every plain-text password left in the users collection. Safe to run more than once.
import 'dotenv/config';
import { connectDb } from '../src/db.js';
import { upgradeLegacyPassword } from '../src/auth.js';

const db = await connectDb();
const users = await db.collection('users').find({ password: { $type: 'string' } }).toArray();
for (const user of users) await upgradeLegacyPassword(user);
console.log(`Hashed ${users.length} password(s).`);
process.exit(0);
