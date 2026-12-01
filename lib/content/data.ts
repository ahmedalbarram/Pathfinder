import type { Skill } from "../types";

const r = (
  title: string,
  url: string,
  kind: "video" | "course" | "lab" | "docs" | "book",
  cost: "free" | "freemium" | "paid",
) => ({ title, url, kind, cost, lastVerified: null });

export const DATA_SKILLS: Omit<Skill, "domain">[] = [
  { id: "data-python", title: "Python for data", summary: "Core Python, notebooks and the habits you need before touching data libraries.", hours: 20, phase: "foundations", track: "core", foundational: true, prerequisites: [], resources: [r("Kaggle Learn: Python", "https://www.kaggle.com/learn/python", "course", "free")] },
  { id: "data-stats", title: "Statistics and probability", summary: "Distributions, sampling, hypothesis tests and how not to fool yourself with data.", hours: 20, phase: "foundations", track: "core", foundational: true, prerequisites: [], resources: [r("Khan Academy: Statistics and probability", "https://www.khanacademy.org/math/statistics-probability", "course", "free")] },
  { id: "data-sql", title: "SQL for analysis", summary: "Query, join and aggregate data directly where it lives.", hours: 12, phase: "foundations", track: "core", foundational: true, prerequisites: [], resources: [r("Kaggle Learn: Intro to SQL", "https://www.kaggle.com/learn/intro-to-sql", "course", "free"), r("SQLBolt", "https://sqlbolt.com", "course", "free")] },
  { id: "data-pandas", title: "Data analysis with pandas", summary: "Clean, reshape and explore real datasets with pandas.", hours: 20, phase: "practice", track: "core", prerequisites: ["data-python"], resources: [r("Kaggle Learn: Pandas", "https://www.kaggle.com/learn/pandas", "course", "free")] },
  { id: "data-viz", title: "Data visualization and storytelling", summary: "Pick the right chart and communicate a finding clearly to non-experts.", hours: 12, phase: "practice", track: "core", prerequisites: ["data-pandas"], resources: [r("Kaggle Learn: Data Visualization", "https://www.kaggle.com/learn/data-visualization", "course", "free")] },
  { id: "data-ml", title: "Machine learning fundamentals", summary: "Train, evaluate and improve supervised models without leaking data.", hours: 30, phase: "specialization", track: "core", prerequisites: ["data-pandas", "data-stats"], resources: [r("Google Machine Learning Crash Course", "https://developers.google.com/machine-learning/crash-course", "course", "free"), r("scikit-learn user guide", "https://scikit-learn.org/stable/user_guide.html", "docs", "free")] },
  { id: "data-deep-learning", title: "Deep learning basics", summary: "Neural networks, training loops and transfer learning on real tasks.", hours: 25, phase: "specialization", track: "core", prerequisites: ["data-ml"], resources: [r("Practical Deep Learning (fast.ai)", "https://course.fast.ai", "course", "free")] },
  { id: "data-portfolio", title: "Portfolio: two end-to-end projects", summary: "Take two projects from question to cleaned data, model, chart and written conclusion.", hours: 30, phase: "portfolio", track: "core", prerequisites: ["data-viz", "data-ml"], resources: [r("Kaggle datasets", "https://www.kaggle.com/datasets", "lab", "free")] },
];
