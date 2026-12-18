/**
 * src/lib/careerAnalysis.ts
 *
 * A dependency-free, deterministic ("rule-based") resume analyser used by the
 * Career module. It performs keyword + heuristic analysis on the ACTUAL text
 * extracted from an uploaded/pasted resume and produces:
 *
 *   - an overall resume score (blended section completeness + content quality)
 *   - contact-information detection
 *   - a professional-summary check
 *   - section detection (education, experience, projects, skills, …)
 *   - extracted technical / tool / soft skills
 *   - important keywords
 *   - strengths, weaknesses and actionable suggestions
 *
 * This is NOT an AI service and never pretends to be one. `AnalysisResult.engine`
 * is always "rule-based" and no network call is made. A real AI-powered analysis
 * would require a configured LLM/edge function and is intentionally out of scope.
 *
 * The module is pure logic — it has no React/UI dependencies.
 */

export type SkillCategory = "technical" | "tool" | "soft";

/** Marketed engine type — kept explicit so the UI can label it truthfully. */
export type EngineKind = "gemini" | "groq" | "rule-based";

export const ENGINE_LABEL = "Rule-based analysis (no AI service connected)";

export interface ContactInfo {
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  github: string | null;
  website: string | null;
}

export interface ResumeSection {
  id: string;
  label: string;
  present: boolean;
  weight: number;
  hint: string;
}

export interface SkillItem {
  name: string;
  category: SkillCategory;
  /** 0–100 confidence derived from how often the skill appears. */
  level: number;
  inResume: boolean;
}

export interface Suggestion {
  id: string;
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
}

export interface ResumeStats {
  wordCount: number;
  bulletCount: number;
  quantifiedCount: number;
  actionVerbCount: number;
  /** Page count when known (PDFs); null for pasted text. */
  pageCount: number | null;
  /** Rough read time in seconds (≈ 200 wpm). */
  readingTimeSec: number;
}

export interface AnalysisResult {
  /** Overall resume score, 0–100. */
  score: number;
  /** Qualitative band for the score. */
  grade: string;
  engine: EngineKind;
  model?: string | null;
  targetRole?: string | null;
  sections: ResumeSection[];
  skills: SkillItem[];
  suggestions: Suggestion[];
  strengths: string[];
  weaknesses: string[];
  /** Important keywords detected in the resume (skills + soft skills). */
  keywords: string[];
  contact: ContactInfo;
  summary: { present: boolean; text: string | null; wordCount: number };
  stats: ResumeStats;
  /** AI-extracted structured sections (populated in AI Real Mode). */
  education?: string[];
  experience?: string[];
  projects?: string[];
  certifications?: string[];
  missingSkills?: string[];
  readinessSummary?: string | null;
  /** Kept for existing consumers. */
  wordCount: number;
  generatedAt: string;
}

export interface AnalyseOptions {
  /** Page count of the source file, when known. */
  pageCount?: number | null;
}

/* ── Section definitions ─────────────────────────────────────────────────── */
interface SectionDef {
  id: string;
  label: string;
  weight: number;
  hint: string;
  keywords: string[];
}

const SECTION_DEFS: SectionDef[] = [
  { id: "contact", label: "Contact & Links", weight: 10, hint: "Add email, phone and LinkedIn/GitHub links.",
    keywords: ["linkedin", "github", "email", "@", "phone", "contact"] },
  { id: "summary", label: "Professional Summary", weight: 10, hint: "Open with a 2–3 line summary of who you are.",
    keywords: ["summary", "objective", "profile", "about me"] },
  { id: "education", label: "Education", weight: 15, hint: "List your degree, institution, year and CGPA.",
    keywords: ["education", "degree", "b.tech", "btech", "b.e", "university", "college", "cgpa", "gpa"] },
  { id: "skills", label: "Skills", weight: 15, hint: "Group your technical and soft skills clearly.",
    keywords: ["skills", "technologies", "tech stack", "proficient", "expertise"] },
  { id: "projects", label: "Projects", weight: 20, hint: "Showcase 2–3 projects with impact and tech used.",
    keywords: ["project", "built", "developed", "implemented"] },
  { id: "experience", label: "Experience / Internships", weight: 15, hint: "Include internships, part-time or freelance work.",
    keywords: ["experience", "internship", "intern", "worked", "employment"] },
  { id: "certifications", label: "Certifications", weight: 8, hint: "Add relevant certifications and courses.",
    keywords: ["certification", "certificate", "coursera", "udemy", "nptel", "certified"] },
  { id: "achievements", label: "Achievements", weight: 7, hint: "Mention awards, ranks or hackathon wins.",
    keywords: ["achievement", "award", "hackathon", "rank", "won", "winner"] },
];

/* ── Skill dictionary ────────────────────────────────────────────────────── */
interface SkillDef { name: string; category: SkillCategory; aliases?: string[] }

const SKILL_DEFS: SkillDef[] = [
  { name: "JavaScript", category: "technical", aliases: ["javascript", "js", "es6"] },
  { name: "TypeScript", category: "technical", aliases: ["typescript", "ts"] },
  { name: "Python", category: "technical", aliases: ["python"] },
  { name: "Java", category: "technical", aliases: ["java"] },
  { name: "C++", category: "technical", aliases: ["c++", "cpp"] },
  { name: "C", category: "technical", aliases: ["c programming", " c "] },
  { name: "React", category: "technical", aliases: ["react", "reactjs", "react.js"] },
  { name: "Next.js", category: "technical", aliases: ["next.js", "nextjs"] },
  { name: "Node.js", category: "technical", aliases: ["node.js", "nodejs", "node"] },
  { name: "Express", category: "technical", aliases: ["express"] },
  { name: "Vue.js", category: "technical", aliases: ["vue", "vue.js", "vuejs"] },
  { name: "Angular", category: "technical", aliases: ["angular"] },
  { name: "SQL", category: "technical", aliases: ["sql", "mysql", "postgres", "postgresql"] },
  { name: "MongoDB", category: "technical", aliases: ["mongodb", "mongo"] },
  { name: "REST APIs", category: "technical", aliases: ["rest api", "restful", "rest apis"] },
  { name: "GraphQL", category: "technical", aliases: ["graphql"] },
  { name: "Data Structures", category: "technical", aliases: ["data structures", "dsa", "algorithms"] },
  { name: "Machine Learning", category: "technical", aliases: ["machine learning", "deep learning", " ml "] },
  { name: "HTML/CSS", category: "technical", aliases: ["html", "css"] },
  { name: "Tailwind CSS", category: "technical", aliases: ["tailwind"] },
  { name: "Bootstrap", category: "technical", aliases: ["bootstrap"] },
  { name: "Firebase", category: "technical", aliases: ["firebase"] },
  { name: "Supabase", category: "technical", aliases: ["supabase"] },
  { name: "Flutter", category: "technical", aliases: ["flutter", "dart"] },
  { name: "Android", category: "technical", aliases: ["android", "kotlin", "jetpack"] },
  { name: "Git", category: "tool", aliases: ["git", "github", "version control"] },
  { name: "Docker", category: "tool", aliases: ["docker"] },
  { name: "AWS", category: "tool", aliases: ["aws", "amazon web services"] },
  { name: "Azure", category: "tool", aliases: ["azure"] },
  { name: "Google Cloud", category: "tool", aliases: ["gcp", "google cloud"] },
  { name: "Linux", category: "tool", aliases: ["linux", "bash", "shell"] },
  { name: "Figma", category: "tool", aliases: ["figma"] },
  { name: "Postman", category: "tool", aliases: ["postman"] },
  { name: "VS Code", category: "tool", aliases: ["vs code", "vscode"] },
  { name: "Jira", category: "tool", aliases: ["jira"] },
  { name: "Communication", category: "soft", aliases: ["communication"] },
  { name: "Leadership", category: "soft", aliases: ["leadership", "led a team", "led the", "team lead"] },
  { name: "Teamwork", category: "soft", aliases: ["teamwork", "collaborat", "cross-functional"] },
  { name: "Problem Solving", category: "soft", aliases: ["problem solving", "problem-solving", "analytical"] },
  { name: "Time Management", category: "soft", aliases: ["time management", "deadline", "prioriti"] },
  { name: "Adaptability", category: "soft", aliases: ["adaptab", "quick learner", "self-taught"] },
  { name: "Creativity", category: "soft", aliases: ["creative", "creativity", "innovation"] },
];

const ACTION_VERBS = [
  "built", "developed", "designed", "implemented", "created", "led", "managed",
  "launched", "improved", "optimised", "optimized", "reduced", "increased",
  "automated", "delivered", "collaborated", "engineered", "architected",
  "streamlined", "spearheaded", "migrated", "deployed", "analysed", "analyzed",
  "achieved", "drove", "initiated", "mentored",
];

const WEAK_PHRASES = [
  "responsible for", "worked on", "duties included", "involved in",
  "helped with", "assisted in", "was tasked with",
];

/* ── Helpers ─────────────────────────────────────────────────────────────── */
const countOccurrences = (haystack: string, needle: string): number => {
  if (!needle) return 0;
  let count = 0;
  let idx = haystack.indexOf(needle);
  while (idx !== -1) {
    count++;
    idx = haystack.indexOf(needle, idx + needle.length);
  }
  return count;
};

const countWords = (text: string): number => {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
};

function firstMatch(text: string, re: RegExp): string | null {
  const m = text.match(re);
  return m ? m[0].trim() : null;
}

function detectContact(text: string): ContactInfo {
  const email = firstMatch(text, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  const linkedin = firstMatch(text, /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[A-Za-z0-9_%/.\-]+/i);
  const github = firstMatch(text, /(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_%/.\-]+/i);

  // Phone: require 10–13 digits in a phone-like cluster to avoid matching years.
  let phone: string | null = null;
  const phoneCandidate = firstMatch(text, /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/);
  if (phoneCandidate) {
    const digits = phoneCandidate.replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 13) phone = phoneCandidate;
  }

  // Website: an http(s) URL or www.* domain that isn't LinkedIn/GitHub.
  let website: string | null = null;
  const urlMatches = text.match(/https?:\/\/[^\s)]+|www\.[^\s)]+/gi) ?? [];
  for (const u of urlMatches) {
    const low = u.toLowerCase();
    if (low.includes("linkedin.com") || low.includes("github.com")) continue;
    if (email && u.includes(email)) continue;
    website = u;
    break;
  }

  return { email, phone, linkedin, github, website };
}

function extractSummary(text: string, lower: string): AnalysisResult["summary"] {
  const markers = [
    "professional summary", "career objective", "summary", "objective",
    "profile", "about me",
  ];
  let idx = -1;
  let markerLen = 0;
  for (const m of markers) {
    const i = lower.indexOf(m);
    if (i !== -1 && (idx === -1 || i < idx)) {
      idx = i;
      markerLen = m.length;
    }
  }
  if (idx === -1) return { present: false, text: null, wordCount: 0 };

  const after = text.slice(idx + markerLen);
  const para = after.split(/\n\s*\n/)[0] ?? after;
  const cleaned = para.replace(/^[:\-–\s]+/, "").replace(/\s+/g, " ").trim();
  const snippet = cleaned.slice(0, 300).trim();
  const words = countWords(snippet);
  return { present: words >= 6, text: snippet || null, wordCount: words };
}

function countActionVerbs(lower: string): number {
  return ACTION_VERBS.reduce((acc, v) => acc + countOccurrences(lower, ` ${v}`), 0);
}

function countQuantified(text: string): number {
  const withUnit =
    text.match(/\b\d+(?:\.\d+)?\s*(?:%|percent|x|k|users?|projects?|hours?|hrs?|weeks?|months?|years?|students?|people|members?|clients?|downloads?|stars?)\b/gi) ?? [];
  const bigNumbers = text.match(/\b\d{2,}\b/g) ?? [];
  return withUnit.length + bigNumbers.length;
}

function countBullets(text: string): number {
  return (text.match(/^[\s]*(?:[-•▪◦*–]|\d+[.)])\s+/gm) ?? []).length;
}

function hasMetrics(text: string): boolean {
  return /\b\d+(?:\.\d+)?\s*(?:%|percent|x|k\b|users?|projects?|hours?|hrs?|students?|people|members?|clients?|downloads?)\b/i.test(text)
    || /\b\d{2,}\b/.test(text);
}

function gradeFor(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Good";
  if (score >= 40) return "Fair";
  return "Needs work";
}

/* ── Main analysis ───────────────────────────────────────────────────────── */
export function analyseResumeText(
  rawText: string,
  options: AnalyseOptions = {}
): AnalysisResult {
  const text = rawText ?? "";
  const lower = text.toLowerCase();
  const wordCount = countWords(text);

  /* 1. Section detection + weighted completeness */
  const sections: ResumeSection[] = SECTION_DEFS.map((def) => ({
    id: def.id,
    label: def.label,
    weight: def.weight,
    hint: def.hint,
    present: def.keywords.some((k) => lower.includes(k)),
  }));
  const sectionScore = sections.reduce(
    (sum, s) => (s.present ? sum + s.weight : sum),
    0
  );

  /* 2. Contact + summary */
  const contact = detectContact(text);
  const summary = extractSummary(text, lower);
  const contactFields = [contact.email, contact.phone, contact.linkedin, contact.github].filter(Boolean).length;

  /* 3. Skill extraction */
  const skills: SkillItem[] = SKILL_DEFS.map((def) => {
    const terms = [def.name.toLowerCase(), ...(def.aliases ?? [])];
    const hits = terms.reduce((acc, t) => acc + countOccurrences(lower, t), 0);
    const inResume = hits > 0;
    const level = inResume ? Math.min(95, 45 + hits * 12) : 0;
    return { name: def.name, category: def.category, level, inResume };
  });
  const matchedSkills = skills.filter((s) => s.inResume);
  const technical = matchedSkills.filter((s) => s.category === "technical");
  const tools = matchedSkills.filter((s) => s.category === "tool");
  const soft = matchedSkills.filter((s) => s.category === "soft");

  /* 4. Content signals */
  const actionVerbCount = countActionVerbs(lower);
  const quantifiedCount = countQuantified(text);
  const bulletCount = countBullets(text);
  const metricsPresent = hasMetrics(text);
  const weakPhrase = WEAK_PHRASES.find((p) => lower.includes(p)) ?? null;

  /* 5. Blended score: section completeness (70%) + content quality (30%) */
  let quality = 0;
  quality += Math.min(30, matchedSkills.length * 3); // skill breadth
  quality += Math.min(25, quantifiedCount * 3); // measurable impact
  quality += Math.min(15, actionVerbCount * 3); // strong verbs
  if (wordCount === 0) quality += 0;
  else if (wordCount >= 250 && wordCount <= 700) quality += 20;
  else if (wordCount >= 150 && wordCount < 250) quality += 12;
  else if (wordCount > 700 && wordCount <= 950) quality += 12;
  else quality += 5;
  quality += Math.min(10, contactFields * 3); // contact completeness
  if (soft.length >= 2) quality += 5;
  quality = Math.min(100, quality);

  const score = Math.round(sectionScore * 0.7 + quality * 0.3);
  const grade = gradeFor(score);

  /* 6. Strengths */
  const strengths: string[] = [];
  if (contact.email && contact.phone && (contact.linkedin || contact.github)) {
    strengths.push("Complete, easy-to-find contact information");
  }
  if (metricsPresent && quantifiedCount >= 2) {
    strengths.push("Achievements are quantified with measurable impact");
  }
  if (sections.find((s) => s.id === "projects")?.present && technical.length >= 4) {
    strengths.push("Projects backed by relevant technical skills");
  }
  if (technical.length >= 8) {
    strengths.push("Broad technical skill coverage for ATS keyword matching");
  }
  if (sections.find((s) => s.id === "experience")?.present) {
    strengths.push("Practical experience / internship background");
  }
  if (sections.find((s) => s.id === "certifications")?.present) {
    strengths.push("Certifications that reinforce your skills");
  }
  if (soft.length >= 3) {
    strengths.push("Well-rounded soft skills");
  }
  if (summary.present) {
    strengths.push("Clear professional summary near the top");
  }
  if (wordCount >= 250 && wordCount <= 700) {
    strengths.push("Concise, well-scoped length");
  }

  /* 7. Weaknesses */
  const weaknesses: string[] = [];
  const missingSections = sections.filter((s) => !s.present);
  missingSections.forEach((s) => weaknesses.push(`No “${s.label}” section detected`));
  if (!contact.email) weaknesses.push("No email address found");
  if (!contact.phone) weaknesses.push("No phone number found");
  if (!contact.linkedin && !contact.github) weaknesses.push("No LinkedIn or GitHub link");
  if (!summary.present) weaknesses.push("Missing a professional summary");
  if (!metricsPresent || quantifiedCount < 2) {
    weaknesses.push("Few or no quantified achievements");
  }
  if (weakPhrase) weaknesses.push(`Relies on passive phrasing (“${weakPhrase}”)`);
  if (technical.length < 6) weaknesses.push("Limited technical keywords for ATS matching");
  if (wordCount > 0 && wordCount < 150) weaknesses.push("Resume is very short on detail");
  if (wordCount > 950) weaknesses.push("Resume is lengthy and could be tightened");

  /* 8. Suggestions */
  const suggestions: Suggestion[] = [];

  sections
    .filter((s) => !s.present)
    .forEach((s) => {
      suggestions.push({
        id: `missing-${s.id}`,
        severity: s.weight >= 15 ? "high" : s.weight >= 10 ? "medium" : "low",
        title: `Add a “${s.label}” section`,
        detail: s.hint,
      });
    });

  if (!contact.email || !contact.phone) {
    suggestions.push({
      id: "contact-incomplete",
      severity: "high",
      title: "Complete your contact details",
      detail: "Recruiters need an email and phone number at the very top. Add both so you can be reached in one step.",
    });
  }
  if (!contact.linkedin && !contact.github) {
    suggestions.push({
      id: "no-links",
      severity: "medium",
      title: "Add professional links",
      detail: "Include a LinkedIn and a GitHub (or portfolio) link so reviewers can see your work.",
    });
  }
  if (!metricsPresent || quantifiedCount < 2) {
    suggestions.push({
      id: "no-metrics",
      severity: "high",
      title: "Quantify your achievements",
      detail: "Add numbers — e.g. “improved load time by 40%” or “led a team of 4”. Measurable impact is what recruiters scan for.",
    });
  }
  if (weakPhrase) {
    suggestions.push({
      id: "weak-verbs",
      severity: "medium",
      title: "Use strong action verbs",
      detail: `Replace passive phrases like “${weakPhrase}” with verbs such as “designed”, “built”, “led” or “optimised”.`,
    });
  }
  if (matchedSkills.length < 6) {
    suggestions.push({
      id: "few-skills",
      severity: "medium",
      title: "List more relevant skills",
      detail: `Only ${matchedSkills.length} recognised skills found. Aim to surface at least 6–8 technical skills relevant to your target role.`,
    });
  } else if (soft.length === 0) {
    suggestions.push({
      id: "no-soft-skills",
      severity: "low",
      title: "Mention a few soft skills",
      detail: "Add 2–3 soft skills (e.g. collaboration, communication) — many job descriptions explicitly look for them.",
    });
  }
  if (wordCount > 0 && wordCount < 150) {
    suggestions.push({
      id: "too-short",
      severity: "medium",
      title: "Add more detail",
      detail: "Your resume is quite short. Expand on projects and impact to reach a comfortable single-page length.",
    });
  } else if (wordCount > 950) {
    suggestions.push({
      id: "too-long",
      severity: "low",
      title: "Tighten your resume",
      detail: "Keep it concise — aim for a focused single page unless you have extensive experience.",
    });
  }
  if (bulletCount === 0 && wordCount > 0) {
    suggestions.push({
      id: "no-bullets",
      severity: "low",
      title: "Use bullet points",
      detail: "Break long paragraphs into concise bullet points — they're far easier to skim.",
    });
  }

  /* 9. Important keywords */
  const keywordSet = new Set<string>();
  [...technical, ...tools, ...soft]
    .sort((a, b) => b.level - a.level)
    .forEach((s) => keywordSet.add(s.name));
  const keywords = Array.from(keywordSet).slice(0, 24);

  return {
    score,
    grade,
    engine: "rule-based",
    sections,
    skills,
    suggestions,
    strengths: strengths.slice(0, 6),
    weaknesses: weaknesses.slice(0, 8),
    keywords,
    contact,
    summary,
    stats: {
      wordCount,
      bulletCount,
      quantifiedCount,
      actionVerbCount,
      pageCount: options.pageCount ?? null,
      readingTimeSec: Math.round((wordCount / 200) * 60),
    },
    wordCount,
    generatedAt: new Date().toISOString(),
  };
}
