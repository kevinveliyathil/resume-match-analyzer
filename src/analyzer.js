import {
  ACTION_VERBS,
  KNOWN_SKILLS,
  SKILL_ALIASES,
  STANDARD_SECTIONS,
  STOPWORDS
} from "./skillsCatalog.js";

/**
 * Escapes special regex characters in a literal phrase.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Normalizes text while preserving technology tokens like c++, c#, .net, node.js, ci/cd.
 */
export function normalizeText(text) {
  if (!text || typeof text !== "string") return "";
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Tokenizes normalized text into meaningful unigrams for similarity scoring.
 */
export function tokenize(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const rawTokens = normalized.match(/[a-z0-9][a-z0-9.+#/-]*[a-z0-9+#]|[a-z0-9]/g) || [];
  return rawTokens
    .map((tok) => tok.replace(/^[./-]+|[./-]+$/g, ""))
    .filter((tok) => tok.length > 1 || tok === "r" || tok === "c")
    .map((tok) => SKILL_ALIASES[tok] || tok)
    .filter((tok) => !STOPWORDS.has(tok) && !/^\d+$/.test(tok));
}

/**
 * Checks whether a canonical skill or any of its aliases appear in text.
 */
function buildPhraseMatchers() {
  const canonicalSet = new Set(KNOWN_SKILLS);
  const reverseAliases = new Map();

  for (const canonical of canonicalSet) {
    reverseAliases.set(canonical, new Set([canonical]));
  }
  for (const [alias, canonical] of Object.entries(SKILL_ALIASES)) {
    if (!reverseAliases.has(canonical)) {
      reverseAliases.set(canonical, new Set([canonical]));
    }
    reverseAliases.get(canonical).add(alias);
  }

  const matchers = [];
  for (const [canonical, variants] of reverseAliases.entries()) {
    const sortedVariants = Array.from(variants).sort((a, b) => b.length - a.length);
    const pattern = sortedVariants
      .map((v) => `(?<![a-z0-9+#])${escapeRegex(v)}(?![a-z0-9+#]|\\.[a-z0-9])`)
      .join("|");
    matchers.push({
      canonical,
      regex: new RegExp(pattern, "gi")
    });
  }
  return matchers;
}

const PHRASE_MATCHERS = buildPhraseMatchers();

/**
 * Extracts recognized skills and their occurrence counts from text.
 */
export function extractSkills(text) {
  const normalized = normalizeText(text);
  const counts = new Map();
  if (!normalized) return counts;

  for (const { canonical, regex } of PHRASE_MATCHERS) {
    const matches = normalized.match(regex);
    if (matches && matches.length > 0) {
      counts.set(canonical, (counts.get(canonical) || 0) + matches.length);
    }
  }
  return counts;
}

/**
 * Extracts high-signal domain terms (beyond the curated skill list) from a JD.
 */
function extractDomainKeywords(jobText, knownSkillMap, limit = 12) {
  const tokens = tokenize(jobText);
  const freq = new Map();
  for (const tok of tokens) {
    if (tok.length < 3 || knownSkillMap.has(tok)) continue;
    freq.set(tok, (freq.get(tok) || 0) + 1);
  }

  return Array.from(freq.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term, count]) => ({ term, count }));
}

/**
 * Builds a regex matching a canonical skill and all of its recognized aliases.
 */
function buildSkillRegex(skill, flags = "i") {
  const variants = [skill];
  for (const [alias, canonical] of Object.entries(SKILL_ALIASES)) {
    if (canonical === skill) variants.push(alias);
  }
  variants.sort((a, b) => b.length - a.length);
  return new RegExp(
    variants.map((v) => `(?<![a-z0-9+#])${escapeRegex(v)}(?![a-z0-9+#]|\\.[a-z0-9])`).join("|"),
    flags
  );
}

/**
 * Splits a sentence/line into safe text and match segments for highlighting.
 */
export function highlightSkillSegments(line, skill) {
  if (!line) return [];
  const regex = buildSkillRegex(skill, "gi");
  const segments = [];
  let lastIndex = 0;

  for (const match of line.matchAll(regex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ text: line.slice(lastIndex, start), isMatch: false });
    }
    segments.push({ text: match[0], isMatch: true });
    lastIndex = start + match[0].length;
  }

  if (lastIndex < line.length) {
    segments.push({ text: line.slice(lastIndex), isMatch: false });
  }
  return segments;
}

/**
 * Extracts job description lines/bullets showing where each skill is requested.
 */
export function extractSkillContexts(jobText, skills, maxSnippetsPerSkill = 2) {
  const cleanLines = (jobText || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•▪◦]|\d+\.)\s+/, "").trim())
    .filter((line) => line.length >= 6);

  return skills.map((skillObj) => {
    const regex = buildSkillRegex(skillObj.name, "i");
    const snippets = [];
    for (const line of cleanLines) {
      if (regex.test(line)) {
        snippets.push({
          text: line,
          segments: highlightSkillSegments(line, skillObj.name)
        });
        if (snippets.length >= maxSnippetsPerSkill) break;
      }
    }
    return {
      name: skillObj.name,
      priority: skillObj.priority,
      snippets
    };
  });
}

/**
 * Determines whether a skill appears in a "required" vs "preferred" JD line.
 */
function classifySkillPriority(jobText, skill) {
  const lines = jobText.split(/\r?\n/);
  const skillRegex = buildSkillRegex(skill, "i");

  let inRequiredSection = false;
  let inPreferredSection = false;

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (/\b(required|must have|minimum qualifications|core requirements|what you bring)\b/.test(lower)) {
      inRequiredSection = true;
      inPreferredSection = false;
    } else if (/\b(preferred|nice to have|bonus|plus)\b/.test(lower)) {
      inPreferredSection = true;
      inRequiredSection = false;
    }

    if (skillRegex.test(lower)) {
      if (/\b(required|must|essential|proficient|strong)\b/.test(lower) || inRequiredSection) {
        return "required";
      }
      if (/\b(nice to have|bonus|preferred|plus|optional)\b/.test(lower) || inPreferredSection) {
        return "preferred";
      }
    }
  }
  return "core";
}

/**
 * Computes cosine similarity between two token lists using TF weights.
 */
export function computeCosineSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const freqA = new Map();
  const freqB = new Map();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) || 0) + 1);

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [term, countA] of freqA.entries()) {
    magA += countA * countA;
    const countB = freqB.get(term) || 0;
    dot += countA * countB;
  }
  for (const countB of freqB.values()) {
    magB += countB * countB;
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Evaluates quantified achievements, action verbs, and ATS structural health.
 */
export function evaluateResumeQuality(resumeText) {
  const words = resumeText.trim() ? resumeText.trim().split(/\s+/) : [];
  const wordCount = words.length;

  const metricMatches = resumeText.match(
    /(?:\b\d+(?:\.\d+)?%|\$\s?\d+(?:[.,]\d+)?[kKmMbB]?|\b\d+(?:\.\d+)?[kKmMbB]\+?|\b\d+(?:\.\d+)?x\b|\b\d{1,3}(?:,\d{3})+\+?|\b\d+\+?\s*(?:years?|yrs?|users?|clients?|customers?|projects?|engineers?|teams?|events?|requests?|records?))/gi
  ) || [];

  const lowerTokens = normalizeText(resumeText).match(/\b[a-z]+\b/g) || [];
  const matchedActionVerbs = new Set();
  for (const tok of lowerTokens) {
    if (ACTION_VERBS.has(tok)) matchedActionVerbs.add(tok);
  }

  const bulletLines = resumeText
    .split(/\r?\n/)
    .filter((line) => /^\s*(?:[-*•▪◦]|\d+\.)\s+\S/.test(line));

  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(resumeText);
  const hasLink = /(?:https?:\/\/|github\.com|linkedin\.com)/i.test(resumeText);
  const sectionsPresent = STANDARD_SECTIONS.map((sec) => ({
    key: sec.key,
    label: sec.label,
    present: sec.patterns.some((pat) => pat.test(resumeText))
  }));
  const presentSectionCount = sectionsPresent.filter((s) => s.present).length;

  // Impact & metrics score (0-100)
  const metricScore = Math.min(metricMatches.length * 14, 60);
  const verbScore = Math.min(matchedActionVerbs.size * 6, 40);
  const impactScore = Math.min(100, metricScore + verbScore);

  // ATS structure score (0-100)
  let structureScore = 0;
  if (hasEmail) structureScore += 15;
  if (hasLink) structureScore += 10;
  structureScore += Math.min(45, presentSectionCount * 11);
  if (bulletLines.length >= 4) structureScore += 15;
  else if (bulletLines.length >= 1) structureScore += 7;
  if (wordCount >= 180 && wordCount <= 1100) structureScore += 15;
  else if (wordCount >= 90) structureScore += 8;

  return {
    wordCount,
    metricCount: metricMatches.length,
    sampleMetrics: metricMatches.slice(0, 6),
    actionVerbCount: matchedActionVerbs.size,
    actionVerbs: Array.from(matchedActionVerbs).slice(0, 10),
    bulletCount: bulletLines.length,
    hasEmail,
    hasLink,
    sectionsPresent,
    impactScore: Math.round(impactScore),
    structureScore: Math.min(100, Math.round(structureScore))
  };
}

/**
 * Generates specific, prioritized recommendations based on analysis gaps.
 */
function buildRecommendations({
  missingSkills,
  missingDomainTerms,
  quality,
  relevanceScore,
  overallScore
}) {
  const recs = [];

  const requiredMissing = missingSkills.filter((s) => s.priority === "required");
  const otherMissing = missingSkills.filter((s) => s.priority !== "required");

  if (requiredMissing.length > 0) {
    recs.push({
      severity: "high",
      title: "Address high-priority required skills",
      detail: `The job description highlights ${requiredMissing
        .slice(0, 5)
        .map((s) => s.name)
        .join(", ")}. Add authentic experience or projects demonstrating these skills in your Skills and Experience sections.`
    });
  }

  if (otherMissing.length > 0) {
    recs.push({
      severity: "medium",
      title: "Close secondary keyword gaps",
      detail: `Consider incorporating relevant terms like ${otherMissing
        .slice(0, 5)
        .map((s) => s.name)
        .join(", ")} where they accurately reflect your background.`
    });
  }

  if (missingDomainTerms.length > 0) {
    recs.push({
      severity: "medium",
      title: "Mirror job-specific domain language",
      detail: `The posting repeatedly mentions ${missingDomainTerms
        .slice(0, 4)
        .map((d) => `"${d.term}"`)
        .join(", ")}. Aligning your bullet phrasing helps pass ATS screening.`
    });
  }

  if (quality.metricCount < 3) {
    recs.push({
      severity: "high",
      title: "Quantify your impact with numbers",
      detail: `Only ${quality.metricCount} quantified metric(s) detected. Add measurable outcomes (e.g., "Reduced API latency by 38%", "Managed \$1.2M budget", or "Served 25k+ monthly users").`
    });
  }

  if (quality.actionVerbCount < 5) {
    recs.push({
      severity: "medium",
      title: "Start bullets with stronger action verbs",
      detail: "Use past-tense leadership/execution verbs such as Architected, Automated, Delivered, Optimized, or Scaled to begin each bullet point."
    });
  }

  const missingSections = quality.sectionsPresent.filter((s) => !s.present && s.key !== "projects");
  if (missingSections.length > 0) {
    recs.push({
      severity: "low",
      title: "Include standard ATS section headings",
      detail: `Add clear headings for: ${missingSections.map((s) => s.label).join(", ")}. Standard headings improve automated resume parsing.`
    });
  }

  if (!quality.hasEmail || !quality.hasLink) {
    recs.push({
      severity: "low",
      title: "Verify contact & portfolio links",
      detail: "Make sure your email address and a GitHub/LinkedIn/portfolio URL are clearly visible at the top of your resume."
    });
  }

  if (quality.wordCount < 150) {
    recs.push({
      severity: "medium",
      title: "Expand sparse resume content",
      detail: `Your resume is currently ${quality.wordCount} words. Most strong 1-page resumes fall between 300 and 750 words with 3-5 bullets per role.`
    });
  } else if (relevanceScore < 40 && overallScore < 70) {
    recs.push({
      severity: "medium",
      title: "Tailor your summary to the target role",
      detail: "Rewrite your top 2-3 sentence summary using the exact role title and core problem space described in the job posting."
    });
  }

  if (recs.length === 0) {
    recs.push({
      severity: "good",
      title: "Strong overall alignment",
      detail: "Your resume covers the core skills, measurable outcomes, and structure expected for this role. Do a final proofread for role-specific nuances."
    });
  }

  return recs;
}

/**
 * Returns a human-readable rating label and tone for a 0-100 score.
 */
export function getScoreTier(score) {
  if (score >= 80) return { label: "Excellent Match", tone: "excellent" };
  if (score >= 65) return { label: "Strong Match", tone: "strong" };
  if (score >= 45) return { label: "Moderate Match", tone: "moderate" };
  return { label: "Needs Tailoring", tone: "low" };
}

/**
 * Main entry point: compares a resume against a job description and returns
 * structured match scores, keyword breakdowns, quality metrics, and tips.
 */
export function analyzeResumeMatch(resumeText, jobText) {
  const cleanResume = (resumeText || "").trim();
  const cleanJob = (jobText || "").trim();

  if (!cleanResume || !cleanJob) {
    throw new Error("Both resume text and job description text are required.");
  }

  const resumeSkills = extractSkills(cleanResume);
  const jobSkills = extractSkills(cleanJob);

  const matchedSkills = [];
  const missingSkills = [];

  let weightedMatched = 0;
  let weightedTotal = 0;

  for (const [skill, jobCount] of jobSkills.entries()) {
    const priority = classifySkillPriority(cleanJob, skill);
    const weight = priority === "required" ? 1.6 : priority === "preferred" ? 0.7 : 1.0;
    weightedTotal += weight;

    const resumeCount = resumeSkills.get(skill) || 0;
    if (resumeCount > 0) {
      weightedMatched += weight;
      matchedSkills.push({ name: skill, priority, jobCount, resumeCount });
    } else {
      missingSkills.push({ name: skill, priority, jobCount, resumeCount: 0 });
    }
  }

  const priorityRank = { required: 0, core: 1, preferred: 2 };
  matchedSkills.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || b.jobCount - a.jobCount);
  missingSkills.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || b.jobCount - a.jobCount);

  // Bonus skills present on resume even if not explicitly listed in JD
  const bonusSkills = [];
  for (const [skill, resumeCount] of resumeSkills.entries()) {
    if (!jobSkills.has(skill)) {
      bonusSkills.push({ name: skill, resumeCount });
    }
  }

  // Domain keywords from JD beyond curated catalog
  const domainKeywords = extractDomainKeywords(cleanJob, jobSkills);
  const resumeTokens = tokenize(cleanResume);
  const resumeTokenSet = new Set(resumeTokens);
  const matchedDomainTerms = domainKeywords.filter((d) => resumeTokenSet.has(d.term));
  const missingDomainTerms = domainKeywords.filter((d) => !resumeTokenSet.has(d.term));

  // Category scores
  const jobTokens = tokenize(cleanJob);
  const cosine = computeCosineSimilarity(resumeTokens, jobTokens);
  // Raw cosine on natural prose typically peaks around 0.55-0.75 for strong matches
  const relevanceScore = Math.min(100, Math.round(Math.min(1, cosine / 0.58) * 100));

  let skillScore;
  if (weightedTotal > 0) {
    skillScore = Math.round((weightedMatched / weightedTotal) * 100);
  } else {
    // Fallback when a non-tech JD contains no cataloged skills
    const domainOverlap = domainKeywords.length
      ? matchedDomainTerms.length / domainKeywords.length
      : cosine;
    skillScore = Math.min(100, Math.round(domainOverlap * 100));
  }

  const quality = evaluateResumeQuality(cleanResume);

  const overallScore = Math.round(
    skillScore * 0.45 +
    relevanceScore * 0.25 +
    quality.impactScore * 0.15 +
    quality.structureScore * 0.15
  );

  const tier = getScoreTier(overallScore);
  const recommendations = buildRecommendations({
    missingSkills,
    missingDomainTerms,
    quality,
    relevanceScore,
    overallScore
  });

  return {
    overallScore,
    tier,
    breakdown: {
      skillScore,
      relevanceScore,
      impactScore: quality.impactScore,
      structureScore: quality.structureScore
    },
    skills: {
      matched: matchedSkills,
      missing: missingSkills,
      bonus: bonusSkills.slice(0, 14),
      totalJobSkills: jobSkills.size
    },
    skillContexts: {
      missing: extractSkillContexts(cleanJob, missingSkills),
      matched: extractSkillContexts(cleanJob, matchedSkills)
    },
    domainTerms: {
      matched: matchedDomainTerms,
      missing: missingDomainTerms
    },
    quality,
    recommendations,
    analyzedAt: new Date().toISOString()
  };
}

/**
 * Formats an analysis result as a clean downloadable Markdown report.
 */
export function toMarkdownReport(result) {
  const lines = [
    "# Resume Match Analysis Report",
    "",
    `- **Overall Match Score:** ${result.overallScore}% (${result.tier.label})`,
    `- **Skills & Keywords:** ${result.breakdown.skillScore}%`,
    `- **Content Relevance:** ${result.breakdown.relevanceScore}%`,
    `- **Impact & Metrics:** ${result.breakdown.impactScore}%`,
    `- **ATS Structure:** ${result.breakdown.structureScore}%`,
    "",
    "## Matched Skills",
    result.skills.matched.length
      ? result.skills.matched.map((s) => `- ${s.name} (${s.priority})`).join("\n")
      : "- None detected",
    "",
    "## Missing Skills to Consider",
    result.skills.missing.length
      ? result.skills.missing.map((s) => `- ${s.name} (${s.priority})`).join("\n")
      : "- None — all detected job skills are covered!",
    "",
    "## Actionable Recommendations",
    ...result.recommendations.map((r) => `- **[${r.severity.toUpperCase()}] ${r.title}:** ${r.detail}`),
    ""
  ];
  return lines.join("\n");
}
