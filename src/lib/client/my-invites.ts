/** invites made on this device, so the answers page can find them later (Phase 6) */
export type SavedInvite = { slug: string; manageToken: string; to: string; createdAt: string };

const KEY = "suss.invites";

export function loadInvites(): SavedInvite[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveInvite(inv: SavedInvite) {
  try {
    const list = loadInvites().filter((x) => x.slug !== inv.slug);
    localStorage.setItem(KEY, JSON.stringify([inv, ...list].slice(0, 50)));
  } catch {
    /* private mode / storage full: the email link still works */
  }
}

export function forgetInvite(slug: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadInvites().filter((x) => x.slug !== slug)));
  } catch {
    /* ignore */
  }
}

/** remember an invite opened from an email link so it shows in the list on this phone */
export function rememberToken(slug: string, manageToken: string, to: string, createdAt: string) {
  if (loadInvites().some((x) => x.slug === slug)) return;
  saveInvite({ slug, manageToken, to, createdAt });
}
