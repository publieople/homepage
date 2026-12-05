"use client";

import { Header } from "@/components/header";
import { Hero } from "@/components/sections/hero";
import { About } from "@/components/sections/about";
import { Projects } from "@/components/sections/projects";
import { Blog } from "@/components/sections/blog";
import { ResumeSection } from "@/components/sections/resume-section";
import { Contact } from "@/components/sections/contact";
import { Footer } from "@/components/sections/footer";
import { SectionNav } from "@/components/sections/section-nav";
import { PagePager } from "@/components/page-pager";
import { AmbientBackground } from "@/components/ambient-background";

export default function Home() {
  return (
    <>
      <AmbientBackground />
      <Header />
      <PagePager
        screens={[
          { id: "hero", node: <Hero /> },
          { id: "about", node: <About /> },
          { id: "projects", node: <Projects /> },
          { id: "blog", node: <Blog /> },
          { id: "resume", node: <ResumeSection /> },
          { id: "contact", node: <Contact /> },
        ]}
        footer={<Footer />}
      />
      <SectionNav />
    </>
  );
}
