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
  vm.runInNewContext(output, { exports, URLSearchParams });
  return exports;
}

const { changeAddress, pageOf, readAddress } = load("lib/list-page.ts");
const rows = Array.from({ length: 120 }, (_, index) => index);
const filters = ["all", "low"];
const read = (query) =>
  JSON.parse(JSON.stringify(readAddress(new URLSearchParams(query), filters)));

test("every row is on exactly one page", () => {
  const pages = [1, 2, 3].map((page) => pageOf(rows, page));
  assert.deepEqual(
    pages.map((page) => page.rows.length),
    [50, 50, 20],
  );
  assert.deepEqual([...pages.flatMap((page) => [...page.rows])], rows);
  assert.equal(pages[0].total, 120);
  assert.equal(pages[0].totalPages, 3);
});

test("a page that no longer exists shows the last page", () => {
  assert.equal(pageOf(rows, 9).page, 3);
  assert.equal(pageOf([], 4).page, 1);
  assert.equal(pageOf(rows.slice(0, 50), 1).totalPages, 1);
});

test("bad values in the address fall back to the full list", () => {
  assert.deepEqual(read("search=bag&filter=low&page=2"), {
    filter: "low",
    page: 2,
    search: "bag",
  });
  for (const query of ["", "page=-3&filter=wrong", "page=abc", "page=0"])
    assert.deepEqual(read(query), { filter: "all", page: 1, search: "" });
  assert.equal(read("page=99999999999").page, 100000);
  assert.equal(read(`search=${"a".repeat(300)}`).search.length, 120);
});

test("a new search starts again on page 1 and keeps the filter", () => {
  assert.equal(
    changeAddress("?filter=low&page=3", { search: "bag & box" }),
    "?filter=low&search=bag+%26+box",
  );
  assert.equal(
    changeAddress("?filter=low&page=3", { page: "4" }),
    "?filter=low&page=4",
  );
  assert.equal(changeAddress("?search=bag&page=2", { search: "" }), "");
});
