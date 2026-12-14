import test from "node:test";
import assert from "node:assert/strict";
import { isCloudflarePagesHost } from "./cloudflarePagesHost";

test("recognizes the production Pages root hostname", () => {
  assert.equal(isCloudflarePagesHost("digiplusgrandindonesia.pages.dev"), true);
});

test("recognizes stable aliases and deployment preview subdomains", () => {
  assert.equal(isCloudflarePagesHost("codex-qf01-operational-fixes.digiplusgrandindonesia.pages.dev"), true);
  assert.equal(isCloudflarePagesHost("abc123.digiplusgrandindonesia.pages.dev"), true);
});

test("rejects unrelated hosts and lookalike suffixes", () => {
  assert.equal(isCloudflarePagesHost("example.com"), false);
  assert.equal(isCloudflarePagesHost("notdigiplusgrandindonesia.pages.dev"), false);
});
