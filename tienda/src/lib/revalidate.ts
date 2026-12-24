"use client";

export function refreshStore() {
  return fetch("/api/admin/revalidar", { method: "POST" }).catch(() => undefined);
}
