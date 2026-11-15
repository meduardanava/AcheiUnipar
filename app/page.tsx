"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/components/Card";
import { supabase, Item } from "@/lib/supabase";

type Aba = "comunidade" | "unipar";

export default function Home() {
  const [aba, setAba] = useState<Aba>("comunidade");
  const [itens, setItens] = useState<Item[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    setCarregando(true);
    supabase
      .from("itens")
      .select("*")
      .eq("origem", aba)
      .order("criado_em", { ascending: false })
      .limit(60)
      .then(({ data }) => {
        setItens((data as Item[]) ?? []);
        setCarregando(false);
      });
  }, [aba]);

  return (
    <>
      <h1>Mural de achados</h1>
      <div className="abas">
        <button aria-pressed={aba === "comunidade"} onClick={() => setAba("comunidade")}>Comunidade</button>
        <button aria-pressed={aba === "unipar"} onClick={() => setAba("unipar")}>Achados e Perdidos da Unipar</button>
      </div>
      {carregando ? (
        <p className="vazio">Carregando...</p>
      ) : itens.length === 0 ? (
        <p className="vazio">
          Nada por aqui ainda. Achou algo? <Link href="/postar"><u>Poste a foto</u></Link>.
        </p>
      ) : (
        <div className="grade">
          {itens.map((i) => <Card key={i.id} item={i} />)}
        </div>
      )}
    </>
  );
}
