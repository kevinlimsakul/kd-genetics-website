// KD member card: shared Airtable bits (server only).
// Table "KD Members" in the KD base; the KD Dashboard (/members) reads and
// writes the same table to approve, reject and extend cards.

export const MEMBERS_TABLE = "tblhHme3E4nZrpy2W";
export const PROOF_FIELD = "fldEuV7JK41ssJmw8";

export function airtableEnv() {
  const token = process.env.AIRTABLE_API_TOKEN;
  const baseId = process.env.AIRTABLE_KD_BASE_ID;
  return token && baseId ? { token, baseId } : null;
}

export interface MemberCard {
  name: string;
  status: "Pending" | "Approved" | "Rejected";
  memberNo: string;
  validUntil: string;
  since: string;
}

/** Card data by its secret token; null if unknown. */
export async function memberByToken(token: string): Promise<MemberCard | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const env = airtableEnv();
  if (!env) return null;
  const formula = encodeURIComponent(`{Card Token}='${token}'`);
  const res = await fetch(
    `https://api.airtable.com/v0/${env.baseId}/${MEMBERS_TABLE}?filterByFormula=${formula}&maxRecords=1`,
    { headers: { Authorization: `Bearer ${env.token}` }, cache: "no-store" },
  );
  if (!res.ok) return null;
  const rec = (await res.json()).records?.[0];
  if (!rec) return null;
  const f = rec.fields as Record<string, string>;
  return {
    name: f["Name"] ?? "",
    status: (f["Status"] as MemberCard["status"]) ?? "Pending",
    memberNo: f["Member No"] ?? "",
    validUntil: f["Valid Until"] ?? "",
    since: f["Decided At"] ?? f["Applied At"] ?? "",
  };
}
