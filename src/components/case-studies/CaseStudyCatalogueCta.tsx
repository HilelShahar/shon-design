"use client";

import { ArrowUpRight } from "lucide-react";
import { MaskedReveal, Reveal } from "@/components/motion/Motion";
import { Button } from "@/components/ui/button";

/**
 * Centered call to action that opens an external catalogue in a new tab.
 * Built from the case study heading, prose, reveal and accent button styles,
 * so it adds no styling of its own.
 */
export default function CaseStudyCatalogueCta({
  heading,
  description,
  label,
  href,
}: {
  heading: string;
  description: string;
  label: string;
  href: string;
}) {
  return (
    <section className="zach-block text-center">
      <MaskedReveal as="h2" className="zach-heading">{heading}</MaskedReveal>
      <Reveal delay={80}>
        <p className="zach-draft zach-prose mx-auto mt-5">{description}</p>
      </Reveal>
      <Reveal delay={160}>
        <div className="mt-8 flex justify-center">
          <Button size="lg" variant="accent" className="rounded-full px-8" asChild>
            <a href={href} target="_blank" rel="noopener noreferrer">
              {label}
              <ArrowUpRight aria-hidden="true" className="opacity-70" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        </div>
      </Reveal>
    </section>
  );
}
