"use client";

import { startTransition, useActionState, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login } from "./actions";

const schema = z.object({
  email: z.string().trim().min(1, "Escribe tu correo.").pipe(z.email("Revisa el correo; falta algo.")),
  password: z.string().min(1, "Escribe tu contraseña."),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const [error, action, pending] = useActionState(login, "");
  const [visible, setVisible] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  // La validación del navegador solo ayuda; el servidor vuelve a comprobar todo.
  const submit = handleSubmit((values) => {
    const data = new FormData();
    data.set("email", values.email);
    data.set("password", values.password);
    startTransition(() => action(data));
  });
  return (
    <form action={action} onSubmit={submit} noValidate className="mt-7 grid gap-5" aria-busy={pending}>
      <div className="form-field">
        <label className="text-sm font-medium" htmlFor="email">Correo electrónico</label>
        <Input id="email" type="email" autoComplete="username" required {...register("email")}
          aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
        {errors.email && <p id="email-error" className="field-error">{errors.email.message}</p>}
      </div>
      <div className="form-field">
        <label className="text-sm font-medium" htmlFor="password">Contraseña</label>
        <div className="relative">
          <Input id="password" autoComplete="current-password" className="pr-12" required
            type={visible ? "text" : "password"} {...register("password")}
            aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} />
          <Button type="button" variant="ghost" size="icon" className="absolute right-0.5 top-1/2 -translate-y-1/2"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
        {errors.password && <p id="password-error" className="field-error">{errors.password.message}</p>}
      </div>
      {error && <p role="alert" className="notice notice-error">{error}</p>}
      <Button type="submit" disabled={pending}>
        {pending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
        {pending ? "Verificando…" : "Iniciar sesión"}
      </Button>
    </form>
  );
}
