import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { InstitutionalLogo } from "@/components/institutional-logo";
import { LoginForm } from "./login-form";
import "./login.css";

export const metadata = { title: "Acceso administrativo" };

/** Arcos del emblema de ICIC, ampliados como fondo. */
function EmblemArcs() {
  return (
    <svg className="login-arcs" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="none">
        <ellipse cx="1130" cy="800" rx="800" ry="400" stroke="#7d1721" strokeWidth="120" opacity=".5" />
        <ellipse cx="1190" cy="815" rx="700" ry="330" stroke="#9fb0b5" strokeWidth="46" />
        <ellipse cx="1225" cy="825" rx="655" ry="298" stroke="#fff" strokeWidth="22" />
        <ellipse cx="180" cy="60" rx="560" ry="270" stroke="#fa0c00" strokeWidth="90" opacity=".55" />
      </g>
      <ellipse cx="1250" cy="830" rx="625" ry="275" fill="#e01a14" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <main className="login">
      <EmblemArcs />
      <div className="login-card">
        <section className="login-photo" aria-label="ICIC Intelligence">
          <Image src="/login/capacitacion.webp" alt="" fill loading="eager" fetchPriority="high"
            sizes="(max-width: 899px) 100vw, 520px" />
          <div className="login-frame">
            <h2>La capacitación de la construcción, en un solo panel</h2>
            <p>ICIC–CMIC Aguascalientes</p>
          </div>
        </section>
        <section className="login-access" aria-labelledby="login-title">
          <div className="login-form">
            <InstitutionalLogo alt="ICIC, Instituto de Capacitación de la Industria de la Construcción" />
            <h1 id="login-title">Inicia sesión</h1>
            <p>Acceso para el personal del instituto.</p>
            <LoginForm />
            <Link href="/cursos" className="login-back">
              <ArrowLeft size={16} aria-hidden="true" /> Ir al portal de cursos
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
