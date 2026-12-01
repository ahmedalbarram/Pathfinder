import type { ProjectBrief, ProjectOption } from "../types";

/** Concrete portfolio assignments and review criteria for the final project skill in each track. */
const PROJECT_BRIEFS: Record<string, Omit<ProjectBrief, "options">> = {
  "portfolio-writeups": {
    title: "Three authorized security lab write-ups",
    summary: "Publish three reproducible lab reports that explain the security issue and how to reduce its impact.",
    checklist: ["Name the lab and define the authorized scope", "Document reproducible steps and sanitized evidence", "Explain impact and the root cause", "Recommend a practical fix and retest it", "Remove secrets, personal data and out-of-scope details"],
  },
  "web-fullstack-project": {
    title: "A complete full-stack web application",
    summary: "Build and deploy a focused application with a real database, authentication and a polished core workflow.",
    checklist: ["Explain the user problem and the main workflow", "Include the app source, setup steps and environment variable template", "Implement persistent data and validated user input", "Add tests for the critical workflow", "Deploy a working demo and document known limitations"],
  },
  "data-portfolio": {
    title: "Two end-to-end data case studies",
    summary: "Answer two useful questions from raw data through analysis, visualizations and clear conclusions.",
    checklist: ["State the question and why it matters", "Cite datasets and explain cleaning decisions", "Include reproducible analysis or model code", "Show results with readable visualizations and evaluation", "Explain limitations and conclusions supported by the data"],
  },
  "cloud-portfolio": {
    title: "A production-style cloud deployment",
    summary: "Deploy an application with repeatable infrastructure, automated delivery and basic operational visibility.",
    checklist: ["Provide an architecture diagram and setup guide", "Define infrastructure and deployment steps as code", "Run automated checks in a CI/CD pipeline", "Show monitoring or alerting and one failure/recovery scenario", "Keep credentials out of the repository and list cost/security assumptions"],
  },
  "design-portfolio": {
    title: "Two UX case studies",
    summary: "Show how research and iteration shaped two accessible, usable product experiences.",
    checklist: ["Describe each user problem and target audience", "Show research evidence and separate assumptions from findings", "Include key flows, wireframes and final accessible screens", "Explain design decisions and iterations from feedback", "Report outcomes, open questions and a shareable prototype or portfolio page"],
  },
  "mobile-portfolio": {
    title: "A published mobile application",
    summary: "Ship one focused mobile app with reliable data handling, a usable interface and a public build or store listing.",
    checklist: ["Document the user problem and supported devices", "Publish source code with reproducible build instructions", "Implement and test the main user flow and error states", "Provide screenshots and a short demo or installable build", "Document privacy, permissions and known limitations"],
  },
  "genai-portfolio": {
    title: "An evaluated and safety-reviewed AI application",
    summary: "Ship an AI feature with a repeatable quality evaluation and clear safeguards for foreseeable misuse.",
    checklist: ["Explain the use case, data sources and system design", "Publish a representative evaluation set and measured results", "Test failure cases such as incorrect answers and prompt injection", "Show privacy/security safeguards and human escalation behavior", "Provide a working demo, setup guide and known limitations"],
  },
  "game-portfolio": {
    title: "A finished, playable game",
    summary: "Release a small complete game with a clear core loop, player feedback and a public build.",
    checklist: ["Define the core loop and achievable scope", "Include a playable build with start, win/lose and restart flows", "Test and fix major gameplay and accessibility issues", "Publish a project page with controls, screenshots and a short trailer", "Summarize playtest feedback and remaining limitations"],
  },
  "qa-portfolio": {
    title: "A risk-based test portfolio",
    summary: "Test a public demo application and publish a concise plan, automated checks and actionable findings.",
    checklist: ["Identify the application, scope and highest-risk user journeys", "Publish a test plan with clear expected results", "Automate representative API and browser checks", "Include readable reports and reproducible defect examples", "Document setup, test data, coverage limits and known risks"],
  },
  "dataeng-portfolio": {
    title: "An end-to-end data platform",
    summary: "Build a reproducible pipeline that ingests, transforms, validates and serves a useful dataset.",
    checklist: ["Explain the source data, architecture and data flow", "Implement incremental ingestion and documented transformations", "Add quality checks and a visible failure/recovery path", "Show orchestration, lineage and representative outputs", "Provide reproducible setup, tests and privacy/limitations notes"],
  },
  "itsupport-portfolio": {
    title: "A small IT service desk lab",
    summary: "Demonstrate a repeatable support workflow with troubleshooting notes, runbooks and a safe automation script.",
    checklist: ["Describe the lab setup and supported users/systems", "Publish sample tickets with symptoms, diagnosis and resolution", "Write runbooks for common workstation or network issues", "Include a health-check script with safe usage instructions", "Redact credentials and explain escalation and recovery steps"],
  },
  "network-capstone": {
    title: "A secure small-enterprise network design",
    summary: "Design and simulate a multi-segment network, then document how you validated its connectivity and controls.",
    checklist: ["List business requirements, assumptions and topology", "Provide an IP/subnet plan and VLAN segmentation", "Include sanitized configurations and security controls", "Show connectivity tests and at least one troubleshooting case", "Publish the simulation files, diagram and handover guide"],
  },
  "embedded-capstone": {
    title: "A connected sensor device prototype",
    summary: "Build a reproducible IoT prototype that collects sensor data and communicates safely and reliably.",
    checklist: ["Explain the problem, architecture and parts list", "Publish a schematic and reproducible firmware setup", "Show sensor readings reaching a dashboard or service", "Test normal operation and a failure such as lost connectivity", "Document power/safety constraints, privacy and a short demo"],
  },
  "pm-portfolio": {
    title: "A product discovery and delivery case study",
    summary: "Show how you moved from a user problem to a prioritised solution and a measurable learning plan.",
    checklist: ["Define target users and support the problem with evidence", "Summarize discovery insights and key assumptions", "Compare solution options and explain trade-offs", "Show a scoped roadmap or prototype with acceptance criteria", "Define success measures, risks and what you would validate next"],
  },
  "ba-portfolio": {
    title: "A business analysis case study",
    summary: "Take a realistic business problem from discovery through process models, requirements and a plan for validation.",
    checklist: ["Describe the organization, problem and evidence without sharing confidential data", "Map stakeholders and document discovery questions and findings", "Include an as-is and to-be process model", "Write prioritized, testable requirements and acceptance criteria", "Define outcome measures, assumptions and a validation plan"],
  },
  "dm-portfolio": {
    title: "A measurable digital marketing campaign",
    summary: "Plan a focused campaign for a real or clearly labeled sample business and show how you would measure and improve it.",
    checklist: ["Define the audience, business goal and measurable campaign objective", "Include a channel plan, content samples and campaign calendar", "Show keyword or audience research and a landing page outline", "Document tracking with UTM tags and a simple reporting dashboard", "Separate actual results from estimates and propose the next experiment"],
  },
  "gd-portfolio": { title: "A complete visual identity system", summary: "Develop a visual identity from a brief and present it across useful real-world applications.", checklist: ["Define the audience, brief and visual direction", "Show exploration, iterations and final logo assets", "Include color, typography and usage rules", "Present the identity on print and digital applications", "Provide editable source files and optimized exports"] },
  "ve-portfolio": { title: "A polished short-form video", summary: "Edit a short piece with a clear story, clean sound and delivery-ready exports.", checklist: ["Document the brief, audience and story outline", "Show timeline organization and editing decisions", "Include balanced audio, captions and a consistent grade", "Export a final cut in the required aspect ratio and format", "List footage and music credits and publish a review link"] },
  "hr-portfolio": { title: "An end-to-end employee experience programme", summary: "Design an ethical, practical HR programme and define how it will be measured.", checklist: ["Choose a sample workforce need and state assumptions", "Map the employee journey and stakeholders", "Include practical templates, communications and process steps", "Define fair, privacy-aware success measures", "Explain risks, escalation points and how feedback improves the programme"] },
  "prjm-portfolio": { title: "A complete project delivery plan", summary: "Present a realistic delivery plan from scope and schedule through risk and handover.", checklist: ["Define objectives, scope, exclusions and success criteria", "Include a work breakdown and milestone schedule", "Show budget assumptions, resources and a risk register", "Explain governance, communication and change control", "Include delivery evidence, handover and lessons learned"] },
  "grc-portfolio": { title: "A practical GRC program pack", summary: "Create a scoped, evidence-based governance, risk and compliance case study for a fictional organization.", checklist: ["Define a fictional organization, scope, assumptions and applicable obligations", "Publish a risk register with owners, ratings and treatment decisions", "Map key requirements to controls, owners and sample evidence", "Include one concise policy or procedure and a control test finding", "Remove real personal data and explain limitations and next steps"] },
  "dba-portfolio": { title: "A reliable PostgreSQL operations lab", summary: "Show how you designed, secured, backed up and tuned a realistic PostgreSQL database.", checklist: ["Publish a documented schema and representative SQL setup", "Create least-privilege roles and document safe configuration", "Demonstrate a backup and a successful restore validation", "Include a measured query plan and explain an optimization", "Provide setup steps, test data, recovery assumptions and known limitations"] },
  "tw-portfolio": { title: "A developer documentation set", summary: "Publish clear, tested documentation for a sample product, API or open-source project.", checklist: ["Define the reader, product scope and documentation structure", "Include a task-based guide tested by another person", "Document an API endpoint with request, response and error examples", "Check accessibility, links, terminology and source attribution", "Publish versioned source files with contribution and maintenance notes"] },
  "3d-portfolio": { title: "A polished 3D product showcase", summary: "Create an original 3D product visualization or short animation and explain how you made it.", checklist: ["State the brief, references, intended audience and scope", "Show an original editable model with organized scene files", "Present considered materials, lighting, composition and final renders", "Include a short process breakdown and any animation or motion tests", "Credit external assets and publish a reproducible, reviewable handoff"] },
  "bc-portfolio": { title: "An audited smart contract and dApp", summary: "Build and deploy a testnet smart contract system with Foundry tests, security notes and a clean web UI.", checklist: ["Define the protocol rules, roles and threat model", "Implement contracts using audited primitives and custom errors", "Include Foundry unit, fuzz and invariant tests", "Document security checks (e.g. Slither) and known limitations", "Deploy to a public testnet with a working dApp interface"] },
  "mlops-portfolio": { title: "An end-to-end production ML service", summary: "Package a reproducible training pipeline, CI evaluation gate, containerized API and drift monitoring.", checklist: ["Provide reproducible training code with pinned dependencies", "Track runs and model versions in a registry", "Include an automated CI evaluation gate before promotion", "Serve predictions via a containerized API with health checks", "Document drift monitoring, alerts and rollback steps"] },
  "auto-portfolio": { title: "A production business automation suite", summary: "Automate a realistic multi-app operations workflow with error handling, idempotency and AI triage.", checklist: ["Define the manual bottleneck, triggers and expected ROI", "Connect services via webhooks/APIs with deduplication", "Include retry policies, validation and failure alerts", "Add scoped credentials and PII-safe logging", "Publish workflow exports, test evidence and an operator guide"] },
  "rob-portfolio": { title: "An autonomous simulated robot mission", summary: "Build a reproducible ROS 2 + Gazebo workspace where a robot maps, avoids obstacles and reaches goals.", checklist: ["Provide a clean URDF/Xacro robot description and TF2 tree", "Integrate simulated LiDAR/camera sensors in Gazebo", "Configure slam_toolbox and Nav2 for autonomous navigation", "Include safety velocity limits and automated launch tests", "Publish setup instructions and a recorded RViz2/Gazebo run"] },
  "xr-portfolio": { title: "An interactive WebXR or OpenXR experience", summary: "Ship a comfortable, 72+ FPS spatial computing demo with clear 3D interactions and spatial audio.", checklist: ["State the spatial use case, target devices and comfort choices", "Implement natural grab/ray interaction and readable world UI", "Add spatial audio cues or AR surface anchoring", "Profile frame pacing and optimize draw calls/textures", "Publish source code, performance notes and a demo video"] },
  "se-portfolio": { title: "A customer solution & POC delivery pack", summary: "Create a complete pre-sales package: discovery summary, C4 diagram, API prototype and POC success plan.", checklist: ["Summarize buyer pain points and technical win criteria", "Present a clear current-vs-target architecture diagram", "Include a working API, webhook or SSO integration prototype", "Define a measurable 2-week POC Mutual Action Plan", "Provide an accurate security/RFP summary and CS handoff pack"] },
};

function withProjectOptions(project: Omit<ProjectBrief, "options">): ProjectBrief {
  const makeOption = (id: string, title: string, summary: string, checklist: string[]): ProjectOption => ({
    id, title, summary, checklist,
    hints: [
      `Start with a one-page outline for “${project.title}”: define the audience, goal and what is out of scope.`,
      "Break the work into small milestones and finish a rough first version before polishing details.",
      "Keep evidence as you work: screenshots, decisions, tests, drafts or measurements that support your result.",
      "Ask one person to review the result against the checklist, then make at least one improvement.",
      "Package the final work with a short README or presentation explaining how to view, run or assess it.",
    ],
  });
  const caseStudyChecklist = [
    "Choose a realistic brief and define the audience, goal, constraints and assumptions",
    "Show the research, planning or technical decisions that shaped your approach",
    "Present the finished work with clear evidence and explain the key choices",
    "Review the result against the original goal and record feedback or test findings",
    "Publish a concise case study with outcomes, limitations and a link to the work",
  ];
  const toolkitChecklist = [
    "Choose a recurring task or problem from this field and identify who the toolkit helps",
    "Create reusable templates, examples, scripts, assets or checklists for that task",
    "Demonstrate the toolkit on one realistic example from start to finish",
    "Check the materials for accuracy, usability, accessibility and safe use",
    "Package the toolkit with instructions, sample outputs and known limitations",
  ];
  return {
    ...project,
    options: [
      makeOption("build", project.title, project.summary, project.checklist),
      makeOption("case-study", `${project.title}: case study`, `Turn “${project.title}” into a documented case study. ${project.summary}`, caseStudyChecklist),
      makeOption("toolkit", `${project.title}: practical toolkit`, `Create reusable resources based on “${project.title}”. ${project.summary}`, toolkitChecklist),
    ],
  };
}

export const PROJECTS: Record<string, ProjectBrief> = Object.fromEntries(
  Object.entries(PROJECT_BRIEFS).map(([id, project]) => [id, withProjectOptions(project)]),
);
