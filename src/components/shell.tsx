import Link from "next/link";
import type { ReactNode } from "react";
import { cartCounts, type SessionUser } from "@/lib/auth";
import { AskTopasu } from "./ask-topasu";
import { IconCart, IconLeaf, IconUser } from "./icons";
import { NavLinks } from "./nav-links";
import { PaymentBanner } from "./payment-banner";

export async function AppShell({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  const counts = user && user.role !== "admin" ? await cartCounts(user.id) : { seeds: 0, market: 0 };
  const cartTotal = counts.seeds + counts.market;
  const accountHref = user ? (user.role === "admin" ? "/admin" : user.role === "seller" ? "/sell" : "/account") : "/login";

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="app-header">
        <Link className="brand" href="/">
          <span className="brand-mark"><IconLeaf /></span>
          Topasu
        </Link>
        <nav className="desktop-nav" aria-label="Primary">
          <NavLinks role={user?.role ?? null} variant="desktop" />
        </nav>
        <div className="header-actions">
          {user && user.role !== "seller" && user.role !== "admin" ? (
            <Link className="icon-btn" href="/cart" aria-label={`Cart, ${cartTotal} items`}>
              <IconCart />
              {cartTotal > 0 ? <span className="badge-count">{cartTotal}</span> : null}
            </Link>
          ) : null}
          <Link className="icon-btn" href={accountHref} aria-label={user ? "Account" : "Log in"}>
            <IconUser />
          </Link>
        </div>
      </header>
      <PaymentBanner compact />
      <main id="main" className="page">{children}</main>
      <AskTopasu />
      <nav className="bottom-nav" aria-label="Primary">
        <NavLinks role={user?.role ?? null} variant="mobile" />
      </nav>
    </>
  );
}
