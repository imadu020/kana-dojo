import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";
const t = createRequire(import.meta.url)("../assets/js/tracing.js");

test("alphabets complete", () => {
  assert.equal(t.ARABIC.length, 28);
  assert.equal(t.URDU.length, 40); // 39-letter alphabet + آ/ھ chart tiles, explained on-page
  for (const d of [...t.ARABIC, ...t.URDU]) assert.ok(d[0] && d[1] && d[2] && d[3]);
});
test("letter forms + non-joining letters", () => {
  assert.equal(t.forms("ب").medial, "ـبـ");
  assert.equal(t.forms("ا").joinsForward, false);
  assert.equal(t.forms("ب").joinsForward, true);
});
test("PDF writer produces valid multi-page structure", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = t.buildPdf([{ jpeg, w: 10, h: 10 }, { jpeg, w: 10, h: 10 }], 595, 842);
  const s = new TextDecoder("latin1").decode(pdf);
  assert.ok(s.startsWith("%PDF-1.4") && s.includes("/Count 2") && s.trimEnd().endsWith("%%EOF"));
  for (const m of s.matchAll(/(\d{10}) 00000 n/g))
    assert.match(s.slice(+m[1], +m[1] + 12), /^\d+ 0 obj/);
});
