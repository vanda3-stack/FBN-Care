export const date = (offset = 0) =>
  new Date(Date.now() + 25200000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
export const fmt = (d) =>
  d ? d.split("-").reverse().join("/") : "Chưa ghi ngày";
export const norm = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
export const type = (s) => (parseInt(s.room) < 10 ? "THCS" : "THPT");
export const levels = ["THCS", "THPT"];
export const allowed = (a, s) =>
  a.school_editor ||
  a.duty === "Admin" ||
  a.scope === s.room ||
  (a.duty === "Khối trưởng" && a.scope === String(parseInt(s.room)));
export const roleGroup = (duty) =>
  ({ GVCN: "GVCN", GVBM: "GVBM", CTHĐ: "CTHS", "Khối trưởng": "GVCN" })[duty];
export const categoryOf = (e) =>
  e.kind === "Trao đổi PH"
    ? "PH"
    : e.category || (e.source_key ? "Bảng nguồn" : roleGroup(e.duty) || "Khác");

// Imported workbooks use both Roman and Arabic numerals, with different accents.
export const terms = { HK1: "Học kỳ I", HK2: "Học kỳ II" };
export function termKey(value) {
  const k = norm(value || "").replace(/[\s._-]/g, "");
  if (/^(?:hk|hock[iy])?(1|i)$/.test(k)) return "HK1";
  if (/^(?:hk|hock[iy])?(2|ii)$/.test(k)) return "HK2";
  return "";
}
export const gradeOf = (s) => String(parseInt(s.room, 10));
export const noContact = "Chưa có ghi nhận PH";
