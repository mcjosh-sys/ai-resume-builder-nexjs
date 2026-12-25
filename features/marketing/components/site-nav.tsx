import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import {
  MobileMenu,
  MobileMenuContent,
  MobileMenuGroup,
  MobileMenuItem,
  MobileMenuTrigger,
} from "@/components/ui/mobile-menu";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import Link from "next/link";

const LINKS = [
  { name: "How it works", href: "#how-it-works" },
  { name: "Templates", href: "#templates" },
  { name: "Pricing", href: "#pricing" },
];

export function SiteNav() {
  return (
    <header className="bg-cloth sticky top-0 z-50 border-b border-cloth-line">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8"
      >
        <Logo link="/" />

        <ul className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <li key={l.name}>
              <Link
                href={l.href}
                className="text-[0.95rem] font-medium text-chalk-muted underline-offset-[6px] hover:text-chalk hover:underline"
              >
                {l.name}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <SignedIn>
              <Button asChild variant="tape" size="sm">
                <Link href="/dashboard">Open your resumes</Link>
              </Button>
            </SignedIn>
            <SignedOut>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-chalk hover:bg-chalk/10 hover:text-chalk"
              >
                <Link href="/sign-in">Sign in</Link>
              </Button>
              <Button asChild variant="tape" size="sm">
                <Link href="/sign-up">Start your resume</Link>
              </Button>
            </SignedOut>
          </div>

          <ThemeToggle className="text-chalk hover:bg-chalk/10 hover:text-chalk" />

          <MobileMenu>
            <MobileMenuTrigger className="text-chalk hover:bg-chalk/10 hover:text-chalk" />
            <MobileMenuContent>
              <SignedIn>
                <Button asChild className="w-full">
                  <Link href="/dashboard">Open your resumes</Link>
                </Button>
              </SignedIn>
              <SignedOut>
                <div className="flex gap-2">
                  <Button asChild variant="outline" className="flex-1">
                    <Link href="/sign-in">Sign in</Link>
                  </Button>
                  <Button asChild className="flex-1">
                    <Link href="/sign-up">Start your resume</Link>
                  </Button>
                </div>
              </SignedOut>
              <MobileMenuGroup>
                {LINKS.map((l) => (
                  <MobileMenuItem key={l.name}>
                    <Link
                      href={l.href}
                      className="block rounded-md px-3 py-2 hover:bg-accent"
                    >
                      {l.name}
                    </Link>
                  </MobileMenuItem>
                ))}
              </MobileMenuGroup>
            </MobileMenuContent>
          </MobileMenu>
        </div>
      </nav>
    </header>
  );
}
