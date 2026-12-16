// Vercel Function — POST /api/join  { code, full_name, email, password }
// Cadastro por código de acesso: a pessoa informa o código que recebeu da
// consultoria e entra já vinculada à empresa do código, como "cliente".
// Usa a service role key (apenas no servidor). A empresa vem só do código.
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

const normalizeCode = (c: string) => (c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function POST(request: Request) {
  const url = process.env.SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return json(503, { error: "Cadastro por código indisponível: servidor sem configuração do Supabase." });

  let body: { code?: string; full_name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Dados inválidos." });
  }
  const code = normalizeCode(body.code || "");
  const name = (body.full_name || "").trim().slice(0, 120);
  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";
  if (code.length < 6) return json(400, { error: "Informe o código de acesso que você recebeu." });
  if (!name) return json(400, { error: "Informe seu nome." });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: "E-mail inválido." });
  if (password.length < 8) return json(400, { error: "A senha precisa de pelo menos 8 caracteres." });

  const svc = { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" };
  const rpc = (fn: string) => fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers: svc, body: JSON.stringify({ p_code: code }) });

  // Reserva um uso do código (atômico no banco). Sem empresa = código inválido, expirado ou esgotado.
  const claim = await rpc("claim_access_code");
  if (!claim.ok) return json(503, { error: "Banco de dados desatualizado: rode supabase/migrations/0006_codigos_acesso.sql." });
  const org = (await claim.json().catch(() => null)) as string | null;
  if (!org) return json(400, { error: "Código inválido, expirado ou já usado o máximo de vezes. Peça um novo à consultoria." });

  const app = { role: "cliente", organization_id: org };
  const cr = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: svc,
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: name }, app_metadata: app }),
  });
  const out = (await cr.json().catch(() => ({}))) as { id?: string; msg?: string; message?: string; error_description?: string };
  if (!cr.ok || !out.id) {
    await rpc("release_access_code");
    const msg = out.msg || out.message || out.error_description || "";
    if (/already|registered|exists/i.test(msg)) return json(409, { error: "Este e-mail já tem acesso. Entre com sua senha ou use “Esqueci a senha”." });
    if (/password/i.test(msg)) return json(400, { error: "Senha fraca: use pelo menos 8 caracteres, com letras e números." });
    return json(cr.status || 500, { error: msg || "Não foi possível criar o acesso." });
  }

  // Garante o perfil certo mesmo se o gatilho do banco ainda for a versão antiga.
  await fetch(`${url}/rest/v1/profiles?id=eq.${out.id}`, {
    method: "PATCH",
    headers: { ...svc, Prefer: "return=minimal" },
    body: JSON.stringify({ role: "cliente", organization_id: org, full_name: name }),
  });
  return json(200, { ok: true });
}
