interface SectionHeadingProps {
  title: string;
  description: string;
  /** For a section that takes its name from this heading. */
  id?: string;
}

export const SectionHeading = ({
  title,
  description,
  id,
}: SectionHeadingProps) => (
  <div className="space-y-xs">
    <h2
      id={id}
      className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar"
    >
      {title}
    </h2>
    <p className="max-w-message-max-width text-body-md leading-body-md text-on-surface-muted rtl:text-body-md-ar rtl:leading-body-md-ar">
      {description}
    </p>
  </div>
);
