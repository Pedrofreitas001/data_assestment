// Central de códigos de acesso: gera um código por empresa para o time do cliente
// criar o próprio usuário, sem cadastro manual no Supabase.
import { useMemo, useState } from "react";
import { Check, Copy, KeyRound, Link2, MessageSquareText, Power } from "lucide-react";
import { useOrg } from "../context/org";
import { useToast } from "../context/toast";
import { useRows } from "../lib/useRows";
import { uid } from "../lib/store";
import { friendlyError } from "../lib/errors";
import { relTime } from "../lib/format";
import { STATUS_LABEL, codeStatus, formatCode, generateCode, joinLink, joinMessage, type AccessCode } from "../model/accessCodes";
import { Empty, Field, Spinner } from "../components/ui";

const VALIDITY = [
  { days: 7, label: "7 dias" },
  { days: 30, label: "30 dias" },
  { days: 90, label: "90 dias" },
  { days: 0, label: "Sem prazo" },
];

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
}

export default function AdminAccessCodes() {
  const { orgId } = useOrg();
  const toast = useToast();
  const orgs = useRows("organizations", null, { all: true });
  const codes = useRows("access_codes", null, { all: true });
  const [org, setOrg] = useState<string>("");
  const [label, setLabel] = useState("");
  const [days, setDays] = useState(30);
  const [limit, setLimit] = useState("");
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<AccessCode | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const target = org || orgId || orgs.rows[0]?.id || "";
  const orgName = (id: string) => orgs.rows.find((o) => o.id === id)?.name ?? "—";
  const list = useMemo(() => [...codes.rows].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || ""))), [codes.rows]);

  const doCopy = async (text: string, what: string, key: string) => {
    await copy(text);
    setCopied(key);
    toast(`${what} copiado`);
    window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
  };

  const create = async () => {
    if (!target) return toast("Cadastre uma empresa antes de gerar códigos.", "err");
    const max = limit.trim() ? Math.max(1, Math.floor(Number(limit))) : null;
    if (limit.trim() && !Number.isFinite(max)) return toast("Limite de pessoas inválido.", "err");
    setBusy(true);
    try {
      let saved: AccessCode | null = null;
      for (let attempt = 0; attempt < 3 && !saved; attempt++) {
        try {
          saved = await codes.save({
            id: uid(),
            organization_id: target,
            code: generateCode(),
            label: label.trim() || null,
            role: "cliente",
            max_uses: max,
            uses: 0,
            expires_at: days ? new Date(Date.now() + days * 864e5).toISOString() : null,
            active: true,
          });
        } catch (e) {
          // código repetido (raríssimo): tenta outro
          if (!/duplicate|23505|unique/i.test(String((e as Error).message))) throw e;
        }
      }
      setFresh(saved);
      setLabel("");
      toast("Código gerado");
    } catch (e) {
      toast(friendlyError(e, "Não foi possível gerar o código"), "err");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (c: AccessCode) => {
    try {
      await codes.save({ ...c, active: !c.active });
      toast(c.active ? "Código desativado: ninguém mais entra com ele" : "Código reativado");
    } catch (e) {
      toast(friendlyError(e, "Não foi possível alterar"), "err");
    }
  };

  return (
    <div className="ac">
      <p className="small muted" style={{ margin: "0 0 14px" }}>
        Gere um código para a empresa e envie ao time do cliente. Cada pessoa cria o próprio usuário com o código e entra já vinculada à empresa, com perfil <b>Cliente</b> — sem cadastro manual.
      </p>
      <div className="ac-grid">
        <section className="card card-pad">
          <h3 className="card-title" style={{ marginBottom: 12 }}>
            <KeyRound size={16} style={{ verticalAlign: -2, marginRight: 6 }} />
            Gerar código de acesso
          </h3>
          <div className="stack" style={{ gap: 12 }}>
            <Field label="Empresa">
              <select className="select" value={target} onChange={(e) => setOrg(e.target.value)}>
                {orgs.rows.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nome do grupo (opcional)" hint="Para você saber a quem enviou. Ex.: Time comercial, Diretoria.">
              <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex.: Time comercial" />
            </Field>
            <Field label="Validade">
              <div className="chips">
                {VALIDITY.map((v) => (
                  <button key={v.days} type="button" className={`chip ${days === v.days ? "on" : ""}`} onClick={() => setDays(v.days)}>
                    {v.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Limite de pessoas (opcional)" hint="Vazio = sem limite enquanto o código estiver ativo.">
              <input className="input" inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ""))} placeholder="Ex.: 5" />
            </Field>
            <button className="btn btn-primary" disabled={busy || !target} onClick={create}>
              {busy ? <Spinner /> : "Gerar código"}
            </button>
          </div>
        </section>

        <section className={`card card-pad ac-fresh ${fresh ? "on" : ""}`}>
          {fresh ? (
            <>
              <span className="ac-kicker">Código pronto · {orgName(fresh.organization_id)}</span>
              <div className="ac-code">{formatCode(fresh.code)}</div>
              <p className="small muted" style={{ margin: "0 0 14px" }}>
                {fresh.label ? `${fresh.label} · ` : ""}
                {fresh.expires_at ? `vale até ${new Date(fresh.expires_at).toLocaleDateString("pt-BR")}` : "sem prazo"}
                {fresh.max_uses ? ` · até ${fresh.max_uses} pessoa${fresh.max_uses > 1 ? "s" : ""}` : ""}
              </p>
              <div className="ac-actions">
                <button className="btn btn-primary" onClick={() => doCopy(joinMessage(orgName(fresh.organization_id), fresh.code), "Mensagem", "msg")}>
                  {copied === "msg" ? <Check size={15} /> : <MessageSquareText size={15} />} Copiar mensagem pronta
                </button>
                <button className="btn" onClick={() => doCopy(joinLink(fresh.code), "Link", "link")}>
                  {copied === "link" ? <Check size={15} /> : <Link2 size={15} />} Copiar link
                </button>
                <button className="btn" onClick={() => doCopy(formatCode(fresh.code), "Código", "code")}>
                  {copied === "code" ? <Check size={15} /> : <Copy size={15} />} Copiar código
                </button>
              </div>
              <pre className="ac-msg">{joinMessage(orgName(fresh.organization_id), fresh.code)}</pre>
            </>
          ) : (
            <div className="ac-empty">
              <KeyRound size={22} />
              <b>O código aparece aqui</b>
              <span className="small muted">Com a mensagem pronta para mandar por e-mail ou WhatsApp. Quem abrir o link já cai na tela de cadastro com o código preenchido.</span>
            </div>
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: 20 }}>
        <div className="card-head">
          <div>
            <h3 className="card-title">Códigos gerados</h3>
            <p className="card-sub">Desative um código a qualquer momento: quem já entrou continua com acesso; ninguém novo entra com ele.</p>
          </div>
        </div>
        {codes.loading ? (
          <div className="card-body">
            <Spinner />
          </div>
        ) : !list.length ? (
          <Empty icon={<KeyRound size={20} />} title="Nenhum código ainda">
            Gere o primeiro código acima.
          </Empty>
        ) : (
          <table className="table table-stack">
            <thead>
              <tr>
                <th>Código</th>
                <th>Empresa</th>
                <th>Grupo</th>
                <th>Pessoas</th>
                <th>Validade</th>
                <th>Situação</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const st = codeStatus(c);
                return (
                  <tr key={c.id}>
                    <td data-label="Código">
                      <span className="ac-mono">{formatCode(c.code)}</span>
                    </td>
                    <td data-label="Empresa">{orgName(c.organization_id)}</td>
                    <td data-label="Grupo">{c.label || <span className="muted">—</span>}</td>
                    <td data-label="Pessoas">
                      {c.uses}
                      {c.max_uses ? ` de ${c.max_uses}` : ""}
                    </td>
                    <td data-label="Validade">{c.expires_at ? new Date(c.expires_at).toLocaleDateString("pt-BR") : "Sem prazo"}</td>
                    <td data-label="Situação">
                      <span className={`ac-st ac-st-${st}`}>{STATUS_LABEL[st]}</span>
                    </td>
                    <td className="ac-row-actions">
                      <button className="btn btn-sm btn-ghost" title="Copiar mensagem pronta" onClick={() => doCopy(joinMessage(orgName(c.organization_id), c.code), "Mensagem", c.id)}>
                        {copied === c.id ? <Check size={14} /> : <MessageSquareText size={14} />} Mensagem
                      </button>
                      <button className="btn btn-sm btn-ghost" title={c.active ? "Desativar" : "Reativar"} onClick={() => toggle(c)}>
                        <Power size={14} /> {c.active ? "Desativar" : "Reativar"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {list.length > 0 && <p className="xs muted" style={{ padding: "10px 16px 14px", margin: 0 }}>Último código gerado {relTime(list[0].created_at || "")}.</p>}
      </section>
    </div>
  );
}
