import { analyzeResumeMatch, toMarkdownReport } from "./analyzer.js";
import { extractTextFromFile } from "./fileParser.js";
import { SAMPLE_PRESETS } from "./sampleData.js";

const el = {
  themeToggle: document.getElementById("themeToggle"),
  presetButtons: document.querySelectorAll("[data-preset]"),
  clearBtn: document.getElementById("clearBtn"),
  resumeDropzone: document.getElementById("resumeDropzone"),
  resumeFileInput: document.getElementById("resumeFileInput"),
  uploadStatus: document.getElementById("uploadStatus"),
  resumeInput: document.getElementById("resumeInput"),
  jobInput: document.getElementById("jobInput"),
  resumeWordCount: document.getElementById("resumeWordCount"),
  jobWordCount: document.getElementById("jobWordCount"),
  analyzeBtn: document.getElementById("analyzeBtn"),
  errorBanner: document.getElementById("errorBanner"),
  resultsSection: document.getElementById("resultsSection"),
  scoreRingFill: document.getElementById("scoreRingFill"),
  overallScoreValue: document.getElementById("overallScoreValue"),
  scoreTierBadge: document.getElementById("scoreTierBadge"),
  scoreSummaryText: document.getElementById("scoreSummaryText"),
  breakdownBars: document.getElementById("breakdownBars"),
  matchedSkillsList: document.getElementById("matchedSkillsList"),
  missingSkillsList: document.getElementById("missingSkillsList"),
  bonusSkillsList: document.getElementById("bonusSkillsList"),
  matchedCountBadge: document.getElementById("matchedCountBadge"),
  missingCountBadge: document.getElementById("missingCountBadge"),
  recommendationsList: document.getElementById("recommendationsList"),
  atsChecklist: document.getElementById("atsChecklist"),
  copyMissingBtn: document.getElementById("copyMissingBtn"),
  exportMdBtn: document.getElementById("exportMdBtn"),
  exportJsonBtn: document.getElementById("exportJsonBtn")
};

let lastResult = null;
const RING_CIRCUMFERENCE = 2 * Math.PI * 52;

function countWords(text) {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function updateWordCounters() {
  el.resumeWordCount.textContent = `${countWords(el.resumeInput.value)} words`;
  el.jobWordCount.textContent = `${countWords(el.jobInput.value)} words`;
}

function showError(message) {
  if (!message) {
    el.errorBanner.hidden = true;
    el.errorBanner.textContent = "";
    return;
  }
  el.errorBanner.textContent = message;
  el.errorBanner.hidden = false;
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("rma-theme", theme);
  el.themeToggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
}

function initTheme() {
  const saved = localStorage.getItem("rma-theme");
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  setTheme(saved || (prefersDark ? "dark" : "light"));
}

function renderBreakdown(breakdown) {
  const items = [
    { label: "Skills & Keywords", weight: "45%", value: breakdown.skillScore },
    { label: "Content Relevance", weight: "25%", value: breakdown.relevanceScore },
    { label: "Impact & Metrics", weight: "15%", value: breakdown.impactScore },
    { label: "ATS Structure", weight: "15%", value: breakdown.structureScore }
  ];

  el.breakdownBars.innerHTML = items
    .map(
      (item) => `
      <div class="bar-row">
        <div class="bar-header">
          <span>${item.label} <small class="muted">(${item.weight})</small></span>
          <strong>${item.value}%</strong>
        </div>
        <div class="bar-track" role="progressbar" aria-valuenow="${item.value}" aria-valuemin="0" aria-valuemax="100">
          <div class="bar-fill" style="width: ${item.value}%"></div>
        </div>
      </div>`
    )
    .join("");
}

function renderChipGroup(container, items, variant, emptyText) {
  if (!items.length) {
    container.innerHTML = `<p class="muted empty-note">${emptyText}</p>`;
    return;
  }
  container.innerHTML = items
    .map((item) => {
      const priorityTag =
        item.priority && item.priority !== "core"
          ? `<span class="chip-tag">${item.priority}</span>`
          : "";
      return `<span class="chip chip-${variant}">${escapeHtml(item.name)}${priorityTag}</span>`;
    })
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderRecommendations(recs) {
  el.recommendationsList.innerHTML = recs
    .map(
      (rec) => `
      <li class="rec-item rec-${rec.severity}">
        <div class="rec-badge">${rec.severity.toUpperCase()}</div>
        <div>
          <strong>${escapeHtml(rec.title)}</strong>
          <p>${escapeHtml(rec.detail)}</p>
        </div>
      </li>`
    )
    .join("");
}

function renderAtsChecklist(quality) {
  const checks = [
    { label: "Email address detected", ok: quality.hasEmail },
    { label: "Portfolio / GitHub / LinkedIn link", ok: quality.hasLink },
    { label: `Quantified metrics (${quality.metricCount} found)`, ok: quality.metricCount >= 3 },
    { label: `Action verbs (${quality.actionVerbCount} unique)`, ok: quality.actionVerbCount >= 5 },
    { label: `Bullet points (${quality.bulletCount} lines)`, ok: quality.bulletCount >= 4 },
    { label: `Word count (${quality.wordCount} words)`, ok: quality.wordCount >= 180 && quality.wordCount <= 1100 },
    ...quality.sectionsPresent.map((s) => ({ label: `Section: ${s.label}`, ok: s.present }))
  ];

  el.atsChecklist.innerHTML = checks
    .map(
      (c) => `
      <li class="check-item ${c.ok ? "check-ok" : "check-miss"}">
        <span aria-hidden="true">${c.ok ? "✓" : "•"}</span>
        <span>${escapeHtml(c.label)}</span>
      </li>`
    )
    .join("");
}

function renderResults(result) {
  lastResult = result;
  el.resultsSection.hidden = false;

  const offset = RING_CIRCUMFERENCE * (1 - result.overallScore / 100);
  el.scoreRingFill.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
  el.scoreRingFill.style.strokeDashoffset = `${offset}`;
  el.scoreRingFill.dataset.tone = result.tier.tone;

  el.overallScoreValue.textContent = `${result.overallScore}%`;
  el.scoreTierBadge.textContent = result.tier.label;
  el.scoreTierBadge.className = `tier-badge tier-${result.tier.tone}`;

  const totalSkills = result.skills.totalJobSkills;
  const matchedCount = result.skills.matched.length;
  el.scoreSummaryText.textContent =
    totalSkills > 0
      ? `Matched ${matchedCount} of ${totalSkills} recognized skills from the job posting, with ${result.quality.metricCount} quantified impact metric(s) detected.`
      : `Evaluated overall text alignment, quantified impact (${result.quality.metricCount} metrics), and ATS readability.`;

  renderBreakdown(result.breakdown);

  el.matchedCountBadge.textContent = String(result.skills.matched.length);
  el.missingCountBadge.textContent = String(result.skills.missing.length);

  renderChipGroup(
    el.matchedSkillsList,
    result.skills.matched,
    "matched",
    "No matching cataloged skills detected yet."
  );
  renderChipGroup(
    el.missingSkillsList,
    result.skills.missing,
    "missing",
    "Great coverage — no major skill gaps detected!"
  );
  renderChipGroup(
    el.bonusSkillsList,
    result.skills.bonus,
    "bonus",
    "No additional skills detected outside the job posting."
  );

  renderRecommendations(result.recommendations);
  renderAtsChecklist(result.quality);

  el.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function runAnalysis() {
  showError("");
  try {
    const result = analyzeResumeMatch(el.resumeInput.value, el.jobInput.value);
    renderResults(result);
  } catch (err) {
    showError(err.message);
  }
}

async function handleFileUpload(file) {
  if (!file) return;
  showError("");
  el.uploadStatus.textContent = `Reading ${file.name}...`;
  try {
    const text = await extractTextFromFile(file);
    el.resumeInput.value = text;
    updateWordCounters();
    el.uploadStatus.textContent = `Loaded ${file.name} (${countWords(text)} words)`;
  } catch (err) {
    el.uploadStatus.textContent = "";
    showError(err.message);
  }
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// Event listeners
el.themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  setTheme(current === "dark" ? "light" : "dark");
});

el.presetButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const preset = SAMPLE_PRESETS[btn.dataset.preset];
    if (!preset) return;
    el.resumeInput.value = preset.resume;
    el.jobInput.value = preset.job;
    el.uploadStatus.textContent = `Loaded "${preset.label}" sample`;
    updateWordCounters();
    runAnalysis();
  });
});

el.clearBtn.addEventListener("click", () => {
  el.resumeInput.value = "";
  el.jobInput.value = "";
  el.uploadStatus.textContent = "";
  el.resultsSection.hidden = true;
  lastResult = null;
  showError("");
  updateWordCounters();
});

el.resumeInput.addEventListener("input", updateWordCounters);
el.jobInput.addEventListener("input", updateWordCounters);
el.analyzeBtn.addEventListener("click", runAnalysis);

el.resumeFileInput.addEventListener("change", (e) => {
  handleFileUpload(e.target.files?.[0]);
});

["dragenter", "dragover"].forEach((evt) => {
  el.resumeDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    el.resumeDropzone.classList.add("drag-over");
  });
});

["dragleave", "drop"].forEach((evt) => {
  el.resumeDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    el.resumeDropzone.classList.remove("drag-over");
  });
});

el.resumeDropzone.addEventListener("drop", (e) => {
  const file = e.dataTransfer?.files?.[0];
  handleFileUpload(file);
});

el.copyMissingBtn.addEventListener("click", async () => {
  if (!lastResult) return;
  const text = lastResult.skills.missing.map((s) => s.name).join(", ");
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    el.copyMissingBtn.textContent = "Copied!";
    setTimeout(() => {
      el.copyMissingBtn.textContent = "Copy Missing";
    }, 1500);
  } catch {
    showError("Clipboard permission denied. You can select and copy the missing skills directly.");
  }
});

el.exportMdBtn.addEventListener("click", () => {
  if (!lastResult) return;
  downloadFile("resume-match-report.md", toMarkdownReport(lastResult), "text/markdown");
});

el.exportJsonBtn.addEventListener("click", () => {
  if (!lastResult) return;
  downloadFile("resume-match-report.json", JSON.stringify(lastResult, null, 2), "application/json");
});

initTheme();
updateWordCounters();
