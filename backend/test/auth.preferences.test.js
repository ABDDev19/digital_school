import assert from "node:assert/strict";
import test from "node:test";
import { authPreferencesSchema } from "../src/lib/userPreferences.js";

test("student language preferences accept all supported database languages", () => {
  for (const preferredLanguage of ["EN", "FA", "PS"]) {
    assert.deepEqual(authPreferencesSchema.parse({ preferredLanguage }), { preferredLanguage });
  }
});

test("student language preferences reject unsupported values", () => {
  assert.throws(() => authPreferencesSchema.parse({ preferredLanguage: "ES" }));
  assert.throws(() => authPreferencesSchema.parse({ preferredLanguage: "en" }));
  assert.throws(() => authPreferencesSchema.parse({}));
});
