/** Content for the founder page. Edit here; the page and the navbar avatar both read from this file. */
export const FOUNDER = {
  slug: "/cofounder",
  name: "Ahmed Mahmoud Mohamed Elbarram",
  shortName: "Ahmed Elbarram",
  title: "Founder & CEO of Pathfinder",
  tagline: "Cybersecurity enthusiast",
  photo: "/team/ahmed.jpg",
  avatar: "/team/ahmed-avatar.jpg",
  photoAlt: "Portrait of Ahmed Elbarram, founder of Pathfinder",
  about: [
    "I am an Information Technology student with a strong passion for Cybersecurity, Software Development, and emerging technologies.",
    "I am the Founder and CEO of Pathfinder, a platform dedicated to helping students explore technology career paths, discover their interests, and build structured learning journeys.",
    "My interests include Web Security, Penetration Testing, Ethical Hacking, Python Programming, and Network Security. I am passionate about continuous learning, problem-solving, and building technology solutions that create real value.",
  ],
  vision: "My vision is to make technology education more accessible, structured, and easier to navigate for everyone.",
  story: [
    "Pathfinder was created with one main goal: to help students who are entering the world of Computer Science and Information Technology find their direction. Many students struggle to choose the right career path because they don't have enough knowledge about the different technology fields, what each track involves, or where to start. We wanted to solve this problem by creating a platform that makes exploring technology careers easier, clearer, and more accessible.",
    "Through Pathfinder, students can explore a wide range of technology tracks and find everything they need to begin their journey. Each track provides structured learning roadmaps, essential skills, recommended resources, practical guidance, and a clear timeline that helps students understand what to learn, how to learn it, and how long it may take to reach their goals. Our vision is to turn confusion into clarity and help students move from curiosity to real skills through organized and guided learning experiences.",
  ],
  skills: [
    {
      group: "Cybersecurity",
      featured: true,
      items: [
        "Cybersecurity Fundamentals", "Web Application Security", "Web Penetration Testing", "Ethical Hacking",
        "OWASP Top 10", "Vulnerability Assessment", "Network Security", "Reconnaissance & Information Gathering",
        "API Security Fundamentals",
      ],
    },
    { group: "Programming & Development", items: ["Python", "C++", "HTML5", "CSS3", "JavaScript", "PHP", "SQL & Database Fundamentals"] },
    {
      group: "Systems & Networking",
      items: ["Linux Fundamentals", "Windows Fundamentals", "Computer Networking", "Network Administration", "Red Hat System Administration", "Network Troubleshooting"],
    },
    { group: "Tools & Technologies", items: ["Kali Linux", "Burp Suite", "Wireshark", "VMware", "Git & GitHub"] },
  ],
  links: [
    { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/ahmed-mahmoud-228142449/" },
    { id: "github", label: "GitHub", href: "https://github.com/ahmedalbarram" },
    { id: "x", label: "X (Twitter)", href: "https://x.com/AhmedAlbar67277" },
    { id: "facebook", label: "Facebook", href: "https://www.facebook.com/share/1DYzZkmK5a/" },
    { id: "email", label: "Email", href: "mailto:albarramahmed8@gmail.com", display: "albarramahmed8@gmail.com" },
  ],
} as const;

export type FounderLinkId = (typeof FOUNDER.links)[number]["id"];
