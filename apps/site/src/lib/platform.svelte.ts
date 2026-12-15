// What the download islands share on a page: the visitor's computer (found
// in the browser, once) and the download that was just asked for, which the
// page's one DownloadModal shows. Each island is its own small app; they all
// import this one module, so they all see the same state.

import { detectArch, detectOS, type Arch, type OS } from "./platform";
import type { AssetKey } from "./site";

export type DesktopOS = "windows" | "mac" | "linux";

/** A file being downloaded, or the one-line installer to show. */
export type DownloadTarget = { kind: "file"; os: DesktopOS; asset: AssetKey } | { kind: "command"; os: "mac" | "linux" };

export const platform = $state<{
  os: OS;
  arch: Arch;
  /** False until the browser was asked (and on the server). */
  ready: boolean;
  /** The download the modal shows. */
  target: DownloadTarget | null;
  /** Counts the downloads asked for, so the same one asked twice opens the modal again. */
  asked: number;
}>({ os: "unknown", arch: "unknown", ready: false, target: null, asked: 0 });

let detecting = false;

/** Looks at the visitor's computer (once per page; the processor may take a moment). */
export function detectPlatform(): void {
  if (detecting) return;
  detecting = true;
  platform.os = detectOS();
  platform.ready = true;
  void detectArch(platform.os).then((arch) => {
    platform.arch = arch;
  });
}

/** Shows the modal for a download (the file itself is the link's). */
export function openDownload(target: DownloadTarget): void {
  platform.target = target;
  platform.asked += 1;
}

/** The file for this computer: the Windows installer, or the Mac or Linux build for its processor. */
export function fileFor(os: DesktopOS, arch: Arch): AssetKey {
  if (os === "windows") return "winMsi";
  if (os === "mac") return arch === "x64" ? "macIntel" : "macArm";
  return arch === "arm64" ? "linuxArm" : "linuxX64";
}
