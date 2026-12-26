import type { Metadata } from "next";
import ProfilePage from "@/components/profile-page";

export const metadata: Metadata = {
  title: "My Profile — Nextstep",
  description: "Manage your personal information, education, skills, and career profile.",
};

export default function MyProfileRoute() {
  return <ProfilePage />;
}
