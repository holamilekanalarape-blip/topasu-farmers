import type { ReactElement } from "react";
import { SampleBadge } from "@/components/ui";
import { IconFacebook, IconInstagram, IconPhone, IconTiktok, IconWhatsapp, IconX } from "@/components/icons";
import { whatsappLink } from "@/lib/contacts";

export type ContactDetails = {
  phone: string;
  whatsapp: string;
  facebook_url: string;
  instagram_url: string;
  x_url: string;
  tiktok_url: string;
  is_sample?: boolean;
};

export function ContactLinks({ contact }: { contact: ContactDetails }) {
  const items = [
    contact.phone ? { href: `tel:${contact.phone}`, label: contact.phone, icon: <IconPhone size={18} /> } : null,
    contact.whatsapp ? { href: whatsappLink(contact.whatsapp) || contact.whatsapp, label: "WhatsApp", icon: <IconWhatsapp size={18} /> } : null,
    contact.facebook_url ? { href: contact.facebook_url, label: "Facebook", icon: <IconFacebook size={18} /> } : null,
    contact.instagram_url ? { href: contact.instagram_url, label: "Instagram", icon: <IconInstagram size={18} /> } : null,
    contact.x_url ? { href: contact.x_url, label: "X", icon: <IconX size={18} /> } : null,
    contact.tiktok_url ? { href: contact.tiktok_url, label: "TikTok", icon: <IconTiktok size={18} /> } : null,
  ].filter((item): item is { href: string; label: string; icon: ReactElement } => Boolean(item?.href));

  if (items.length === 0) return null;

  return (
    <div className="contact-block">
      <div className="meta-row">
        <strong>Contact</strong>
        <SampleBadge show={Boolean(contact.is_sample)} />
      </div>
      <div className="contact-links">
        {items.map((item) => (
          <a
            key={item.label}
            className="contact-link"
            href={item.href}
            {...(item.href.startsWith("tel:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          >
            {item.icon}
            <span>{item.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
