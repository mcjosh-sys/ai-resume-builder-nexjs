import { Closing } from "@/features/marketing/components/closing";
import { Fitting } from "@/features/marketing/components/fitting";
import Footer from "@/features/marketing/components/footer";
import { Hero } from "@/features/marketing/components/hero";
import { HowItWorks } from "@/features/marketing/components/how-it-works";
import { PricingSection } from "@/features/marketing/components/pricing";
import { SiteNav } from "@/features/marketing/components/site-nav";
import { SwatchBook } from "@/features/marketing/components/swatch-book";

export default function LandingPage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <HowItWorks />
        <Fitting />
        <SwatchBook />
        <PricingSection id="pricing" />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
