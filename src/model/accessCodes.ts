// Códigos de acesso: a equipe Moulis gera um código por empresa e repassa ao time do cliente.
// Quem tem o código cria o próprio usuário e entra já vinculado à empresa.

export interface AccessCode {
  id: string;
  organization_id: string;
  /** Guardado sem traço, em maiúsculas (ex.: K7QM2XPA). */
  code: string;
  label: string | null;
  role: "cliente";
  max_uses: number | null;
  uses: number;
  expires_at: string | null;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

// Sem letras e números que se confundem (0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateCode(len = 8): string {
  const bytes = new Uint32Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Exibição: K7QM-2XPA. */
export function formatCode(code: string) {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

export type CodeStatus = "ativo" | "expirado" | "esgotado" | "desativado";

export function codeStatus(c: AccessCode, now = Date.now()): CodeStatus {
  if (!c.active) return "desativado";
  if (c.expires_at && new Date(c.expires_at).getTime() <= now) return "expirado";
  if (c.max_uses !== null && c.uses >= c.max_uses) return "esgotado";
  return "ativo";
}

export const STATUS_LABEL: Record<CodeStatus, string> = { ativo: "Ativo", expirado: "Expirado", esgotado: "Esgotado", desativado: "Desativado" };

export function joinLink(code: string, origin = typeof location !== "undefined" ? location.origin : "") {
  return `${origin}/?codigo=${code}`;
}

export function joinMessage(orgName: string, code: string, origin?: string) {
  return [
    `Olá! Seu acesso ao Diagnóstico de Maturidade de Dados da ${orgName} está pronto.`,
    ``,
    `1. Abra: ${joinLink(code, origin)}`,
    `2. Em “Tenho um código de acesso”, confirme o código ${formatCode(code)}, informe seu nome, e-mail e crie uma senha.`,
    `3. Ao entrar, clique em Assistente → Tour guiado para conhecer o app em 1 minuto.`,
  ].join("\n");
}
