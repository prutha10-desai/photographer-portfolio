import type { ReactNode } from "react";
import { info } from "@/data/info";

/** Digits only (wa.me wants the country code without "+"). Inlined at build time. */
const NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

export const whatsappHref = NUMBER
  ? `https://wa.me/${NUMBER}?text=${encodeURIComponent(info.contact.whatsappGreeting)}`
  : null;

interface Props {
  className?: string;
  children: ReactNode;
}

/**
 * Opens a WhatsApp chat with the greeting prefilled (the call to action in the
 * Info page's contact grid). Without a number it renders a disabled-looking
 * span instead of a broken link.
 */
export function WhatsAppLink({ className, children }: Props) {
  if (!whatsappHref) {
    return (
      <span className={`${className ?? ""} is-disabled`} aria-disabled="true" title="WhatsApp number not set">
        {children}
      </span>
    );
  }
  return (
    <a
      href={whatsappHref}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Message Jainam on WhatsApp (opens in a new tab)"
    >
      {children}
    </a>
  );
}
