import Link from "next/link";
import { Globe, Mail, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { InstitutionalLogo } from "@/components/institutional-logo";

const links = [
  ["/cursos", "Cursos y charlas"],
  ["/calendario", "Calendario de actividades"],
  ["/empresas", "Capacitación para empresas"],
  ["/solicitudes", "Más información"],
  ["/mi-inscripcion", "Cómo dar seguimiento"],
] as const;

const maps =
  "https://www.google.com/maps/place/Cmic+ags/@21.8818961,-102.2694192,17z/data=!3m1!4b1!4m6!3m5!1s0x8429ee0f8f798e1d:0xabd27585855b1c7f!8m2!3d21.8818961!4d-102.2668443!16s%2Fg%2F11b6d50fsl?entry=ttu";

// lucide-react no incluye marcas; estos tres iconos van en línea.
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
    </svg>
  );
}
function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14C17.174 2.097 15.943 2 14.643 2 11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z" />
    </svg>
  );
}
function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Item({ icon, label, href, external, children }: {
  icon: ReactNode;
  label?: string;
  href: string;
  external?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <a href={href} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
        {icon}
        <span>
          {label && <span className="sr-only">{label}: </span>}
          {children}
          {external && <span className="sr-only"> (abre en otra pestaña)</span>}
        </span>
      </a>
    </li>
  );
}

export function PortalFooter() {
  return (
    <footer className="portal-footer">
      <div className="portal-footer-inner">
        <div>
          <InstitutionalLogo version="emblema" alt="ICIC" />
          <p>
            ICIC te ofrece una gran cantidad de cursos en su catálogo completo,
            conoce todas las opciones que tenemos para ti y solicita los cursos
            que necesites en tu empresa.
          </p>
        </div>
        <div>
          <h2>Enlaces de interés</h2>
          <ul>
            {links.map(([href, label]) => (
              <li key={href}><Link href={href}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Contacto</h2>
          <ul>
            <Item icon={<WhatsAppIcon />} label="WhatsApp" href="https://wa.me/524494401155" external>449 440 1155</Item>
            <Item icon={<Phone aria-hidden="true" />} label="Teléfono" href="tel:+524491454288">449 145 4288</Item>
            <Item icon={<Mail aria-hidden="true" />} label="Correo" href="mailto:capacitacionitc@cmicags.mx">capacitacionitc@cmicags.mx</Item>
            <Item icon={<Mail aria-hidden="true" />} label="Correo" href="mailto:cursosicic@cmicags.mx">cursosicic@cmicags.mx</Item>
            <Item icon={<MapPin aria-hidden="true" />} label="Ubicación" href={maps} external>
              Av Tecnológico 110, Ojocaliente, 20190 Aguascalientes, Ags
            </Item>
          </ul>
        </div>
        <div>
          <h2>Sobre Nosotros</h2>
          <ul>
            <Item icon={<Globe aria-hidden="true" />} href="https://www.cmicags.mx/icic" external>ICIC en CMIC Aguascalientes</Item>
            <Item icon={<FacebookIcon />} href="https://www.facebook.com/profile.php?id=100063508602613" external>Facebook</Item>
            <Item icon={<InstagramIcon />} href="https://www.instagram.com/icicags" external>Instagram</Item>
          </ul>
        </div>
      </div>
      <div className="portal-footer-legal">
        <p>© 2027 CMIC/ICIC Delegación Aguascalientes. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
