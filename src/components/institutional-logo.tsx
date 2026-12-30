import Image from "next/image";
import { cn } from "@/lib/utils";

// PNG oficiales transparentes. El logo completo tiene texto negro y va sobre
// superficie clara; en las oscuras se usa solo el emblema.
const versions = {
  completo: { src: "/ICIC.png", width: 1080, height: 437 },
  emblema: { src: "/ICIC-emblema.png", width: 703, height: 241 },
};

export function InstitutionalLogo({
  className,
  alt = "ICIC — Instituto de Capacitación de la Industria de la Construcción",
  version = "completo",
}: {
  className?: string;
  alt?: string;
  version?: keyof typeof versions;
}) {
  return (
    <Image
      {...versions[version]}
      loading="eager"
      alt={alt}
      className={cn("institutional-logo", className)}
      sizes="(max-width: 1023px) 144px, 200px"
    />
  );
}
