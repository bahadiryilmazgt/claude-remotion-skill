// Baloo 2 (SIL Open Font License) yerel olarak yüklenir — render ağ erişimine bağlı değil.
import { continueRender, delayRender, staticFile } from "remotion";

const FACES: [string, string][] = [
  ["fonts/baloo2-latin.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"],
  ["fonts/baloo2-latin-ext.woff2", "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF"],
];

let loaded = false;
export function loadFonts() {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("Baloo 2 yükleniyor");
  Promise.all(
    FACES.map(([file, range]) => {
      const face = new FontFace("Baloo 2", `url(${staticFile(file)}) format('woff2')`, { weight: "400 800", unicodeRange: range });
      return face.load().then((f) => (document.fonts as unknown as Set<FontFace>).add(f));
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
}
