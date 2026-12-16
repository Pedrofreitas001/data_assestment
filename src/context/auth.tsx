import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, IS_DEMO } from "../lib/supabase";
import type { Profile } from "../model/types";
import { DEMO_USER_ID } from "../lib/demoSeed";

interface AuthState {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  /** Erro ao ler o perfil no banco (o app não rebaixa o papel por causa disso). */
  profileError: string | null;
  isStaff: boolean;
  isAdmin: boolean;
  signInPassword: (email: string, password: string) => Promise<void>;
  signInMagic: (email: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  /** Cadastro com código de acesso da empresa: cria o usuário no servidor e já entra. */
  joinWithCode: (code: string, fullName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  enterDemo: () => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}


/** Traduz erros do Supabase Auth para mensagens claras. */
function authError(e: { message?: string; status?: number } | null): Error {
  const m = (e?.message || "").toLowerCase();
  if (m.includes("rate limit") || e?.status === 429)
    return new Error("Limite de envio de e-mails atingido. Aguarde alguns minutos ou peça à consultoria para criar seu acesso com senha provisória.");
  if (m.includes("invalid login credentials")) return new Error("E-mail ou senha incorretos.");
  if (m.includes("email not confirmed")) return new Error("E-mail ainda não confirmado. Verifique sua caixa de entrada (e o spam) ou fale com a consultoria.");
  if (m.includes("already registered") || m.includes("already been registered")) return new Error("Este e-mail já tem cadastro. Use “Entrar” ou “Esqueci a senha”.");
  if (m.includes("password should be")) return new Error("A senha precisa ter pelo menos 8 caracteres.");
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return new Error("Cadastro aberto desativado. Peça um convite à consultoria.");
  return new Error(e?.message || "Não foi possível concluir. Tente novamente.");
}

const Ctx = createContext<AuthState>(null as never);

const DEMO_PROFILE: Profile = { id: DEMO_USER_ID, email: "gestora@moulis.demo", full_name: "Gestora Moulis", role: "admin", organization_id: null };
const DEMO_KEY = "moulis:demo-session";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  async function loadProfile(s: Session | null) {
    if (!s || !supabase) {
      setProfileError(null);
      return setProfile(null);
    }
    let res = await supabase.from("profiles").select("*").eq("id", s.user.id).maybeSingle();
    if (res.error) {
      // Falha passageira (rede, token renovando): tenta de novo antes de desistir.
      await new Promise((r) => setTimeout(r, 800));
      res = await supabase.from("profiles").select("*").eq("id", s.user.id).maybeSingle();
    }
    if (res.error) {
      console.warn("[auth] perfil não carregado:", res.error.message);
      setProfileError(res.error.message);
      // Mantém o perfil já carregado do mesmo usuário em vez de rebaixar para cliente.
      setProfile((prev) => (prev && prev.id === s.user.id ? prev : { id: s.user.id, email: s.user.email || "", full_name: null, role: "cliente", organization_id: null }));
      return;
    }
    setProfileError(res.data ? null : "Perfil não encontrado na tabela profiles.");
    setProfile((res.data as Profile) ?? { id: s.user.id, email: s.user.email || "", full_name: null, role: "cliente", organization_id: null });
  }

  useEffect(() => {
    if (IS_DEMO) {
      try {
        if (localStorage.getItem(DEMO_KEY)) setProfile(DEMO_PROFILE);
      } catch {
        /* ignore */
      }
      setLoading(false);
      return;
    }
    supabase!.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase!.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Renovação de token não muda o perfil. Fora do callback (setTimeout) para não travar o cliente do Supabase.
      if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") return;
      setTimeout(() => loadProfile(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const role = profile?.role;
  const value: AuthState = {
    loading,
    session,
    profile,
    profileError,
    isStaff: role === "admin" || role === "consultor",
    isAdmin: role === "admin",
    async signInPassword(email, password) {
      const { error } = await supabase!.auth.signInWithPassword({ email, password });
      if (error) throw authError(error);
    },
    async signInMagic(email) {
      const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/` } });
      if (error) throw authError(error);
    },
    async signUp(email, password, fullName) {
      const { error } = await supabase!.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
      if (error) throw authError(error);
    },
    async joinWithCode(code, fullName, email, password) {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, full_name: fullName, email, password }),
      });
      const out = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(out.error || "Não foi possível criar o acesso.");
      const { error } = await supabase!.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw authError(error);
    },
    async resetPassword(email) {
      const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/conta` });
      if (error) throw authError(error);
    },
    enterDemo() {
      try {
        localStorage.setItem(DEMO_KEY, "1");
      } catch {
        /* ignore */
      }
      setProfile(DEMO_PROFILE);
    },
    async signOut() {
      if (IS_DEMO) {
        try {
          localStorage.removeItem(DEMO_KEY);
        } catch {
          /* ignore */
        }
        setProfile(null);
        return;
      }
      await supabase!.auth.signOut();
      setProfile(null);
    },
    async refreshProfile() {
      await loadProfile(session);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
