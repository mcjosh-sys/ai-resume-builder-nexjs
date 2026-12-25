import { Logo } from "@/components/ui/logo";
import { PropsWithChildren } from "react";

export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="bg-cloth flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <Logo link="/" />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pt-4 pb-16">
        <p className="font-chalk max-w-sm -rotate-1 text-center text-xl text-chalk-muted">
          Your resumes, cut to fit each job.
        </p>
        {children}
      </main>
    </div>
  );
}
