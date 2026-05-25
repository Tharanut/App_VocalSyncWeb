import { redirect } from "next/navigation"

// Root "/" redirects to login — (app)/dashboard/page.tsx handles authenticated route
export default function RootPage() {
  redirect("/login")
}
