"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { comprimir } from "@/lib/comprimir";

export default function FormItem({ token }: { token?: string }) {
  const [situacao, setSituacao] = useState("comigo");
  const [msg, setMsg] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const captchaRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (token) return;
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey || !captchaRef.current || !(window as any).turnstile) return;

    if (widgetIdRef.current) {
      (window as any).turnstile.remove(widgetIdRef.current);
    }

    widgetIdRef.current = (window as any).turnstile.render(captchaRef.current, {
      sitekey: siteKey,
      callback: (value: string) => setCaptchaToken(value),
      "error-callback": () => setCaptchaToken(""),
      "expired-callback": () => setCaptchaToken(""),
      "timeout-callback": () => setCaptchaToken(""),
    });

    return () => {
      if (widgetIdRef.current) {
        (window as any).turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [token]);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token && !captchaToken) {
      setMsg("Confirme o captcha antes de enviar.");
      return;
    }

    const form = e.currentTarget;
    const dados = new FormData(form);
    const foto = dados.get("foto") as File | null;
    if (!foto || !foto.size) {
      setMsg("Escolha uma foto do objeto.");
      return;
    }
    setEnviando(true);
    setMsg("");
    try {
      dados.set("foto", await comprimir(foto), "foto.jpg");
      const r = await fetch("/api/itens", {
        method: "POST",
        body: dados,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const text = await r.text();
      let j: { erro?: string } | null = null;
      if (text) {
        try {
          j = JSON.parse(text) as { erro?: string };
        } catch {
          throw new Error(text || "Resposta inválida do servidor.");
        }
      }
      if (!r.ok) throw new Error(j?.erro || text || "Não foi possível enviar.");
      form.reset();
      setCaptchaToken("");
      if (widgetIdRef.current && (window as any).turnstile) {
        (window as any).turnstile.reset(widgetIdRef.current);
      }
      setSituacao("comigo");
      setMsg(token ? "Publicado." : "Enviado. Sua foto aparece no mural depois de aprovada.");
    } catch (err) {
      setMsg((err as Error).message);
    }
    setEnviando(false);
  }

  return (
    <form className="form" onSubmit={enviar}>
      {!token && (
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      )}
      <label>
        Foto do objeto
        <input type="file" name="foto" accept="image/jpeg,image/png,image/webp" required />
      </label>
      <label>
        O que aconteceu com o item?
        <select name="situacao" value={situacao} onChange={(e) => setSituacao(e.target.value)}>
          <option value="comigo">Estou com o item</option>
          <option value="deixei_na_faculdade">Deixei na faculdade</option>
        </select>
      </label>
      {situacao === "deixei_na_faculdade" && (
        <label>
          Onde deixou?
          <input name="onde_deixado" maxLength={80} placeholder="Ex.: secretaria, portaria do bloco B" />
        </label>
      )}
      <label>
        Onde achou? (opcional)
        <input name="local_achado" maxLength={80} placeholder="Ex.: corredor do bloco A" />
      </label>
      <label>
        Descrição (opcional)
        <textarea name="descricao" maxLength={200} rows={2} placeholder="Ex.: garrafa azul com adesivo" />
      </label>
      <label>
        WhatsApp com DDD {situacao === "comigo" ? "" : "(opcional)"}
        <input name="whatsapp" inputMode="numeric" placeholder="45999999999" />
      </label>
      <label>
        Instagram (sem @) {situacao === "comigo" ? "" : "(opcional)"}
        <input name="instagram" placeholder="seu.usuario" />
      </label>
      {token && (
        <label>
          Onde publicar
          <select name="origem" defaultValue="unipar">
            <option value="unipar">Achados e Perdidos da Unipar</option>
            <option value="comunidade">Comunidade</option>
          </select>
        </label>
      )}
      <p className="aviso">
        O contato informado fica público no site. Não fotografe documentos ou cartões com dados visíveis.
      </p>
      {!token && (
        <>
          <input type="hidden" name="cf-turnstile-response" value={captchaToken} />
          <div ref={captchaRef} className="cf-turnstile" />
        </>
      )}
      <button className="btn" disabled={enviando}>
        {enviando ? "Enviando..." : token ? "Publicar" : "Enviar foto"}
      </button>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}
