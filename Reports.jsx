import React from "react";
import { BarChart3, ChevronRight, Download } from "lucide-react";
import { terms, termKey, gradeOf, noContact, date, type } from "./care.js";

export function Semester({ value, onChange, all = false }) {
  return (
    <select
      name="term"
      required={!all}
      aria-label="Học kỳ"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled={!all}>
        {all ? "Tất cả học kỳ" : "Chọn học kỳ"}
      </option>
      {Object.entries(terms).map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  );
}

export function ByGrade({ list, show }) {
  const totals = [...new Set(list.map(gradeOf))]
    .sort((a, b) => a - b)
    .map((grade) => {
      const students = list.filter((s) => gradeOf(s) === grade);
      return {
        grade,
        n: students.length,
        priority: students.filter((s) => s.is_priority).length,
        missing: students.filter((s) => !s.hasParent).length,
      };
    });
  const max = Math.max(1, ...totals.map((row) => row.n));
  return (
    <section className="panel by-grade">
      <h3>
        <BarChart3 />
        Thống kê theo khối
      </h3>
      {!totals.length ? (
        <p>Chưa có học sinh trong nhóm này.</p>
      ) : (
        <>
          <small>Chọn một số để mở danh sách học sinh tương ứng.</small>
          <table>
            <thead>
              <tr>
                <th>Khối</th>
                <th>Học sinh</th>
                <th>Ưu tiên</th>
                <th>Chưa có ghi nhận PH</th>
              </tr>
            </thead>
            <tbody>
              {totals.map(({ grade, n, priority, missing }) => (
                <tr key={grade}>
                  <th scope="row">{grade}</th>
                  <td>
                    <button
                      className="grade-total"
                      aria-label={"Khối " + grade + " · " + n + " học sinh"}
                      onClick={() => show(grade, "")}
                    >
                      <span>
                        <i style={{ width: (n / max) * 100 + "%" }} />
                      </span>
                      {n}
                      <ChevronRight />
                    </button>
                  </td>
                  <td>
                    <button
                      className="grade-flag"
                      aria-label={
                        "Khối " + grade + " · " + priority + " ưu tiên"
                      }
                      disabled={!priority}
                      onClick={() => show(grade, "Ưu tiên")}
                    >
                      {priority}
                    </button>
                  </td>
                  <td>
                    <button
                      aria-label={
                        "Khối " +
                        grade +
                        " · " +
                        missing +
                        " chưa có ghi nhận PH"
                      }
                      disabled={!missing}
                      onClick={() => show(grade, noContact)}
                    >
                      {missing}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

// Write plain UTF-8 data for Excel, including notes with commas and line breaks.
function csvCell(value) {
  const text = String(value ?? "");
  const safe = /^[\s\u0000-\u001F]*[=+@\-＝＋＠－]/u.test(text)
    ? "'" + text
    : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}
function download(rows, term) {
  const columns = [
    "STT",
    "Học kỳ",
    "Cấp học",
    "Khối",
    "Lớp",
    "Học sinh",
    "Ưu tiên",
    "Học tập (GVCN)",
    "Rèn luyện (GVCN)",
    "Số ghi nhận",
    "Số lần trao đổi PH",
  ];
  const matrix = [
    columns,
    ...rows.map((s, i) => [
      i + 1,
      terms[termKey(s.term)],
      type(s),
      gradeOf(s),
      s.room,
      s.name,
      s.is_priority ? "Có" : "Không",
      s.study,
      s.conduct,
      s.logs.length,
      s.logs.filter((l) => l.kind === "Trao đổi PH").length,
    ]),
  ];
  const csv = matrix.map((line) => line.map(csvCell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "FBN-Care-" + (term || "tat-ca") + "-" + date() + ".csv";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Export({ rows, term }) {
  return (
    <button
      disabled={!rows.length}
      title="Tải báo cáo CSV theo bộ lọc hiện tại"
      onClick={() => download(rows, term)}
    >
      <Download />
      Xuất CSV
    </button>
  );
}
