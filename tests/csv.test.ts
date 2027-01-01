import assert from "node:assert/strict";
import test from "node:test";
import { buildCsv } from "../src/lib/csv.js";

test("quotes special cells and doubles embedded quotes", () => {
  const csv = buildCsv(['She said "hi"', "a,b", "first\nsecond"], [
    { header: "Note, text", value: (row) => row, textual: true },
  ]);
  assert.equal(csv, '"Note, text"\r\n"She said ""hi"""\r\n"a,b"\r\n"first\nsecond"');
});

test("protects text and headers without changing negative numbers", () => {
  const csv = buildCsv(["=1+1", "+2", "-3", "@name"], [
    { header: "=Label", value: (row) => row, textual: true },
    { header: "Amount", value: () => -3 },
  ]);
  assert.equal(csv, "'=Label,Amount\r\n'=1+1,-3\r\n'+2,-3\r\n'-3,-3\r\n'@name,-3");
});
