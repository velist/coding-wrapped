import os from "node:os";
import path from "node:path";
import { listDir } from "./fs.js";

export function appDataRoot(home: string, platform: NodeJS.Platform, env: NodeJS.ProcessEnv): string {
  if (platform === "darwin") return path.join(home, "Library", "Application Support");
  if (platform === "win32") return env.APPDATA || path.join(home, "AppData", "Roaming");
  return env.XDG_CONFIG_HOME || path.join(home, ".config");
}

export function vscodeUserRoots(
  home: string,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): string[] {
  const base = appDataRoot(home, platform, env);
  const roots = ["Code", "Code - Insiders", "VSCodium", "Cursor"].map((app) => path.join(base, app, "User"));
  roots.push(path.join(home, ".vscode-server", "data", "User"));
  return roots.flatMap((root) => {
    const profiles = path.join(root, "profiles");
    return [root, ...listDir(profiles).map((id) => path.join(profiles, id))];
  });
}

export function cursorStateDb(
  home: string,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): string {
  return path.join(appDataRoot(home, platform, env), "Cursor", "User", "globalStorage", "state.vscdb");
}

export function defaultHome(): string {
  return os.homedir();
}
