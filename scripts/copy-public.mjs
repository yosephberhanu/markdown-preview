import { copyFileSync, cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src", "public");
const dest = join(root, "dist", "public");

mkdirSync(join(root, "dist"), { recursive: true });
cpSync(src, dest, { recursive: true });

const vendor = join(dest, "assets", "vendor");
mkdirSync(vendor, { recursive: true });
copyFileSync(
  join(root, "node_modules", "codemirror", "lib", "codemirror.css"),
  join(vendor, "codemirror.css"),
);
copyFileSync(
  join(root, "node_modules", "codemirror", "theme", "eclipse.css"),
  join(vendor, "codemirror-eclipse.css"),
);

const appIcon = join(root, "build", "icon.png");
if (existsSync(appIcon)) {
  copyFileSync(appIcon, join(root, "dist", "icon.png"));
}
