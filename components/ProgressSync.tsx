"use client";

import { useSession } from "next-auth/react";
import { useEffect, useRef } from "react";
import { getProgressVersion, setProgressVersion } from "@/lib/progress-version";
import { pathKey, useStore } from "@/lib/store";

const OWNER_KEY = "pathfinder-owner";

const snapshot = () => {
  const { profile, anchor, planIds, completed, quizResults, drafts, savedSkillIds, skillNotes, activity, labResults, missionResults, triedResources, paths, activePathKey } = useStore.getState();
  return { profile, anchor, planIds, completed, quizResults, drafts, savedSkillIds, skillNotes, activity, labResults, missionResults, triedResources, paths, activePathKey };
};

function applyRemoteProgress(remote: ReturnType<typeof snapshot>) {
  const key = remote.profile ? (remote.activePathKey ?? pathKey(remote.profile)) : null;
  const normalizeProgress = (path: any) => ({ ...path, drafts: path.drafts ?? {}, savedSkillIds: path.savedSkillIds ?? [], skillNotes: path.skillNotes ?? {}, activity: path.activity ?? [], labResults: path.labResults ?? {}, missionResults: path.missionResults ?? {}, triedResources: path.triedResources ?? [] });
  const paths = remote.paths ? Object.fromEntries(Object.entries(remote.paths).map(([pathKey, path]) => [pathKey, normalizeProgress(path)])) : (remote.profile && key ? { [key]: normalizeProgress({ profile: remote.profile, anchor: remote.anchor, planIds: remote.planIds, completed: remote.completed, quizResults: remote.quizResults ?? {}, drafts: remote.drafts ?? {}, savedSkillIds: remote.savedSkillIds ?? [], skillNotes: remote.skillNotes ?? {}, activity: remote.activity ?? [], labResults: remote.labResults ?? {}, missionResults: remote.missionResults ?? {}, triedResources: remote.triedResources ?? [] }) } : {});
  const active = key ? paths[key] : undefined;
  useStore.setState({ ...remote, ...normalizeProgress({ drafts: remote.drafts ?? active?.drafts, savedSkillIds: remote.savedSkillIds ?? active?.savedSkillIds, skillNotes: remote.skillNotes ?? active?.skillNotes, activity: remote.activity ?? active?.activity, labResults: remote.labResults ?? active?.labResults, missionResults: remote.missionResults ?? active?.missionResults, triedResources: remote.triedResources ?? active?.triedResources }), paths, activePathKey: key });
}

/**
 * Keeps all learner paths in the database while they are signed in,
 * using optimistic concurrency (expectedVersion) so concurrent tabs don't silently overwrite each other.
 */
export function ProgressSync() {
  const { status, data } = useSession();
  const userId = data?.user?.id;
  const ready = useRef(false);
  const applyingRemote = useRef(false);

  useEffect(() => {
    if (status === "loading") return;
    const owner = localStorage.getItem(OWNER_KEY);

    if (status === "unauthenticated") {
      ready.current = false;
      setProgressVersion(null);
      if (owner) {
        useStore.getState().reset();
        localStorage.removeItem(OWNER_KEY);
      }
      return;
    }
    if (!userId) return;

    let cancelled = false;
    (async () => {
      if (owner && owner !== userId) useStore.getState().reset();
      try {
        const res = await fetch("/api/progress");
        if (!res.ok || cancelled) return;
        const { data: remote, version } = (await res.json()) as { data: ReturnType<typeof snapshot> | null; version?: string | null };
        if (cancelled) return;
        setProgressVersion(version ?? null);
        if (remote && "profile" in remote) {
          applyingRemote.current = true;
          applyRemoteProgress(remote);
          applyingRemote.current = false;
        } else if (useStore.getState().profile) {
          const putRes = await fetch("/api/progress", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...snapshot(), expectedVersion: getProgressVersion() }) });
          if (putRes.ok) {
            const putData = (await putRes.json()) as { version?: string };
            if (putData.version) setProgressVersion(putData.version);
          }
        }
        localStorage.setItem(OWNER_KEY, userId);
        ready.current = true;
      } catch {
        // Offline: the local copy keeps working and syncs on the next visit.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, userId]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = useStore.subscribe(() => {
      if (!ready.current || applyingRemote.current) return;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const res = await fetch("/api/progress", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...snapshot(), expectedVersion: getProgressVersion() }),
            keepalive: true,
          });
          if (res.ok) {
            const body = (await res.json()) as { version?: string };
            if (body.version) setProgressVersion(body.version);
          } else if (res.status === 409) {
            const conflict = (await res.json()) as { data?: ReturnType<typeof snapshot>; version?: string | null };
            if (conflict.version !== undefined) setProgressVersion(conflict.version);
            if (conflict.data && "profile" in conflict.data) {
              applyingRemote.current = true;
              applyRemoteProgress(conflict.data);
              applyingRemote.current = false;
            }
          }
        } catch {
          // Offline or interrupted unload.
        }
      }, 800);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  return null;
}
