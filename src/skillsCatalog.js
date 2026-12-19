/**
 * Curated domain dictionaries for resume/job-description matching.
 * Kept modular so open-source contributors can easily add new skills,
 * aliases, or industry terms via pull requests.
 */

export const STOPWORDS = new Set([
  "a", "about", "above", "across", "after", "again", "against", "all", "also",
  "am", "an", "and", "any", "are", "as", "at", "be", "because", "been",
  "before", "being", "below", "between", "both", "but", "by", "can", "could",
  "did", "do", "does", "doing", "done", "down", "during", "each", "either",
  "else", "etc", "even", "every", "few", "for", "from", "further", "get",
  "getting", "had", "has", "have", "having", "he", "her", "here", "hers",
  "herself", "him", "himself", "his", "how", "i", "if", "in", "into", "is",
  "it", "its", "itself", "just", "keep", "know", "like", "make", "many",
  "may", "me", "might", "more", "most", "much", "must", "my", "myself",
  "need", "new", "no", "nor", "not", "now", "of", "off", "on", "once",
  "one", "only", "or", "other", "our", "ours", "ourselves", "out", "over",
  "own", "per", "please", "same", "see", "she", "should", "since", "so",
  "some", "still", "such", "take", "than", "that", "the", "their", "theirs",
  "them", "themselves", "then", "there", "these", "they", "this", "those",
  "through", "to", "too", "under", "until", "up", "us", "use", "used",
  "using", "very", "want", "was", "we", "well", "were", "what", "when",
  "where", "which", "while", "who", "whom", "why", "will", "with", "within",
  "without", "work", "working", "would", "you", "your", "yours", "yourself",
  "ability", "able", "candidate", "company", "role", "position", "job",
  "description", "responsibilities", "requirements", "qualifications",
  "preferred", "required", "plus", "bonus", "years", "year", "experience",
  "strong", "excellent", "good", "great", "ideal", "looking", "seeking",
  "join", "team", "members", "collaborate", "including", "related", "field",
  "degree", "bachelor", "master", "equal", "opportunity", "employer",
  "benefits", "salary", "competitive", "hybrid", "remote", "onsite", "full",
  "time", "part", "help", "build", "building", "support", "ensure", "drive",
  "across", "various", "multiple", "high", "quality", "fast", "paced",
  "environment", "skills", "knowledge", "understanding", "familiarity"
]);

/**
 * Maps common abbreviations and spelling variants to a canonical token.
 */
export const SKILL_ALIASES = {
  "js": "javascript",
  "es6": "javascript",
  "ecmascript": "javascript",
  "ts": "typescript",
  "reactjs": "react",
  "react.js": "react",
  "nextjs": "next.js",
  "vuejs": "vue.js",
  "vue": "vue.js",
  "angularjs": "angular",
  "nodejs": "node.js",
  "node": "node.js",
  "expressjs": "express",
  "express.js": "express",
  "py": "python",
  "golang": "go",
  "postgres": "postgresql",
  "psql": "postgresql",
  "mongo": "mongodb",
  "k8s": "kubernetes",
  "tf": "terraform",
  "gcp": "google cloud",
  "amazon web services": "aws",
  "azure": "microsoft azure",
  "ml": "machine learning",
  "dl": "deep learning",
  "nlp": "natural language processing",
  "llm": "large language models",
  "llms": "large language models",
  "ai": "artificial intelligence",
  "genai": "generative ai",
  "ci cd": "ci/cd",
  "cicd": "ci/cd",
  "github actions": "ci/cd",
  "rest api": "rest apis",
  "restful": "rest apis",
  "restful apis": "rest apis",
  "tailwind": "tailwind css",
  "tailwindcss": "tailwind css",
  "scss": "sass",
  "html5": "html",
  "css3": "css",
  "a11y": "accessibility",
  "wcag": "accessibility",
  "ux": "user experience",
  "ui": "user interface",
  "pm": "product management",
  "okr": "okrs",
  "kpi": "kpis",
  "bi": "business intelligence",
  "powerbi": "power bi",
  "scikit learn": "scikit-learn",
  "sklearn": "scikit-learn",
  "pytorch": "pytorch",
  "tensorflow": "tensorflow",
  "sql server": "sql",
  "mysql": "mysql",
  "sqlite": "sqlite",
  "nosql": "nosql",
  "oop": "object-oriented programming",
  "tdd": "test-driven development",
  "qa": "quality assurance"
};

/**
 * Recognized technical, product, design, and analytical skills (canonical forms).
 * Multi-word phrases are matched before single tokens.
 */
export const KNOWN_SKILLS = [
  // Languages & Core Web
  "javascript", "typescript", "python", "java", "c++", "c#", "go", "rust",
  "ruby", "php", "swift", "kotlin", "scala", "r", "sql", "html", "css",
  "sass", "tailwind css", "bash", "shell", ".net",
  // Frontend & UI
  "react", "next.js", "vue.js", "angular", "svelte", "redux", "graphql",
  "rest apis", "websockets", "webpack", "vite", "responsive design",
  "accessibility", "design systems", "figma", "user interface",
  "user experience", "three.js", "webgl", "playwright", "cypress", "jest",
  "vitest",
  // Backend & Databases
  "node.js", "express", "fastapi", "django", "flask", "spring boot",
  "postgresql", "mysql", "mongodb", "redis", "elasticsearch", "sqlite",
  "nosql", "prisma", "microservices", "grpc", "kafka", "rabbitmq",
  "authentication", "oauth", "jwt",
  // Cloud, DevOps & Infra
  "aws", "google cloud", "microsoft azure", "docker", "kubernetes",
  "terraform", "ci/cd", "linux", "nginx", "serverless", "observability",
  "prometheus", "grafana", "git", "github", "gitlab",
  // Data, ML & AI
  "machine learning", "deep learning", "natural language processing",
  "large language models", "artificial intelligence", "generative ai",
  "pandas", "numpy", "scikit-learn", "pytorch", "tensorflow", "spark",
  "airflow", "dbt", "snowflake", "bigquery", "etl", "data visualization",
  "tableau", "power bi", "a/b testing", "statistics", "experimentation",
  "sql", "feature engineering", "rag", "prompt engineering",
  // Product, Agile & Leadership
  "product management", "product strategy", "roadmap", "user research",
  "agile", "scrum", "kanban", "jira", "okrs", "kpis",
  "cross-functional", "stakeholder management", "go-to-market",
  "data analysis", "business intelligence", "pricing", "funnel optimization",
  "test-driven development", "object-oriented programming", "system design",
  "code review", "mentoring", "technical writing"
];

export const ACTION_VERBS = new Set([
  "accelerated", "achieved", "architected", "automated", "built", "championed",
  "collaborated", "consolidated", "created", "decreased", "delivered",
  "deployed", "designed", "developed", "directed", "drove", "eliminated",
  "engineered", "established", "expanded", "facilitated", "generated",
  "grew", "implemented", "improved", "increased", "initiated", "integrated",
  "launched", "led", "managed", "mentored", "migrated", "modernized",
  "negotiated", "optimized", "orchestrated", "overhauled", "owned",
  "partnered", "pioneered", "planned", "produced", "reduced", "refactored",
  "redesigned", "remediated", "resolved", "revamped", "scaled", "shipped",
  "simplified", "spearheaded", "standardized", "streamlined", "strengthened",
  "supervised", "tested", "transformed", "tuned", "unified", "upgraded"
]);

export const STANDARD_SECTIONS = [
  { key: "summary", label: "Summary / Profile", patterns: [/\bsummary\b/i, /\bprofile\b/i, /\babout\b/i, /\bobjective\b/i] },
  { key: "experience", label: "Work Experience", patterns: [/\bexperience\b/i, /\bemployment\b/i, /\bwork history\b/i] },
  { key: "skills", label: "Skills", patterns: [/\bskills\b/i, /\btechnologies\b/i, /\btech stack\b/i, /\bcompetencies\b/i] },
  { key: "education", label: "Education", patterns: [/\beducation\b/i, /\bacademic\b/i, /\buniversity\b/i, /\bbachelor\b/i, /\bmaster\b/i] },
  { key: "projects", label: "Projects", patterns: [/\bprojects\b/i, /\bopen source\b/i, /\bportfolio\b/i] }
];
