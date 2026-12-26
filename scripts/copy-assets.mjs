import { chmodSync, cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
for (const bin of ["dist/cli.js", "dist/demo-server.js"]) {
  const file = join(root, bin);
  if (existsSync(file)) chmodSync(file, 0o755);
}
mkdirSync(join(root, "dist", "web"), { recursive: true });
mkdirSync(join(root, "dist", "vendor"), { recursive: true });
cpSync(join(root, "web"), join(root, "dist", "web"), { recursive: true });
cpSync(join(root, "vendor"), join(root, "dist", "vendor"), { recursive: true });
mkdirSync(join(root, "dist", "public"), { recursive: true });
try {
  cpSync(join(root, "public"), join(root, "dist", "public"), { recursive: true });
} catch {
  // public/ is optional until the link-preview card exists
}
