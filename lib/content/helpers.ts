import type { Resource } from "../types";

/** Resource shortcut. Every resource starts unverified until a person checks it. */
export const r = (title: string, url: string, kind: Resource["kind"], cost: Resource["cost"]): Resource => ({
  title, url, kind, cost, lastVerified: null,
});
