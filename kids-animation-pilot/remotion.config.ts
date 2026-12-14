import { Config } from "@remotion/cli/config";
import { existsSync, readdirSync } from "node:fs";

// Sandbox / CI ortamlarında Playwright'ın headless shell'i varsa onu kullan;
// yoksa Remotion kendi Chromium'unu indirir.
const pw = "/opt/pw-browsers";
if (existsSync(pw)) {
  for (const d of readdirSync(pw).filter((n) => n.startsWith("chromium_headless_shell-"))) {
    for (const bin of [
      `${pw}/${d}/chrome-headless-shell-linux64/chrome-headless-shell`,
      `${pw}/${d}/chrome-linux/headless_shell`,
    ]) {
      if (existsSync(bin)) Config.setBrowserExecutable(bin);
    }
  }
}
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
