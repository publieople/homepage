import { Preloader } from "@/components/preloader";
import { SiteHeader } from "@/components/site-header";
import { Hero } from "@/components/hero";
import { Manifesto } from "@/components/manifesto";
import { WorkLazy as Work } from "@/components/work-lazy";
import { Capabilities } from "@/components/capabilities";
import { About } from "@/components/about";
import { Blog } from "@/components/blog";
import { Cta } from "@/components/cta";
import { SiteFooter } from "@/components/site-footer";
import { Rail } from "@/components/rail";
import { Cursor } from "@/components/cursor";
import { Motion } from "@/components/motion";
import { GridOverlay } from "@/components/grid-overlay";
import { PageTransition } from "@/components/transition";

export default function Home() {
  return (
    <>
      <Preloader />
      <PageTransition />
      <Cursor />
      <Motion />
      <SiteHeader />
      <main id="main">
        <Hero />
        <Manifesto />
        <Work />
        <Capabilities />
        <About />
        <Blog />
        <Cta />
      </main>
      <SiteFooter />
      <Rail />
      <GridOverlay />
    </>
  );
}