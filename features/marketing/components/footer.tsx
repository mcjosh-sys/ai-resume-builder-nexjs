import { Logo } from "@/components/ui/logo";
import Link from "next/link";

const LINKS = [
  { name: "How it works", href: "#how-it-works" },
  { name: "Templates", href: "#templates" },
  { name: "Pricing", href: "#pricing" },
  { name: "Sign in", href: "/sign-in" },
];

export const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-cloth-line bg-cloth-deep text-chalk [--ring:var(--chalk-blue)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-chalk-muted">
            A resume editor that shows every suggested change.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {LINKS.map((l) => (
              <li key={l.name}>
                <Link
                  href={l.href}
                  className="text-chalk-muted underline-offset-4 hover:text-chalk hover:underline"
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto max-w-7xl border-t border-cloth-line px-4 py-6 text-sm text-chalk-muted sm:px-6 lg:px-8">
        © {year} CV Copilot
      </div>
    </footer>
  );
};

export default Footer;
