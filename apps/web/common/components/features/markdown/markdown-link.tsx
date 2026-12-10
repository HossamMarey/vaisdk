import type { AnchorHTMLAttributes } from "react";

type MarkdownLinkProps = AnchorHTMLAttributes<HTMLAnchorElement>;

/** The renderer has already left out unsafe addresses and set the new tab. */
export const MarkdownLink = ({
  href,
  target,
  rel,
  title,
  children,
}: MarkdownLinkProps) => (
  <a
    href={href}
    target={target}
    rel={rel}
    title={title}
    className="rounded-sm text-primary underline underline-offset-2 hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
  >
    <bdi>{children}</bdi>
  </a>
);
