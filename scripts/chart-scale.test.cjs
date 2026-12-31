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

const { axisTop } = load("lib/chart-scale.ts");

test("the axis ends on a round number at or above the largest value", () => {
  assert.equal(axisTop(1000), 1000);
  assert.equal(axisTop(1001), 1200);
  assert.equal(axisTop(4210), 5000);
  assert.equal(axisTop(1180000), 1200000);
  assert.equal(axisTop(99900), 100000);
});

test("no amounts means no axis", () => {
  assert.equal(axisTop(0), 0);
});
