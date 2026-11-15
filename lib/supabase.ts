import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const urlFoto = (path: string) =>
  supabase.storage.from("fotos").getPublicUrl(path).data.publicUrl;

export type Item = {
  id: string;
  foto_path: string;
  descricao: string | null;
  local_achado: string | null;
  situacao: "comigo" | "deixei_na_faculdade";
  onde_deixado: string | null;
  whatsapp: string | null;
  instagram: string | null;
  origem: "comunidade" | "unipar";
  status: "pendente" | "aprovado" | "devolvido" | "recusado";
  criado_em: string;
};
