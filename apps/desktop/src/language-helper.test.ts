/*
SPDX-License-Identifier: AGPL-3.0-only
*/

import { afterEach, describe, expect, it, vi } from "vitest";

import { _t, AppLocalization } from "./language-helper.js";
import type Store from "./store.js";

function setup(): AppLocalization {
    const store = { has: () => false, set: vi.fn() } as unknown as Store;
    return new AppLocalization({ components: [], store });
}

describe("desktop translations", () => {
    afterEach(() => vi.restoreAllMocks());

    it("renders the installed English messages and does not treat values as replacement syntax", () => {
        setup();
        const variables = Object.freeze({ brand: "Example $&" });
        expect(_t("action|close_brand", variables)).toBe("Close Example $&");
        expect(_t("icon_overlay|description_notifications", { count: 1 })).toBe("You have 1 unread notification.");
        expect(_t("icon_overlay|description_notifications", { count: 2 })).toBe("You have 2 unread notifications.");
    });

    it("uses the first available locale and falls back to English for missing keys", () => {
        const app = setup();
        vi.spyOn(app, "fetchTranslationJson")
            .mockReturnValueOnce({})
            .mockReturnValueOnce({
                action: { close: "Zamknij" },
                icon_overlay: { description_notifications: { one: "one", few: "few", many: "many" } },
            });
        app.setAppLocale(["unavailable", "pl"]);
        expect(_t("action|close")).toBe("Zamknij");
        expect(_t("action|close_brand", { brand: "CallChat" })).toBe("Close CallChat");
        expect(_t("icon_overlay|description_notifications", { count: 2 })).toBe("few");
        expect(_t("icon_overlay|description_notifications", { count: 5 })).toBe("many");
    });
});
