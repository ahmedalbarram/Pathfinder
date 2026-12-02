"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
export type Lang = "en" | "ar";
const STORAGE_KEY = "pf-lang";

// ─── Translations ─────────────────────────────────────────────────────────────
export const T = {
  en: {
    // ── Header / Nav ──────────────────────────────────────────────────────────
    nav: {
      tracks: "Tracks",
      myPath: "My paths",
      login: "Log in",
      signup: "Sign up",
      logout: "Log out",
      account: "Account",
      meetFounder: "Meet the founder",
    },

    // ── Home page ─────────────────────────────────────────────────────────────
    home: {
      badge: (tracks: number) => `${tracks} tracks · evidence-based progress · adaptive weekly plan`,
      headline1: "Stop collecting courses.",
      headline2: "Start finishing a path.",
      subtitle: "Structured, dependency-aware roadmaps with adaptive weekly pacing and verified projects.",
      cta1: "Build my path",
      cta2: "Explore tracks",
      free: "Free. Takes about a minute. No account needed to start.",
      statTracks: "career tracks",
      statSkills: "skills mapped",
      statResources: "curated resources",
      tracksTitle: "Choose your track",
      tracksBlurb: "Each track is a full roadmap from first lesson to portfolio.",
      viewRoadmap: "View roadmap",
      whyTitle: "Built to get you to the finish",
      howTitle: "How it works",
      ctaTitle: "Ready to pick a path?",
      ctaBody: "It takes about a minute and you can change your mind later.",
      ctaCreateAccount: "Create an account",
      steps: [
        { title: "Tell us where you are", body: "Your field, your level and the hours you can study each week." },
        { title: "Get a dependency-aware path", body: "Skills are ordered by what depends on what, so you never study advanced topics too early." },
        { title: "Prove it, then move on", body: "Complete a skill by showing what you learned. If you fall behind, the plan reschedules itself." },
      ],
      features: [
        { title: "Dependency-aware roadmaps", body: "Every skill lists what it needs and what it unlocks." },
        { title: "A plan that adapts", body: "Fall behind and the remaining weeks are recalculated for you." },
        { title: "Evidence, not checkboxes", body: "You write what you learned or built before a skill counts as done." },
        { title: "Portfolio at the end", body: "Every track finishes with projects you can show to employers." },
      ],
    },

    // ── Footer ────────────────────────────────────────────────────────────────
    footer: {
      tagline: "Structured, evidence-based learning paths for tech careers.",
      meetFounder: "Meet the founder",
      disclaimer: "Resources are suggestions and are being reviewed. Completing a path does not guarantee a job.",
    },

    // ── Onboarding ────────────────────────────────────────────────────────────
    onboarding: {
      title: "Build your",
      titleHighlight: "learning path",
      subtitle: "Answer a few questions and we will design your plan. You can start over any time.",
      yourPlan: "Your plan",
      skills: "skills",
      total: "total",
      weeks: "weeks",
      startsWith: "Your path starts with",
      moreSkills: (n: number) => `+ ${n} more skills`,
      back: "Back",
      continue: "Continue",
      createPath: "Create my path",
      steps: ["Field", "Level", "Pace", "Focus"],
      fieldLegend: "Which field do you want to learn?",
      fieldDesc: "Pick the track you want to build a career in.",
      levelLegend: "What is your current level?",
      levelDesc: "Beginners start from the foundations. Otherwise we skip them.",
      paceLegend: "How many hours per week can you study?",
      paceDesc: "Be realistic. A steady pace beats a heroic week.",
      focusLegend: "What interests you most?",
      focusDesc: "Choose a direction or try both before deciding.",
      levels: [
        { value: "beginner", label: "Complete beginner", hint: "Starting from zero" },
        { value: "intermediate", label: "I know the basics", hint: "Skip the foundations" },
      ],
      paces: [
        { value: 4, label: "4 hours", hint: "Light and steady" },
        { value: 8, label: "8 hours", hint: "A solid routine" },
        { value: 12, label: "12 hours", hint: "Fast progress" },
        { value: 20, label: "20 hours", hint: "Intensive" },
      ],
      tracks: [
        { value: "undecided", label: "Not sure yet", hint: "Try both defense and offense, then decide" },
        { value: "soc", label: "Defense and incident response", hint: "SOC analyst path" },
        { value: "pentest", label: "Ethical hacking", hint: "Penetration testing path" },
      ],
    },

    // ── Dashboard ─────────────────────────────────────────────────────────────
    dashboard: {
      title: "Dashboard",
      pathsEyebrow: "Your learning space",
      pathsDescription: "Keep all your learning tracks together and continue any time.",
      addPath: "Add another path",
      activePath: "Active",
      continuePath: "Continue this path",
      viewingPath: "Currently viewing",
      pathSkills: (done: number, total: number) => `${done} of ${total} skills`,
      welcomeBack: (name: string) => `Welcome back, ${name}`,
      yourPath: (track: string) => `Your ${track} path`,
      level: { beginner: "Beginner", intermediate: "Intermediate" },
      hoursPerWeek: (h: number) => `${h} hours per week`,
      skillsComplete: (done: number, total: number) => `${done} of ${total} skills complete`,
      assessmentsPassed: (passed: number, total: number) => `${passed} of ${total} phase quizzes passed`,
      weeksLeft: "weeks left at your pace",
      currentWeek: "current week of your plan",
      focusWeek: (w: number) => `Focus for week ${w}`,
      allDone: "You completed every skill. Polish your portfolio and start applying.",
      behind: "Some skills are behind schedule. That is normal. Reschedule and we will recalculate the remaining plan.",
      reschedule: "Reschedule remaining skills",
      complete: (done: number, total: number) => `${done}/${total} complete`,
      disclaimer: "Resources are suggestions and are being reviewed. Completing a path does not guarantee a job. Progress is saved in this browser only.",
      startOver: "Start over",
      confirmReset: "This deletes your path and progress. Continue?",
      loading: "Loading your path…",
    },

    quiz: {
      phaseNames: { foundations: "Foundations", practice: "Hands-on practice", specialization: "Specialization", portfolio: "Portfolio" },
      label: "Phase check",
      instructions: "Answer 15 questions to check what you learned. Get at least 10 correct to unlock the next phase.",
      questionsLabel: "questions",
      passMark: "10 correct to pass",
      readyLabel: "Knowledge check",
      readyTitle: "Ready to test your progress?",
      oneQuestionAtTime: "Take your time. Answer one question at a time, move between questions freely, and review your choices before submitting.",
      minimumScore: "Minimum score",
      currentPhase: "Current phase",
      answeredCount: (answered: number, total: number) => `${answered} of ${total} answered`,
      previous: "Previous",
      next: "Next question",
      reviewTitle: "Review your answers",
      yourAnswer: "Your answer",
      correctAnswer: "Correct answer",
      start: "Start quiz",
      submit: "Check my answers",
      retry: "Try again",
      back: "Back to my path",
      continue: "Continue to the next phase",
      question: (n: number, total: number) => `Question ${n} of ${total}`,
      choose: "Choose one answer",
      correct: "Correct",
      incorrect: "Not quite",
      explanation: "Why this is the answer",
      passedTitle: "Phase passed",
      finishTrack: "View my portfolio",
      passedBody: (score: number, total: number) => `You got ${score} out of ${total}. The next phase is now open.`,
      failedTitle: "Keep practicing",
      failedBody: (score: number, total: number) => `You got ${score} out of ${total}. Review the phase and try again; your progress is saved.`,
      lockedTitle: "This phase is locked",
      lockedBody: "Pass the previous phase quiz to continue along this path.",
      finishSkills: "Complete every skill in this phase with evidence before taking its quiz.",
      noPath: "Create a learning path first to take phase quizzes.",
      wrongPath: "This quiz is not part of your current learning path.",
      attempts: (n: number) => `${n} attempt${n === 1 ? "" : "s"}`,
      scoreLabel: "Best score",
      lockedPhase: "Pass the previous phase quiz to unlock this phase.",
      finishPhase: "Complete every skill above with evidence to unlock this phase quiz.",
      takeQuiz: "Skills complete — take the phase quiz to unlock what comes next.",
      passedScore: (score: number, attempts: number) => `Phase quiz passed · best ${score}/15 · ${attempts} attempt${attempts === 1 ? "" : "s"}`,
      takeAction: "Take phase quiz",
    },

    trackPreview: {
      eyebrow: "Before you choose",
      heading: (track: string) => `Explore ${track}`,
      description: "Watch this short Arabic introduction to understand what the field involves, then decide if it fits you.",
      videoLabel: "Arabic introduction",
      openYoutube: "Open video on YouTube",
      videoFallback: "If playback is unavailable here, open the video directly on YouTube.",
      rolesLabel: "Career paths",
      showRoadmap: "View track details",
      chooseTrack: "This looks right for me — start",
      exploreTracks: "Explore other tracks",
    },

    // ── Skill card ────────────────────────────────────────────────────────────
    skill: {
      done: "Done",
      late: "Behind schedule",
      current: "This week",
      upcoming: "Upcoming",
      hours: (h: number) => `${h} hours`,
    },

    // ── Founder page ──────────────────────────────────────────────────────────
    founder: {
      meetBadge: (app: string) => `Meet the founder of ${app}`,
      aboutTitle: "About me",
      quoteLabel: "Vision",
      card1Title: "Student & Learner",
      card1Body: "Information Technology student with a strong passion for Cybersecurity, Software Development, and emerging technologies.",
      card2Title: "Security Specialist",
      card2Body: "Focused on Web Security, Penetration Testing, Ethical Hacking, Python Programming, and Network Security.",
      card3Title: "Builder & Founder",
      card3Body: "Founder and CEO of Pathfinder — a platform dedicated to helping students explore technology career paths and build structured learning journeys.",
      stat1: "Years of learning",
      stat2: "Tech domains",
      stat3: "Projects built",
      skillsTitle: "Core skills",
      skillsBlurb: "What I work with day to day, from security testing to system administration.",
      storyTitle: (app: string) => `The ${app} story`,
      storyQuote: "Turning confusion into clarity, from curiosity to real skills.",
      story: [
        "Pathfinder was created with one main goal: to help students who are entering the world of Computer Science and Information Technology find their direction. Many students struggle to choose the right career path because they don't have enough knowledge about the different technology fields, what each track involves, or where to start. We wanted to solve this problem by creating a platform that makes exploring technology careers easier, clearer, and more accessible.",
        "Through Pathfinder, students can explore a wide range of technology tracks and find everything they need to begin their journey. Each track provides structured learning roadmaps, essential skills, recommended resources, practical guidance, and a clear timeline that helps students understand what to learn, how to learn it, and how long it may take to reach their goals. Our vision is to turn confusion into clarity and help students move from curiosity to real skills through organized and guided learning experiences.",
      ],
      touchTitle: "Get in touch",
      touchBody: (app: string) => `Questions about ${app}, feedback, or ideas for a new track? I read every message.`,
      buildPath: "Build my path",
      founderCeo: "Founder & CEO",
      tagline: "Cybersecurity enthusiast",
      vision: "My vision is to make technology education more accessible, structured, and easier to navigate for everyone.",
    },
  },

  ar: {
    // ── Header / Nav ──────────────────────────────────────────────────────────
    nav: {
      tracks: "المسارات",
      myPath: "مساراتي",
      login: "تسجيل الدخول",
      signup: "إنشاء حساب",
      logout: "تسجيل الخروج",
      account: "الحساب",
      meetFounder: "تعرّف على المؤسس",
    },

    // ── Home page ─────────────────────────────────────────────────────────────
    home: {
      badge: (tracks: number) => `${tracks} مسار · تقدم قائم على الأدلة · خطة أسبوعية تكيّفية`,
      headline1: "توقف عن جمع الكورسات.",
      headline2: "ابدأ في إنهاء مسار حقيقي.",
      subtitle: "خرائط تعلّم منظمة تراعي تسلسل المهارات مع خطة أسبوعية مرنة ومشاريع عملية موثقة.",
      cta1: "ابنِ مساري",
      cta2: "استكشف المسارات",
      free: "مجاني. يستغرق دقيقة واحدة. لا تحتاج لحساب للبداية.",
      statTracks: "مسار مهني",
      statSkills: "مهارة مرسومة",
      statResources: "مصدر منتقى",
      tracksTitle: "اختر مسارك",
      tracksBlurb: "كل مسار خارطة طريق كاملة من أول درس حتى المحفظة.",
      viewRoadmap: "عرض خارطة الطريق",
      whyTitle: "مصمم ليوصلك للنهاية",
      howTitle: "كيف يعمل",
      ctaTitle: "مستعد لاختيار مسارك؟",
      ctaBody: "يستغرق دقيقة واحدة ويمكنك تغيير رأيك لاحقاً.",
      ctaCreateAccount: "إنشاء حساب",
      steps: [
        { title: "أخبرنا أين أنت الآن", body: "مجالك ومستواك وعدد ساعات دراستك الأسبوعية." },
        { title: "احصل على مسار يراعي التسلسل", body: "المهارات مرتبة حسب ما تعتمد عليه، لن تدرس المتقدم قبل الأساسيات." },
        { title: "أثبت ثم انتقل", body: "أكمل المهارة بإثبات ما تعلمته. إن تأخرت، تعيد الخطة جدولة نفسها." },
      ],
      features: [
        { title: "خرائط تراعي التسلسل", body: "كل مهارة تُظهر ما تحتاجه وما تفتحه من مهارات." },
        { title: "خطة تتكيف معك", body: "إن تأخرت، تُعاد حسابات الأسابيع المتبقية تلقائياً." },
        { title: "دليل لا مجرد إشارة", body: "تكتب ما تعلمته أو بنيته قبل اعتبار المهارة مكتملة." },
        { title: "محفظة في النهاية", body: "كل مسار ينتهي بمشاريع يمكنك عرضها على أصحاب العمل." },
      ],
    },

    // ── Footer ────────────────────────────────────────────────────────────────
    footer: {
      tagline: "مسارات تعلّم منظمة وقائمة على الأدلة للمهن التقنية.",
      meetFounder: "تعرّف على المؤسس",
      disclaimer: "المصادر مقترحات وتخضع للمراجعة. إتمام المسار لا يضمن الحصول على وظيفة.",
    },

    // ── Onboarding ────────────────────────────────────────────────────────────
    onboarding: {
      title: "ابنِ",
      titleHighlight: "مسار التعلم الخاص بك",
      subtitle: "أجب على بعض الأسئلة وسنصمم خطتك. يمكنك البدء من جديد في أي وقت.",
      yourPlan: "خطتك",
      skills: "مهارة",
      total: "الإجمالي",
      weeks: "أسبوع",
      startsWith: "يبدأ مسارك بـ",
      moreSkills: (n: number) => `+ ${n} مهارة أخرى`,
      back: "رجوع",
      continue: "متابعة",
      createPath: "إنشاء مساري",
      steps: ["المجال", "المستوى", "الوتيرة", "التخصص"],
      fieldLegend: "ما المجال الذي تريد تعلمه؟",
      fieldDesc: "اختر المسار الذي تريد بناء مسيرة مهنية فيه.",
      levelLegend: "ما مستواك الحالي؟",
      levelDesc: "المبتدئون يبدأون من الأساسيات، وإلا نتخطاها.",
      paceLegend: "كم ساعة أسبوعياً يمكنك الدراسة؟",
      paceDesc: "كن واقعياً. الثبات أفضل من أسبوع مكثف واحد.",
      focusLegend: "ما الذي يثير اهتمامك أكثر؟",
      focusDesc: "اختر توجهاً أو جرّب كليهما قبل اتخاذ القرار.",
      levels: [
        { value: "beginner", label: "مبتدئ تماماً", hint: "أبدأ من الصفر" },
        { value: "intermediate", label: "أعرف الأساسيات", hint: "تخطّي المبادئ" },
      ],
      paces: [
        { value: 4, label: "4 ساعات", hint: "خفيف وثابت" },
        { value: 8, label: "8 ساعات", hint: "روتين منتظم" },
        { value: 12, label: "12 ساعة", hint: "تقدم سريع" },
        { value: 20, label: "20 ساعة", hint: "مكثف" },
      ],
      tracks: [
        { value: "undecided", label: "لم أقرر بعد", hint: "جرّب الدفاع والهجوم ثم قرر" },
        { value: "soc", label: "الدفاع والاستجابة للحوادث", hint: "مسار محلل SOC" },
        { value: "pentest", label: "الاختراق الأخلاقي", hint: "مسار اختبار الاختراق" },
      ],
    },

    // ── Dashboard ─────────────────────────────────────────────────────────────
    dashboard: {
      title: "لوحة التحكم",
      pathsEyebrow: "مساحة التعلم الخاصة بك",
      pathsDescription: "اجمع مساراتك التعليمية هنا وتابع أيًّا منها في أي وقت.",
      addPath: "أضف مسارًا جديدًا",
      activePath: "نشط",
      continuePath: "تابع هذا المسار",
      viewingPath: "المسار المفتوح حاليًا",
      pathSkills: (done: number, total: number) => `${done} من ${total} مهارة`,
      welcomeBack: (name: string) => `مرحباً بعودتك، ${name}`,
      yourPath: (track: string) => `مسارك في ${track}`,
      level: { beginner: "مبتدئ", intermediate: "متوسط" },
      hoursPerWeek: (h: number) => `${h} ساعات أسبوعياً`,
      skillsComplete: (done: number, total: number) => `${done} من ${total} مهارة مكتملة`,
      assessmentsPassed: (passed: number, total: number) => `${passed} من ${total} اختبار مرحلة مكتمل`,
      weeksLeft: "أسبوع متبقٍ بوتيرتك",
      currentWeek: "الأسبوع الحالي من خطتك",
      focusWeek: (w: number) => `تركيز الأسبوع ${w}`,
      allDone: "أكملت جميع المهارات. طوّر محفظتك وابدأ في التقديم.",
      behind: "بعض المهارات متأخرة. هذا طبيعي. أعد الجدولة وسنعيد حساب الخطة المتبقية.",
      reschedule: "إعادة جدولة المهارات المتبقية",
      complete: (done: number, total: number) => `${done}/${total} مكتمل`,
      disclaimer: "المصادر مقترحات وتخضع للمراجعة. إتمام المسار لا يضمن وظيفة. التقدم محفوظ في هذا المتصفح فقط.",
      startOver: "البدء من جديد",
      confirmReset: "سيؤدي هذا إلى حذف مسارك وتقدمك. هل تريد المتابعة؟",
      loading: "جارٍ تحميل مسارك…",
    },

    quiz: {
      phaseNames: { foundations: "الأساسيات", practice: "التطبيق العملي", specialization: "التخصص", portfolio: "المحفظة" },
      label: "اختبار المرحلة",
      instructions: "أجب عن 15 سؤالًا لمراجعة ما تعلمته. تحتاج إلى 10 إجابات صحيحة على الأقل لفتح المرحلة التالية.",
      questionsLabel: "سؤالًا",
      passMark: "10 إجابات صحيحة للنجاح",
      readyLabel: "مراجعة المعرفة",
      readyTitle: "هل أنت مستعد لاختبار تقدمك؟",
      oneQuestionAtTime: "خذ وقتك. أجب عن سؤال في كل مرة، وتنقل بين الأسئلة كما تريد، وراجع إجاباتك قبل الإرسال.",
      minimumScore: "الحد الأدنى للنجاح",
      currentPhase: "المرحلة الحالية",
      answeredCount: (answered: number, total: number) => `أجبت عن ${answered} من ${total}`,
      previous: "السابق",
      next: "السؤال التالي",
      reviewTitle: "مراجعة الإجابات",
      yourAnswer: "إجابتك",
      correctAnswer: "الإجابة الصحيحة",
      start: "ابدأ الاختبار",
      submit: "راجع إجاباتي",
      retry: "حاول مرة أخرى",
      back: "العودة إلى مساري",
      continue: "الانتقال إلى المرحلة التالية",
      question: (n: number, total: number) => `السؤال ${n} من ${total}`,
      choose: "اختر إجابة واحدة",
      correct: "إجابة صحيحة",
      incorrect: "ليست الإجابة الصحيحة",
      explanation: "التوضيح",
      passedTitle: "اجتزت المرحلة",
      finishTrack: "عرض ملف إنجازاتي",
      passedBody: (score: number, total: number) => `أجبت عن ${score} من ${total} بشكل صحيح. المرحلة التالية أصبحت متاحة.`,
      failedTitle: "راجع المحتوى ثم حاول مرة أخرى",
      failedBody: (score: number, total: number) => `أجبت عن ${score} من ${total} بشكل صحيح. تقدمك محفوظ ويمكنك إعادة الاختبار.`,
      lockedTitle: "هذه المرحلة مقفلة",
      lockedBody: "اجتز اختبار المرحلة السابقة للمتابعة في هذا المسار.",
      finishSkills: "أكمل كل مهارات هذه المرحلة وأضف إثباتاتك قبل دخول الاختبار.",
      noPath: "أنشئ مسار تعلم أولاً لتتمكن من دخول اختبارات المراحل.",
      wrongPath: "هذا الاختبار لا ينتمي إلى مسارك الحالي.",
      attempts: (n: number) => `${n} محاولة`,
      scoreLabel: "أفضل نتيجة",
      lockedPhase: "اجتز اختبار المرحلة السابقة لفتح هذه المرحلة.",
      finishPhase: "أكمل كل مهارات المرحلة وأضف إثباتاتك لفتح اختبارها.",
      takeQuiz: "أكملت المهارات — ابدأ اختبار المرحلة للانتقال لما بعدها.",
      passedScore: (score: number, attempts: number) => `اجتزت الاختبار · أفضل نتيجة ${score}/15 · ${attempts} محاولة`,
      takeAction: "ابدأ اختبار المرحلة",
    },

    trackPreview: {
      eyebrow: "استكشف قبل ما تختار",
      heading: (track: string) => `استكشف مجال ${track}`,
      description: "شاهد مقدمة قصيرة بالعربي لتتعرف على طبيعة المجال، ثم قرر إذا كان مناسبًا لك.",
      videoLabel: "فيديو تعريفي بالعربي",
      openYoutube: "افتح الفيديو على يوتيوب",
      videoFallback: "لو الفيديو مش شغال هنا، افتحه مباشرة على يوتيوب.",
      rolesLabel: "مسارات وظيفية",
      showRoadmap: "اعرض تفاصيل المسار",
      chooseTrack: "المجال مناسب لي — ابدأ",
      exploreTracks: "استكشف مجالات أخرى",
    },

    // ── Skill card ────────────────────────────────────────────────────────────
    skill: {
      done: "مكتمل",
      late: "متأخر",
      current: "هذا الأسبوع",
      upcoming: "قادم",
      hours: (h: number) => `${h} ساعات`,
    },

    // ── Founder page ──────────────────────────────────────────────────────────
    founder: {
      meetBadge: (app: string) => `تعرّف على مؤسس ${app}`,
      aboutTitle: "نبذة عني",
      quoteLabel: "رؤيتي",
      card1Title: "طالب وباحث",
      card1Body: "طالب تقنية معلومات بشغف كبير بالأمن السيبراني وتطوير البرمجيات والتقنيات الحديثة.",
      card2Title: "متخصص أمن",
      card2Body: "متخصص في أمن الويب، واختبار الاختراق، والقرصنة الأخلاقية، وبرمجة Python، وأمن الشبكات.",
      card3Title: "مطوّر ومؤسس",
      card3Body: "مؤسس والرئيس التنفيذي لـ Pathfinder — منصة مخصصة لمساعدة الطلاب على اكتشاف مسارات التقنية وبناء رحلات تعلم منظمة.",
      stat1: "سنوات تعلّم",
      stat2: "مجال تقني",
      stat3: "مشاريع منجزة",
      skillsTitle: "المهارات الأساسية",
      skillsBlurb: "ما أعمل به يومياً، من اختبار الأمن إلى إدارة الأنظمة.",
      storyTitle: (app: string) => `قصة ${app}`,
      storyQuote: "تحويل الارتباك إلى وضوح، من الفضول إلى مهارات حقيقية.",
      story: [
        "أُنشئت Pathfinder بهدف رئيسي واحد: مساعدة الطلاب الذين يدخلون عالم علوم الحاسب وتقنية المعلومات في إيجاد توجههم. يعاني كثير من الطلاب في اختيار مسار مهني صحيح لأنهم لا يمتلكون معرفة كافية بالمجالات التقنية المختلفة أو ما يتضمنه كل مسار أو من أين يبدأون. أردنا حل هذه المشكلة بإنشاء منصة تجعل استكشاف المهن التقنية أسهل وأوضح وأكثر إمكانية.",
        "من خلال Pathfinder، يستطيع الطلاب استكشاف مجموعة واسعة من المسارات التقنية وإيجاد كل ما يحتاجونه لبدء رحلتهم. يوفر كل مسار خرائط تعلم منظمة ومهارات أساسية ومصادر موصى بها وإرشادات عملية وجدولاً زمنياً واضحاً يساعد الطلاب على فهم ما يجب تعلمه وكيفية تعلمه والمدة الزمنية اللازمة لتحقيق أهدافهم.",
      ],
      touchTitle: "تواصل معي",
      touchBody: (app: string) => `أسئلة عن ${app}، ملاحظات، أو أفكار لمسار جديد؟ أقرأ كل رسالة.`,
      buildPath: "ابنِ مساري",
      founderCeo: "المؤسس والرئيس التنفيذي",
      tagline: "متحمس للأمن السيبراني",
      vision: "رؤيتي هي جعل التعليم التقني أكثر إتاحةً وتنظيماً وسهولةً في التنقل للجميع.",
    },
  },
} as const;

export type Translations = (typeof T)["en"];

// ─── Context ──────────────────────────────────────────────────────────────────
interface LangCtx {
  lang: Lang;
  t: Translations;
  toggle: () => void;
}

const Ctx = createContext<LangCtx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  // Sync from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "ar" || stored === "en") setLang(stored);
    } catch { /* storage blocked */ }
  }, []);

  // Apply dir + lang to <html> whenever lang changes
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  function toggle() {
    setLang((prev) => {
      const next: Lang = prev === "en" ? "ar" : "en";
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage blocked */ }
      return next;
    });
  }

  return (
    <Ctx.Provider value={{ lang, t: T[lang] as Translations, toggle }}>
      {children}
    </Ctx.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useLang(): LangCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLang must be used inside <LanguageProvider>");
  return ctx;
}
