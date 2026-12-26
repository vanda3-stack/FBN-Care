import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  LogOut,
  ArrowRight,
  Plus,
  Search,
  Clock,
  ChevronRight,
  X,
  History,
  ShieldCheck,
  ArrowLeft,
  Paperclip,
  RefreshCw,
  GraduationCap,
  TrendingUp,
  Flag,
  BookOpen,
  MessagesSquare,
  School,
} from "lucide-react";
import "./style.css";
const url = import.meta.env.VITE_SUPABASE_URL?.trim(),
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
const db =
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url || "") &&
  key?.startsWith("sb_publishable_")
    ? createClient(url, key, {
        auth: { persistSession: false, detectSessionInUrl: false },
      })
    : null;
const date = (offset = 0) =>
  new Date(Date.now() + 25200000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
const fmt = (d) => (d ? d.split("-").reverse().join("/") : "Chưa ghi ngày");
const norm = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
const type = (s) => (parseInt(s.room) < 10 ? "THCS" : "THPT");
const levels = ["THCS", "THPT"];
const kinds = [
  "Học tập",
  "Rèn luyện",
  "Trao đổi PH",
  "Biện pháp",
  "Đánh giá",
  "Hẹn rà soát",
  "Thông tin khác",
];
const progress = ["Tiến bộ", "Ổn định", "Cần hỗ trợ thêm"];
const priorities = ["Cao", "Vừa", "Thấp"];
const allowed = (a, s) =>
  a.duty === "Admin" ||
  a.scope === s.room ||
  (a.duty === "Khối trưởng" && a.scope === String(parseInt(s.room)));
const demoStaff = ["GVCN", "Khối trưởng", "GVBM", "CTHĐ", "Admin"].map(
  (duty, id) => ({
    id: String(id),
    duty,
    staff_name: "GV minh họa",
    scope: ["9A3", "9", "9A3", "9A3", "*"][id],
  }),
);
const samples = [
  "9A3",
  "8A1",
  "7A2",
  "6A5",
  "10A2",
  "11A1",
  "12A3",
  "10D1",
].map((room, i) => ({
  id: String(i),
  name: "Học sinh mẫu 0" + (i + 1),
  room,
  study: "Mục tiêu trong tuần là hoàn thành bài tập đúng hạn.",
  conduct: "Theo dõi việc chuẩn bị đồ dùng trước giờ học.",
  term: "Học kỳ I",
}));
const examples = samples.flatMap((s, i) =>
  [0, 1].map((j) => ({
    student_id: s.id,
    id: s.id + j,
    kind: j ? "Đánh giá" : "Trao đổi PH",
    duty: "GVCN",
    writer: "GV minh họa",
    day: date(j ? -i : -12),
    progress: j ? progress[i % 3] : null,
    priority: j ? priorities[(i + 1) % 3] : null,
    body: j
      ? [
          "Đã nộp đủ bài 5 buổi liên tiếp.",
          "Duy trì 3 buổi đúng hạn mỗi tuần.",
          "Cần hỗ trợ lập lịch tự học.",
        ][i % 3]
      : "Gia đình thống nhất cùng theo dõi lịch nộp bài.",
    follow_up: j ? date(4 - i) : null,
  })),
);
function summarize(s, events, days) {
  const logs = events
    .filter((e) => e.student_id === s.id)
    .sort(
      (a, b) =>
        (b.day || "").localeCompare(a.day || "") ||
        (b.created_at || "").localeCompare(a.created_at || ""),
    );
  const recent = logs.filter((e) => e.day >= date(1 - days) && e.day <= date());
  const rating = recent.find((e) => e.progress),
    prior = logs.find(
      (e) =>
        e.progress && e.day < date(1 - days) && e.day >= date(1 - 2 * days),
    );
  const due = logs.find((e) => e.follow_up || e.kind === "Đánh giá")?.follow_up;
  return {
    ...s,
    logs,
    recent,
    rating,
    prior,
    due,
    over: due && due <= date(),
    priority: logs.find((e) => e.priority)?.priority,
    teacher: logs.find((e) => e.duty === "GVCN")?.writer,
  };
}
function Brand() {
  return (
    <div className="brand">
      <img src="/fpt.webp" alt="FPT Schools" />
      <b>
        FBN <span>Care</span>
      </b>
    </div>
  );
}
function App() {
  const [user, set] = state(null),
    [error, err] = state(""),
    [busy, wait] = state(false);
  effect(() => {
    const sub = db?.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") set(null);
      else if (session) set(session.user.id);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  async function login(e) {
    e.preventDefault();
    wait(true);
    err("");
    try {
      const { email, password } = Object.fromEntries(
        new FormData(e.currentTarget),
      );
      const { error } = await db.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) err("Không đăng nhập được. Kiểm tra tài khoản và kết nối.");
    } finally {
      wait(false);
    }
  }
  if (user)
    return (
      <Dashboard
        key={user}
        demo={user === "demo"}
        exit={() => {
          set(null);
          if (user !== "demo") db.auth.signOut({ scope: "local" });
        }}
      />
    );
  return (
    <div className="welcome">
      <section>
        <Brand />
        <div className="hero">
          <div className="cap">FPT SCHOOLS · BẮC NINH</div>
          <h1>
            Đồng hành cùng
            <br />
            học sinh<span>.</span>
          </h1>
          <p>
            Ghi nhận từng thay đổi nhỏ để cùng gia đình hỗ trợ các em kịp thời.
          </p>
          <div className="paths">
            <BookOpen /> Học tập <TrendingUp /> Rèn luyện <MessagesSquare /> Gia
            đình
          </div>
        </div>
        <small>FBN Care &nbsp; / &nbsp; Dành cho cán bộ và giáo viên</small>
      </section>
      <form className="login panel" onSubmit={login}>
        <ShieldCheck className="green" size={36} />
        <h2>Đăng nhập</h2>
        <p>Dùng tài khoản được nhà trường phân quyền.</p>
        <label>
          Email
          <input
            required
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Email công tác"
          />
        </label>
        <label>
          Mật khẩu
          <input
            required
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </label>
        {!db && <p role="alert">Chưa có cấu hình Supabase hợp lệ.</p>}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={!db || busy}>
          Đăng nhập <ArrowRight />
        </button>
        <button type="button" onClick={() => set("demo")}>
          Xem thử với dữ liệu mẫu
        </button>
      </form>
    </div>
  );
}
function Select({ items, first, ...props }) {
  return (
    <select {...props}>
      {first && <option value="">{first}</option>}
      {items.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function WelcomeTeacher({ assignments, exit }) {
  const [busy, wait] = state(false),
    [msg, notify] = state(""),
    [done, finish] = state(false);
  async function change(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const { password, confirmation, current_password } = Object.fromEntries(
      new FormData(form),
    );
    if (password !== confirmation)
      return notify("Hai lần nhập mật khẩu mới chưa khớp.");
    if (password === current_password || password.trim().length < 12)
      return notify("Hãy chọn mật khẩu khác, tối thiểu 12 ký tự.");
    wait(true);
    notify("");
    try {
      const { error } = await db.auth.updateUser({
        password,
        current_password,
      });
      if (error) {
        notify(
          "Chưa đổi được mật khẩu. Kiểm tra mật khẩu hiện tại hoặc đăng nhập lại.",
        );
        return;
      }
      form.reset();
      finish(true);
    } catch {
      notify("Không kết nối được. Vui lòng thử lại.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="panel center" style={{ margin: "5vh auto" }}>
      <Brand />
      <h2 style={{ marginTop: 24 }}>Xin chào, {assignments[0].staff_name}</h2>
      <p>{assignments.map((a) => a.duty + " · " + a.scope).join("  /  ")}</p>
      <div className="notice">
        <b>{done ? "Đã đổi mật khẩu. " : ""}Chờ xác nhận quyền xem hồ sơ</b>
        <br />
        Hãy đặt mật khẩu riêng, sau đó báo quản trị viên xác nhận lớp qua kênh
        nội bộ. Nếu đã đổi mật khẩu, chỉ cần chờ xác nhận rồi đăng nhập lại.
        Không gửi mật khẩu cho bất kỳ ai.
      </div>
      {!done && (
        <form onSubmit={change}>
          <label>
            Mật khẩu hiện tại
            <input
              required
              type="password"
              name="current_password"
              autoComplete="current-password"
            />
          </label>
          <label>
            Mật khẩu mới (ít nhất 12 ký tự)
            <input
              required
              type="password"
              minLength={12}
              name="password"
              autoComplete="new-password"
            />
          </label>
          <label>
            Nhập lại mật khẩu mới
            <input
              required
              type="password"
              minLength={12}
              name="confirmation"
              autoComplete="new-password"
            />
          </label>
          {msg && <p role="alert">{msg}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Đang lưu…" : "Đổi mật khẩu"}
          </button>
        </form>
      )}
      <button
        style={{ marginTop: 12, width: "100%" }}
        onClick={exit}
        disabled={busy}
      >
        Đăng xuất
      </button>
    </div>
  );
}

function Dashboard({ demo, exit }) {
  const [data, save] = state(
      demo ? { students: samples, logs: examples, staff: demoStaff } : null,
    ),
    [error, err] = state(""),
    [loading, wait] = state(false);
  const [view, go] = state(0),
    [level, L] = state(""),
    [room, R] = state(""),
    [prio, P] = state(""),
    [teacher, T] = state(""),
    [q, Q] = state(""),
    [filter, F] = state(0),
    [days, D] = state(14),
    [sid, open] = state(null),
    [modal, M] = state(""),
    [tab, B] = state("Tất cả");
  async function load() {
    if (demo) return;
    err("");
    wait(true);
    try {
      const read = async (table) => {
        let rows = [];
        for (;;) {
          const { data, error } = await db
            .from("care_" + table)
            .select("*")
            .order("id")
            .range(rows.length, rows.length + 499);
          if (error) throw error;
          rows.push(...data);
          if (data.length < 500) return rows;
        }
      };
      const assignments = await read("staff");
      if (!assignments.length) throw Error("no-access");
      const staff = assignments.filter((a) => a.active);
      if (!staff.length) {
        save({ pending: assignments });
        return;
      }
      const [students, logs] = await Promise.all([
        read("students"),
        read("log"),
      ]);
      save({ staff, students, logs });
    } catch (e) {
      save(null);
      err(
        e.message === "no-access"
          ? "Tài khoản chưa được phân công lớp hoặc khối."
          : "Chưa tải được hồ sơ. Kiểm tra mạng và các bảng care_staff, care_students, care_log trên Supabase.",
      );
    } finally {
      wait(false);
    }
  }
  effect(() => {
    load();
  }, []);
  if (!data)
    return (
      <div className="panel center">
        <Brand />
        <p>{error || "Đang tải hồ sơ…"}</p>
        <button onClick={load} disabled={loading}>
          Tải lại
        </button>
        <button onClick={exit}>Đăng xuất</button>
      </div>
    );
  if (data.pending)
    return <WelcomeTeacher assignments={data.pending} exit={exit} />;
  const { staff, students, logs } = data;
  const list = students
    .map((s) => summarize(s, logs, days))
    .sort(
      (a, b) =>
        (a.due || "z").localeCompare(b.due || "z") ||
        a.room.localeCompare(b.room, "vi", { numeric: true }),
    );
  const student = list.find((s) => s.id === sid);
  const stats = [
    ["Tổng học sinh", Users, (s) => true],
    ["Ưu tiên cao", Flag, (s) => s.priority === "Cao"],
    ["Có tiến bộ", TrendingUp, (s) => s.rating?.progress === "Tiến bộ"],
    ["Đến hạn rà soát", Clock, (s) => s.over],
  ];
  const shown = list.filter(
    (s) =>
      (!level || type(s) === level) &&
      (!room || s.room === room) &&
      (!teacher || s.teacher === teacher) &&
      (!prio || s.priority === prio) &&
      norm(s.name + " " + s.room).includes(norm(q.trim())) &&
      stats[filter][2](s) &&
      (view !== 2 || s.due),
  );
  function jump(page, stage = "", f = 0) {
    go(page);
    L(stage);
    F(f);
    R("");
    P("");
    T("");
    Q("");
    open(null);
  }
  function visit(s) {
    open(s.id);
    B("Tất cả");
    window.scrollTo(0, 0);
  }
  const nav = [
    ["Tổng quan", LayoutDashboard],
    ["Học sinh", Users],
    ["Lịch rà soát", CalendarDays],
  ];
  const roles = staff.filter((a) => !student || allowed(a, student));
  const manager = roles.some((a) => a.duty !== "GVBM");
  async function insert(row) {
    const add = modal === "new",
      table = add ? "students" : "log";
    if (demo) {
      const copy = {
        ...row,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      save({
        ...data,
        [add ? "students" : "logs"]: [...data[add ? "students" : "logs"], copy],
      });
      if (add) visit(copy);
    } else {
      const { error, data } = await db
        .from("care_" + table)
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      await load();
      if (add) visit(data);
    }
    M("");
    B("Tất cả");
  }
  return (
    <div className="shell">
      <aside>
        <Brand />
        <nav>
          {nav.map(([name, Icon], i) => (
            <button
              className={view === i ? "selected" : ""}
              key={i}
              onClick={() => jump(i)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <div className="account">
          <b>{staff[0].staff_name}</b>
          <small>{staff.map((a) => a.duty + " " + a.scope).join(" · ")}</small>
        </div>
        <button onClick={exit}>
          <LogOut />
          {demo ? "Thoát mẫu" : "Đăng xuất"}
        </button>
      </aside>
      <main>
        {demo && (
          <div className="notice">
            Bản mẫu · Thay đổi chỉ lưu trong phiên này. Không nhập thông tin
            thật.
          </div>
        )}
        <header>
          <div>
            <div className="cap">
              FBN CARE &nbsp; / &nbsp;{" "}
              {student ? "HỒ SƠ HỌC SINH" : fmt(date())}
            </div>
            <h1>{student ? student.name : nav[view][0]}</h1>
          </div>
          <div className="actions">
            {!demo && (
              <button title="Tải lại" onClick={load} disabled={loading}>
                <RefreshCw />
              </button>
            )}
            <select
              aria-label="Kỳ đánh giá"
              value={days}
              onChange={(e) => D(+e.target.value)}
            >
              {[7, 14, 30].map((n) => (
                <option key={n} value={n}>
                  {n} ngày qua
                </option>
              ))}
            </select>
            {(student || manager) && (
              <button
                className="primary"
                onClick={() => M(student ? "log" : "new")}
              >
                <Plus />
                {student ? "Ghi nhận" : "Thêm học sinh"}
              </button>
            )}
          </div>
        </header>
        {student ? (
          <Profile
            {...{ student, days, tab, B, manager, demo }}
            back={() => open(null)}
          />
        ) : (
          <>
            {view === 0 && (
              <>
                <div className="stats">
                  {stats.map(([name, Icon, fn], i) => (
                    <button key={name} onClick={() => jump(1, "", i)}>
                      <i>
                        <Icon />
                      </i>
                      <div>
                        <small>{name}</small>
                        <strong>{list.filter(fn).length}</strong>
                      </div>
                    </button>
                  ))}
                </div>
                <p className="hint">
                  Tiến bộ theo đánh giá gần nhất trong {days} ngày. Ưu tiên do
                  người phụ trách chọn.
                </p>
                <div className="levels">
                  {levels.map((lv, i) => {
                    const group = list.filter((s) => type(s) === lv),
                      Icon = i ? GraduationCap : School;
                    return (
                      <button key={lv} onClick={() => jump(1, lv)}>
                        <div>
                          <Icon size={30} />
                          <h2>{lv}</h2>
                          <span>
                            {group.length} học sinh ·{" "}
                            {new Set(group.map((s) => s.room)).size} lớp
                          </span>
                        </div>
                        <ArrowRight />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <section className="panel roster">
              <div className="line">
                <h3>
                  {view === 0
                    ? "Học sinh cần lưu tâm"
                    : view === 2
                      ? "Lịch hẹn đang mở"
                      : filter
                        ? stats[filter][0]
                        : level || "Tất cả học sinh"}{" "}
                  · {shown.length}
                </h3>
                {view === 0 ? (
                  <button onClick={() => jump(1)}>
                    Xem tất cả <ArrowRight />
                  </button>
                ) : (
                  <button onClick={() => jump(view)}>Xóa bộ lọc</button>
                )}
              </div>
              <div className="filters">
                <label className="search">
                  <Search />
                  <input
                    placeholder="Tìm tên, lớp…"
                    value={q}
                    onChange={(e) => Q(e.target.value)}
                  />
                </label>
                <Select
                  first="Hai cấp học"
                  items={levels}
                  value={level}
                  onChange={(e) => {
                    L(e.target.value);
                    R("");
                  }}
                />
                <Select
                  first="Tất cả lớp"
                  items={[
                    ...new Set(
                      list
                        .filter((s) => !level || type(s) === level)
                        .map((s) => s.room),
                    ),
                  ]}
                  value={room}
                  onChange={(e) => R(e.target.value)}
                />
                <Select
                  first="GVCN đã ghi nhận"
                  items={[
                    ...new Set(list.map((s) => s.teacher).filter(Boolean)),
                  ]}
                  value={teacher}
                  onChange={(e) => T(e.target.value)}
                />
                <Select
                  first="Ưu tiên"
                  items={priorities}
                  value={prio}
                  onChange={(e) => P(e.target.value)}
                />
              </div>
              <div className="row head">
                <span>Học sinh</span>
                <span>Ưu tiên</span>
                <span>Đánh giá</span>
                <span>Hẹn rà soát</span>
                <span>Cập nhật</span>
              </div>
              {shown.slice(0, view === 0 ? 6 : undefined).map((s) => (
                <button className="row" key={s.id} onClick={() => visit(s)}>
                  <div className="person">
                    <i>{s.room}</i>
                    <div>
                      {s.name}
                      <small>{s.teacher || type(s)}</small>
                    </div>
                  </div>
                  <span className={s.priority === "Cao" ? "red" : ""}>
                    {s.priority ? "Ưu tiên " + s.priority : "Chưa phân loại"}
                  </span>
                  <span
                    className={"tag t" + progress.indexOf(s.rating?.progress)}
                  >
                    {s.rating?.progress || "Chưa đánh giá"}
                  </span>
                  <span className={s.over ? "red" : ""}>
                    {s.due ? fmt(s.due) : "Chưa hẹn"}
                  </span>
                  <span>{s.logs[0]?.day ? fmt(s.logs[0].day) : "—"}</span>
                  <ChevronRight />
                </button>
              ))}
              {!shown.length && <p>Không có hồ sơ phù hợp.</p>}
            </section>
          </>
        )}
        {modal && (
          <Entry {...{ student, roles, demo, insert }} close={() => M("")} />
        )}
      </main>
    </div>
  );
}
function Profile({ student: s, days, tab, B, manager, demo, back }) {
  const [msg, set] = state("");
  const tabs = [
    "Tất cả",
    "GVCN",
    "GVBM",
    "CTHĐ",
    "Khối trưởng",
    "Đánh giá",
    ...(manager ? ["Trao đổi PH", "Biện pháp", "Hồ sơ gốc"] : []),
  ];
  const logs = s.logs.filter(
    (e) => tab === "Tất cả" || e.kind === tab || e.duty === tab,
  );
  async function download(e) {
    if (demo) return;
    const { data, error } = await db.storage
      .from("care-private")
      .download(e.attachment);
    if (error) return set("Không thể tải tài liệu. Kiểm tra quyền đọc.");
    const a = document.createElement("a");
    a.download = e.filename;
    a.href = URL.createObjectURL(data);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <>
      <button onClick={back}>
        <ArrowLeft /> Quay lại
      </button>
      <section className="panel info">
        <h3>
          {s.room} · {type(s)} {s.term && " · " + s.term}
        </h3>
        <p>
          {s.teacher
            ? "GVCN ghi nhận gần nhất · " + s.teacher
            : "Chưa có ghi nhận GVCN"}{" "}
          · {s.priority ? "Ưu tiên " + s.priority : "Chưa phân loại"} ·{" "}
          {s.due ? "Hẹn " + fmt(s.due) : "Chưa hẹn"}
        </p>
        <div className="pair">
          {[
            ["Học tập", s.study],
            ["Rèn luyện", s.conduct],
          ].map(([t, v]) => (
            <div key={t}>
              <b>{t}</b>
              <p>{v || "Chưa có thông tin"}</p>
            </div>
          ))}
        </div>
        <div className="pair">
          {[s.prior, s.rating].map((r, i) => (
            <article key={i}>
              <small>
                {i ? "Kỳ này" : "Kỳ trước"} · {fmt(date(1 - (2 - i) * days))} –{" "}
                {fmt(date((i - 1) * days))}
              </small>
              <h3>{r?.progress || "Chưa đánh giá"}</h3>
              {r && (
                <p>
                  {fmt(r.day)} · {r.body}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
      <section className="panel">
        <h3>
          <History /> Lịch sử đồng hành
        </h3>
        <div className="tabs">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => B(t)}
              className={t === tab ? "selected" : ""}
            >
              {t}
            </button>
          ))}
        </div>
        {msg && <p role="alert">{msg}</p>}
        {!logs.length && <p>Chưa có ghi nhận.</p>}
        {logs.map((e) => (
          <article key={e.id}>
            <small>
              {fmt(e.day)} · {e.writer}{" "}
              {e.source_key ? "· " + e.source_key : "· " + e.duty}{" "}
              {e.created_at &&
                !e.source_key &&
                " · Lưu lúc " +
                  new Date(e.created_at).toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
            </small>
            <b>
              {[
                e.kind,
                e.subject,
                e.progress,
                e.priority && "Ưu tiên " + e.priority,
              ]
                .filter(Boolean)
                .join(" · ")}
            </b>
            <p>{e.body}</p>
            {e.outcome && (
              <p>
                <b>Thống nhất / bước tiếp theo</b>
                <br />
                {e.outcome}
              </p>
            )}
            {e.follow_up && <small>Hẹn rà soát · {fmt(e.follow_up)}</small>}
            {e.attachment && (
              <button onClick={() => download(e)}>
                <Paperclip />
                {e.filename}
              </button>
            )}
          </article>
        ))}
      </section>
    </>
  );
}
function Entry({ student, roles, demo, insert, close }) {
  const [role, A] = state(roles[0].id),
    [kind, K] = state(kinds[0]),
    [day, Y] = state(date()),
    [busy, W] = state(false),
    [error, E] = state("");
  const chosen = roles.find((r) => r.id === role),
    gv = chosen.duty === "GVBM",
    ph = kind === "Trao đổi PH";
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
          !roles.some((r) => r.duty !== "GVBM" && allowed(r, row))
        )
          throw Error("Kiểm tra tên và lớp được phân công.");
      } else {
        if (!row.body || (gv && !row.subject))
          throw Error("Điền đủ nội dung và môn phụ trách.");
        Object.assign(row, {
          student_id: student.id,
          duty: chosen.duty,
          writer: chosen.staff_name,
          kind,
          day,
        });
        if (file?.size) {
          if (
            file.size > 5242880 ||
            !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
          )
            throw Error("Chọn PDF, JPG hoặc PNG tối đa 5 MB.");
          const path =
            student.id + "/" + chosen.user_id + "/" + crypto.randomUUID();
          const { error } = await db.storage
            .from("care-private")
            .upload(path, file, { upsert: false });
          if (error)
            throw Error(
              "Tải tài liệu thất bại. Kiểm tra kho lưu trữ riêng tư.",
            );
          row.attachment = path;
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
      ref={(d) => {
        if (d && !d.open) d.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="line">
          <h2>{student ? "Ghi nhận mới" : "Thêm học sinh"}</h2>
          <button
            type="button"
            aria-label="Đóng"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {demo && <small>Dữ liệu mẫu · Không nhập thông tin thật</small>}
        {!student ? (
          <>
            <label>
              Họ và tên
              <input required name="name" />
            </label>
            <div className="pair">
              <label>
                Lớp
                <input
                  required
                  name="room"
                  placeholder="9A3"
                  pattern="([6-9]|1[012])[A-Za-z]+[0-9]+"
                />
              </label>
              <label>
                Giai đoạn
                <input name="term" placeholder="Học kỳ I" />
              </label>
            </div>
            <label>
              Học tập
              <textarea name="study" />
            </label>
            <label>
              Rèn luyện
              <textarea name="conduct" />
            </label>
          </>
        ) : (
          <>
            <p>
              {student.name} · {student.room}
            </p>
            <div className="pair">
              <label>
                Vai trò
                <select
                  value={role}
                  onChange={(e) => {
                    A(e.target.value);
                    K(kinds[0]);
                  }}
                >
                  {roles.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.duty} · {a.scope}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ngày ghi nhận
                <input
                  type="date"
                  required
                  max={date()}
                  value={day}
                  onChange={(e) => Y(e.target.value)}
                />
              </label>
            </div>
            <label>
              Loại ghi nhận
              <Select
                value={kind}
                items={gv ? kinds.slice(0, 2) : kinds}
                onChange={(e) => K(e.target.value)}
              />
            </label>
            {(ph || kinds.slice(0, 2).includes(kind)) && (
              <label key={kind}>
                {ph ? "Hình thức và người tham gia" : "Môn học / nội dung"}
                <input
                  name="subject"
                  required={gv || ph}
                  placeholder={
                    ph ? "Gặp trực tiếp, bố học sinh…" : "Ví dụ Tin học"
                  }
                />
              </label>
            )}
            {kind === "Đánh giá" && (
              <label>
                Chuyển biến so với mục tiêu
                <Select
                  name="progress"
                  required
                  first="Chọn đánh giá"
                  items={progress}
                />
              </label>
            )}
            <label>
              {ph
                ? "Nội dung trao đổi"
                : kind === "Đánh giá"
                  ? "Minh chứng cho đánh giá"
                  : "Nội dung ghi nhận"}
              <textarea name="body" required rows="4" />
            </label>
            {!gv && (
              <>
                <label>
                  Kết quả / việc cần làm tiếp
                  <textarea name="outcome" required={ph} />
                </label>
                <div className="pair">
                  <label>
                    Mức ưu tiên
                    <Select
                      name="priority"
                      first="Giữ nguyên"
                      items={priorities}
                    />
                  </label>
                  <label>
                    Hẹn rà soát
                    <input
                      name="follow_up"
                      required={kind === "Hẹn rà soát"}
                      min={day}
                      type="date"
                    />
                  </label>
                </div>
                {kind === "Đánh giá" && (
                  <small>
                    Đánh giá này khép lại lịch hẹn cũ nếu không chọn ngày mới.
                  </small>
                )}
                {ph && !demo && (
                  <label>
                    Biên bản, cam kết · PDF, JPG, PNG ≤ 5 MB
                    <input
                      type="file"
                      name="file"
                      accept="image/png,image/jpeg,application/pdf"
                    />
                  </label>
                )}
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Đang lưu…" : "Lưu vào hồ sơ"}
        </button>
      </form>
    </dialog>
  );
}
createRoot(document.getElementById("root")).render(<App />);
