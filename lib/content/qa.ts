import type { Skill } from "../types";
import { r } from "./helpers";

export const QA_SKILLS: Omit<Skill, "domain">[] = [
  {
    id: "qa-testing-foundations", title: "Software testing foundations",
    summary: "Learn why teams test, how defects happen and how to report findings clearly.",
    outcome: "Explain the testing process and write a useful, reproducible defect report.",
    topics: ["Verification and validation", "Testing levels and types", "Defect lifecycle", "Risk-based testing"],
    hours: 12, phase: "foundations", track: "core", foundational: true, prerequisites: [],
    resources: [r("ISTQB CTFL syllabus", "https://www.istqb.org/certifications/certified-tester-foundation-level", "docs", "free"), r("Ministry of Testing glossary", "https://www.ministryoftesting.com/software-testing-glossary/", "docs", "free")],
  },
  {
    id: "qa-test-design", title: "Test analysis and test design",
    summary: "Turn requirements into focused test cases that cover normal and unusual behavior.",
    outcome: "Create a risk-based test set using partitions, boundaries and decision tables.",
    topics: ["Equivalence partitioning", "Boundary value analysis", "Decision tables", "Exploratory testing and notes"],
    hours: 15, phase: "foundations", track: "core", foundational: true, prerequisites: ["qa-testing-foundations"],
    resources: [r("ISTQB CTFL syllabus", "https://www.istqb.org/certifications/certified-tester-foundation-level", "docs", "free"), r("ISTQB sample exams", "https://www.istqb.org/certifications/certified-tester-foundation-level", "course", "free")],
  },
  {
    id: "qa-web-basics", title: "Web and browser fundamentals for QA",
    summary: "Understand the browser, HTTP and page structure well enough to investigate web defects.",
    outcome: "Use browser developer tools to trace a page request and document a UI issue.",
    topics: ["HTML structure and forms", "HTTP requests and responses", "Browser developer tools", "Cookies and browser storage"],
    hours: 15, phase: "foundations", track: "core", foundational: true, prerequisites: [],
    resources: [r("MDN: How the web works", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work", "docs", "free"), r("Chrome DevTools documentation", "https://developer.chrome.com/docs/devtools", "docs", "free")],
  },
  {
    id: "qa-api-testing", title: "API testing with HTTP and Postman",
    summary: "Check service behavior directly through requests, responses and data contracts.",
    outcome: "Build a repeatable API collection that checks status, payloads and error cases.",
    topics: ["HTTP methods and status codes", "JSON and response assertions", "Authentication and environment variables", "Negative and boundary cases"],
    hours: 16, phase: "practice", track: "core", prerequisites: ["qa-testing-foundations", "qa-web-basics"],
    resources: [r("Postman Learning Center", "https://learning.postman.com/docs", "course", "free"), r("MDN: HTTP overview", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview", "docs", "free")],
  },
  {
    id: "qa-manual-web", title: "Manual web testing and bug reporting",
    summary: "Test realistic user journeys across browsers, devices and failure conditions.",
    outcome: "Run a structured exploratory session and file defects another person can reproduce.",
    topics: ["Test charters and session notes", "Forms and validation", "Cross-browser checks", "Clear steps, evidence and severity"],
    hours: 14, phase: "practice", track: "core", prerequisites: ["qa-test-design", "qa-web-basics"],
    resources: [r("Playwright: Web testing concepts", "https://playwright.dev/docs/intro", "docs", "free"), r("Ministry of Testing glossary", "https://www.ministryoftesting.com/software-testing-glossary/", "docs", "free")],
  },
  {
    id: "qa-playwright", title: "Browser automation with Playwright",
    summary: "Automate important browser journeys with stable selectors, assertions and reusable setup.",
    outcome: "Write a maintainable end-to-end test suite for a small web application.",
    topics: ["Locators and assertions", "Fixtures and test data", "Waiting, tracing and screenshots", "Organizing test suites"],
    hours: 25, phase: "specialization", track: "core", prerequisites: ["qa-web-basics", "qa-testing-foundations"],
    resources: [r("Playwright documentation", "https://playwright.dev/docs/intro", "docs", "free"), r("Test Automation University", "https://testautomationu.applitools.com", "course", "free")],
  },
  {
    id: "qa-ci-quality", title: "Continuous testing and quality signals",
    summary: "Run automated checks in CI and make failures useful to developers.",
    outcome: "Configure a CI workflow that runs browser and API checks and stores failure evidence.",
    topics: ["CI workflow basics", "Running tests in GitHub Actions", "Reports and artifacts", "Flaky tests and maintainability"],
    hours: 16, phase: "specialization", track: "core", prerequisites: ["qa-api-testing", "qa-playwright"],
    resources: [r("GitHub Actions documentation", "https://docs.github.com/en/actions", "docs", "free"), r("Playwright: CI guide", "https://playwright.dev/docs/ci", "docs", "free")],
  },
  {
    id: "qa-portfolio", title: "Portfolio: test a production-style application",
    summary: "Show your testing approach through a concise plan, automated checks and sample reports.",
    outcome: "Publish a repository with a test plan, API checks, browser tests and a clear README.",
    topics: ["Choose a public demo application", "Write a risk-based test plan", "Automate core user journeys", "Publish findings and limitations"],
    hours: 24, phase: "portfolio", track: "core", prerequisites: ["qa-manual-web", "qa-ci-quality"],
    resources: [r("GitHub Skills", "https://skills.github.com", "course", "free"), r("Playwright: CI guide", "https://playwright.dev/docs/ci", "docs", "free")],
  },
];
