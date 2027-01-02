/*
 * Copyright 2025 Element Creations Ltd.
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 * Please see LICENSE files in the repository root for full details.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { _t, getLocale, lookupString, registerTranslations, setLocale, setMissingEntryGenerator } from "./i18n";

describe("i18n catalog", () => {
    const initialLocale = getLocale();
    afterEach(() => {
        setLocale(initialLocale);
        setMissingEntryGenerator((key) => "missing translation: " + key);
    });

    it("merges language packs and module translations without losing siblings", () => {
        const data = Object.freeze({ tests: Object.freeze({ first: "original", second: "keep" }) });
        registerTranslations("fr", data);
        registerTranslations("fr", { tests: { first: "edited" } });
        setLocale("fr");
        expect(lookupString("tests|first" as TranslationKey)).toBe("edited");
        expect(lookupString("tests|second" as TranslationKey)).toBe("keep");
        expect(data.tests.first).toBe("original");
    });

    it("preserves previous and active locale values", () => {
        setLocale("en");
        expect(setLocale("de")).toBe("en");
        expect(getLocale()).toBe("de");
    });

    it("applies an explicit locale only to the current lookup", () => {
        const key = "tests|log" as TranslationKey;
        registerTranslations("en", { tests: { log: "Error" } });
        registerTranslations("de", { tests: { log: "Fehler" } });
        setLocale("de");
        expect(_t(key, { locale: "en" })).toBe("Error");
        expect(_t(key)).toBe("Fehler");
    });

    it("selects locale plural forms, including an explicit zero", () => {
        const key = "tests|items" as TranslationKey;
        registerTranslations("pl", {
            tests: { items: { zero: "none", one: "one", few: "few", many: "%(count)s items" } },
        });
        setLocale("pl");
        expect(_t(key, { count: 0 })).toBe("none");
        expect(_t(key, { count: 1 })).toBe("one");
        expect(_t(key, { count: 3 })).toBe("few");
        expect(_t(key, { count: 7 })).toBe("7 items");
    });

    it("falls back to English for an unavailable plural form", () => {
        const key = "tests|partial" as TranslationKey;
        registerTranslations("en", { tests: { partial: { other: "English" } } });
        registerTranslations("fr", { tests: { partial: { one: "un" } } });
        setLocale("fr");
        expect(_t(key, { count: 2 })).toBe("English");
    });

    it("uses the configured missing entry callback with the locale and key", () => {
        const missing = vi.fn(() => "unavailable");
        setMissingEntryGenerator(missing);
        setLocale("en");
        expect(lookupString("tests|unknown" as TranslationKey)).toBe("unavailable");
        expect(missing).toHaveBeenCalledWith("en|tests|unknown");
    });
});
