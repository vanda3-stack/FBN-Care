import React, { useState, useRef } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  HeartHandshake,
  History,
  MessagesSquare,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sprout,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  date,
  fmt,
  type,
  norm,
  priorities,
  kinds,
  progress,
  allowed,
  roleGroup,
  categoryOf,
} from "./care.js";
import "./student.css";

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
const channels = [
  "Gặp trực tiếp",
  "Điện thoại",
  "Zalo",
  "Email",
  "Họp trực tuyến",
  "Sổ liên lạc",
  "Khác",
];
const title = (g) => groups[g]?.[0] || g;
const extra = [
  ["channel", "Hình thức"],
  ["participants", "Người tham gia"],
  ["school_plan", "Phương án của nhà trường"],
  ["parent_feedback", "Ý kiến của phụ huynh"],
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
  const topic = [
    title(group),
    group === "PH" || e.kind === "Hồ sơ gốc" ? null : e.kind,
    e.subject,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <article className="note-item">
      <Mark group={group} />
      <div className="note-content">
        <div className="line">
          <div>
            <strong>{topic}</strong>
            <small>
              {fmt(e.day)} · {e.writer}
              {!e.source_key && e.duty && " · " + e.duty}
              {e.source_key && " · " + e.source_key}
              {e.changed_at && " · Đã cập nhật"}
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
          {e.progress && (
            <span className={"tag t" + progress.indexOf(e.progress)}>
              {e.progress}
            </span>
          )}
          {e.priority && <span className="tag t-1">Ưu tiên {e.priority}</span>}
          {e.follow_up && (
            <span className="tag t-1">Rà soát {fmt(e.follow_up)}</span>
          )}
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
  days,
  daysChanged,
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
  const last = s.logs.find((e) => e.follow_up || e.kind === "Đánh giá");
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
              {[
                type(s),
                s.term,
                s.teacher && "GVCN ghi nhận gần nhất · " + s.teacher,
              ]
                .filter(Boolean)
                .join(" · ")}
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
          {!readOnly && (
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                addEntry(categories.includes(tab) ? tab : undefined)
              }
            >
              <Plus /> Ghi nhận
            </button>
          )}
        </div>
      </header>
      {readOnly && <p className="notice">Thầy cô có quyền xem hồ sơ này.</p>}
      <div className="case-grid">
        <section className="panel summary">
          <div className="line">
            <h3>
              <GraduationCap /> Thông tin học sinh
            </h3>
            <span className={"tag " + (s.priority === "Cao" ? "t2" : "t-1")}>
              {s.priority ? "Ưu tiên " + s.priority : "Chưa phân loại"}
            </span>
          </div>
          <div className="summary-text">
            <div>
              <b>
                <BookOpen /> Học tập
              </b>
              <p>{s.study || "Chưa có thông tin"}</p>
            </div>
            <div>
              <b>
                <Sprout /> Rèn luyện
              </b>
              <p>{s.conduct || "Chưa có thông tin"}</p>
            </div>
          </div>
          {s.source_key && <small>Nguồn · {s.source_key}</small>}
        </section>
        <section className="panel progress-box">
          <div className="line">
            <h3>
              <TrendingUp /> Tiến bộ
            </h3>
            <select
              aria-label="Kỳ đánh giá"
              value={days}
              onChange={(e) => daysChanged(+e.target.value)}
            >
              {[7, 14, 30].map((n) => (
                <option key={n} value={n}>
                  {n} ngày
                </option>
              ))}
            </select>
          </div>
          <div className="periods">
            {[s.prior, s.rating].map((r, i) => (
              <div key={i}>
                <small>{i ? "Kỳ này" : "Kỳ trước"}</small>
                <b>{r?.progress || "Chưa đánh giá"}</b>
                <small>
                  {fmt(date(1 - (2 - i) * days)).slice(0, 5)} –{" "}
                  {fmt(date((i - 1) * days)).slice(0, 5)}
                </small>
                {r && (
                  <details>
                    <summary>Minh chứng</summary>
                    <p>{r.body}</p>
                  </details>
                )}
              </div>
            ))}
          </div>
          <div className={"due " + (s.over ? "red" : "")}>
            <CalendarDays size={18} />{" "}
            {s.due ? "Hẹn rà soát " + fmt(s.due) : "Chưa hẹn rà soát"}
            {s.due && last?.follow_owner && " · " + last.follow_owner}
          </div>
        </section>
      </div>
      {!readOnly && (
        <div className="quick" role="group" aria-label="Thêm nhanh ghi nhận">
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
      )}
      <section className="panel journal">
        <div className="line">
          <h3>
            <History /> Lịch sử đồng hành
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
              <>
                <p>Chưa có ghi nhận.</p>
                {!readOnly && (
                  <button
                    onClick={() =>
                      addEntry(categories.includes(tab) ? tab : undefined)
                    }
                  >
                    <Plus />
                    Thêm ghi nhận
                  </button>
                )}
              </>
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
}) {
  const [role, A] = useState(
      roles.find((a) => a.scope === student?.room)?.id ?? roles[0].id,
    ),
    [day, Y] = useState(original ? original.day || "" : date()),
    [busy, W] = useState(false),
    [error, E] = useState("");
  const chosen = roles.find((r) => r.id === role);
  const [group, change] = useState(
    student && original
      ? categoryOf(original)
      : initial || roleGroup(chosen.duty) || "GVCN",
  );
  const ph = group === "PH",
    gv = group === "GVBM",
    source = original?.kind === "Hồ sơ gốc";
  const [topic, K] = useState(
    original?.kind || (group === "CTHS" ? "Biện pháp" : "Học tập"),
  );
  const kind = ph ? "Trao đổi PH" : topic;
  const [subject, pickSubject] = useState(original?.subject || "");
  const [due, pickDue] = useState(original?.follow_up || "");
  const choices =
    original && original.subject && !subjects.includes(original.subject)
      ? [original.subject, ...subjects]
      : subjects;
  const formRef = useRef(null),
    dirty = useRef(false),
    uploaded = useRef(null);
  const cancel = () => {
    if (!busy && (!dirty.current || confirm("Bỏ các thay đổi chưa lưu?")))
      close();
  };
  const chooseGroup = (g) => {
    if (g === group) return;
    if (
      ph &&
      [...formRef.current.elements].some(
        (x) =>
          [
            "channel",
            "participants",
            "school_plan",
            "parent_feedback",
            "file",
          ].includes(x.name) && x.value,
      ) &&
      !confirm(
        "Đổi nhóm sẽ bỏ các mục riêng của buổi làm việc với phụ huynh. Tiếp tục?",
      )
    )
      return;
    change(g);
    E("");
    if (!original) K(g === "CTHS" ? "Biện pháp" : "Học tập");
  };
  const requiredDay = !original || !!original.day;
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
      "Nội dung sự việc và biện pháp",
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
        row.room = row.room?.toUpperCase();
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
        if (ph && !original && (!row.participants || !row.school_plan))
          throw Error("Điền người tham gia và phương án nhà trường.");
        if (categories.includes(group)) row.category = group;
        if (original && day !== (original.day || "")) row.day = day || null;
        if (!original)
          Object.assign(row, {
            student_id: student.id,
            duty: chosen.duty,
            writer: chosen.staff_name,
            kind,
            day,
          });
        if (!original && file?.size) {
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
        ref={formRef}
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
                  : "Thêm ghi nhận"
                : original
                  ? "Sửa hồ sơ"
                  : "Thêm học sinh"}
            </h2>
            {student && (
              <small>
                {student.name} · {student.room}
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
                  Giai đoạn
                  <input
                    name="term"
                    defaultValue={original?.term ?? ""}
                    placeholder="Học kỳ I"
                  />
                </label>
              </div>
              <label>
                Học tập
                <textarea name="study" defaultValue={original?.study ?? ""} />
              </label>
              <label>
                Rèn luyện
                <textarea
                  name="conduct"
                  defaultValue={original?.conduct ?? ""}
                />
              </label>
            </>
          ) : (
            <>
              {(!original ||
                (!source && !ph && categories.includes(group))) && (
                <div
                  className="pick-note"
                  role="group"
                  aria-label="Nhóm ghi nhận"
                >
                  {categories
                    .filter((g) => !original || g !== "PH")
                    .map((g) => (
                      <button
                        type="button"
                        key={g}
                        aria-pressed={group === g}
                        onClick={() => chooseGroup(g)}
                      >
                        <Mark group={g} />
                        {title(g)}
                      </button>
                    ))}
                </div>
              )}
              {original && (
                <small className="edit-author">
                  {[
                    title(group),
                    !ph && kind,
                    original.writer,
                    original.filename,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              )}
              {!original && roles.length > 1 && (
                <label>
                  Phân công của người ghi
                  <select value={role} onChange={(e) => A(e.target.value)}>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.duty} · {r.scope}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="pair">
                <label>
                  {ph ? "Ngày làm việc" : "Ngày ghi nhận"}
                  {requiredDay && " *"}
                  <input
                    type="date"
                    required={requiredDay}
                    max={date()}
                    value={day}
                    onChange={(e) => Y(e.target.value)}
                  />
                  {!requiredDay && <small>Để trống nếu chưa rõ ngày.</small>}
                </label>
                {ph ? (
                  <label>
                    Hình thức{!original && " *"}
                    <Options
                      name="channel"
                      items={channels}
                      first="Chọn hình thức"
                      defaultValue={original?.channel || ""}
                      required={!original}
                    />
                  </label>
                ) : !original ? (
                  <label>
                    Loại nội dung
                    <Options
                      items={kinds.filter((k) => k !== "Trao đổi PH")}
                      value={kind}
                      onChange={(e) => K(e.target.value)}
                    />
                  </label>
                ) : (
                  <label>
                    Mức ưu tiên
                    <Options
                      name="priority"
                      first="Không đặt"
                      items={priorities}
                      defaultValue={original.priority || ""}
                    />
                  </label>
                )}
              </div>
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
              {!gv && original?.subject && (
                <label>
                  {ph ? "Chủ đề / thông tin đã lưu" : "Tiêu đề"}
                  <input name="subject" defaultValue={original.subject} />
                </label>
              )}
              {ph && (
                <label>
                  Người tham gia{!original && " *"}
                  <input
                    name="participants"
                    defaultValue={original?.participants || ""}
                    placeholder="Ví dụ mẹ học sinh, GVCN, cán bộ CTHS"
                    required={!original}
                  />
                </label>
              )}
              {kind === "Đánh giá" && (
                <label>
                  Chuyển biến so với mục tiêu *
                  <Options
                    name="progress"
                    defaultValue={original?.progress || ""}
                    first="Chọn đánh giá"
                    items={progress}
                    required
                  />
                </label>
              )}
              <label>
                {kind === "Đánh giá" ? "Minh chứng cho đánh giá" : label} *
                <textarea
                  name="body"
                  required
                  rows={ph ? 2 : 3}
                  defaultValue={original?.body || ""}
                  placeholder={example}
                />
              </label>
              {ph && (
                <>
                  <label>
                    Phương án của nhà trường{!original && " *"}
                    <textarea
                      name="school_plan"
                      rows={2}
                      defaultValue={original?.school_plan || ""}
                      placeholder="Biện pháp hỗ trợ, thời hạn và mục tiêu dự kiến…"
                      required={!original}
                    />
                  </label>
                  <label>
                    Ý kiến của phụ huynh
                    <textarea
                      name="parent_feedback"
                      rows={2}
                      defaultValue={original?.parent_feedback || ""}
                      placeholder="Phản hồi, đề nghị hoặc cam kết của gia đình…"
                    />
                  </label>
                </>
              )}
              <label>
                {ph
                  ? "Nội dung thống nhất và bước tiếp theo"
                  : "Việc cần làm tiếp"}
                <textarea
                  name="outcome"
                  rows="2"
                  defaultValue={original?.outcome || ""}
                  placeholder="Ai sẽ làm gì và khi nào cần kiểm tra lại?"
                />
              </label>
              <div className="pair">
                <label>
                  Người phụ trách
                  <input
                    name="follow_owner"
                    defaultValue={original?.follow_owner || ""}
                    placeholder="Người theo dõi tiếp"
                  />
                </label>
                {(ph || !original) && (
                  <label>
                    Mức ưu tiên
                    <Options
                      name="priority"
                      first={original ? "Không đặt" : "Giữ nguyên"}
                      items={priorities}
                      defaultValue={original?.priority || ""}
                    />
                  </label>
                )}
              </div>
              <div className="review-date">
                <label>
                  Hẹn rà soát{kind === "Hẹn rà soát" && " *"}
                  <input
                    type="date"
                    name="follow_up"
                    min={day || undefined}
                    required={kind === "Hẹn rà soát"}
                    value={due}
                    onChange={(e) => pickDue(e.target.value)}
                  />
                </label>
                <div className="actions">
                  {[7, 14, 30].map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={due === date(n)}
                      onClick={() => {
                        dirty.current = true;
                        pickDue(date(n));
                      }}
                    >
                      +{n} ngày
                    </button>
                  ))}
                </div>
              </div>
              {kind === "Đánh giá" && (
                <small>
                  Nếu không hẹn ngày mới, đánh giá này sẽ khép lại lịch hẹn cũ.
                </small>
              )}
              {ph && !original && (
                <label>
                  Biên bản hoặc cam kết · PDF, JPG, PNG tối đa 5 MB
                  <input
                    type="file"
                    name="file"
                    accept="image/png,image/jpeg,application/pdf"
                  />
                </label>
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
