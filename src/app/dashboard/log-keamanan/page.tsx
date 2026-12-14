import { redirect } from "next/navigation";

// Log Keamanan sekarang tab "Keamanan" di System Log
export default function LogKeamananPage() {
  redirect("/dashboard/system-log?tab=keamanan");
}
