import { LoginForm } from "@/components/auth/LoginForm";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Sign In</h1>
        <p className="text-muted-foreground mt-1">
          Welcome back to InnovatEPAM
        </p>
      </div>
      <LoginForm />
      <p className="text-center text-sm text-muted-foreground">
        No account yet?{" "}
        <Link href="/register" className="underline hover:text-foreground">
          Register
        </Link>
      </p>
    </div>
  );
}
