import { existsSync } from "node:fs";
import path from "node:path";

/**
 * True when a file under /public exists. Server-only: call it from Server Components.
 * Lets a case study whose media arrives later render its existing placeholders
 * instead of requesting files that are not there yet.
 */
export function publicFileExists(src: string) {
  if (!src.startsWith("/")) return false;
  return existsSync(path.join(process.cwd(), "public", src));
}
