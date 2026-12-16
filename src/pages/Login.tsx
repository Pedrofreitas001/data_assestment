import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../context/auth";
import { IS_DEMO } from "../lib/supabase";
import { Field, MoulisMark, Spinner } from "../components/ui";
import { formatCode } from "../model/accessCodes";

type Mode = "password" | "magic" | "code" | "reset";

// Link enviado pela consultoria: /?codigo=K7QM2XPA abre direto o cadastro por código.
const initialCode = (() => {
  try {
    return new URLSearchParams(location.search).get("codigo") || "";
  } catch {
    return "";
  }
})();

export default function Login() {
  const { signInPassword, signInMagic, joinWithCode, resetPassword, enterDemo } = useAuth();
  const [mode, setMode] = useState<Mode>(initialCode ? "code" : "password");
  const [code, setCode] = useState(initialCode ? formatCode(initialCode) : "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "password") await signInPassword(email, password);
      if (mode === "magic") {
        await signInMagic(email);
        setMsg({ kind: "ok", text: "Enviamos um link de acesso para o seu e-mail." });
      }
      if (mode === "code") await joinWithCode(code, name, email, password);
      if (mode === "reset") {
        await resetPassword(email);
        setMsg({ kind: "ok", text: "Se o e-mail existir, você receberá um link para redefinir a senha." });
      }
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "Não foi possível entrar." });
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, string> = { password: "Entrar", magic: "Entrar com link", code: "Criar meu acesso", reset: "Redefinir senha" };

  return (
    <div className="login">
      <section className="login-art">
        <div className="row" style={{ gap: 12 }}>
          <span className="brand-mark">
            <MoulisMark size={18} />
          </span>
          <span className="brand-name" style={{ fontSize: 22 }}>
            moulis
          </span>
        </div>
        <div>
          <p className="login-eyebrow">Diagnóstico de maturidade de dados</p>
          <h1>Saiba onde seus dados estão hoje — e o que fazer a seguir.</h1>
          <p>Um diagnóstico objetivo, um relatório claro e um plano de ação priorizado.</p>
        </div>
        <p className="xs" style={{ color: "#6b6b6b", margin: 0 }}>
          © Moulis Advisory
        </p>
      </section>

      <section className="login-form">
        <div className="login-box">
          <h2 className="page-title" style={{ fontSize: 32, marginBottom: 6 }}>
            {IS_DEMO ? "Boas-vindas" : titles[mode]}
          </h2>

          {IS_DEMO ? (
            <>
              <p className="muted" style={{ marginTop: 0 }}>
                O Supabase ainda não está configurado, então o app roda em <b>modo demonstração</b>: dados de exemplo, salvos só neste navegador.
              </p>
              <button className="btn btn-primary btn-block" style={{ height: 44, marginTop: 12 }} onClick={enterDemo}>
                Entrar na demonstração <ArrowRight size={16} />
              </button>
              <p className="xs muted" style={{ marginTop: 18 }}>
                Para login por usuário e painel multi-cliente, defina <span className="mono">VITE_SUPABASE_URL</span> e <span className="mono">VITE_SUPABASE_ANON_KEY</span> (veja <span className="mono">docs/DEPLOY.md</span>).
              </p>
            </>
          ) : (
            <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
              <p className="muted" style={{ margin: 0 }}>
                {mode === "code" ? "Informe o código que a consultoria enviou. Você entra já vinculado(a) à sua empresa." : "Use o e-mail cadastrado pela consultoria."}
              </p>
              {mode === "code" && (
                <>
                  <Field label="Código de acesso" htmlFor="code">
                    <input id="code" className="input login-code" value={code} onChange={(e) => setCode(formatCode(e.target.value).slice(0, 9))} required placeholder="XXXX-XXXX" autoComplete="off" autoCapitalize="characters" />
                  </Field>
                  <Field label="Seu nome" htmlFor="name">
                    <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
                  </Field>
                </>
              )}
              <Field label="E-mail" htmlFor="email">
                <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </Field>
              {(mode === "password" || mode === "code") && (
                <Field label={mode === "code" ? "Crie uma senha" : "Senha"} htmlFor="pw" hint={mode === "code" ? "Mínimo de 8 caracteres." : undefined}>
                  <input id="pw" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === "code" ? 8 : undefined} autoComplete={mode === "code" ? "new-password" : "current-password"} />
                </Field>
              )}
              {msg && <div className={`callout ${msg.kind === "err" ? "risk" : "soft"}`}>{msg.text}</div>}
              <button className="btn btn-primary btn-block" style={{ height: 44 }} disabled={busy}>
                {busy ? <Spinner /> : titles[mode]}
              </button>
              <div className="row wrap" style={{ justifyContent: "space-between" }}>
                {mode !== "password" && (
                  <button type="button" className="link-btn" onClick={() => setMode("password")}>
                    Entrar com senha
                  </button>
                )}
                {mode !== "magic" && (
                  <button type="button" className="link-btn" onClick={() => setMode("magic")}>
                    Receber link por e-mail
                  </button>
                )}
                {mode === "password" && (
                  <button type="button" className="link-btn" onClick={() => setMode("reset")}>
                    Esqueci a senha
                  </button>
                )}
                {mode !== "code" && (
                  <button type="button" className="link-btn" onClick={() => setMode("code")}>
                    Tenho um código de acesso
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
