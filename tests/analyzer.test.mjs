import test from "node:test";
import assert from "node:assert/strict";

import {
  analyzeResumeMatch,
  computeCosineSimilarity,
  evaluateResumeQuality,
  extractSkills,
  getScoreTier,
  toMarkdownReport
} from "../src/analyzer.js";
import { SAMPLE_PRESETS } from "../src/sampleData.js";

test("extractSkills normalizes common aliases such as js, ts, k8s, and postgres", () => {
  const skills = extractSkills("Built services in TS, JS, Node, Postgres, and deployed to K8s.");
  assert.ok(skills.has("typescript"));
  assert.ok(skills.has("javascript"));
  assert.ok(skills.has("node.js"));
  assert.ok(skills.has("postgresql"));
  assert.ok(skills.has("kubernetes"));
});

test("analyzeResumeMatch throws on empty inputs", () => {
  assert.throws(() => analyzeResumeMatch("", "Looking for React developer"), /required/i);
  assert.throws(() => analyzeResumeMatch("My resume", "   "), /required/i);
});

test("analyzeResumeMatch scores matching frontend preset higher than mismatched pairing", () => {
  const matched = analyzeResumeMatch(SAMPLE_PRESETS.frontend.resume, SAMPLE_PRESETS.frontend.job);
  const mismatched = analyzeResumeMatch(SAMPLE_PRESETS.product.resume, SAMPLE_PRESETS.frontend.job);

  assert.ok(matched.overallScore >= 70, `Expected >= 70, got ${matched.overallScore}`);
  assert.ok(
    matched.overallScore > mismatched.overallScore + 20,
    `Expected matched (${matched.overallScore}) to significantly exceed mismatched (${mismatched.overallScore})`
  );
  assert.ok(matched.skills.matched.some((s) => s.name === "react"));
  assert.ok(matched.skills.matched.some((s) => s.name === "typescript"));
});

test("analyzeResumeMatch detects required missing skills and recommends addressing them", () => {
  const resume = `
Jane Doe
jane@example.com
SUMMARY
Backend developer with experience in Python and SQL.
EXPERIENCE
- Built APIs with Flask.
EDUCATION
B.S. Computer Science
`;
  const job = `
Required Qualifications
- Strong proficiency in Kubernetes, Terraform, and Go
- Experience with Python and SQL
`;

  const result = analyzeResumeMatch(resume, job);
  const missingNames = result.skills.missing.map((s) => s.name);

  assert.ok(missingNames.includes("kubernetes"));
  assert.ok(missingNames.includes("terraform"));
  assert.ok(missingNames.includes("go"));
  assert.ok(result.recommendations.some((r) => r.severity === "high"));
});

test("evaluateResumeQuality counts quantified metrics, action verbs, and standard sections", () => {
  const quality = evaluateResumeQuality(SAMPLE_PRESETS.data.resume);
  assert.ok(quality.metricCount >= 3);
  assert.ok(quality.actionVerbCount >= 3);
  assert.equal(quality.hasEmail, true);
  assert.equal(quality.hasLink, true);
  assert.ok(quality.structureScore >= 75);
});

test("computeCosineSimilarity returns 1 for identical token sets and 0 for disjoint sets", () => {
  assert.ok(Math.abs(computeCosineSimilarity(["react", "node.js"], ["react", "node.js"]) - 1) < 1e-9);
  assert.equal(computeCosineSimilarity(["react"], ["python"]), 0);
});

test("getScoreTier maps ranges cleanly and toMarkdownReport formats summary", () => {
  assert.equal(getScoreTier(85).tone, "excellent");
  assert.equal(getScoreTier(68).tone, "strong");
  assert.equal(getScoreTier(50).tone, "moderate");
  assert.equal(getScoreTier(25).tone, "low");

  const result = analyzeResumeMatch(SAMPLE_PRESETS.frontend.resume, SAMPLE_PRESETS.frontend.job);
  const md = toMarkdownReport(result);
  assert.match(md, /# Resume Match Analysis Report/);
  assert.match(md, /Overall Match Score:/);
});
