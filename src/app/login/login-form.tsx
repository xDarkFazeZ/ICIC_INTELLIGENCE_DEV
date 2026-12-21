"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, "");
  const [visible, setVisible] = useState(false);
  const [user, setUser] = useState("");
  return (
    <form action={action} className="mt-7 grid gap-5" aria-busy={pending}>
      <div className="form-field">
        <label className="text-sm font-medium" htmlFor="email">Correo electrónico</label>
        <Input id="email" name="email" type="email" autoComplete="username" required
          value={user} onChange={event => setUser(event.target.value)} />
      </div>
      <div className="form-field">
        <label className="text-sm font-medium" htmlFor="password">Contraseña</label>
        <div className="relative">
          <Input id="password" name="password" autoComplete="current-password"
            className="pr-12" type={visible ? "text" : "password"} required />
          <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      </div>
      {error && <p role="alert" className="notice notice-error">{error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Verificando…" : "Iniciar sesión"}</Button>
    </form>
  );
}
