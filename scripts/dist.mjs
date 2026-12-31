// Collects just the files a web host needs into dist/.
import { cpSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
for (const path of ["index.html", "css", "js", "assets"]) cpSync(path, `dist/${path}`, { recursive: true });
