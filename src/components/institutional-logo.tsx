import Image from "next/image";
import { cn } from "@/lib/utils";

// Official, opaque JPEG: keep the complete artwork on a compatible white surface.
export function InstitutionalLogo({
  className,
  alt = "ICIC — Instituto de Capacitación de la Industria de la Construcción",
}: {
  className?: string;
  alt?: string;
}) {
  return (
    <Image
      src="/ICIC.jpg"
      width={353}
      height={143}
      loading="eager"
      alt={alt}
      className={cn("institutional-logo", className)}
      sizes="(max-width: 1023px) 144px, 200px"
    />
  );
}
