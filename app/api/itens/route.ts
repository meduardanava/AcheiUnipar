import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const requireEnv = (name: string) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Variável de ambiente faltando: ${name}. Copie o arquivo .env.example para .env.local e preencha com os valores reais do projeto.`
    );
  }
  return value;
};

// Chave de serviço: fica só no servidor (nunca com prefixo NEXT_PUBLIC).
const supabase = createClient(
  requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
  requireEnv("SUPABASE_SERVICE_ROLE_KEY")
);

const erro = (m: string) => NextResponse.json({ erro: m }, { status: 400 });

async function ehAdmin(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return false;
  const { data } = await supabase.auth.getUser(token);
  return !!data.user?.email && data.user.email === requireEnv("ADMIN_EMAIL");
}

export async function POST(req: Request) {
  const admin = await ehAdmin(req);
  const form = await req.formData();

  if (!admin) {
    // 1. captcha
    const token = String(form.get("cf-turnstile-response") ?? "");
    if (!token) return erro("Confirme o captcha antes de enviar.");
    const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: requireEnv("TURNSTILE_SECRET"), response: token }),
    }).then(async (r) => {
      const text = await r.text();
      if (!text) return { success: false };
      try {
        return JSON.parse(text);
      } catch {
        return { success: false };
      }
    });
    if (!check.success) return erro("Confirme que você não é um robô e tente de novo.");

    // 2. trava de segurança: não aceita novos envios se a fila de aprovação estiver cheia
    const { count } = await supabase
      .from("itens")
      .select("id", { count: "exact", head: true })
      .eq("status", "pendente");
    if ((count ?? 0) >= 100) return erro("Muitos envios aguardando aprovação. Tente novamente mais tarde.");
  }

  // 3. validação dos campos
  const foto = form.get("foto") as File | null;
  const situacao = String(form.get("situacao") ?? "");
  let whatsapp = String(form.get("whatsapp") ?? "").replace(/\D/g, "");
  const instagram = String(form.get("instagram") ?? "").replace(/^@/, "").trim();

  if (!foto || !["image/jpeg", "image/png", "image/webp"].includes(foto.type) || foto.size > 2_000_000)
    return erro("Foto inválida. Use JPG, PNG ou WebP de até 2 MB.");
  if (!["comigo", "deixei_na_faculdade"].includes(situacao)) return erro("Situação inválida.");
  if (whatsapp && !/^\d{10,13}$/.test(whatsapp)) return erro("WhatsApp inválido. Informe DDD e número.");
  if (whatsapp && whatsapp.length <= 11) whatsapp = "55" + whatsapp;
  if (instagram && !/^[A-Za-z0-9._]{1,30}$/.test(instagram)) return erro("Instagram inválido.");
  if (situacao === "comigo" && !whatsapp && !instagram)
    return erro("Informe um WhatsApp ou Instagram para a pessoa entrar em contato.");

  // 4. upload da foto (nome aleatório)
  const path = `${crypto.randomUUID()}.jpg`;
  const up = await supabase.storage.from("fotos").upload(path, foto, { contentType: "image/jpeg" });
  if (up.error) return erro("Falha ao enviar a foto.");

  // 5. grava: visitantes entram como pendente; admin publica direto
  const texto = (campo: string, max: number) => String(form.get(campo) ?? "").trim().slice(0, max) || null;
  const { error } = await supabase.from("itens").insert({
    foto_path: path,
    descricao: texto("descricao", 200),
    local_achado: texto("local_achado", 80),
    situacao,
    onde_deixado: situacao === "deixei_na_faculdade" ? texto("onde_deixado", 80) : null,
    whatsapp: whatsapp || null,
    instagram: instagram || null,
    origem: admin && form.get("origem") === "unipar" ? "unipar" : "comunidade",
    status: admin ? "aprovado" : "pendente",
  });
  if (error) return erro("Falha ao salvar.");

  return NextResponse.json({ ok: true });
}
