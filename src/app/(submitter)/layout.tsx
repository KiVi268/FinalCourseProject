import { auth } from "@/lib/auth";
import { logout } from "@/actions/auth";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";

export default async function SubmitterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <nav className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link
              href="/ideas"
              className="font-semibold text-sm hover:text-foreground/80"
            >
              InnovatEPAM
            </Link>
            <Separator orientation="vertical" className="h-5" />
            <Link
              href="/ideas"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              My Ideas
            </Link>
            <Link
              href="/ideas/new"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Submit Idea
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {session?.user?.fullName}
            </span>
            <ThemeToggle />
            <form action={logout}>
              <Button variant="outline" size="sm" type="submit">
                Log Out
              </Button>
            </form>
          </div>
        </nav>
      </header>
      <main className="flex-1 container mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
