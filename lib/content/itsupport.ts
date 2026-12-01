import type { Skill } from "../types";
import { r } from "./helpers";

export const IT_SUPPORT_SKILLS: Omit<Skill, "domain">[] = [
  {
    id: "itsupport-troubleshooting", title: "IT support and troubleshooting",
    summary: "Triage user issues, ask useful questions and work through a repeatable diagnostic process.",
    outcome: "Resolve a common desktop issue and write a clear ticket with cause and resolution.",
    topics: ["Intake and impact assessment", "Reproduce and isolate a problem", "Ticket notes and handoff", "Escalation and user communication"],
    hours: 12, phase: "foundations", track: "core", foundational: true, prerequisites: [],
    resources: [r("Google IT Support Certificate overview", "https://www.coursera.org/professional-certificates/google-it-support", "course", "paid"), r("CompTIA A+ certification", "https://www.comptia.org/certifications/a", "docs", "paid")],
  },
  {
    id: "itsupport-computer-fundamentals", title: "Computer hardware and operating systems",
    summary: "Recognize core PC components and understand how an operating system uses them.",
    outcome: "Diagnose common boot, storage, memory and peripheral problems.",
    topics: ["CPU, memory and storage", "Boot process and firmware", "Drivers and peripherals", "Backups and recovery"],
    hours: 14, phase: "foundations", track: "core", foundational: true, prerequisites: [],
    resources: [r("CompTIA A+ certification", "https://www.comptia.org/certifications/a", "docs", "paid"), r("Microsoft Learn: Windows client", "https://learn.microsoft.com/en-us/windows/", "docs", "free")],
  },
  {
    id: "itsupport-networking", title: "Networking for IT support",
    summary: "Understand the connectivity basics needed to diagnose user and device problems.",
    outcome: "Trace a device connection and troubleshoot DNS, addressing and gateway issues.",
    topics: ["IP addresses and subnet basics", "DHCP, DNS and default gateways", "Wi-Fi and Ethernet", "Ping, tracert and nslookup"],
    hours: 18, phase: "foundations", track: "core", foundational: true, prerequisites: [],
    resources: [r("Cisco Skills for All: Networking Basics", "https://skillsforall.com/course/networking-basics", "course", "free"), r("Cloudflare: Network Layers (OSI)", "https://developers.cloudflare.com/fundamentals/reference/network-layers/", "docs", "free")],
  },
  {
    id: "itsupport-windows-admin", title: "Windows administration and endpoint support",
    summary: "Manage Windows settings, accounts, updates and common workstation policies.",
    outcome: "Set up a secure Windows workstation and resolve common account and update issues.",
    topics: ["Local users and groups", "Services and event logs", "Updates and device management", "Remote assistance basics"],
    hours: 18, phase: "practice", track: "core", prerequisites: ["itsupport-computer-fundamentals", "itsupport-networking"],
    resources: [r("Microsoft Learn: Windows client", "https://learn.microsoft.com/en-us/windows/", "docs", "free"), r("Windows troubleshooting documentation", "https://learn.microsoft.com/en-us/troubleshoot/windows-client/", "docs", "free")],
  },
  {
    id: "itsupport-linux-admin", title: "Linux administration essentials",
    summary: "Use the shell to inspect a system, manage users and resolve service issues.",
    outcome: "Administer a Linux workstation or server and collect useful troubleshooting evidence.",
    topics: ["Shell navigation and files", "Users, groups and permissions", "Processes and systemd services", "Logs and package updates"],
    hours: 18, phase: "practice", track: "core", prerequisites: ["itsupport-computer-fundamentals", "itsupport-networking"],
    resources: [r("Ubuntu Server documentation", "https://documentation.ubuntu.com/server/", "docs", "free"), r("Linux Journey", "https://linuxjourney.com", "course", "free")],
  },
  {
    id: "itsupport-identity-security", title: "Identity, access and endpoint security",
    summary: "Protect accounts and devices with sensible access controls and repeatable security practices.",
    outcome: "Apply least privilege, secure sign-in and a basic endpoint response checklist.",
    topics: ["Identity and access concepts", "MFA and account recovery", "Least privilege and permissions", "Patch, antivirus and incident reporting"],
    hours: 16, phase: "specialization", track: "core", prerequisites: ["itsupport-windows-admin", "itsupport-networking"],
    resources: [r("Microsoft Learn: identity fundamentals", "https://learn.microsoft.com/en-us/training/paths/describe-concepts-of-security-compliance-identity/", "course", "free"), r("CISA: Secure Our World", "https://www.cisa.gov/secure-our-world", "docs", "free")],
  },
  {
    id: "itsupport-automation", title: "Support automation with PowerShell",
    summary: "Automate repetitive workstation checks and produce consistent reports.",
    outcome: "Write a PowerShell script that checks device health and exports a support report.",
    topics: ["PowerShell commands and pipelines", "Variables, loops and functions", "Querying services and event logs", "Safe scripts and structured output"],
    hours: 16, phase: "specialization", track: "core", prerequisites: ["itsupport-windows-admin"],
    resources: [r("Microsoft Learn: PowerShell", "https://learn.microsoft.com/en-us/powershell/", "docs", "free"), r("PowerShell documentation", "https://learn.microsoft.com/en-us/powershell/scripting/overview", "docs", "free")],
  },
  {
    id: "itsupport-portfolio", title: "Portfolio: run a small IT service desk",
    summary: "Demonstrate a practical support workflow with documented troubleshooting and automation.",
    outcome: "Publish a runbook, sample ticket set, network troubleshooting guide and support script.",
    topics: ["Create a small lab environment", "Write reusable support runbooks", "Document sample incidents", "Publish a health-check script"],
    hours: 24, phase: "portfolio", track: "core", prerequisites: ["itsupport-identity-security", "itsupport-automation"],
    resources: [r("GitHub Skills", "https://skills.github.com", "course", "free"), r("Microsoft Learn: PowerShell", "https://learn.microsoft.com/en-us/powershell/", "docs", "free")],
  },
];
