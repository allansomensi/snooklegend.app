import { redirect } from "next/navigation";
import { portalHref } from "@/admin/lib/portal";

export default function Home() {
  redirect(portalHref("/admin/dashboard"));
}
