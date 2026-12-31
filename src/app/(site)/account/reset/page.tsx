import { ResetForm } from "@/components/site/AuthForms";

export const metadata = { title: "Choose a new password", robots: { index: false } };
export default function ResetPage() {
  return <ResetForm />;
}
