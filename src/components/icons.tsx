import type { ReactNode } from "react";

type IconProps = { size?: number };

function Svg({ size = 22, children }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

export function IconHome(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </Svg>
  );
}

export function IconSeed(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 20c6-1 8-7 8-12-6 1-11 5-12 12 1.4-.2 2.7-.2 4 0Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 16c1.5-3 4-5.5 8-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

export function IconMarket(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 9h16l-1.2 10.2A2 2 0 0 1 16.8 21H7.2a2 2 0 0 1-2-1.8L4 9Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 9V7a4 4 0 0 1 8 0v2" stroke="currentColor" strokeWidth="1.8" />
    </Svg>
  );
}

export function IconLoan(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="6" width="17" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 10h17" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 14h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

export function IconUser(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 19.2c1.4-3 4-4.5 7-4.5s5.6 1.5 7 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

export function IconCart(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 5h2l1.4 9.2A2 2 0 0 0 9.4 16h7.8a2 2 0 0 0 2-1.6L20.5 8H7" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="10" cy="19.5" r="1.3" fill="currentColor" />
      <circle cx="17" cy="19.5" r="1.3" fill="currentColor" />
    </Svg>
  );
}

export function IconPhone(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7.2 4.8h2.1l1 3.1-1.5 1.1a11 11 0 0 0 5.2 5.2l1.1-1.5 3.1 1v2.1c0 .7-.6 1.4-1.4 1.4C10.4 17.2 6.8 13.6 6.8 6.2c0-.8.6-1.4 1.4-1.4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </Svg>
  );
}

export function IconWhatsapp(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4.5a7.2 7.2 0 0 0-6.2 10.9L5 19.5l4.2-.8A7.2 7.2 0 1 0 12 4.5Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9.2 9.4c.3 1.8 1.8 3.4 3.7 3.8l.8-1.1 1.6.5v1.2c-2.6.4-5.4-1.8-6.1-4.4h1.2l.5 1.5-1.7-1.5Z" fill="currentColor" />
    </Svg>
  );
}

export function IconFacebook(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14 8.2h2V5.5h-2c-2.2 0-3.6 1.5-3.6 3.8V11H8.5v2.6h1.9V19h2.7v-5.4H15l.4-2.6h-2.3V9.4c0-.7.3-1.2.9-1.2Z" fill="currentColor" />
    </Svg>
  );
}

export function IconInstagram(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4.5" y="4.5" width="15" height="15" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.3" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="16.4" cy="7.6" r="0.9" fill="currentColor" />
    </Svg>
  );
}

export function IconX(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6.5 17.5 18M17.5 6.5 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

export function IconTiktok(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14 5.5c.6 2.2 2.1 3.6 4.2 4v2.3c-1.5 0-2.9-.5-4.1-1.4v5.3A4.7 4.7 0 1 1 9.2 11v2.4a2.3 2.3 0 1 0 2.4 2.3V5.5H14Z" fill="currentColor" />
    </Svg>
  );
}

export function IconLeaf() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 19c8-1 12-7 13-14-7 1-12 6-13 14Z" fill="#95d5b2" />
      <path d="M7 17c2-4 5-7 10-10" stroke="#1b4332" strokeWidth="1.4" />
    </svg>
  );
}
