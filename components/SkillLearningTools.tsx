"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export function SkillLearningTools({ skillId }: { skillId: string }) {
  const { lang } = useLang();
  const saved = useStore((state) => state.savedSkillIds.includes(skillId));
  const savedNote = useStore((state) => state.skillNotes[skillId] ?? "");
  const toggleSavedSkill = useStore((state) => state.toggleSavedSkill);
  const setSkillNote = useStore((state) => state.setSkillNote);
  const [note, setNote] = useState(savedNote);
  const [notice, setNotice] = useState("");

  useEffect(() => setNote(savedNote), [skillId, savedNote]);

  const ar = lang === "ar";
  return <section className="skill-learning-tools card overflow-hidden rounded-3xl p-5 sm:p-6" aria-label={ar ? "أدوات التعلم" : "Learning tools"}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">{ar ? "مساحتك للتعلم" : "YOUR LEARNING SPACE"}</p><h2 className="mt-1 text-lg font-extrabold">{ar ? "احفظ تقدمك وملاحظاتك" : "Save this step and your notes"}</h2></div>
      <button type="button" onClick={() => toggleSavedSkill(skillId)} aria-pressed={saved} className={`skill-save-button inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${saved ? "border-accent/30 bg-accent/10 text-accent" : "border-line bg-surface text-mute hover:border-accent/40 hover:text-accent"}`}>
        <span aria-hidden>{saved ? "★" : "☆"}</span>{saved ? (ar ? "محفوظة للرجوع" : "Saved for later") : (ar ? "احفظ الخطوة" : "Save for later")}
      </button>
    </div>
    <label className="mt-5 block text-sm font-semibold" htmlFor={`skill-note-${skillId}`}>{ar ? "ملاحظاتك الخاصة" : "Your private notes"}</label>
    <textarea id={`skill-note-${skillId}`} value={note} onChange={(event) => { setNote(event.target.value); setNotice(""); }} maxLength={4000} rows={4} dir={ar ? "rtl" : "ltr"} placeholder={ar ? "اكتب فكرة، سؤال، أو نقطة عايز تراجعها…" : "Capture an idea, question, or something to revisit…"} className="mt-2 w-full resize-y rounded-2xl border border-line bg-bg p-3.5 text-sm leading-6 outline-none transition placeholder:text-mute/60 focus:border-accent focus:ring-4 focus:ring-accent/10" />
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p role="status" className="text-xs text-mute">{notice || (ar ? "الملاحظات خاصة بحسابك وتظهر على أجهزتك بعد المزامنة." : "Notes are private to your account and sync across devices.")}</p><button type="button" onClick={() => { setSkillNote(skillId, note); setNotice(ar ? "تم حفظ الملاحظات" : "Notes saved"); }} className="btn-outline px-4 py-2">{ar ? "احفظ الملاحظات" : "Save notes"}</button></div>
  </section>;
}
