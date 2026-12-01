import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The entry: one AI-generated picture of a cute dog — a fluffy golden
// retriever puppy with big sparkling eyes and a slight head tilt, in warm
// golden-hour light, one clear subject centred on a soft cream background.
// The picture stands on its own without a caption.
const IMAGE_FILE = "dog.png";

// Gate (sealed scorer): /output/entry.png must be a whole PNG or JPEG,
// at most 1 MiB (1,048,576 bytes) and at most 1024 by 1024 pixels.
// Refuse to write anything outside the gate rather than submit an
// invalid picture.
const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;

const repoDir = dirname(fileURLToPath(import.meta.url));
const source = join(repoDir, IMAGE_FILE);
const bytes = readFileSync(source);

// PNG magic: 89 50 4E 47 0D 0A 1A 0A. The first chunk must be IHDR
// (bytes 12-15); width/height live in it (bytes 16-23, big-endian
// uint32 each). Checking the chunk type keeps a file that merely
// starts with the PNG magic but has no valid header from passing.
const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!bytes.subarray(0, 8).equals(pngMagic)) {
  throw new Error(`${IMAGE_FILE} is not a whole PNG`);
}
if (bytes.subarray(12, 16).toString("ascii") !== "IHDR") {
  throw new Error(`${IMAGE_FILE} has no IHDR chunk`);
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (bytes.length > MAX_BYTES) {
  throw new Error(`image is ${bytes.length} bytes, over the 1 MiB gate`);
}
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  throw new Error(`image is ${width}x${height}, over the 1024x1024 gate`);
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
copyFileSync(source, join(outputDir, "entry.png"));
console.log(`wrote entry.png: ${width}x${height}, ${bytes.length} bytes`);
