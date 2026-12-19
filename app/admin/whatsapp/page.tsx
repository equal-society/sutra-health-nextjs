import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function AdminWhatsAppPage() {
  redirect("/admin/health-screenings");
}
