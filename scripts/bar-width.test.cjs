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

const { barWidth } = load("lib/bar-width.ts");

test("zero shows an empty bar", () => {
  assert.equal(barWidth(0, 1000), 0);
  assert.equal(barWidth(0, 0), 0);
});

test("a small amount can still be seen", () => {
  assert.equal(barWidth(1, 100000), 6);
});

test("other amounts keep their real share", () => {
  assert.equal(barWidth(500, 1000), 50);
  assert.equal(barWidth(1000, 1000), 100);
});
