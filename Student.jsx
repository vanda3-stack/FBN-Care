import React, { useState, useRef } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  FileText,
  HeartHandshake,
  History,
  MessagesSquare,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sprout,
  Flag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  date,
  fmt,
  type,
  norm,
  allowed,
  roleGroup,
  categoryOf,
} from "./care.js";
import "./student.css";
import { Semester } from "./Reports.jsx";
import { terms, termKey } from "./care.js";

const groups = {
  GVCN: ["GVCN", Users, "Chủ nhiệm"],
  GVBM: ["GVBM", BookOpen, "Theo môn học"],
  CTHS: ["CTHS", HeartHandshake, "Công tác học sinh"],
  PH: ["Trao đổi với PH", MessagesSquare, "Làm việc với gia đình"],
};
const categories = Object.keys(groups);
const sources = "Bảng nguồn";
const subjects = [
  "Toán",
  "Ngữ văn",
  "Tiếng Anh",
  "Tiếng Anh tăng cường",
  "Khoa học tự nhiên",
  "Lịch sử và Địa lí",
  "Giáo dục công dân",
  "Tin học",
  "Công nghệ",
  "Giáo dục thể chất",
  "Vovinam",
  "Âm nhạc",
  "Mĩ thuật",
  "Nghệ thuật",
  "Hoạt động trải nghiệm, hướng nghiệp",
  "Giáo dục địa phương",
  "Vật lí",
  "Hóa học",
  "Sinh học",
  "Lịch sử",
  "Địa lí",
  "Giáo dục kinh tế và pháp luật",
  "Giáo dục quốc phòng và an ninh",
  "Tiếng Nhật",
  "Tiếng Trung",
  "STEM",
  "Robotics",
];
const title = (g) => groups[g]?.[0] || g;
const extra = [
  ["channel", "Hình thức"],
  ["participants", "Người tham gia"],
  ["school_plan", "Biện pháp của nhà trường"],
  ["parent_feedback", "Cam kết của phụ huynh"],
  ["outcome", "Kết quả và việc tiếp theo"],
  ["follow_owner", "Người phụ trách"],
];
function Mark({ group }) {
  const Icon = groups[group]?.[1] || FileText;
  return (
    <span className={"note-mark " + group.split(" ")[0]}>
      <Icon size={19} />
    </span>
  );
}
function Options({ items, first, ...props }) {
  return (
    <select {...props}>
      {first && <option value="">{first}</option>}
      {items.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function Note({ e, editEntry, removeEntry, manager, download, busy }) {
  const group = categoryOf(e);
  const topic = [title(group), e.subject].filter(Boolean).join(" · ");
  return (
    <article className="note-item">
      <Mark group={group} />
      <div className="note-content">
        <div className="line">
          <div>
            <strong>{topic}</strong>
            <small>
              {[e.day && fmt(e.day), e.source_key ? "Bảng nguồn" : e.writer]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </div>
          {manager && (
            <div className="actions">
              <button
                aria-label="Sửa ghi nhận"
                title="Sửa ghi nhận"
                disabled={busy}
                onClick={() => editEntry(e)}
              >
                <Pencil /> Sửa
              </button>
              <button
                className="red"
                aria-label="Xóa ghi nhận"
                title="Xóa ghi nhận"
                disabled={busy}
                onClick={() => removeEntry(e)}
              >
                <Trash2 /> Xóa
              </button>
            </div>
          )}
        </div>
        {group === "PH" && (e.channel || e.participants) && (
          <div className="contact-line">
            {[e.channel, e.participants].filter(Boolean).join(" · ")}
          </div>
        )}
        <p>{e.body}</p>
        {extra.slice(2).some(([key]) => e[key]) && (
          <dl>
            {extra.slice(2).map(
              ([key, label]) =>
                e[key] && (
                  <div key={key}>
                    <dt>{label}</dt>
                    <dd>{e[key]}</dd>
                  </div>
                ),
            )}
          </dl>
        )}
        <div className="actions">
          {e.progress && <span className="tag t-1">{e.progress}</span>}
          {e.attachment && (
            <button onClick={() => download(e)}>
              <Paperclip />
              {e.filename || "Tải tài liệu"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function Profile({
  student: s,
  position,
  count,
  navigate,
  db,
  editEntry,
  removeEntry,
  manager,
  addEntry,
  editProfile,
  removeProfile,
  canEdit,
  tab,
  B,
  back,
  readOnly,
  busy,
  reload,
}) {
  const [msg, set] = useState(""),
    [query, find] = useState(""),
    [subject, choose] = useState("");
  const tabs = [
    "Tất cả",
    ...categories,
    ...(tab === sources || s.logs.some((e) => e.source_key) ? [sources] : []),
  ];
  const match = (e, t) =>
    t === "Tất cả" || (t === sources ? !!e.source_key : categoryOf(e) === t);
  const available = [
    ...new Set(
      s.logs
        .filter((e) => categoryOf(e) === "GVBM" && e.subject)
        .map((e) => e.subject),
    ),
  ];
  const logs = s.logs.filter(
    (e) =>
      match(e, tab) &&
      (!subject || subject === e.subject) &&
      norm(
        [
          title(categoryOf(e)),
          e.subject,
          e.writer,
          e.body,
          e.kind,
          fmt(e.day),
          e.progress,
          ...extra.map(([k]) => e[k]),
        ].join(" "),
      ).includes(norm(query.trim())),
  );
  const reset = (t = "Tất cả") => {
    B(t);
    choose("");
    find("");
    set("");
  };

  async function download(e) {
    set("");
    try {
      const { data, error } = await db.storage
        .from("care-private")
        .download(e.attachment);
      if (error) throw error;
      const a = document.createElement("a");
      a.download = e.filename || "Tai-lieu";
      a.href = URL.createObjectURL(data);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      set("Không thể tải tài liệu. Kiểm tra quyền đọc và kết nối.");
    }
  }
  return (
    <div className="case">
      <div className="line trail">
        <button onClick={back} aria-label="Quay lại">
          <ArrowLeft /> Quay lại
        </button>
        {position >= 0 && count > 1 && (
          <div className="actions step-person">
            <button
              title="Học sinh trước"
              aria-label="Học sinh trước"
              disabled={busy || position === 0}
              onClick={() => navigate(position - 1)}
            >
              <ChevronLeft />
            </button>
            <small>
              {position + 1} / {count}
            </small>
            <button
              title="Học sinh tiếp theo"
              aria-label="Học sinh tiếp theo"
              disabled={busy || position === count - 1}
              onClick={() => navigate(position + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
        <button onClick={reload} disabled={busy} title="Tải lại">
          <RefreshCw />
          <span>Làm mới</span>
        </button>
      </div>
      <header>
        <div className="case-name">
          <div className="class-tile">{s.room}</div>
          <div>
            <h1>{s.name}</h1>
            <small>
              {[type(s), terms[termKey(s.term)]].filter(Boolean).join(" · ")}
              {s.is_priority && (
                <span className="priority-label">
                  <Flag /> Ưu tiên
                </span>
              )}
            </small>
          </div>
        </div>
        <div className="actions">
          {canEdit && (
            <>
              <button onClick={editProfile} disabled={busy}>
                <Pencil /> Sửa hồ sơ
              </button>
              <button
                className="red"
                title="Xóa học sinh"
                aria-label="Xóa học sinh"
                disabled={busy}
                onClick={removeProfile}
              >
                <Trash2 />
              </button>
            </>
          )}
        </div>
      </header>
      {readOnly && <p className="notice">Thầy cô có quyền xem hồ sơ này.</p>}
      {(s.study || s.conduct) && (
        <section className="panel summary">
          <div className="summary-text">
            {s.study && (
              <div>
                <b>
                  <BookOpen /> Học tập
                </b>
                <p>{s.study}</p>
              </div>
            )}
            {s.conduct && (
              <div>
                <b>
                  <Sprout /> Rèn luyện
                </b>
                <p>{s.conduct}</p>
              </div>
            )}
          </div>
        </section>
      )}
      {!readOnly && (
        <section aria-label="Thêm ghi nhận">
          <h3 className="quick-heading">Thêm ghi nhận</h3>
          <div className="quick">
            {categories.map((g) => (
              <button
                key={g}
                aria-label={"Thêm " + title(g)}
                disabled={busy}
                onClick={() => addEntry(g)}
              >
                <Mark group={g} />
                <span>
                  {title(g)}
                  <small>{groups[g][2]}</small>
                </span>
                <Plus />
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="panel journal">
        <div className="line">
          <h3>
            <History /> Lịch sử ghi nhận
          </h3>
          <div className="actions">
            {tab === "GVBM" && available.length > 0 && (
              <Options
                aria-label="Lọc môn học"
                first="Tất cả môn"
                items={available}
                value={subject}
                onChange={(e) => choose(e.target.value)}
              />
            )}
            <label className="search">
              <Search />
              <input
                type="search"
                value={query}
                onChange={(e) => find(e.target.value)}
                placeholder="Tìm nội dung, môn, người ghi"
                aria-label="Tìm trong lịch sử"
              />
            </label>
          </div>
        </div>
        <div className="note-tabs">
          {tabs.map((t) => (
            <button
              key={t}
              aria-label={title(t)}
              aria-pressed={t === tab}
              onClick={() => reset(t)}
            >
              {title(t)}
              <span>{s.logs.filter((e) => match(e, t)).length}</span>
            </button>
          ))}
        </div>
        {msg && <p role="alert">{msg}</p>}
        {!logs.length && (
          <div className="blank-notes">
            {query || subject ? (
              <>
                <p>Không có ghi nhận phù hợp.</p>
                <button onClick={() => reset(tab)}>Xóa bộ lọc</button>
              </>
            ) : (
              <p>Chưa có ghi nhận.</p>
            )}
          </div>
        )}
        {logs.map((e) => (
          <Note
            key={e.id}
            {...{ e, download, manager, editEntry, removeEntry, busy }}
          />
        ))}
      </section>
    </div>
  );
}

export function Entry({
  student,
  roles,
  insert,
  close,
  original,
  db,
  initial,
  defaultTerm,
}) {
  const [semester, chooseTerm] = useState(
    original ? termKey(original.term) : defaultTerm || "",
  );
  const [day, Y] = useState(original ? original.day || "" : date());
  const [busy, W] = useState(false),
    [error, E] = useState("");
  const home = roles.find((r) => r.scope === student?.room) || roles[0];
  const group =
    student && original
      ? categoryOf(original)
      : initial || roleGroup(home.duty) || "GVCN";
  const ph = group === "PH",
    gv = group === "GVBM";
  const matches = roles.filter((r) => roleGroup(r.duty) === group);
  const chosen =
    matches.find((r) => r.scope === student?.room) || matches[0] || home;
  const [subject, pickSubject] = useState(original?.subject || "");
  const choices =
    original && original.subject && !subjects.includes(original.subject)
      ? [original.subject, ...subjects]
      : subjects;
  const dirty = useRef(false),
    uploaded = useRef(null);
  const cancel = () => {
    if (!busy && (!dirty.current || confirm("Bỏ các thay đổi chưa lưu?")))
      close();
  };
  const labels = {
    GVCN: [
      "Nhận xét của GVCN",
      "Nêu biểu hiện, thay đổi trong tuần hoặc điều cần hỗ trợ…",
    ],
    GVBM: [
      "Nhận xét của GVBM",
      "Mức độ tham gia, bài tập, kết quả học tập và tiến bộ…",
    ],
    CTHS: [
      "Nhận xét của CTHS",
      "Ghi sự việc, hướng hỗ trợ hoặc biện pháp đã thực hiện…",
    ],
    PH: [
      "Nội dung trao đổi",
      "Mục đích buổi làm việc, tình hình của học sinh…",
    ],
  };
  const [label, example] = labels[group] || [
    "Nội dung ghi nhận",
    "Nhập nội dung…",
  ];
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = Object.fromEntries(new FormData(e.currentTarget));
    W(true);
    E("");
    try {
      const file = form.file;
      delete form.file;
      const row = Object.fromEntries(
        Object.entries(form).map(([k, v]) => [k, v.trim() || null]),
      );
      if (!student) {
        if (!terms[row.term]) throw Error("Vui lòng chọn học kỳ.");
        row.room = row.room?.toUpperCase();
        row.is_priority = row.is_priority === "on";
        if (
          !row.name ||
          !row.room ||
          !roles.some(
            (r) => r.school_editor || (r.duty !== "GVBM" && allowed(r, row)),
          )
        )
          throw Error("Kiểm tra tên và lớp được phân công.");
      } else {
        if (!row.body || (gv && !row.subject))
          throw Error("Điền nội dung và chọn môn nếu ghi nhận theo bộ môn.");
        if (categories.includes(group)) row.category = group;
        if (original && day !== (original.day || "")) row.day = day || null;
        if (!original)
          Object.assign(row, {
            student_id: student.id,
            duty: chosen.duty,
            writer: chosen.staff_name,
            kind: ph ? "Trao đổi PH" : gv ? "Học tập" : "Thông tin khác",
            day,
          });
        if (ph && !original?.attachment && file?.size) {
          if (
            file.size > 5242880 ||
            !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
          )
            throw Error("Chọn PDF, JPG hoặc PNG tối đa 5 MB.");

          if (uploaded.current?.file !== file) {
            const path =
              student.id + "/" + chosen.user_id + "/" + crypto.randomUUID();
            const { error } = await db.storage
              .from("care-private")
              .upload(path, file, { upsert: false });
            if (error)
              throw Error(
                "Tải tài liệu thất bại. Kiểm tra kho lưu trữ riêng tư.",
              );

            uploaded.current = { file, path };
          }
          row.attachment = uploaded.current.path;
          row.filename = file.name;
        }
      }
      await insert(row);
    } catch (ex) {
      E(
        ex.code
          ? "Không lưu được. Kiểm tra quyền, ngày và nội dung."
          : ex.message,
      );
      W(false);
    }
  }
  return (
    <dialog
      className="case-editor"
      aria-labelledby="edit-title"
      ref={(d) => {
        if (d && !d.open) d.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <form
        onSubmit={submit}
        onChange={() => {
          dirty.current = true;
        }}
      >
        <div className="edit-head line">
          <div>
            <h2 id="edit-title">
              {student
                ? original
                  ? "Sửa ghi nhận"
                  : ph
                    ? title(group)
                    : "Nhận xét " + title(group)
                : original
                  ? "Sửa hồ sơ"
                  : "Thêm học sinh"}
            </h2>
            {student && (
              <small>
                {student.name} · {student.room} · {terms[termKey(student.term)]}
                {!ph && day && " · " + fmt(day)}
              </small>
            )}
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label="Đóng"
            onClick={cancel}
          >
            <X />
          </button>
        </div>
        <div className="edit-body">
          {!student ? (
            <>
              <label>
                Họ và tên
                <input
                  required
                  name="name"
                  defaultValue={original?.name ?? ""}
                />
              </label>
              <div className="pair">
                <label>
                  Lớp
                  <input
                    required
                    name="room"
                    defaultValue={original?.room ?? ""}
                    placeholder="9A3"
                    pattern="([6-9]|1[012])[A-Za-z]+[0-9]+"
                  />
                </label>
                <label>
                  Học kỳ *<Semester value={semester} onChange={chooseTerm} />
                </label>
              </div>
              <div>
                <label className="priority-choice">
                  <input
                    type="checkbox"
                    name="is_priority"
                    defaultChecked={!!original?.is_priority}
                  />
                  <Flag size={17} /> Ưu tiên
                </label>
              </div>
              <small className="priority-help">
                Tích nếu liên quan đến thuốc lá điện tử, đánh nhau hoặc hành vi
                ảnh hưởng đến lớp.
              </small>
              <label>
                Học tập · GVCN
                <textarea name="study" defaultValue={original?.study ?? ""} />
              </label>
              <label>
                Rèn luyện · GVCN
                <textarea
                  name="conduct"
                  defaultValue={original?.conduct ?? ""}
                />
              </label>
            </>
          ) : (
            <>
              {ph && (
                <label className="meeting-day">
                  Ngày trao đổi
                  <input
                    type="date"
                    max={date()}
                    value={day}
                    required={!original || !!original.day}
                    onChange={(e) => Y(e.target.value)}
                  />
                </label>
              )}
              {gv && (
                <label>
                  Môn học *
                  <Options
                    required
                    aria-label="Môn học"
                    name={subject === "__other" ? undefined : "subject"}
                    first="Chọn môn học"
                    items={[...choices, "Môn khác"]}
                    value={subject === "__other" ? "Môn khác" : subject}
                    onChange={(e) =>
                      pickSubject(
                        e.target.value === "Môn khác"
                          ? "__other"
                          : e.target.value,
                      )
                    }
                  />
                </label>
              )}
              {gv && subject === "__other" && (
                <label>
                  Tên môn khác
                  <input
                    name="subject"
                    required
                    placeholder="Nhập tên môn học"
                  />
                </label>
              )}
              <label>
                {label} *
                <textarea
                  required
                  name="body"
                  autoFocus={!gv}
                  rows={ph ? 3 : 5}
                  defaultValue={original?.body || ""}
                  placeholder={example}
                />
              </label>
              {ph && (
                <>
                  <label>
                    Biện pháp của nhà trường
                    <textarea
                      name="school_plan"
                      rows={2}
                      defaultValue={original?.school_plan || ""}
                      placeholder="Hướng xử lý hoặc hỗ trợ đã đề xuất…"
                    />
                  </label>
                  <label>
                    Cam kết của phụ huynh
                    <textarea
                      name="parent_feedback"
                      rows={2}
                      defaultValue={original?.parent_feedback || ""}
                      placeholder="Những việc gia đình thống nhất thực hiện…"
                    />
                  </label>
                  {original?.attachment ? (
                    <small>Tài liệu đã lưu · {original.filename}</small>
                  ) : (
                    <label>
                      Biên bản họp hoặc bản cam kết
                      <input
                        type="file"
                        name="file"
                        accept="image/png,image/jpeg,application/pdf"
                      />
                      <small>PDF, JPG hoặc PNG · Tối đa 5 MB</small>
                    </label>
                  )}
                </>
              )}
            </>
          )}
        </div>
        <div className="edit-foot">
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            {student && <small>* Bắt buộc</small>}
            <button type="button" disabled={busy} onClick={cancel}>
              Hủy
            </button>
            <button className="primary" disabled={busy}>
              {busy ? "Đang lưu…" : original ? "Lưu thay đổi" : "Lưu vào hồ sơ"}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
