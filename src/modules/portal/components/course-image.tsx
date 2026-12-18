"use client";
import Image from "next/image";
import { useState } from "react";
import { imageUrl } from "../../courses/schemas/image";
import { coursePhoto } from "../presentation";
import type { PublicOffering } from "../types";

export function CourseImage({
  offering,
  sizes,
  eager = false,
  decorative = false,
}: {
  offering: Pick<
    PublicOffering,
    "course_id" | "image_path" | "image_alt" | "category" | "slug"
  >;
  sizes: string;
  eager?: boolean;
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState("");
  const fallback = coursePhoto(offering.category, offering.slug);
  const url = imageUrl(offering.course_id, offering.image_path);
  const remote = url && url !== failed ? url : undefined;
  return (
    <Image
      fill
      src={remote ?? fallback.src}
      alt={decorative ? "" : remote ? (offering.image_alt ?? "") : fallback.alt}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      onError={() => {
        if (remote) setFailed(remote);
      }}
    />
  );
}
