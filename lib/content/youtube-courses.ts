import type { DomainId, Resource } from "../types";

type YouTubeCourse = Pick<Resource, "title" | "url"> & { skillId: string };

/** Arabic YouTube courses matched to the most relevant skill in each learning track. */
export const YOUTUBE_COURSES: Partial<Record<DomainId, YouTubeCourse[]>> = {
  cybersecurity: [
    { skillId: "security-concepts", title: "Cyber Security Essentials — Arabic course by Mostafa Yahia", url: "https://www.youtube.com/playlist?list=PLdUDP-atVHBpsvwINVbfbPAasnQnuCxGk" },
    { skillId: "logs-siem", title: "CompTIA Security+ — full Arabic course", url: "https://www.youtube.com/playlist?list=PLLlr6jKKdyK0G8jXNlL-tHR-7FO4vgXkb" },
  ],
  web: [
    { skillId: "web-html-css", title: "Elzero Web School — HTML course in Arabic", url: "https://www.youtube.com/playlist?list=PLDoPjvoNmBAw_t_XWUFbBX-c9MafPk9ji" },
    { skillId: "web-react", title: "React course in Arabic — Unique Coderz", url: "https://www.youtube.com/playlist?list=PLtFbQRDJ11kEjXWZmwkOV-vfXmrEEsuEW" },
  ],
  data: [
    { skillId: "data-python", title: "Codezilla — Python course in Arabic", url: "https://www.youtube.com/playlist?list=PLuXY3ddo_8nzrO74UeZQVZOb5-wIS6krJ" },
    { skillId: "data-sql", title: "Learn SQL in Arabic — Mohamed El-Desouky", url: "https://www.youtube.com/playlist?list=PL85D9FC9DFD6B9484" },
    { skillId: "data-ml", title: "Machine Learning — Hesham Asem (Arabic playlist)", url: "https://www.youtube.com/playlist?list=PL6-3IRz2XF5Vf1RAHyBo4tRzT8lEavPhR" },
  ],
  cloud: [
    { skillId: "cloud-fundamentals", title: "AWS Cloud Practitioner Essentials — Arabic course (Saleh Saad)", url: "https://www.youtube.com/playlist?list=PLLlr6jKKdyK2n-WUiCa8IKx7sdL1hYKKD" },
    { skillId: "cloud-containers", title: "Docker — Arabic course", url: "https://www.youtube.com/playlist?list=PLX1bW_GeBRhDkTf_jbdvBbkHs2LCWVeXZ" },
    { skillId: "cloud-kubernetes", title: "Kubernetes — Arabic course", url: "https://www.youtube.com/playlist?list=PLX1bW_GeBRhDCHijCrMO5F-oHg52rRBpl" },
  ],
  design: [
    { skillId: "design-figma", title: "Y7ia UIUX — complete Figma course in Arabic", url: "https://www.youtube.com/watch?v=IxLBphARNLg" },
  ],
  mobile: [
    { skillId: "mobile-react-native", title: "CodeX بالعربي — React Native full course", url: "https://www.youtube.com/watch?v=OhCXgIunLb4" },
  ],
  genai: [
    { skillId: "genai-llm-apps", title: "Moaz Eldegwy — Generative AI, LLMs, RAG and agents (Arabic course)", url: "https://www.youtube.com/playlist?list=PLJPHGJXaIimE" },
  ],
  gamedev: [
    { skillId: "game-engine", title: "Unity — Arabic course: build a 2D game", url: "https://www.youtube.com/playlist?list=PLltZRmsFXWnLp98IIM1CISQYWowq87YSp" },
  ],
  qa: [
    { skillId: "qa-testing-foundations", title: "Software Testing Course in Arabic", url: "https://www.youtube.com/playlist?list=PLzNfs-3kBUJllCa8_6pLYDMnIlg6Lfvu4" },
  ],
  dataengineering: [
    { skillId: "dataeng-transform", title: "FaslaTech — DBT and data engineering course in Arabic", url: "https://www.youtube.com/watch?v=RdiOhhHIAmI" },
    { skillId: "dataeng-sql", title: "ITI — SQL course in Arabic", url: "https://www.youtube.com/playlist?list=PLSGEGD0dbMKrvd5ppnyFLm7q3xEH97T-t" },
  ],
  itsupport: [
    { skillId: "itsupport-troubleshooting", title: "CompTIA A+ — Arabic course by Eng. Ahmad Al-Mashaikh", url: "https://www.youtube.com/playlist?list=PLLlr6jKKdyK2i60473jKolHvnZ359EbWf" },
    { skillId: "itsupport-linux-admin", title: "Linux Administration — Arabic course by Eng. Mohamed Tanany", url: "https://www.youtube.com/playlist?list=PLLlr6jKKdyK0Cc3Bm-3kFutfwIgMlgcT9" },
  ],
  networkengineering: [
    { skillId: "network-basics", title: "CCNA 200-301 — full Arabic course by CloudKode", url: "https://www.youtube.com/playlist?list=PLZmPGUyBFvUrvoa-NYzcUWFpxoZR11id_" },
  ],
  embedded: [
    { skillId: "embedded-c", title: "Embedded C — Arabic course", url: "https://www.youtube.com/playlist?list=PLoiqjtgvXf9cgQbnEyRpT8FmtAZHUHG2O" },
    { skillId: "embedded-microcontrollers", title: "Embedded Systems Diploma — complete Arabic playlist", url: "https://www.youtube.com/playlist?list=PLoiqjtgvXf9e2VJk8GWEXwECPM_7JRwkE" },
  ],
  productmanagement: [
    { skillId: "pm-product-thinking", title: "Product Management — Arabic training session: product basics", url: "https://www.youtube.com/watch?v=F5gzpgAi-tY" },
  ],
  businessanalysis: [
    { skillId: "ba-fundamentals", title: "Business Analysis — full Arabic course by Mohammed El Nenaey", url: "https://www.youtube.com/watch?v=I3TJE5VOsuE" },
    { skillId: "ba-requirements", title: "Business Analysis — Arabic lessons and requirements techniques", url: "https://www.youtube.com/channel/UCAVJ2O4FfMEqDuaqKTJY53g" },
  ],
  digitalmarketing: [
    { skillId: "dm-fundamentals", title: "Digital Marketing — Arabic course playlists by Baher Hafez", url: "https://www.youtube.com/@BaherHafez1/playlists" },
    { skillId: "dm-paid-campaigns", title: "Google Ads — Arabic paid search course introduction", url: "https://www.youtube.com/watch?v=PY1dsLm8pfQ" },
  ],
  graphicdesign: [
    { skillId: "gd-foundations", title: "Graphic Design basics and Arabic course recommendations", url: "https://www.youtube.com/watch?v=6EIKkW5H9p4" },
    { skillId: "gd-illustrator", title: "Arabic Illustrator course playlists — Mohamed Khayal", url: "https://www.youtube.com/@MohamedKhayal/playlists" },
  ],
  videoediting: [
    { skillId: "ve-editing", title: "Adobe Premiere Pro — complete Arabic course", url: "https://www.youtube.com/@AmrAtallah/playlists" },
  ],
  humanresources: [
    { skillId: "hr-foundations", title: "HR بالعربي — beginner lessons", url: "https://www.youtube.com/@MohamedshazlyHR/playlists" },
  ],
  projectmanagement: [
    { skillId: "prjm-foundations", title: "Project Management — Arabic course by Dr. Mohammed Al-Ameri", url: "https://mohammedaameri.com/youtubeList/1" },
  ],
  grc: [
    { skillId: "grc-foundations", title: "مقدمة برنامج الحوكمة وإدارة المخاطر والامتثال — GRC Introduction", url: "https://www.youtube.com/watch?v=wxY_y3eNIK8" },
    { skillId: "grc-foundations", title: "GRC بالعربي — شرح إضافي", url: "https://www.youtube.com/watch?v=AKhqGtHb6A4" },
    { skillId: "grc-risk-assessment", title: "تعلّم GRC بالممارسة — risk assessment case study", url: "https://www.youtube.com/watch?v=G3VRbphK7gs" },
  ],
  databaseadmin: [
    { skillId: "dba-sql-postgres", title: "دورة PostgreSQL كاملة بالعربي — SQL and database basics", url: "https://www.youtube.com/watch?v=P0G8ibn6k7E" },
    { skillId: "dba-performance", title: "PostgreSQL from beginner to advanced — Arabic course", url: "https://www.youtube.com/watch?v=CMnlE_BF634" },
  ],
  technicalwriting: [
    { skillId: "tw-writing-foundations", title: "الكتابة التقنية بالعربية — Technical Writing introduction", url: "https://www.youtube.com/watch?v=-AePS8kbWbk" },
    { skillId: "tw-writing-foundations", title: "الكتابة التقنية — مشاهدة على YouTube", url: "https://www.youtube.com/watch?v=qv6ZE2_kkHs" },
    { skillId: "tw-procedures-tutorials", title: "Technical Writing / الكتابة التقنية — Arabic lesson", url: "https://www.youtube.com/watch?v=nOWMRe3PEcs" },
  ],
  threed: [
    { skillId: "3d-blender-foundations", title: "بلندر للمبتدئين — كورس من الصفر", url: "https://www.youtube.com/watch?v=GqjFkVsIxxw" },
  ],
};

export const youtubeCoursesForSkill = (skillId: string): Resource[] =>
  Object.values(YOUTUBE_COURSES)
    .flat()
    .filter((course) => course.skillId === skillId)
    .map(({ title, url }) => ({ title, url, kind: "video", cost: "free", language: "ar", lastVerified: null }));
