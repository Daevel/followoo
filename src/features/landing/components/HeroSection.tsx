import type { RefObject } from "react";
import { useNavigate } from "react-router";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Mascot } from "@/components/ui/Mascot";
import { Orbits } from "@/components/ui/Orbits";
import { ProductPreview } from "./ProductPreview";

const proofPoints = ["100% local", "No API calls", "Open Source (MIT)"];

type HeroSectionProps = {
  /** Wraps the hero actions; the homepage watches it to reveal the nav CTA. */
  ctaRef?: RefObject<HTMLDivElement | null>;
};

export function HeroSection({ ctaRef }: HeroSectionProps) {
  const navigate = useNavigate();

  return (
    <section
      data-section="hero"
      className="relative isolate overflow-clip pt-12 pb-20 md:pt-20 md:pb-24"
    >
      {/* Wide screens: the orbits turn behind the preview. They sit in their
          own layer, laid out on the same grid so they share the preview's
          center, because the preview's entrance and parallax transforms
          would otherwise trap them above the fade bands. The orbits are
          bigger than the hero: the two bands fade them out before the navbar
          and before the section's bottom edge, so no ring meets a hard line. */}
      <div
        aria-hidden="true"
        data-animate="hero-visual"
        className="pointer-events-none absolute inset-0 z-0 hidden pt-20 pb-24 lg:block"
      >
        <Container
          size="app"
          className="grid h-full grid-cols-[minmax(0,1fr)_520px] items-center gap-14"
        >
          <div className="relative col-start-2">
            <Orbits
              size={760}
              dotScale={0.55}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-85"
            />
          </div>
        </Container>
      </div>
      <div
        aria-hidden="true"
        className="from-surface-0 pointer-events-none absolute inset-x-0 top-0 z-[1] hidden h-32 bg-linear-to-b to-transparent lg:block"
      />
      <div
        aria-hidden="true"
        className="from-surface-0 pointer-events-none absolute inset-x-0 bottom-0 z-[1] hidden h-32 bg-linear-to-t to-transparent lg:block"
      />

      <Container
        size="app"
        className="relative z-[2] grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-14"
      >
        <div className="flex min-w-0 flex-col items-start text-start">
          <div data-animate="hero-trust">
            <Badge
              tone="brand"
              icon={
                <Icon
                  name="shield"
                  color="current"
                  width={12}
                  height={12}
                  aria-hidden="true"
                />
              }
            >
              Your data never leaves your device
            </Badge>
          </div>

          <h1
            data-animate="hero-title"
            className="text-fg mt-5 text-[40px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance sm:text-5xl lg:text-[56px]"
          >
            See who doesn&apos;t follow you back on{" "}
            <span className="text-brand-fg">Instagram</span>.
          </h1>

          <p className="text-fg-muted mt-5 max-w-[470px] text-base leading-7 sm:text-lg">
            Upload your official Instagram export: Followoo analyzes it in your
            browser and shows who doesn&apos;t follow you back, your mutuals and
            your follow-back rate.
          </p>

          <div
            ref={ctaRef}
            data-animate="hero-actions"
            className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
          >
            <Button
              size="lg"
              icon="arrowRight"
              iconPosition="right"
              onClick={() =>
                navigate("/get-started", { state: { isDemo: false } })
              }
            >
              Analyze your data
            </Button>

            <Button
              variant="secondary"
              size="lg"
              icon="eye"
              onClick={() =>
                navigate("/get-started", { state: { isDemo: true } })
              }
            >
              Try demo
            </Button>
          </div>

          <ul className="text-fg-muted mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
            {proofPoints.map((point) => (
              <li
                key={point}
                data-animate="hero-coin"
                className="inline-flex items-center gap-1.5"
              >
                <Icon
                  name="check"
                  color="current"
                  width={14}
                  height={14}
                  className="text-success"
                  aria-hidden="true"
                />
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* The mascot floats on the window's corner. Phones get a small
            mascot peeking from behind the window and no orbits. */}
        <div data-animate="hero-visual" className="relative min-w-0">
          <Mascot
            pose="happy"
            size={56}
            className="absolute -top-10 right-5 lg:hidden"
          />
          <div className="relative">
            <ProductPreview />
          </div>
          <Mascot
            pose="happy"
            size={112}
            className="absolute -top-21 -right-6.5 hidden lg:block"
          />
        </div>
      </Container>
    </section>
  );
}
