import { redirect } from "next/navigation";

// Root redirects to /dashboard — middleware handles auth; unauthenticated users go to /login
export default function HomePage() {
  redirect("/dashboard");
}
