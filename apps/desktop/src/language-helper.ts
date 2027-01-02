/*
Copyright 2021-2024 New Vector Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import { type TranslationKey as TKey } from "matrix-web-i18n";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import type EN from "./i18n/strings/en_EN.json";
import { type JsonObject as Messages, loadJsonFile } from "./utils.js";
import type Store from "./store.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const FALLBACK_LOCALE = "en";

type TranslationKey = TKey<typeof EN>;

type SubstitutionValue = number | string;

interface Variables {
    [key: string]: SubstitutionValue | undefined;
    count?: number;
}

let english: Messages = {};
let active: Messages = {};
const englishPlurals = new Intl.PluralRules(FALLBACK_LOCALE);
let plurals = englishPlurals;

function lookup(
    messages: Messages,
    key: string,
    count: number | undefined,
    rules: Intl.PluralRules,
): string | undefined {
    let entry: unknown = messages;
    for (const part of key.split("|")) {
        if (!entry || typeof entry !== "object" || !Object.hasOwn(entry, part)) return undefined;
        entry = (entry as Messages)[part];
    }
    if (entry && typeof entry === "object" && typeof count === "number") {
        const forms = entry as Messages;
        const category = count === 0 && Object.hasOwn(forms, "zero") ? "zero" : rules.select(count);
        entry = forms[category] ?? forms.other;
    }
    return typeof entry === "string" ? entry : undefined;
}

export function _t(text: TranslationKey, variables: Variables = {}): string {
    const template =
        lookup(active, text, variables.count, plurals) ??
        lookup(english, text, variables.count, englishPlurals) ??
        text;
    return template.replace(/%\(([^)]+)\)s/g, (placeholder: string, key: string) =>
        Object.hasOwn(variables, key) ? String(variables[key]) : placeholder,
    );
}

type Component = () => void;

export class AppLocalization {
    private static readonly STORE_KEY = "locale";

    private readonly localizedComponents?: Set<Component>;
    private readonly store: Store;

    public constructor({ components = [], store }: { components: Component[]; store: Store }) {
        english = this.fetchTranslationJson("en_EN");
        active = english;
        plurals = englishPlurals;

        this.store = store;
        if (Array.isArray(components)) {
            this.localizedComponents = new Set(components);
        }

        if (store.has(AppLocalization.STORE_KEY)) {
            const locales = store.get(AppLocalization.STORE_KEY);
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            this.setAppLocale(locales!);
        }

        this.resetLocalizedUI();
    }

    // Format language strings from normalized form to non-normalized form (e.g. en-gb to en_GB)
    private denormalize(locale: string): string {
        if (locale === "en") {
            locale = "en_EN";
        }
        const parts = locale.split("-");
        if (parts.length > 1) {
            parts[1] = parts[1].toUpperCase();
        }
        return parts.join("_");
    }

    public fetchTranslationJson(locale: string): Messages {
        try {
            console.log("Fetching translation json for locale: " + locale);
            return loadJsonFile<Messages>(__dirname, "i18n", "strings", `${this.denormalize(locale)}.json`);
        } catch (e) {
            console.log(`Could not fetch translation json for locale: '${locale}'`, e);
            return {};
        }
    }

    public setAppLocale(locales: string | string[]): void {
        console.log(`Changing application language to ${locales}`);

        if (!Array.isArray(locales)) {
            locales = [locales];
        }

        active = english;
        plurals = englishPlurals;
        for (const language of locales) {
            const translations = this.fetchTranslationJson(language);
            if (!Object.keys(translations).length) continue;
            active = translations;
            try {
                plurals = new Intl.PluralRules(language.replaceAll("_", "-"));
            } catch {
                plurals = englishPlurals;
            }
            break;
        }
        this.store.set(AppLocalization.STORE_KEY, locales);

        this.resetLocalizedUI();
    }

    public resetLocalizedUI(): void {
        console.log("Resetting the UI components after locale change");
        this.localizedComponents?.forEach((componentSetup) => {
            if (typeof componentSetup === "function") {
                componentSetup();
            }
        });
    }
}
