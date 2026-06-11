import { redirect } from "next/navigation";

// Root redirects to /chat — middleware handles auth; unauthenticated users go to /login
export default function HomePage() {
  redirect("/chat");
}
