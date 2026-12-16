import { useState } from "react";
import { useAuth } from "../context/auth";
import { useToast } from "../context/toast";
import { supabase, IS_DEMO } from "../lib/supabase";
import { Field, PageHead } from "../components/ui";

const ROLE_TEXT = { admin: "Administrador(a)", consultor: "Consultor(a)", cliente: "Cliente" } as const;

export default function Account() {
  const { profile, profileError, refreshProfile } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(profile?.full_name || "");
  const [pw, setPw] = useState("");

  async function saveName() {
    if (IS_DEMO || !supabase || !profile) return toast("Indisponível no modo demonstração", "err");
    const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", profile.id);
    if (error) return toast(error.message, "err");
    await refreshProfile();
    toast("Nome atualizado");
  }
  async function savePw() {
    if (IS_DEMO || !supabase) return toast("Indisponível no modo demonstração", "err");
    if (pw.length < 8) return toast("A senha precisa de 8+ caracteres", "err");
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return toast(error.message, "err");
    setPw("");
    toast("Senha definida");
  }

  return (
    <>
      <PageHead eyebrow="Conta" title="Seu acesso" desc="Se você chegou por um convite, defina sua senha aqui para os próximos acessos." />
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="row-between wrap">
          <div>
            <div className="small muted">Seu papel no app</div>
            <div style={{ fontWeight: 600, fontSize: 18 }}>{profile ? ROLE_TEXT[profile.role] : "—"}</div>
            <div className="xs muted">
              {profile?.role === "cliente"
                ? "Vê e responde os diagnósticos da própria empresa."
                : "Equipe Moulis: vê todas as empresas e o menu Admin · Clientes (carteira, usuários e códigos de acesso)."}
            </div>
          </div>
          <button className="btn btn-sm" onClick={async () => { await refreshProfile(); toast("Perfil recarregado do banco"); }}>
            Recarregar perfil
          </button>
        </div>
        {profileError && (
          <div className="callout risk" style={{ marginTop: 12 }}>
            <div className="callout-title">Não foi possível ler seu perfil no banco</div>
            <div className="small">{profileError}</div>
            <div className="xs muted" style={{ marginTop: 4 }}>
              Por isso o app está tratando você como cliente. Rode supabase/diagnostico_rls.sql no SQL Editor e confira se existe uma linha em profiles com o seu id.
            </div>
          </div>
        )}
      </div>
      <div className="grid g-2">
        <div className="card card-pad stack">
          <Field label="E-mail">
            <input className="input" value={profile?.email || ""} disabled />
          </Field>
          <Field label="Nome">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div>
            <button className="btn" onClick={saveName}>
              Salvar nome
            </button>
          </div>
        </div>
        <div className="card card-pad stack">
          <Field label="Nova senha" hint="Mínimo de 8 caracteres.">
            <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          </Field>
          <div>
            <button className="btn btn-primary" onClick={savePw}>
              Definir senha
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
