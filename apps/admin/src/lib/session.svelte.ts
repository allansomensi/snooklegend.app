// The staff member's session: a bearer token kept for this tab only
// (sessionStorage, never a cookie, so there is no CSRF surface), and who
// they are.
//
// A device kept signed in ("Keep me signed in on this device") also has a
// device token in localStorage: when the tab's session is missing or ends,
// it is traded for a new one (`resumeWithDevice` in api.ts), without the
// password or the code. The server forgets it after 30 days without use,
// or when it is signed out (here, in the account's page, or everywhere).
import type { Me } from "./types.ts";

const KEY = "snook-legend-admin";
const DEVICE_KEY = "snook-legend-admin-device";

/** A device kept signed in: its token (secret) and its id (shown in the
 * account's page to tell this device from the others). */
export interface DeviceKey {
  token: string;
  id: string;
}

function readToken(): string {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}

function writeToken(token: string) {
  try {
    if (token) sessionStorage.setItem(KEY, token);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}

class Session {
  /** The tab's bearer token, or "" when signed out. */
  token = $state(readToken());
  /** Who is signed in, once the server said (`GET /me`). */
  me = $state<Me | null>(null);
  /** Why the staff member was sent to the sign-in page, if not by choice. */
  notice = $state<string | null>(null);

  /** Whether the staff member signed in is an administrator. */
  get isAdmin(): boolean {
    return this.me?.role === "admin";
  }

  signedIn(token: string) {
    this.token = token;
    this.me = null;
    this.notice = null;
    writeToken(token);
  }

  /** A new session for the same staff member (from the kept device): who
   * they are stays, so the page shown stays too. */
  renewed(token: string) {
    this.token = token;
    this.notice = null;
    writeToken(token);
  }

  known(me: Me) {
    this.me = me;
  }

  /** Signs out: by choice (no notice) or because the session ended. */
  end(notice: string | null = null) {
    if (!this.token && !this.me && notice === this.notice) return;
    this.token = "";
    this.me = null;
    this.notice = notice;
    writeToken("");
  }

  /** The device kept signed in, if this one is. */
  device(): DeviceKey | null {
    try {
      const raw = localStorage.getItem(DEVICE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as Partial<DeviceKey>;
      return typeof d.token === "string" && /^[0-9a-f]{64}$/.test(d.token) ? { token: d.token, id: typeof d.id === "string" ? d.id : "" } : null;
    } catch {
      return null;
    }
  }

  keepDevice(d: DeviceKey) {
    try {
      localStorage.setItem(DEVICE_KEY, JSON.stringify(d));
    } catch {
      /* private mode: kept for this session only */
    }
  }

  forgetDevice() {
    try {
      localStorage.removeItem(DEVICE_KEY);
    } catch {
      /* private mode */
    }
  }
}

/** The session: reading it in a component follows its changes. */
export const session = new Session();

/** Whether the portal runs as an installed app (added to the home screen):
 * there, keeping the device signed in is what one expects. */
export function installedApp(): boolean {
  try {
    return matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}
