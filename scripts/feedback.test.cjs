const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function load(file) {
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(output, { exports, require: () => ({ ApiError }) });
  return exports;
}

const { failureFeedback } = load("lib/feedback.ts");

test("a refused action is an error, even when its words sound like success", () => {
  for (const message of [
    "Dispatch already has an invoice.",
    "Journal already has a reversal.",
    "Customer payment reference already exists for this tenant.",
  ]) {
    const feedback = failureFeedback(
      new ApiError(409, "CONFLICT", message),
      "Could not save.",
    );
    assert.equal(feedback.tone, "error");
    assert.equal(feedback.message, message);
  }
});

test("a lost connection is not confirmed, because the action may have been saved", () => {
  for (const error of [
    new ApiError(0, "REQUEST_UNCONFIRMED", "The outcome is not confirmed."),
    new ApiError(502, "HTTP_ERROR", "We couldn’t connect."),
    new ApiError(504, "HTTP_ERROR", "Request failed with status 504"),
    new ApiError(409, "OUTCOME_UNCONFIRMED", "The outcome is not confirmed."),
  ]) {
    assert.equal(failureFeedback(error, "Could not save.").tone, "unconfirmed");
  }
});

test("an unknown problem shows the page's own message as an error", () => {
  const feedback = failureFeedback(
    new Error("x is undefined"),
    "Could not save.",
  );
  assert.equal(feedback.tone, "error");
  assert.equal(feedback.message, "Could not save.");
});

test("a server crash shows the page's own message, not the technical one", () => {
  const feedback = failureFeedback(
    new ApiError(500, "INTERNAL_ERROR", "Internal server error."),
    "Branch could not be created.",
  );
  assert.equal(feedback.tone, "error");
  assert.equal(feedback.message, "Branch could not be created.");
});
