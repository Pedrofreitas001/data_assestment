import { store, uid } from "./store";
import { scoreAssessment } from "../model/scoring";
import type { Assessment, Organization } from "../model/types";
import { FRAMEWORK_VERSION } from "../model/framework";

export async function createAssessment(org: Organization, createdBy?: string | null): Promise<Assessment> {
  const now = new Date();
  const row: Partial<Assessment> = {
    id: uid(),
    organization_id: org.id,
    title: `Diagnóstico ${now.toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "")}`,
    scope: "Empresa toda",
    respondent: null,
    status: "rascunho",
    context: { segmento: org.segment || undefined, porte: org.size || undefined, versao: FRAMEWORK_VERSION },
    answers: {},
    evidence: {},
    ai_insights: null,
    report_notes: [],
    score: null,
    level: null,
    created_by: createdBy ?? null,
  };
  return store.upsert("assessments", row);
}

/** Salva recalculando score/nível desnormalizados (usados no painel da gestora). */
export async function saveAssessment(a: Assessment): Promise<Assessment> {
  const s = scoreAssessment(a);
  return store.upsert("assessments", {
    ...a,
    score: s.overall === null ? null : Math.round(s.overall * 100) / 100,
    level: s.band?.level ?? null,
  });
}

const SHARED_FIELDS = ["title", "scope", "respondent", "status", "context", "report_notes", "ai_insights"] as const;
const same = (x: unknown, y: unknown) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null);

/** Aplica sobre `latest` (versão atual do banco) só o que mudou de `base` para `local`.
 *  Permite que pessoas diferentes respondam seções diferentes ao mesmo tempo sem
 *  apagar as respostas umas das outras. */
export function mergeAssessment(base: Assessment, local: Assessment, latest: Assessment): Assessment {
  const out: Assessment = { ...latest, id: local.id };
  for (const f of SHARED_FIELDS) if (!same(base[f], local[f])) (out as unknown as Record<string, unknown>)[f] = local[f];
  for (const field of ["answers", "evidence"] as const) {
    const b = (base[field] || {}) as Record<string, unknown>;
    const l = (local[field] || {}) as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...((latest[field] || {}) as Record<string, unknown>) };
    for (const k of new Set([...Object.keys(b), ...Object.keys(l)])) {
      if (same(b[k], l[k])) continue;
      if (k in l) merged[k] = l[k];
      else delete merged[k];
    }
    (out as unknown as Record<string, unknown>)[field] = merged;
  }
  return out;
}
