/* eslint-disable @next/next/no-img-element */
import { Item, urlFoto } from "@/lib/supabase";

export default function Card({ item }: { item: Item }) {
  const comigo = item.situacao === "comigo";
  return (
    <article className="card">
      <img src={urlFoto(item.foto_path)} alt={item.descricao ?? "Objeto encontrado"} loading="lazy" />
      <div className="corpo">
        {item.status === "devolvido" && <span className="tag">Devolvido</span>}
        <strong>
          {comigo
            ? "Quem achou está com o item"
            : `Deixado na faculdade${item.onde_deixado ? `: ${item.onde_deixado}` : ""}`}
        </strong>
        {item.local_achado && <span>Achado em: {item.local_achado}</span>}
        {item.descricao && <span>{item.descricao}</span>}
        <span className="data">{new Date(item.criado_em).toLocaleDateString("pt-BR")}</span>
        {(item.whatsapp || item.instagram) && (
          <div className="contatos">
            {item.whatsapp && (
              <a className="btn" href={`https://wa.me/${item.whatsapp}`} target="_blank" rel="noopener noreferrer">
                Chamar no WhatsApp
              </a>
            )}
            {item.instagram && (
              <a className="btn sec" href={`https://instagram.com/${item.instagram}`} target="_blank" rel="noopener noreferrer">
                Ver Instagram
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
