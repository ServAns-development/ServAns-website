import { redirect } from "next/navigation";

export default function AdminNetworksPage() {
  redirect("/admin/servers#networks");
}
