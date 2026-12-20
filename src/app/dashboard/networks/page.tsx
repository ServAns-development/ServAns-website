import { redirect } from "next/navigation";

export default function NetworksPage() {
  redirect("/dashboard/servers#networks");
}
