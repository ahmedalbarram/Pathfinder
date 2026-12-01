"use client";

let currentVersion: string | null = null;

export function getProgressVersion(): string | null {
  return currentVersion;
}

export function setProgressVersion(version: string | null) {
  currentVersion = version;
}
