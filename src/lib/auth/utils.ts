import * as bcrypt from "bcryptjs";

/**
 * Generates a random 6-character alphanumeric code for authentication.
 * Uses a mix of uppercase letters and numbers, excluding confusing characters (0, O, 1, I, L).
 */
export function generateAuthCode(): string {
  const chars = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // Removed 0, O, 1, I, L
  let code = "";
  for (let i = 0; i < 6; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    code += chars[randomIndex];
  }
  return code;
}

/**
 * Hashes an authentication code using bcrypt.
 * Runs on the server side to securely store the hash.
 */
export async function hashAuthCode(code: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(code, salt);
}

/**
 * Verifies a plain text authentication code against a stored hash.
 */
export async function verifyAuthCode(
  plainCode: string,
  hashedCode: string
): Promise<boolean> {
  return bcrypt.compare(plainCode, hashedCode);
}
