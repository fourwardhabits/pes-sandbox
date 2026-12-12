// Assemble the offline web bundle Capacitor packages (www/ = index.html + dist/app.js). No network at runtime.
import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("www/dist", { recursive: true });
copyFileSync("index.html", "www/index.html");
copyFileSync("dist/app.js", "www/dist/app.js");
console.log("www/ assembled");
