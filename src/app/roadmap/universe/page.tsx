import { redirect } from "next/navigation";

/** The universe became the main roadmap. Keep old links working. */
export default function UniverseRedirect() {
  redirect("/roadmap");
}
