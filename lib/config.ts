import type { DomainId } from "./types";

/** Working brand name. Replace once the real brand is cleared (domain, handles, trademark). */
export const APP_NAME = "Pathfinder";
export const APP_TAGLINE = "Skill-based learning paths in tech that adapt when you fall behind.";

export interface DomainInfo {
  title: string;
  blurb: string;
  forWho: string;
  roles: string[];
  hasSpecializations: boolean;
  /** Gradient used for this track's icon chips and hero. */
  from: string;
  to: string;
}

export const DOMAINS: Record<DomainId, DomainInfo> = {
  cybersecurity: {
    title: "Cybersecurity",
    blurb: "Defend systems or break them ethically. SOC analyst and penetration testing paths.",
    forWho: "Curious problem solvers who like understanding how things break and how to protect them.",
    roles: ["SOC Analyst", "Penetration Tester", "Security Engineer", "Incident Responder"],
    hasSpecializations: true,
    from: "#4f46e5",
    to: "#7c3aed",
  },
  web: {
    title: "Web Development",
    blurb: "Build and ship modern full-stack apps with JavaScript, React, Node.js and SQL.",
    forWho: "Builders who want to turn ideas into working products people can open in a browser.",
    roles: ["Frontend Developer", "Backend Developer", "Full-Stack Developer"],
    hasSpecializations: false,
    from: "#0891b2",
    to: "#2563eb",
  },
  data: {
    title: "Data & AI",
    blurb: "Analyze data, build machine learning models and tell stories with evidence.",
    forWho: "Analytical learners who enjoy patterns, numbers and answering questions with data.",
    roles: ["Data Analyst", "Machine Learning Engineer", "Data Scientist"],
    hasSpecializations: false,
    from: "#059669",
    to: "#0d9488",
  },
  cloud: {
    title: "Cloud & DevOps",
    blurb: "Deploy, scale and monitor software with containers, Kubernetes and infrastructure as code.",
    forWho: "Systems-minded learners who care about reliability, automation and how software runs in production.",
    roles: ["DevOps Engineer", "Cloud Engineer", "Site Reliability Engineer", "Platform Engineer"],
    hasSpecializations: false,
    from: "#ea580c",
    to: "#dc2626",
  },
  design: {
    title: "UI/UX Design",
    blurb: "Research users, design intuitive interfaces and build a portfolio of real case studies.",
    forWho: "Visual thinkers who want to design products that are useful, usable and accessible.",
    roles: ["UI Designer", "UX Designer", "Product Designer", "UX Researcher"],
    hasSpecializations: false,
    from: "#db2777",
    to: "#9333ea",
  },
  mobile: {
    title: "Mobile Development",
    blurb: "Build and publish cross-platform iOS and Android apps with React Native and Expo.",
    forWho: "Builders who want their product in people's pockets, on both iPhone and Android.",
    roles: ["Mobile Developer", "React Native Engineer", "Cross-Platform Engineer"],
    hasSpecializations: false,
    from: "#2563eb",
    to: "#4f46e5",
  },
  genai: {
    title: "Generative AI Engineering",
    blurb: "Build real products with large language models: prompting, RAG, agents and evaluation.",
    forWho: "Developers who want to ship reliable AI features instead of only experimenting with chatbots.",
    roles: ["AI Engineer", "LLM Application Developer", "Prompt Engineer", "AI Product Engineer"],
    hasSpecializations: false,
    from: "#7c3aed",
    to: "#c026d3",
  },
  gamedev: {
    title: "Game Development",
    blurb: "Design and build playable 2D and 3D games with Unity and Godot, then ship them.",
    forWho: "Creative programmers who want to turn game ideas into finished, playable projects.",
    roles: ["Gameplay Programmer", "Game Developer", "Technical Designer", "Indie Developer"],
    hasSpecializations: false,
    from: "#16a34a",
    to: "#ca8a04",
  },
  qa: {
    title: "Software QA & Test Automation",
    blurb: "Test web and API applications, automate reliable checks and help teams ship with confidence.",
    forWho: "Detail-oriented problem solvers who enjoy finding edge cases and improving how software is built.",
    roles: ["QA Analyst", "Software Test Engineer", "QA Automation Engineer", "SDET"],
    hasSpecializations: false,
    from: "#0f766e",
    to: "#0e7490",
  },
  dataengineering: {
    title: "Data Engineering",
    blurb: "Build dependable pipelines and data platforms that make analytics and AI possible.",
    forWho: "Systems-minded learners who like SQL, automation and making messy data useful at scale.",
    roles: ["Data Engineer", "Analytics Engineer", "ETL Developer", "Data Platform Engineer"],
    hasSpecializations: false,
    from: "#0369a1",
    to: "#4f46e5",
  },
  itsupport: {
    title: "IT Support & Systems Administration",
    blurb: "Troubleshoot computers, support users and operate Windows, Linux and networked systems.",
    forWho: "Helpful, curious troubleshooters who want a practical starting point in IT operations.",
    roles: ["IT Support Technician", "Help Desk Analyst", "Systems Administrator", "Network Support Technician"],
    hasSpecializations: false,
    from: "#b45309",
    to: "#c2410c",
  },
  networkengineering: {
    title: "Network Engineering",
    blurb: "Design, configure and troubleshoot the networks that connect users, systems and cloud services.",
    forWho: "Curious troubleshooters who enjoy protocols, logical problem solving and reliable infrastructure.",
    roles: ["Network Engineer", "Network Administrator", "NOC Engineer", "Network Automation Engineer"],
    hasSpecializations: false,
    from: "#0284c7",
    to: "#0f766e",
  },
  embedded: {
    title: "Embedded Systems & IoT",
    blurb: "Build firmware and connected devices that sense, compute and interact with the physical world.",
    forWho: "Hands-on builders who like both software and hardware and enjoy making devices work reliably.",
    roles: ["Embedded Software Engineer", "Firmware Engineer", "IoT Developer", "Embedded Test Engineer"],
    hasSpecializations: false,
    from: "#334155",
    to: "#0f766e",
  },
  productmanagement: {
    title: "Technical Product Management",
    blurb: "Find user problems worth solving and guide teams from discovery through delivery and measurement.",
    forWho: "Clear communicators who enjoy understanding users, making trade-offs and coordinating teams.",
    roles: ["Associate Product Manager", "Technical Product Manager", "Product Owner", "Product Analyst"],
    hasSpecializations: false,
    from: "#c026d3",
    to: "#7c3aed",
  },
  businessanalysis: {
    title: "Business Analysis",
    blurb: "Discover business needs, model processes and turn requirements into clear, testable outcomes.",
    forWho: "Structured communicators who enjoy solving problems, asking good questions and aligning teams.",
    roles: ["Business Analyst", "Systems Analyst", "Requirements Analyst", "Process Analyst"],
    hasSpecializations: false,
    from: "#0f766e",
    to: "#2563eb",
  },
  digitalmarketing: {
    title: "Digital Marketing",
    blurb: "Reach the right audiences through content, search and campaigns, then measure what drives results.",
    forWho: "Creative and analytical learners who enjoy understanding audiences and testing ideas.",
    roles: ["Digital Marketing Specialist", "SEO Specialist", "Performance Marketer", "Content Strategist"],
    hasSpecializations: false,
    from: "#e11d48",
    to: "#f97316",
  },
  graphicdesign: { title: "Graphic Design", blurb: "Create clear visual identities and polished graphics for print and digital channels.", forWho: "Visual thinkers who enjoy combining creativity with communication and craft.", roles: ["Graphic Designer", "Brand Designer", "Visual Designer", "Production Designer"], hasSpecializations: false, from: "#7c3aed", to: "#ec4899" },
  videoediting: { title: "Video Editing", blurb: "Shape footage, sound and motion into engaging, production-ready stories.", forWho: "Storytellers who enjoy pacing, detail and bringing raw footage to life.", roles: ["Video Editor", "Content Editor", "Post-production Assistant", "Motion Editor"], hasSpecializations: false, from: "#0f172a", to: "#0891b2" },
  humanresources: { title: "Human Resources", blurb: "Support the employee lifecycle through thoughtful hiring, development and people operations.", forWho: "People-focused organizers who value fairness, communication and responsible decisions.", roles: ["HR Coordinator", "Recruiter", "People Operations Specialist", "Learning and Development Coordinator"], hasSpecializations: false, from: "#16a34a", to: "#0f766e" },
  projectmanagement: { title: "Project Management", blurb: "Plan and deliver projects with clear scope, realistic schedules and measurable outcomes.", forWho: "Organized collaborators who enjoy turning goals into coordinated work.", roles: ["Project Coordinator", "Project Manager", "Delivery Manager", "PMO Analyst"], hasSpecializations: false, from: "#d97706", to: "#b91c1c" },
  grc: { title: "IT Governance, Risk & Compliance", blurb: "Help organizations understand cyber risk, apply security controls and demonstrate responsible compliance.", forWho: "Structured thinkers who enjoy connecting security, business decisions, policy and evidence.", roles: ["GRC Analyst", "IT Risk Analyst", "Security Compliance Analyst", "Third-Party Risk Analyst"], hasSpecializations: false, from: "#0f766e", to: "#4338ca" },
  databaseadmin: { title: "Database Administration", blurb: "Operate secure, reliable PostgreSQL databases through thoughtful design, recovery and performance tuning.", forWho: "Careful problem solvers who like data structure, reliability and measurable troubleshooting.", roles: ["Database Administrator", "PostgreSQL Administrator", "Database Reliability Engineer", "SQL Developer"], hasSpecializations: false, from: "#0369a1", to: "#0891b2" },
  technicalwriting: { title: "Technical Writing", blurb: "Turn complex products and processes into clear documentation people can use and trust.", forWho: "Curious communicators who enjoy learning technical topics and explaining them clearly.", roles: ["Technical Writer", "Documentation Engineer", "API Technical Writer", "Developer Educator"], hasSpecializations: false, from: "#b45309", to: "#2563eb" },
  threed: { title: "3D Modeling & Animation", blurb: "Create production-ready 3D models, materials, lighting and animation with Blender.", forWho: "Visual builders who enjoy shaping objects, scenes and motion in three dimensions.", roles: ["3D Artist", "3D Modeler", "3D Animator", "Product Visualization Artist"], hasSpecializations: false, from: "#7c3aed", to: "#db2777" },
  blockchain: { title: "Blockchain & Web3 Development", blurb: "Design, test and audit smart contracts and decentralized apps on EVM networks.", forWho: "Developers who care about cryptography, immutable state and secure decentralized protocols.", roles: ["Smart Contract Developer", "Web3 Engineer", "Solidity Developer", "Protocol Engineer"], hasSpecializations: false, from: "#4338ca", to: "#0284c7" },
  mlops: { title: "MLOps & AI Infrastructure", blurb: "Package, deploy, monitor and scale machine learning models reliably in production.", forWho: "Engineers who enjoy bridging machine learning, containers, automation and reliability.", roles: ["MLOps Engineer", "ML Platform Engineer", "AI Infrastructure Engineer", "ML Reliability Engineer"], hasSpecializations: false, from: "#0f766e", to: "#2563eb" },
  automation: { title: "Workflow & AI Automation", blurb: "Connect apps, APIs, webhooks and AI agents to automate real business operations.", forWho: "Practical builders who love eliminating repetitive manual work with reliable workflows.", roles: ["Automation Engineer", "No-Code Developer", "AI Workflow Specialist", "Operations Technologist"], hasSpecializations: false, from: "#ea580c", to: "#db2777" },
  robotics: { title: "Robotics & ROS 2 Engineering", blurb: "Build, simulate and navigate autonomous robotic systems using ROS 2, sensors and Gazebo.", forWho: "Engineers who want software to sense, plan and move physical or simulated robots.", roles: ["Robotics Software Engineer", "ROS 2 Developer", "Autonomy Engineer", "Simulation Engineer"], hasSpecializations: false, from: "#0f172a", to: "#059669" },
  spatial: { title: "AR/VR & Spatial Computing", blurb: "Build interactive augmented and virtual reality experiences with WebXR and OpenXR.", forWho: "Creative developers who want to design and optimize computing in 3D space.", roles: ["XR Developer", "Spatial Computing Engineer", "WebXR Developer", "AR/VR Prototyper"], hasSpecializations: false, from: "#9333ea", to: "#0891b2" },
  solutionseng: { title: "Solutions Engineering & Pre-Sales", blurb: "Lead technical discovery, build proof-of-concept demos and architect customer solutions.", forWho: "Technical communicators who enjoy solving customer architecture problems and guiding adoption.", roles: ["Solutions Engineer", "Sales Engineer", "Technical Account Manager", "Pre-Sales Architect"], hasSpecializations: false, from: "#b45309", to: "#4f46e5" },
};
