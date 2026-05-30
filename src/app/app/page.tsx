import { redirect } from "next/navigation";

export default function AppPage() {
  // Route ini sengaja di-redirect supaya app tetap one-page sesuai requirement.
  redirect("/");
}
