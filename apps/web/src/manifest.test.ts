import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

import manifest from "../res/manifest.json";

it.each(["/", "/app/", "/nested/community/"])("keeps the installed client and icons inside %s", (mount) => {
    const base = new URL(mount, "https://example.invalid");
    const location = new URL("manifest.json", base);
    expect(new URL(manifest.start_url, location).href).toBe(base.href);
    expect(new URL(manifest.scope, location).href).toBe(base.href);
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
        const [width, height] = icon.sizes.split("x").map(Number);
        expect(new URL(icon.src, location).href).toBe(new URL("vector-icons/" + width + ".png", base).href);
        const png = readFileSync(new URL("../res/" + icon.src, import.meta.url));
        expect(png.readUInt32BE(16)).toBe(width);
        expect(png.readUInt32BE(20)).toBe(height);
    }
});
