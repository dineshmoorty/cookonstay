"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BUSINESS } from "@/constants/business";
import { FINAL_MESSAGE, STEP_LABELS, STORY_BEATS, type StoryBeat } from "./storyData";
import { useStoryMode } from "./useStoryMode";

const StoryCanvas = dynamic(() => import("./StoryCanvas"), { ssr: false });

gsap.registerPlugin(ScrollTrigger);

const STEP_COUNT = STORY_BEATS.length + 1; // four beats + final promise

const panelBase =
  "absolute inset-0 flex flex-col justify-center transition-[opacity,transform] duration-700 ease-out";

export default function HomeJourney() {
  const mode = useStoryMode();
  const [activeStep, setActiveStep] = useState(0);
  const progressRef = useRef(0);
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || mode === "static") return;

    const ctx = gsap.context(() => {
      if (mode === "pinned") {
        const stage = stageRef.current;
        if (!stage) return;

        ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          pin: stage,
          pinSpacing: false,
          scrub: 0.6,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            const step = Math.min(STEP_COUNT - 1, Math.floor(self.progress * STEP_COUNT));
            setActiveStep((previous) => (previous === step ? previous : step));
          },
        });
        return;
      }

      gsap.utils.toArray<HTMLElement>("[data-story-card]", root).forEach((card) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 36 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: { trigger: card, start: "top 86%", once: true },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-story-photo]", root).forEach((photo) => {
        gsap.fromTo(
          photo,
          { yPercent: -7 },
          {
            yPercent: 7,
            ease: "none",
            scrollTrigger: { trigger: photo, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });
    }, root);

    return () => ctx.revert();
  }, [mode]);

  const pinned = mode === "pinned";

  return (
    <section
      ref={rootRef}
      aria-labelledby="story-heading"
      data-story-mode={mode}
      className={pinned ? "relative h-[500vh]" : "relative bg-[#f8f7f2]"}
    >
      <h2 id="story-heading" className="sr-only">
        From our home kitchen to your heart
      </h2>

      {pinned ? (
        <div
          ref={stageRef}
          className="relative grid h-[100svh] w-full grid-rows-[44svh_minmax(0,1fr)] overflow-hidden bg-[#f8f7f2] lg:grid-cols-[0.95fr_1.05fr] lg:grid-rows-1"
        >
          <div className="relative order-2 flex min-h-0 flex-col px-5 pb-8 pt-5 sm:px-8 lg:order-1 lg:px-12 lg:py-10">
            <ol className="flex shrink-0 gap-2" aria-label="Story progress">
              {STEP_LABELS.map((label, index) => (
                <li key={label} className="min-w-0 flex-1">
                  <span
                    className={`block h-1 rounded-full transition-colors duration-500 ${
                      index <= activeStep ? "bg-[#f28c28]" : "bg-[#dfe5e0]"
                    }`}
                  />
                  <span
                    className={`mt-2 block truncate text-[10px] font-extrabold uppercase tracking-[0.12em] sm:text-[11px] ${
                      index === activeStep ? "text-[#176b45]" : "text-[#8b958e]"
                    }`}
                  >
                    {label}
                  </span>
                </li>
              ))}
            </ol>

            <div className="relative min-h-0 flex-1">
              {STORY_BEATS.map((beat, index) => (
                <div
                  key={beat.id}
                  inert={activeStep !== index}
                  className={`${panelBase} ${
                    activeStep === index ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
                  }`}
                >
                  <BeatCopy beat={beat} />
                </div>
              ))}

              <div
                inert={activeStep !== STORY_BEATS.length}
                className={`${panelBase} ${
                  activeStep === STORY_BEATS.length
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-4 opacity-0"
                }`}
              >
                <FinalMessage />
              </div>
            </div>
          </div>

          <div className="relative order-1 min-h-0 overflow-hidden bg-[radial-gradient(ellipse_at_60%_45%,rgba(220,238,227,0.75),rgba(248,247,242,0)_62%)] lg:order-2">
            <StoryCanvas progressRef={progressRef} />
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl space-y-20 px-5 py-20 sm:px-8 sm:py-24 lg:px-10 lg:py-28">
          {STORY_BEATS.map((beat, index) => (
            <StackedBeat key={beat.id} beat={beat} reversed={index % 2 === 1} />
          ))}
          <div data-story-card>
            <FinalMessage />
          </div>
        </div>
      )}
    </section>
  );
}

function BeatCopy({ beat }: { beat: StoryBeat }) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-[0.2em] text-[#c47b35]">
        {beat.number} · {beat.kicker}
      </p>
      <h3 className="mt-4 text-3xl font-black leading-[1.05] tracking-[-0.045em] text-[#172019] sm:text-4xl lg:text-5xl">
        {beat.title}
      </h3>
      <p className="mt-5 max-w-md text-base leading-7 text-[#4f5953] sm:text-lg">{beat.body}</p>
    </div>
  );
}

function StackedBeat({ beat, reversed }: { beat: StoryBeat; reversed: boolean }) {
  return (
    <article data-story-card className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
      <div
        className={`relative aspect-[4/3] overflow-hidden rounded-[28px] bg-[#e8f2ec] shadow-[0_28px_70px_rgba(23,32,25,0.12)] ${
          reversed ? "lg:order-2" : ""
        }`}
      >
        <div data-story-photo className="absolute inset-0 scale-110">
          <Image
            src={beat.image.src}
            alt={beat.image.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </div>
      <BeatCopy beat={beat} />
    </article>
  );
}

function FinalMessage() {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-[#c47b35]">{FINAL_MESSAGE.kicker}</p>
      <h3 className="mt-4 text-4xl font-black leading-[1.02] tracking-[-0.05em] text-[#176b45] sm:text-5xl lg:text-6xl">
        {FINAL_MESSAGE.title}
      </h3>
      <p className="mt-5 max-w-md text-base leading-7 text-[#4f5953] sm:text-lg">{FINAL_MESSAGE.body}</p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link
          href="/menu"
          className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#10452F] px-6 py-3.5 text-sm font-extrabold !text-white shadow-[0_12px_28px_rgba(16,69,47,0.2)] transition-colors hover:bg-[#0B3826] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10452F]"
        >
          Explore our menu
          <ArrowUpRight size={18} />
        </Link>
        <Link
          href="/contact"
          className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#D7E1D9] bg-white px-6 py-3.5 text-sm font-bold text-[#173D2C] transition-colors hover:border-[#10452F] hover:bg-[#EDF3EE] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10452F]"
        >
          Make an enquiry
          <ArrowUpRight size={18} />
        </Link>
        <a
          href={BUSINESS.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#E97817] px-6 py-3.5 text-sm font-extrabold !text-white shadow-[0_10px_24px_rgba(233,120,23,0.2)] transition-colors hover:bg-[#D4660D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F28C28]"
        >
          Chat on WhatsApp
          <ArrowUpRight size={18} />
        </a>
      </div>
    </div>
  );
}
