import { CourseImage } from "./course-image";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  UserRound,
  Timer,
  Monitor,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { offeringHours, localTime } from "../format";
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
  const ModalityIcon = offering.modality === "virtual" ? Monitor : MapPin;
  return (
    <Card
      className="store-course-card"
      aria-labelledby={"offering-" + offering.id}
    >
      <Link
        href={href}
        className="store-course-photo"
        tabIndex={-1}
        aria-hidden="true"
      >
        <CourseImage
          offering={offering}
          decorative
          eager={eager}
          sizes="(min-width: 1440px) 320px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />
      </Link>
      <CardContent className="store-course-body">
        <p className="store-course-category">
          {offering.activity_type === "charla" ? "Charla" : "Curso"}
          {offering.category && ` · ${offering.category}`}
        </p>
        <h3 id={"offering-" + offering.id}>
          <Link href={href}>{offering.title}</Link>
        </h3>
        <div className="store-course-meta">
          <p>
            <CalendarDays aria-hidden="true" />
            <span>{offeringDateRange(offering)}</span>
          </p>
          <p className="course-mode">
            <ModalityIcon aria-hidden="true" />
            <span>{modalityLabel(offering.modality)}</span>
          </p>
          <p>
            <Clock3 aria-hidden="true" />
            <strong>{schedules.length > 1 ? "Horarios por sesión" : schedules[0] ?? "Horario por confirmar"}</strong>
          </p>
          <p>
            <UserRound aria-hidden="true" />
            <span>
              {offering.facilitator_role === "ponentes" ? "Ponentes" : "Instructor"} ·{" "}
              {offering.facilitator_name || "Por confirmar"}
              {offering.facilitator_name && offering.facilitator_status !== "confirmado" && " (por confirmar)"}
            </span>
          </p>
          <p>
            <Timer aria-hidden="true" />
            <span>
              {offering.sessions.length
                ? offeringHours(offering) +
                  " horas · " +
                  offering.sessions.length +
                  (offering.sessions.length === 1 ? " sesión" : " sesiones")
                : "Duración por confirmar"}
            </span>
          </p>
        </div>
      </CardContent>
      <CardFooter className="store-course-footer">
        <div>
          <p className="store-course-price">{price.label}</p>
          <p className="store-course-price-note">{price.detail}</p>
        </div>
        <Button asChild variant="ghost" className="store-course-action">
          <Link href={href} aria-label={"Ver detalles de " + offering.title}>
            Ver detalles
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
