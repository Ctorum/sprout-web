"use client";

import Link from "next/link";
import { useEffect } from "react";
import { api, type ApiError } from "../api";
import type { Auth } from "../data";
import type { Dictionary, Locale } from "../dictionaries";
import { createFormatters, fill } from "../format";
import { readStored, useToken, writeStored } from "../store";
import { Field, Form, FormError } from "../ui";

export function AuthForm({ mode, lang, dict }: { mode: "login" | "register"; lang: Locale; dict: Dictionary }) {
  const token = useToken();
  const register = mode === "register";
  const t = dict.auth;

  useEffect(() => {
    if (token) window.location.replace(`/${lang}`);
  }, [token, lang]);

  async function submit(data: FormData) {
    const auth = await api<Auth>(`/auth/${mode}`, { method: "POST", body: Object.fromEntries(data) }).catch(
      (error: ApiError) => {
        if (register || error.status !== 429) throw error;
        const seconds = error.retryAfter;
        throw new FormError(
          seconds ? fill(t.rateLimitedFor, { time: createFormatters(lang).wait(seconds) }) : t.rateLimited,
        );
      },
    );
    writeStored("token", auth.token);
    if (readStored("token") !== auth.token) throw new FormError(t.storageBlocked);
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">{register ? t.registerTitle : t.loginTitle}</h1>
      <p className="mt-1 mb-6 text-sm text-muted">{register ? t.registerIntro : t.loginIntro}</p>
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <Form
          dict={dict}
          submitLabel={register ? t.registerSubmit : t.loginSubmit}
          onSubmit={submit}
          errors={register ? { 409: t.emailTaken } : { 401: t.wrongCredentials }}
        >
          {register && <Field label={t.name} name="name" autoComplete="name" required />}
          <Field label={t.email} name="email" type="email" autoComplete="email" required />
          <Field
            label={t.password}
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 8 : undefined}
            hint={register ? t.passwordHint : undefined}
            required
          />
        </Form>
      </div>
      <p className="mt-4 text-sm text-muted">
        {register ? t.hasAccount : t.noAccount}{" "}
        <Link
          href={`/${lang}/${register ? "login" : "register"}`}
          className="inline-block py-2 font-bold text-info underline underline-offset-4"
        >
          {register ? t.toLogin : t.toRegister}
        </Link>
      </p>
    </>
  );
}
