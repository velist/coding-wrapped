import os from "node:os";
import path from "node:path";

export function vscodeUserRoots(
  home: string,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): string[] {
  const roots: string[] = [];
  if (platform === "darwin") {
    roots.push(path.join(home, "Library", "Application Support", "Code", "User"));
    roots.push(path.join(home, "Library", "Application Support", "Code - Insiders", "User"));
    roots.push(path.join(home, "Library", "Application Support", "VSCodium", "User"));
    roots.push(path.join(home, "Library", "Application Support", "Cursor", "User"));
  } else if (platform === "win32") {
    const appdata = env.APPDATA || path.join(home, "AppData", "Roaming");
    roots.push(path.join(appdata, "Code", "User"));
    roots.push(path.join(appdata, "Code - Insiders", "User"));
    roots.push(path.join(appdata, "VSCodium", "User"));
    roots.push(path.join(appdata, "Cursor", "User"));
  } else {
    const config = env.XDG_CONFIG_HOME || path.join(home, ".config");
    roots.push(path.join(config, "Code", "User"));
    roots.push(path.join(config, "Code - Insiders", "User"));
    roots.push(path.join(config, "VSCodium", "User"));
    roots.push(path.join(config, "Cursor", "User"));
  }
  roots.push(path.join(home, ".vscode-server", "data", "User"));
  return roots;
}

export function cursorStateDb(
  home: string,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): string {
  if (platform === "darwin") {
    return path.join(
      home,
      "Library",
      "Application Support",
      "Cursor",
      "User",
      "globalStorage",
      "state.vscdb",
    );
  }
  if (platform === "win32") {
    const appdata = env.APPDATA || path.join(home, "AppData", "Roaming");
    return path.join(appdata, "Cursor", "User", "globalStorage", "state.vscdb");
  }
  const config = env.XDG_CONFIG_HOME || path.join(home, ".config");
  return path.join(config, "Cursor", "User", "globalStorage", "state.vscdb");
}

export function defaultHome(): string {
  return os.homedir();
}
