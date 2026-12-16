// /.well-known/security.txt: where to report a vulnerability (src/lib/security-txt.ts).
import type { APIRoute } from "astro";
import { builtSecurityTxt } from "../../lib/security-txt";

export const GET: APIRoute = () => new Response(builtSecurityTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
