import Link from "next/link";
import { ArrowLeft, CalendarDays, ChartLine, CreditCard } from "lucide-react";
import { InstitutionalLogo } from "@/components/institutional-logo";
import { LoginForm } from "./login-form";
import "./login.css";

export const metadata = { title: "Acceso administrativo" };

const features = [
  [ChartLine, "Horas-hombre capacitadas", "Participantes por las horas de cada curso, mes a mes."],
  [CreditCard, "Inscripciones y pagos", "Quién está inscrito, quién debe y cuánto."],
  [CalendarDays, "Grupos y calendario", "Fechas, instructor, aula y cupo de cada edición."],
] as const;

export default function LoginPage() {
  return (
    <main className="login">
      <section className="login-brand" aria-label="ICIC Intelligence">
        <div className="login-logo"><InstitutionalLogo alt="ICIC" /></div>
        <div>
          <h2>La capacitación de la construcción, en un solo panel</h2>
          <ul>
            {features.map(([Icon, title, text]) => (
              <li key={title}>
                <span aria-hidden="true"><Icon /></span>
                <p><strong>{title}</strong>{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="login-place">ICIC–CMIC Aguascalientes</p>
      </section>
      <section className="login-access" aria-labelledby="login-title">
        <div className="login-card">
          <InstitutionalLogo className="login-card-logo" alt="ICIC" />
          <h1 id="login-title">Inicia sesión</h1>
          <p>Acceso para el personal del instituto.</p>
          <LoginForm />
        </div>
        <Link href="/cursos" className="login-back">
          <ArrowLeft size={16} aria-hidden="true" /> Ir al portal de cursos
        </Link>
      </section>
    </main>
  );
}
