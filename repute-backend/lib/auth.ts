import jwt from 'jsonwebtoken';
import { getDb } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'repute-demo-jwt-secret-2026';
const JWT_EXPIRY = '7d'; // demo convenience

export interface JwtPayload {
  userId: string;
  type: 'worker' | 'institution';
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export function extractToken(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7);
}

export async function authenticateWorker(request: Request): Promise<{ userId: string } | null> {
  const token = extractToken(request.headers.get('Authorization'));
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload || payload.type !== 'worker') return null;

  const db = await getDb();
  const result = db.exec(`SELECT id FROM users WHERE id = '${payload.userId}'`);
  if (result.length === 0 || result[0].values.length === 0) return null;

  return { userId: payload.userId };
}

export async function authenticateInstitution(request: Request): Promise<{ institutionId: string } | null> {
  const token = extractToken(request.headers.get('Authorization'));
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload || payload.type !== 'institution') return null;

  const db = await getDb();
  const result = db.exec(`SELECT id FROM institutions WHERE id = '${payload.userId}'`);
  if (result.length === 0 || result[0].values.length === 0) return null;

  return { institutionId: payload.userId };
}

// Generate a 6-digit OTP
export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
