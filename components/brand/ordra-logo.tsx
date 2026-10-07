import Image from "next/image";

type OrdraLogoProps = {
  tone?: "primary" | "ivory" | "black";
  markOnly?: boolean;
  className?: string;
  priority?: boolean;
};

const logoSources = {
  primary: "/brand/ordra-primary-logo.png",
  ivory: "/brand/ordra-ivory-logo.png",
  black: "/brand/ordra-black-logo.png"
};

const markSources = {
  primary: "/brand/ordra-primary-icon.png",
  ivory: "/brand/ordra-ivory-icon.png",
  black: "/brand/ordra-primary-icon.png"
};

export function OrdraLogo({
  tone = "primary",
  markOnly = false,
  className,
  priority = false
}: OrdraLogoProps) {
  const src = markOnly ? markSources[tone] : logoSources[tone];
  const width = markOnly ? 42 : 132;
  const height = markOnly ? 42 : 44;

  return (
    <Image
      src={src}
      width={width}
      height={height}
      alt="Ordra"
      className={className}
      priority={priority}
    />
  );
}
