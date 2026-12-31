import { redirect } from "next/navigation";
import { currentAccount } from "@/server/account-session";
import LandingPage from "./LandingPage";

export default async function WelcomePage() {
  if (await currentAccount()) redirect("/");
  return <LandingPage />;
}
