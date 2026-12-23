"use client";

import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { withBasePath } from "../../../site/site-origin";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(withBasePath("/api/auth"), { method: "POST", body: new FormData(event.currentTarget) });
      if (!response.ok) {
        const body = await response.json().catch(() => ({ error: "" }));
        setError(body.error || "Не удалось войти");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Сервис входа недоступен");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form method="post" action={withBasePath("/api/auth")} className="cms-signin" onSubmit={submit}>
      <label><span>Email редактора</span><input name="email" type="email" autoComplete="username" required /></label>
      <label><span>Пароль</span><input name="password" type="password" autoComplete="current-password" required /></label>
      <label>
        <span>Код из приложения-аутентификатора</span>
        <input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="6 цифр" required />
      </label>
      <button className="btn btn--lime" type="submit" disabled={submitting}>{submitting ? "Проверяем…" : <>Войти <span><ArrowUpRight size={16} strokeWidth={2} /></span></>}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
