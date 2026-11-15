"use client";
import { useCallback, useEffect, useState } from "react";
import Card from "@/components/Card";
import FormItem from "@/components/FormItem";
import { supabase, Item } from "@/lib/supabase";

export default function Admin() {
  const [token, setToken] = useState<string>();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [filtro, setFiltro] = useState<Item["status"]>("pendente");
  const [itens, setItens] = useState<Item[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setToken(data.session?.access_token));
  }, []);

  const carregar = useCallback(async () => {
    const { data } = await supabase
      .from("itens")
      .select("*")
      .eq("status", filtro)
      .order("criado_em", { ascending: false });
    setItens((data as Item[]) ?? []);
  }, [filtro]);

  useEffect(() => {
    if (token) carregar();
  }, [token, carregar]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) return setErro("E-mail ou senha incorretos.");
    setErro("");
    setToken(data.session?.access_token);
  }

  async function mudar(id: string, status: Item["status"]) {
    await supabase.from("itens").update({ status }).eq("id", id);
    carregar();
  }

  if (!token) {
    return (
      <>
        <h1>Admin</h1>
        <form className="form" onSubmit={entrar}>
          <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Senha<input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required /></label>
          <button className="btn">Entrar</button>
          {erro && <p role="alert">{erro}</p>}
        </form>
      </>
    );
  }

  return (
    <>
      <h1>Admin</h1>
      <details style={{ marginBottom: 24 }}>
        <summary><strong>Publicar item (Achados e Perdidos da Unipar)</strong></summary>
        <FormItem token={token} />
      </details>

      <div className="abas">
        {(["pendente", "aprovado", "devolvido", "recusado"] as const).map((s) => (
          <button key={s} aria-pressed={filtro === s} onClick={() => setFiltro(s)}>{s}</button>
        ))}
      </div>

      {itens.length === 0 && <p className="vazio">Nenhum item em &quot;{filtro}&quot;.</p>}
      <div className="grade">
        {itens.map((i) => (
          <div key={i.id} className="adm">
            <Card item={i} />
            <div className="acoes">
              {i.status !== "aprovado" && <button className="btn" onClick={() => mudar(i.id, "aprovado")}>Aprovar</button>}
              {i.status === "aprovado" && <button className="btn" onClick={() => mudar(i.id, "devolvido")}>Marcar devolvido</button>}
              {i.status !== "recusado" && <button className="btn sec" onClick={() => mudar(i.id, "recusado")}>Recusar</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
