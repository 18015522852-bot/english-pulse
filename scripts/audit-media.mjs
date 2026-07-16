import { readFile } from "node:fs/promises";

const readJson = async (path) =>
  JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));

const catalog = await readJson("src/data/official-catalog.json");
const items = [
  ...catalog.videos.map((item) => ({
    ...item,
    expectedTypes: ["video/", "application/mp4"],
  })),
  ...catalog.podcasts.flatMap((item) =>
    [item.file, item.fallbackFile]
      .filter(Boolean)
      .map((file, index) => ({
        ...item,
        id: index ? `${item.id}-fallback` : item.id,
        file,
        expectedType: "audio/",
      })),
  ),
];

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function probe(item, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(item.file, {
        method: "HEAD",
        signal: AbortSignal.timeout(20_000),
      });
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const expectedTypes = item.expectedTypes || [item.expectedType];
      if (!expectedTypes.some((type) => contentType.startsWith(type))) {
        throw new Error(
          `expected ${expectedTypes.join(" or ")}*, received ${contentType || "none"}`,
        );
      }
      return;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await wait(attempt * 500);
    }
  }
  throw new Error(`${item.id}: ${lastError?.message || "media probe failed"}`);
}

async function mapWithConcurrency(values, worker, limit = 6) {
  const failures = [];
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(limit, values.length) }, async () => {
    while (nextIndex < values.length) {
      const index = nextIndex;
      nextIndex += 1;
      try {
        await worker(values[index]);
      } catch (error) {
        failures.push(error.message);
      }
    }
  });
  await Promise.all(workers);
  return failures;
}

const failures = await mapWithConcurrency(items, probe);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(
  `Media audit passed: ${catalog.videos.length} official videos and ${catalog.podcasts.length} official podcasts are reachable with the expected media type.`,
);
