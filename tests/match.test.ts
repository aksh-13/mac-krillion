import assert from "node:assert/strict";
import { test } from "node:test";
import { findMatch, matchAnswer, normalize } from "../src/lib/match";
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
test("sound-alikes, word order and American spelling match", () => {
  const l = [a("Gordon Guyatt", "Guyatt"), a("Student Centre"), a("Philosophy"), a("Farmers' Market")];
  assert.equal(matchAnswer("guyat", l)?.name, "Gordon Guyatt");
  assert.equal(matchAnswer("filosophy", l)?.name, "Philosophy");
  assert.equal(matchAnswer("centre student", l)?.name, "Student Centre");
  assert.equal(matchAnswer("student center", l)?.name, "Student Centre");
});
test("a near miss asks instead of scoring", () => {
  const l = [a("Mills Library", "Mills"), a("Technetium"), a("Brockhouse")];
  assert.deepEqual(findMatch("mill", l), { kind: "close", answer: l[0] });
  assert.deepEqual(findMatch("tecnitiumm", l), { kind: "close", answer: l[1] });
});
test("a vague guess never reveals an answer", () => {
  const l = [a("Technetium"), a("Brockhouse"), a("Sugar Shack Falls"), a("MATH 1A03")];
  for (const s of ["t", "tech", "techn", "brock", "house", "sugar", "sugar falls", "aaaaaaaaaa", "math 1b03", "math 1", "math"]) assert.equal(findMatch(s, l).kind, "miss", s);
});
test("decoys are left alone", () => {
  const l = [a("Thorium")];
  assert.equal(findMatch("thulium", l).kind, "close");
  assert.equal(findMatch("Thulium", l, { decoys: ["Thulium"] }).kind, "miss");
});
test("a swapped letter in a short name is never scored outright", () => {
  assert.equal(findMatch("Wilson", [a("Herbert Wilton", "Wilton")]).kind, "close");
  assert.equal(findMatch("BASc", [a("BHSc")]).kind, "miss");
});
test("a slip in an optional ending still counts", () => {
  const l = [a("Tiffany Falls"), a("Sherman Falls")];
  assert.equal(matchAnswer("tifanee fal", l, ["falls", "fall"])?.name, "Tiffany Falls");
  assert.equal(findMatch("fals", l, { optionalWords: ["falls", "fall"] }).kind, "miss");
});
test("symbols that change the meaning are kept", () => {
  assert.deepEqual(["C", "C++", "c#", "C Sharp", "Google+"].map(normalize), ["c", "c plus plus", "c sharp", "c sharp", "google plus"]);
});
