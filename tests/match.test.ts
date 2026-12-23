import assert from "node:assert/strict";
import { test } from "node:test";
import { matchAnswer, normalize } from "../src/lib/match";
import type { Answer } from "../src/lib/content";

const a = (name: string, ...aliases: string[]): Answer => ({ name, aliases, tier: "upper" });
const list = [a("Mills Memorial Library", "Mills"), a("Tew's Falls"), a("Webster's Falls"), a("51 University", "51"), a("5 Delaware", "5"),
  a("Café One"), a("Bates Residence", "Bates"), a("Hatch"), a("COMPSCI"), a("COMPENG"), a("McKay Hall", "McKay"), a("MacKay Street")];
const hit = (s: string) => matchAnswer(s, list)?.name;

test("normalize strips case, accents, punctuation and a leading article", () => {
  assert.equal(normalize("  The Café-One!! "), "cafe one");
  assert.equal(normalize("Tew’s Falls"), "tews falls");
  assert.equal(normalize("Learning & Discovery"), "learning and discovery");
});
test("exact names and aliases match", () => {
  assert.equal(hit("mills"), "Mills Memorial Library");
  assert.equal(hit("cafe one"), "Café One");
});
test("spacing does not matter", () => assert.equal(hit("comp sci"), "COMPSCI"));
test("small typos match", () => {
  assert.equal(hit("webstres falls"), "Webster's Falls");
  assert.equal(hit("mils memorial libary"), "Mills Memorial Library");
});
test("short words must be exact", () => assert.equal(hit("mill"), undefined));
test("numbers are never fuzzed", () => {
  assert.equal(hit("51"), "51 University");
  assert.equal(hit("52"), undefined);
  assert.equal(hit("52 university"), undefined);
});
test("a typo equally close to two answers is rejected", () => {
  assert.equal(matchAnswer("compabc", list), null);
  assert.equal(matchAnswer("tast falls", [a("Test Falls"), a("Tost Falls")]), null);
});
test("empty and junk input is rejected", () => {
  for (const s of ["", "   ", "!!!", "the", "falls", "x".repeat(500)]) assert.equal(matchAnswer(s, list), null, s.slice(0, 10));
});
test("optional trailing words can be left off or abbreviated", () => {
  const streets = [a("Sterling Street"), a("King Street West"), a("Emerson Street")];
  const opt = ["street", "st", "west", "w"];
  assert.equal(matchAnswer("sterling", streets, opt)?.name, "Sterling Street");
  assert.equal(matchAnswer("King St W", streets, opt)?.name, "King Street West");
  assert.equal(matchAnswer("street", streets, opt), null);
});
test("dropping a word that makes two answers identical matches neither", () => {
  assert.equal(matchAnswer("mill", [a("Mill Falls"), a("Mill Cascade")], ["falls", "cascade"]), null);
});
