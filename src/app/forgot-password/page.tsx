import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <AuthForm view="forgot" />
    </Suspense>
  );
}
