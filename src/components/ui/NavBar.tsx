import { Show, SignInButton, UserButton, useAuth } from "@clerk/react";
import clsx from "clsx";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useFeatureFlag } from "@/analytics";
import { SYNC_FEATURE_FLAG_KEY } from "@/features/sync/constants";
import { Button } from "./Button";
import { Container } from "./Container";
import { FabIcon } from "./FabIcon";
import { ThemeMenu, ThemeSwitch } from "./ThemeMenu";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/instructions-to-start", label: "How to start" },
  { to: "/get-started", label: "Analyze your export" },
  { to: "/updates", label: "Updates" },
];

const historyLink = { to: "/history", label: "History" };

// Clerk's avatar defaults to 28px; 32px matches the other navbar controls.
const userButtonAppearance = { elements: { avatarBox: "size-8" } };

/** Desktop: "Sign in" reads as one more nav link; signed in, the avatar. */
function NavAuthEntry() {
  return (
    <Show
      when="signed-in"
      fallback={
        <SignInButton mode="modal">
          <button
            type="button"
            className={clsx(navLinkClass(false, "desktop"), "cursor-pointer")}
          >
            Sign in
          </button>
        </SignInButton>
      }
    >
      <UserButton appearance={userButtonAppearance} />
    </Show>
  );
}

// Active link sits on a faint pill; everything else stays muted.
function navLinkClass(isActive: boolean, size: "desktop" | "mobile") {
  return clsx(
    "rounded-lg font-medium transition-colors focus-visible:shadow-ring focus-visible:outline-none",
    size === "desktop" ? "px-2.5 py-1.5 text-sm" : "px-3 py-2.5 text-[15px]",
    isActive ? "bg-line-subtle text-fg" : "text-fg-muted hover:text-fg"
  );
}

type NavBarProps = {
  /** Pins the bar to the top with a translucent background (homepage). */
  sticky?: boolean;
};

export function NavBar({ sticky = false }: NavBarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    let abortController: AbortController | null = null;
    const runEffect = () => {
      setIsMenuOpen(false);
    };

    abortController = new AbortController();
    void runEffect();

    return () => {
      abortController?.abort();
    };
  }, []);

  const isActiveLink = (to: string) => location.pathname === to;

  // History is only for signed-in users with encrypted history enabled;
  // it sits right before Updates.
  const { isSignedIn } = useAuth();
  const isSyncEnabled = useFeatureFlag(SYNC_FEATURE_FLAG_KEY, false);
  const links =
    isSignedIn && isSyncEnabled
      ? navLinks.flatMap((link) =>
          link.to === "/updates" ? [historyLink, link] : [link]
        )
      : navLinks;

  return (
    <header
      className={clsx(
        "pt-[env(safe-area-inset-top)]",
        sticky &&
          "border-line-subtle bg-surface-0/80 sticky top-0 z-40 border-b backdrop-blur-md"
      )}
    >
      {/* Same container as the page content, so the logo lines up with
          the page titles at every width. */}
      <Container size="app">
        <nav
          id="navbar-inner"
          className="text-fg relative flex h-16 items-center justify-between md:h-20"
        >
          <div
            id="navbar-left"
            className="hidden w-full items-center gap-6 lg:flex"
          >
            <Link
              to="/"
              className="focus-visible:shadow-ring flex items-center gap-2.5 rounded-lg focus-visible:outline-none"
              aria-label="Go to homepage"
            >
              <img src="/favicon.svg" alt="" width={24} height={24} />
              <span className="text-[15px] font-semibold tracking-[-0.01em]">
                Followoo
              </span>
            </Link>

            <div className="flex items-center gap-1">
              {links
                .filter((link) => link.to !== "/updates")
                .map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    state={
                      link.to === "/get-started" ? { isDemo: false } : undefined
                    }
                    aria-current={isActiveLink(link.to) ? "page" : undefined}
                    className={navLinkClass(isActiveLink(link.to), "desktop")}
                  >
                    {link.label}
                  </Link>
                ))}
            </div>
          </div>

          {/* Same rhythm as the links on the left (gap-1), then a thin
              divider between navigation and the account. */}
          <div
            id="navbar-right"
            className="hidden shrink-0 flex-row items-center gap-1 lg:flex"
          >
            <Link
              to="/updates"
              aria-current={isActiveLink("/updates") ? "page" : undefined}
              className={navLinkClass(isActiveLink("/updates"), "desktop")}
            >
              Updates
            </Link>
            <ThemeMenu />
            <span aria-hidden="true" className="bg-line-strong mx-2 h-5 w-px" />
            <NavAuthEntry />
          </div>

          <Link
            to="/"
            className="focus-visible:shadow-ring flex items-center gap-2.5 rounded-lg focus-visible:outline-none lg:hidden"
            aria-label="Go to homepage"
          >
            <img src="/favicon.svg" alt="" width={24} height={24} />
            <span className="text-[15px] font-semibold tracking-[-0.01em]">
              Followoo
            </span>
          </Link>

          {/* Phones and tablets: signed in, the avatar sits next to the menu
              button, so the account is one tap away. */}
          <div className="flex items-center gap-2 lg:hidden">
            <Show when="signed-in">
              <UserButton appearance={userButtonAppearance} />
            </Show>
            <FabIcon
              icon={isMenuOpen ? "close" : "menu"}
              variant="ghost"
              aria-label={
                isMenuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setIsMenuOpen((prev) => !prev)}
            />
          </div>

          <div
            id="mobile-navigation"
            inert={!isMenuOpen}
            className={clsx(
              "border-line-strong bg-surface-2 shadow-elev-2 absolute top-full left-0 z-50 w-full overflow-hidden rounded-card border transition-all duration-300 lg:hidden",
              isMenuOpen
                ? "pointer-events-auto mt-2 opacity-100"
                : "pointer-events-none mt-0 opacity-0"
            )}
          >
            <div className="flex flex-col gap-0.5 p-2">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={isActiveLink(link.to) ? "page" : undefined}
                  className={navLinkClass(isActiveLink(link.to), "mobile")}
                >
                  {link.label}
                </Link>
              ))}
              <div className="border-line-subtle mt-1.5 border-t pt-2.5 pb-1">
                <ThemeSwitch />
              </div>
              <Show when="signed-out">
                <div className="border-line-subtle mt-1.5 border-t px-1 pt-3 pb-1">
                  <SignInButton mode="modal">
                    <Button variant="secondary" className="w-full">
                      Sign in
                    </Button>
                  </SignInButton>
                </div>
              </Show>
            </div>
          </div>
        </nav>
      </Container>
    </header>
  );
}
