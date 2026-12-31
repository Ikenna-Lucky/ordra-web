const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

function load(file) {
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(output, { exports });
  return exports;
}

const { taxCodesFor, taxMinor, taxOptionLabel } = load("lib/tax.ts");

test("tax is rounded to the nearest cent, like the backend", () => {
  assert.equal(taxMinor(10000, "8.875"), 888);
  assert.equal(taxMinor(10000, "8.874999"), 887);
  assert.equal(taxMinor(50, 7), 4);
  assert.equal(taxMinor(2147483647, 100), 2147483647);
  assert.equal(taxMinor(Number.NaN, 7), 0);
  assert.equal(taxMinor(-100, 7), 0);
});

test("the form only offers tax codes that can be used", () => {
  const code = (id, extra) => ({
    code: id,
    effectiveFrom: "2026-01-01T00:00:00.000Z",
    id,
    isActive: true,
    ratePercent: "8.875",
    taxType: "SALES_TAX",
    ...extra,
  });
  const codes = [
    code("ok"),
    code("exempt", { ratePercent: null, taxType: "EXEMPT" }),
    code("off", { isActive: false }),
    code("later", { effectiveFrom: "2027-01-01T00:00:00.000Z" }),
    code("ended", { effectiveTo: "2026-05-31T00:00:00.000Z" }),
    code("no-rate", { ratePercent: null }),
    code("withheld", { taxType: "WITHHOLDING" }),
  ];
  const ids = (selected) =>
    taxCodesFor(codes, "2026-06-01", selected)
      .map(({ id }) => id)
      .join();
  assert.equal(ids([]), "ok,exempt");
  assert.equal(ids(["off"]), "ok,exempt,off");
  assert.equal(taxOptionLabel(codes[0]), "ok (8.875%)");
  assert.equal(taxOptionLabel(codes[1]), "exempt (exempt)");
});
