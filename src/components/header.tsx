"use client";

import { useState, useRef } from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { ModeToggle } from "@/components/mode-toggle";
import { Menu, X } from "lucide-react";
import { useActiveSection } from "@/hooks/use-active-section";

const navItems = [
  { label: "关于", href: "#about" },
  { label: "项目", href: "#projects" },
  { label: "博客", href: "#blog" },
  { label: "简历", href: "#resume" },
  { label: "联系", href: "#contact" },
];

export function Header() {
  const [scrollPast, setScrollPast] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const active = useActiveSection();
  const pathname = usePathname();
  // On sub-pages (/resume/) the section anchors do not exist here, so link
  // back to the home page instead of silently swallowing the click.
  const onHome = pathname === "/" || pathname === "";

  // Use framer-motion's useScroll instead of window.addEventListener("scroll")
  // Taste Skill Section 5.D: window.addEventListener("scroll") is banned.
  // useMotionValueEvent subscribes for the component lifetime and unsubscribes
  // on unmount — unlike scrollY.on(), which leaked one listener per render.
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrollPast(latest > 20);
  });

  // Pager mode never scrolls the document, so the frosted bar follows the
  // active screen instead of the scroll offset.
  const pagerOn =
    typeof document !== "undefined" &&
    document.documentElement.dataset.pager === "on";
  const scrolled = pagerOn ? active !== "hero" : scrollPast;

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setMenuOpen(false);
    if (!onHome) return; // sub-page: let the browser follow /#about
    e.preventDefault();
    // Swiper translates its own container, so scrollIntoView cannot reach a
    // slide; the hash is what HashNavigation listens to.
    if (document.documentElement.dataset.pager === "on") {
      // Pager mode: ask the pager to slide, then mirror the hash without
      // letting the browser jump (which would scroll the clipped container).
      window.dispatchEvent(
        new CustomEvent("pager:go", { detail: { id: href.slice(1) } })
      );
      if (window.location.hash !== href) {
        history.replaceState(null, "", href);
      }
      return;
    }
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header
      ref={scrollRef}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "bg-background/80 backdrop-blur-xl border-b border-border"
          : "bg-transparent"
      )}
    >
      <div className="flex w-full items-center justify-between px-4 sm:px-6 h-16">
        {/* Section indicator — frosted-glass pill, current page slug.
            Enter/exit both dissolve through a frosted-glass blur. */}
        <a
          href={onHome ? "#" : "/"}
          className="font-mono text-[11px] tracking-[0.22em] uppercase text-foreground"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={active}
              initial={{ opacity: 0, filter: "blur(6px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(6px)" }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="inline-block leading-none"
            >
              /{active}
            </motion.span>
          </AnimatePresence>
        </a>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={onHome ? item.href : `/${item.href}`}
              onClick={(e) => handleNav(e, item.href)}
              className="px-3 py-2 text-xs font-[400] text-muted-foreground hover:text-foreground transition-colors"
            >
              {item.label}
            </a>
          ))}
          <div className="flex items-center gap-1">
            <ModeToggle />
            <ThemeSwitcher />
          </div>
        </nav>

        {/* Mobile toggle */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeSwitcher />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-xl">
          <nav className="flex flex-col px-6 py-4 gap-1">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={onHome ? item.href : `/${item.href}`}
                onClick={(e) => handleNav(e, item.href)}
                className="px-3 py-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
