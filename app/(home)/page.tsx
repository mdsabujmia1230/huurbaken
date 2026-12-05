import { redirect } from "next/navigation";

/** Dutch is the primary language: / always lands on /nl (canonical). */
export default function RootPage() {
  redirect("/nl");
}
