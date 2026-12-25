// Audio files are stored base64-encoded in audio-src/ so they can be
// pushed through text-only tooling; decode them into public/audio/ at build.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const src = join(process.cwd(), "audio-src");
const dst = join(process.cwd(), "public", "audio");
mkdirSync(dst, { recursive: true });
let count = 0;
for (const file of readdirSync(src)) {
  if (!file.endsWith(".mp3.b64")) continue;
  const data = Buffer.from(readFileSync(join(src, file), "utf8"), "base64");
  writeFileSync(join(dst, file.replace(/\.b64$/, "")), data);
  count++;
}
console.log(`Decoded ${count} audio files to public/audio/`);
