import { redirect } from "next/navigation"

// Redirect old "/" route to "/dashboard"
export default function AppRootPage() {
  redirect("/dashboard")
}
