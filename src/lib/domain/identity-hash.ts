import "server-only";
import { createHmac } from "node:crypto";

/**
 * Keyed hash of a normalised identifier. The pepper lives only in server env
 * (IDENTIFIER_PEPPER), so hashes cannot be reversed by guessing emails.
 */
export function hashIdentifier(normalised: string): string {
  const pepper = process.env.IDENTIFIER_PEPPER;
  if (!pepper || pepper.length < 32) {
    throw new Error("IDENTIFIER_PEPPER must be set to at least 32 characters");
  }
  return createHmac("sha256", pepper).update(normalised).digest("hex");
}
