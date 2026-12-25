import { CourseImage } from "./course-image";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { localTime, offeringHours } from "../format";
import {
  modalityLabel,
  offeringDateRange,
  offeringPrice,
} from "../presentation";
import type { PublicOffering } from "../types";

export function CourseCard({
  offering,
  href,
  eager = false,
}: {
  offering: PublicOffering;
  href: string;
  eager?: boolean;
}) {
  const price = offeringPrice(offering);
  const schedules = [...new Set(offering.sessions.map(s =>
    localTime(s.starts_at) + " a " + localTime(s.ends_at) + " h"
  ))];
  const modality = modalityLabel(offering.modality);
  return (
    <Card
      className="store-course-card"
      aria-labelledby={"offering-" + offering.id}
    >
      <div className="store-course-photo">
        <CourseImage
          offering={offering}
          decorative
          eager={eager}
          sizes="(min-width: 1300px) 290px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
        />
      </div>
      <CardContent className="store-course-body">
        <h3 id={"offering-" + offering.id}>
          <Link href={href}>{offering.title}</Link>
        </h3>
        <p>
          {offering.facilitator_name ?? (offering.facilitator_role === "ponentes" ? "Ponentes" : "Instructor") + " por confirmar"}
        </p>
        <p className="store-course-dates">{offeringDateRange(offering)}</p>
        <p>{schedules.length > 1 ? "Horarios por sesión" : schedules[0] ?? "Horario por confirmar"}</p>
        <ul className="store-course-tags">
          <li>{modality}</li>
          {offering.sessions.length > 0 && <li>{offeringHours(offering)} horas</li>}
        </ul>
        <p className="store-course-price">{price.label}</p>
        <p className="store-course-price-note">{price.detail}</p>
      </CardContent>
    </Card>
  );
}
