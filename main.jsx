import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  LogOut,
  Pencil,
  Trash2,
  Undo2,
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
  Eye,
  LogIn,
  School,
} from "lucide-react";
import "./style.css";
const Accounts = React.lazy(() => import("./Accounts.jsx"));
const url = import.meta.env.VITE_SUPABASE_URL?.trim(),
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
// Keep credentials in memory until the server confirms the personal browser.
// Supabase refreshes the saved session. Passwords and records are never cached here.
const authKey = "fbn.care.session";
let remember = true;
const temporary = new Map();
const storage = {
  getItem(k) {
    if (temporary.has(k)) return temporary.get(k);
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem(k, v) {
    try {
      const old = localStorage.getItem(k);
      if (
        k === authKey &&
        old &&
        JSON.parse(old).user.id === JSON.parse(v).user.id
      ) {
        localStorage.setItem(k, v);
        temporary.delete(k);
        return;
      }
    } catch {}
    temporary.set(k, v);
  },
  removeItem(k) {
    temporary.delete(k);
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};
function syncPersonalSession(staff, verified) {
  try {
    const session = storage.getItem(authKey);
    if (!session || JSON.parse(session).user.id !== staff[0].user_id) return;
    if (verified && remember) {
      localStorage.setItem(authKey, session);
      temporary.delete(authKey);
    } else {
      temporary.set(authKey, session);
      localStorage.removeItem(authKey);
    }
  } catch {} // Storage may be unavailable on a restricted device.
}
if (location.pathname.replace(/\/+$/, "") === "/noi-bo")
  history.replaceState(null, "", "/");
const db =
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url || "") &&
  key?.startsWith("sb_publishable_")
    ? createClient(url, key, {
        auth: {
          persistSession: true,
          storage,
          storageKey: authKey,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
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
  a.school_editor ||
  a.duty === "Admin" ||
  a.scope === s.room ||
  (a.duty === "Khối trưởng" && a.scope === String(parseInt(s.room)));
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
function Overview({ children }) {
  const modal = React.useRef(null);
  const [internal, setInternal] = state(false);
  effect(() => {
    if (internal) modal.current.showModal();
  }, [internal]);
  const [totals, show] = state(null),
    [loading, wait] = state(true),
    [issue, err] = state(false),
    [interval, choose] = state(14),
    [start, changeStart] = state(date());
  async function refresh() {
    wait(true);
    err(false);
    try {
      if (!db) throw Error();
      const { data, error } = await db
        .from("care_overview")
        .select(
          "students,classes,lower_students,upper_students,lower_rooms,upper_rooms,lower_notes,upper_notes,notes",
        )
        .single();
      if (error || !data) throw Error();
      show(data);
    } catch {
      err(true);
    } finally {
      wait(false);
    }
  }
  effect(() => {
    refresh();
    const onFocus = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = setInterval(onFocus, 60000);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);
  const school = [
    ["THCS", totals?.lower_students, School],
    ["THPT", totals?.upper_students, GraduationCap],
  ];
  const review =
    start && start <= "9998-12-31" && /^\d{4}-\d{2}-\d{2}$/.test(start)
      ? new Date(Date.parse(start + "T00:00:00Z") + interval * 86400000)
          .toISOString()
          .slice(0, 10)
      : null;
  return (
    <div className="overview">
      <div className="topline">
        <div className="line">
          <Brand />
          <button className="primary" onClick={() => setInternal(true)}>
            <LogIn /> Đăng nhập
          </button>
        </div>
      </div>
      <main>
        <header>
          <div>
            <div className="cap">FPT SCHOOLS · BẮC NINH</div>
            <h1>Tổng quan toàn trường</h1>
          </div>
          <button
            aria-label="Cập nhật số liệu"
            title="Cập nhật số liệu"
            disabled={loading}
            onClick={refresh}
          >
            <RefreshCw /> {fmt(date())}
          </button>
        </header>
        {issue && (
          <p role="alert">
            Chưa cập nhật được số liệu.{" "}
            <button onClick={refresh}>Thử lại</button>
          </p>
        )}
        <section className="totals" aria-busy={loading}>
          <article className="schooltotal">
            <h3>
              <Users /> Học sinh cần lưu tâm
            </h3>
            <div>
              <strong>{totals?.students ?? "—"}</strong> học sinh
            </div>
            <span>{totals?.classes ?? "—"} lớp có học sinh đang theo dõi</span>
          </article>
          {school.map(([name, n, Icon]) => (
            <article key={name}>
              <h3>
                <Icon /> {name}
              </h3>
              <div>
                <strong>{n ?? "—"}</strong> học sinh
              </div>
              {n != null && totals.students > 0 ? (
                <div className="meter">
                  <progress value={n} max={totals.students} aria-label={name} />
                  <b>{Math.round((100 * n) / totals.students)}%</b>
                </div>
              ) : (
                <small>
                  {loading ? "Đang cập nhật…" : "Chưa có số liệu hiển thị"}
                </small>
              )}
            </article>
          ))}
        </section>
        <div className="workgrid">
          <section className="panel">
            <div className="line">
              <h2>Thống kê theo cấp học</h2>
              <span className="viewer">
                <Eye size={16} /> Chỉ xem
              </span>
            </div>
            <table className="report">
              <thead>
                <tr>
                  <th scope="col">Cấp học</th>
                  <th scope="col">Số lớp</th>
                  <th scope="col">Học sinh</th>
                  <th scope="col">Ghi nhận</th>
                </tr>
              </thead>
              <tbody>
                {school.map(([name, n, Icon], i) => (
                  <tr key={name}>
                    <th scope="row">
                      <span>
                        <Icon size={18} />
                        {name}
                      </span>
                    </th>
                    <td>
                      {(i ? totals?.upper_rooms : totals?.lower_rooms) ?? "—"}
                    </td>
                    <td>{n ?? "—"}</td>
                    <td>
                      {(i ? totals?.upper_notes : totals?.lower_notes) ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Tổng</th>
                  <td>{totals?.classes ?? "—"}</td>
                  <td>{totals?.students ?? "—"}</td>
                  <td>{totals?.notes ?? "—"}</td>
                </tr>
              </tfoot>
            </table>
            <div className="teacher-access">
              <ShieldCheck size={23} />
              <div>
                <b>Hồ sơ học sinh</b>
                <p>
                  Giáo viên đăng nhập để xem từng hồ sơ, thêm ghi nhận và cập
                  nhật dữ liệu toàn trường.
                </p>
              </div>
            </div>
            <button className="primary" onClick={() => setInternal(true)}>
              Mở danh sách học sinh <ArrowRight />
            </button>
          </section>
          <section className="panel">
            <h2>Tính ngày rà soát</h2>
            <label>
              Ngày bắt đầu
              <input
                type="date"
                value={start}
                max="9998-12-31"
                onChange={(e) => changeStart(e.target.value)}
              />
            </label>
            <div className="actions" aria-label="Thời gian theo dõi">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  aria-pressed={d === interval}
                  className={d === interval ? "selected" : ""}
                  onClick={() => choose(d)}
                >
                  {d} ngày
                </button>
              ))}
            </div>
            <div className="reviewdate" role="status">
              <CalendarDays />
              <div>
                <small>Ngày rà soát dự kiến</small>
                <b>{review ? fmt(review) : "Chọn ngày bắt đầu"}</b>
              </div>
            </div>
            <small>
              Đây là ngày dự kiến. Để lưu lịch hẹn, hãy chọn học sinh sau khi
              đăng nhập.
            </small>
          </section>
        </div>
      </main>
      {internal && (
        <dialog
          ref={modal}
          onClose={() => setInternal(false)}
          aria-label="Đăng nhập FBN Care"
        >
          <button
            className="close-internal"
            aria-label="Đóng"
            onClick={() => modal.current.close()}
          >
            <X />
          </button>
          {children}
        </dialog>
      )}
    </div>
  );
}
function App() {
  const [user, set] = state(db ? undefined : null),
    [error, err] = state(""),
    [busy, wait] = state(false);
  effect(() => {
    const sub = db?.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (event === "INITIAL_SESSION" && !session))
        set(null);
      else if (session) {
        const saved = storage.getItem(authKey);
        if (saved && JSON.parse(saved).user.id === session.user.id)
          set(session.user.id);
      }
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  async function login(e) {
    e.preventDefault();
    wait(true);
    err("");
    try {
      remember = e.currentTarget.elements.personal.checked;
      const { email, password } = Object.fromEntries(
        new FormData(e.currentTarget),
      );
      const { error } = await db.auth.signInWithPassword({
        email:
          email.trim().toLowerCase() === "admin"
            ? "admin@fbn-care.invalid"
            : email.includes("@")
              ? email.trim().toLowerCase()
              : email.trim().toLowerCase() + "@fe.edu.vn",
        password,
      });
      if (error) err("Không đăng nhập được. Kiểm tra tài khoản và kết nối.");
    } catch {
      err("Không kết nối được dịch vụ đăng nhập. Vui lòng thử lại.");
    } finally {
      wait(false);
    }
  }
  if (user === undefined)
    return (
      <div className="panel center" role="status">
        <Brand />
        <p>Đang mở FBN Care…</p>
      </div>
    );
  if (user)
    return (
      <Dashboard
        key={user}
        exit={async () => {
          err("");
          set(undefined);
          try {
            await db.auth.signOut({ scope: "local" });
          } finally {
            storage.removeItem(authKey);
            set(null);
          }
        }}
      />
    );
  return (
    <Overview>
      <form className="login" onSubmit={login}>
        <ShieldCheck className="green" size={36} />
        <h2>Đăng nhập FBN Care</h2>
        <p>Dùng email FE và mật khẩu FBN Care do quản trị viên cấp.</p>
        <label>
          Email FE hoặc tên quản trị
          <input
            required
            name="email"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Mail FE"
          />
          <small>Ví dụ ten@fe.edu.vn</small>
        </label>
        <label>
          Mật khẩu
          <input
            required
            name="password"
            type="password"
            placeholder="Mật khẩu FBN Care"
            autoComplete="current-password"
          />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <input
            style={{ width: 18, height: 18, padding: 0, flexShrink: 0 }}
            type="checkbox"
            defaultChecked
            name="personal"
          />
          Ghi nhớ trên máy cá nhân
        </label>
        <small>
          Sau khi thiết bị được duyệt, thầy cô có thể mở lại danh sách mà không
          cần nhập mật khẩu khi phiên còn hiệu lực.
        </small>
        {!db && <p role="alert">Chưa có cấu hình Supabase hợp lệ.</p>}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={!db || busy}>
          {busy ? "Đang đăng nhập…" : "Đăng nhập"} <ArrowRight />
        </button>
      </form>
    </Overview>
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
// One independent browser secret per staff account. Only the short public
// registration reference is shown to staff. The server checks session binding.
function browserKey(uid) {
  const name = "fbn.browser." + uid;
  let token;
  try {
    token = localStorage.getItem(name);
  } catch {}
  if (!/^[0-9a-f]{64}$/.test(token || "")) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    try {
      localStorage.setItem(name, token);
    } catch {}
  }
  return token;
}
function ClassOverview({ staff, device, load, loading, view }) {
  return (
    <>
      <section className="panel" style={{ marginTop: 0 }}>
        <h3>
          <School /> Lớp phụ trách · {staff.length}
        </h3>
        <p>{staff[0].staff_name}</p>
        <div className="levels">
          {staff.map((a) => (
            <article
              className="notice"
              key={a.id}
              style={{
                padding: 20,
                margin: 0,
                color: "var(--sage)",
                background: "#e5f4ed",
              }}
            >
              <h2>{a.scope}</h2>
              {a.duty}
            </article>
          ))}
        </div>
      </section>
      <section className="panel">
        <h3>
          <ShieldCheck />{" "}
          {view === 2
            ? "Lịch rà soát"
            : view === 1
              ? "Hồ sơ học sinh"
              : "Quyền xem hồ sơ"}
        </h3>
        <p>
          {staff.some((a) => a.duty === "Admin")
            ? "Cần xác nhận máy quản trị lần đầu. Đối chiếu mã máy bên dưới với chủ dự án FBN Care qua kênh riêng."
            : "Thầy cô đã đăng nhập. Gửi mã máy cho quản trị viên qua kênh riêng để được duyệt một lần trên trình duyệt này."}
        </p>
        <div className="line">
          <strong style={{ fontSize: 21, letterSpacing: 2, userSelect: "all" }}>
            {device.device_code}
          </strong>
          <button className="primary" disabled={loading} onClick={load}>
            <RefreshCw />
            Kiểm tra quyền
          </button>
        </div>
        <p className="hint">
          Giữ trang này mở. Sau khi được duyệt, danh sách sẽ tự hiện trong
          khoảng 15 giây. Chỉ đăng ký trên máy cá nhân.
        </p>
      </section>
    </>
  );
}
function Dashboard({ exit }) {
  const [data, save] = state(null),
    [error, err] = state(""),
    [loading, wait] = state(false);
  const [saving, setSaving] = state(false),
    [message, notify] = state("");
  const [view, go] = state(1),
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
      if (!staff.length) throw Error("no-access");
      const { data: device, error: deviceError } = await db
        .rpc("care_check_browser")
        .setHeader("x-care-browser", browserKey(staff[0].user_id))
        .single();
      if (deviceError || !device) throw Error("device");
      syncPersonalSession(staff, device.verified);
      if (!device.verified) {
        open(null);
        M("");
        save({ staff, students: [], logs: [], device });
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
          : e.message === "device"
            ? "Chưa thể kiểm tra trình duyệt. Vui lòng tải lại."
            : "Chưa tải được hồ sơ. Kiểm tra mạng và các bảng care_staff, care_students, care_log trên Supabase.",
      );
    } finally {
      wait(false);
    }
  }
  effect(() => {
    load();
  }, []);
  effect(() => {
    if (!data?.device || loading) return;
    // Poll the pending registration without writing another device on every tick.
    let stopped = false;
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const { data: rows } = await db
        .from("care_devices")
        .select("id")
        .eq("approved", true);
      if (
        !stopped &&
        rows?.some(
          (r) =>
            r.id.replaceAll("-", "").slice(0, 12).toUpperCase() ===
            data.device.device_code,
        )
      ) {
        clearInterval(timer);
        load();
      }
    }, 15000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [data?.device, loading]);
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
  const { staff } = data;
  const students = data.students.filter((s) => !s.archived);
  const logs = data.logs.filter((e) => !e.archived);
  const schoolEditor =
    !data.device && staff.some((a) => a.school_editor || a.duty === "Admin");
  const canEdit = (s) =>
    !!s &&
    !data.device &&
    (schoolEditor || staff.some((a) => a.duty !== "GVBM" && allowed(a, s)));
  const trash = [
    ...data.students
      .filter((s) => s.archived && canEdit(s))
      .map((s) => ({ row: s, name: s.name + " · " + s.room, log: false })),
    ...data.logs
      .filter((e) => e.archived)
      .flatMap((e) => {
        const s = students.find((s) => s.id === e.student_id);
        return canEdit(s)
          ? [{ row: e, name: s.name + " · " + e.kind, log: true }]
          : [];
      }),
  ];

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
  const isAdmin = !data.device && staff.some((a) => a.duty === "Admin");
  const nav = [
    ["Tổng quan", LayoutDashboard],
    ["Học sinh", Users],
    ["Lịch rà soát", CalendarDays],
    ...(!data.device && staff.some((a) => a.duty !== "GVBM" || a.school_editor)
      ? [["Thùng rác", Trash2]]
      : []),
    ...(isAdmin ? [["Tài khoản", ShieldCheck]] : []),
  ];
  const roles = staff.filter((a) => !student || allowed(a, student));
  const manager =
    !data.device && (schoolEditor || roles.some((a) => a.duty !== "GVBM"));
  async function updateRecord(table, record, changes) {
    const { data: updated, error } = await db
      .from("care_" + table)
      .update(changes)
      .eq("id", record.id)
      .eq("revision", record.revision)
      .select("id,revision")
      .maybeSingle();
    if (error)
      throw Error("Không lưu được. Kiểm tra quyền, kết nối và nội dung.");
    if (!updated)
      throw Error(
        "Hồ sơ đã thay đổi hoặc quyền truy cập đã hết. Tải lại trước khi sửa tiếp.",
      );
  }
  async function archive(record, log, restore = false) {
    if (saving) return;
    if (
      !restore &&
      !confirm(
        log
          ? "Chuyển ghi nhận này vào Thùng rác?"
          : "Chuyển hồ sơ " +
              record.name +
              " cùng lịch sử theo dõi vào Thùng rác?",
      )
    )
      return;
    setSaving(true);
    notify("");
    try {
      await updateRecord(log ? "log" : "students", record, {
        archived: !restore,
      });
      if (!restore && !log) jump(1);
      await load();
      notify(
        restore
          ? "Đã khôi phục."
          : "Đã chuyển vào Thùng rác. Có thể khôi phục tại đó.",
      );
    } catch (e) {
      notify(e.message);
    } finally {
      setSaving(false);
    }
  }
  async function insert(row) {
    const profile = modal === "new" || modal === "edit";
    const table = profile ? "students" : "log";
    const original = modal === "edit" ? student : modal.entry;
    let created;
    if (original) {
      await updateRecord(table, original, row);
    } else {
      const { error, data } = await db
        .from("care_" + table)
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      created = data;
    }
    M("");
    B("Tất cả");
    if (profile) {
      jump(1);
      visit(original || created);
    }
    await load();
    notify(
      original ? "Đã lưu thay đổi trên hệ thống." : "Đã thêm vào hệ thống.",
    );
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
          {schoolEditor && <small>Quản lý hồ sơ toàn trường</small>}
        </div>
        <button onClick={exit}>
          <LogOut />
          Đăng xuất
        </button>
      </aside>
      <main>
        {message && (
          <div className="line record-status" role="status">
            {message}
            <button onClick={() => notify("")} aria-label="Đóng thông báo">
              <X />
            </button>
          </div>
        )}
        <header>
          <div>
            <div className="cap">
              FBN CARE &nbsp; / &nbsp;{" "}
              {student ? "HỒ SƠ HỌC SINH" : fmt(date())}
            </div>
            <h1>{student ? student.name : nav[view]?.[0] || "Tổng quan"}</h1>
          </div>
          <div className="actions">
            {canEdit(student) && (
              <>
                <button onClick={() => M("edit")}>
                  <Pencil />
                  Sửa hồ sơ
                </button>
                <button
                  className="red"
                  disabled={saving || loading}
                  onClick={() => archive(student, false)}
                >
                  <Trash2 />
                  Xóa học sinh
                </button>
              </>
            )}
            <button title="Tải lại" onClick={load} disabled={loading || saving}>
              <RefreshCw />
            </button>
            {!data.device && view < 3 && (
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
            )}
            {view < 3 && (student ? roles.length > 0 : manager) && (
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
        {!data.device && view === 3 ? (
          <section className="panel">
            <h3>
              <Trash2 />
              Đã xóa · {trash.length}
            </h3>
            <p>
              Khôi phục học sinh sẽ đưa cả lịch sử đi kèm về danh sách. Những
              ghi nhận đã xóa riêng vẫn ở trong Thùng rác.
            </p>
            {trash.length === 0 && (
              <small>Không có mục nào cần khôi phục.</small>
            )}
            {trash.map(({ row, name, log }) => (
              <article key={row.id} className="line">
                <div>
                  <b>{name}</b>
                  {log && <p>{row.body}</p>}
                  <small>
                    {row.changed_at &&
                      new Date(row.changed_at).toLocaleString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                      })}
                  </small>
                </div>
                <button
                  disabled={saving || loading}
                  onClick={() => archive(row, log, true)}
                >
                  <Undo2 />
                  Khôi phục
                </button>
              </article>
            ))}
          </section>
        ) : isAdmin && view === 4 ? (
          <React.Suspense fallback={<p>Đang mở danh sách tài khoản…</p>}>
            <Accounts db={db} />
          </React.Suspense>
        ) : data.device ? (
          <ClassOverview
            {...{ staff, load, loading, view }}
            device={data.device}
          />
        ) : student ? (
          <Profile
            {...{ student, days, tab, B, manager }}
            editEntry={(entry) => M({ entry })}
            removeEntry={(entry) => archive(entry, true)}
            readOnly={!roles.length && !manager}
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
                  Chọn tên học sinh để mở hồ sơ và xem dữ liệu từ bảng nguồn. Kỳ{" "}
                  {days} ngày áp dụng cho đánh giá tiến bộ.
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
              {manager && (
                <small style={{ marginBottom: 12 }}>
                  Chọn học sinh để sửa hồ sơ hoặc thêm ghi nhận. Dữ liệu được
                  lưu chung cho toàn trường.
                </small>
              )}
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
        {modal && (roles.length > 0 || manager) && (
          <Entry
            roles={modal === "edit" || modal.entry ? staff : roles}
            insert={insert}
            student={modal === "edit" ? null : student}
            original={modal === "edit" ? student : modal.entry}
            close={() => M("")}
          />
        )}
      </main>
    </div>
  );
}
function Profile({
  editEntry,
  removeEntry,
  student: s,
  days,
  tab,
  B,
  manager,
  back,
  readOnly,
}) {
  const [msg, set] = state("");
  const tabs = [
    "Tất cả",
    "GVCN",
    "GVBM",
    "CTHĐ",
    "Khối trưởng",
    "Đánh giá",
    ...(manager || s.logs.some((e) => e.kind === "Trao đổi PH")
      ? ["Trao đổi PH"]
      : []),
    ...(manager ? ["Biện pháp"] : []),
    ...(s.source_key || s.logs.some((e) => e.source_key) ? ["Bảng nguồn"] : []),
  ];
  const logs = s.logs.filter((e) =>
    tab === "Bảng nguồn"
      ? !!e.source_key
      : tab === "Tất cả" || e.kind === tab || e.duty === tab,
  );
  async function download(e) {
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
      {readOnly && (
        <p className="notice" style={{ marginTop: 16 }}>
          Chỉ xem · Thầy cô có thể đọc dữ liệu của học sinh này. Ghi nhận mới do
          giáo viên phụ trách thực hiện.
        </p>
      )}
      <section className="panel info">
        {s.source_key && <small>Bảng nguồn · {s.source_key}</small>}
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
        {!logs.length && (
          <p>
            {tab === "Bảng nguồn"
              ? "Thông tin học tập và rèn luyện nằm ở đầu hồ sơ. Bảng nguồn không có ghi chú bổ sung."
              : "Chưa có ghi nhận."}
          </p>
        )}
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
            {manager && (
              <div className="actions record-tools">
                <button onClick={() => editEntry(e)}>
                  <Pencil />
                  Sửa ghi nhận
                </button>
                <button className="red" onClick={() => removeEntry(e)}>
                  <Trash2 />
                  Xóa ghi nhận
                </button>
              </div>
            )}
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
function Entry({ student, roles, insert, close, original }) {
  const [role, A] = state(
      roles.find((a) => a.duty === original?.duty)?.id ?? roles[0].id,
    ),
    [kind, K] = state(original?.kind ?? kinds[0]),
    [day, Y] = state(original?.day ?? date()),
    [busy, W] = state(false),
    [error, E] = state("");
  const chosen = roles.find((r) => r.id === role),
    gv =
      !chosen.school_editor &&
      !roles.some((a) => a.school_editor || a.duty === "Admin") &&
      (original?.duty || chosen.duty) === "GVBM",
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
          !roles.some(
            (r) => r.school_editor || (r.duty !== "GVBM" && allowed(r, row)),
          )
        )
          throw Error("Kiểm tra tên và lớp được phân công.");
      } else {
        if (!row.body || (gv && !row.subject))
          throw Error("Điền đủ nội dung và môn phụ trách.");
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
          <h2>
            {original
              ? student
                ? "Sửa ghi nhận"
                : "Sửa hồ sơ"
              : student
                ? "Ghi nhận mới"
                : "Thêm học sinh"}
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {original && (
          <small>
            Thay đổi sẽ được lưu trực tiếp trên hệ thống của trường.
          </small>
        )}
        {!student ? (
          <>
            <label>
              Họ và tên
              <input required name="name" defaultValue={original?.name ?? ""} />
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
              <textarea name="conduct" defaultValue={original?.conduct ?? ""} />
            </label>
          </>
        ) : (
          <>
            <p>
              {student.name} · {student.room}
            </p>
            {original ? (
              <div className="notice">
                {original.kind} · {original.writer} · {fmt(original.day)}
                {original.filename && " · " + original.filename}
              </div>
            ) : (
              <>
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
                          {a.duty}
                          {a.scope === "*" ? "" : " · " + a.scope}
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
              </>
            )}
            {(ph || original?.subject || kinds.slice(0, 2).includes(kind)) && (
              <label key={kind}>
                {ph ? "Hình thức và người tham gia" : "Môn học / nội dung"}
                <input
                  name="subject"
                  defaultValue={original?.subject ?? ""}
                  required={gv || (ph && !original)}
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
                  defaultValue={original?.progress ?? ""}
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
              <textarea
                name="body"
                defaultValue={original?.body ?? ""}
                required
                rows="4"
              />
            </label>
            {!gv && (
              <>
                <label>
                  Kết quả / việc cần làm tiếp
                  <textarea
                    name="outcome"
                    defaultValue={original?.outcome ?? ""}
                    required={ph && !original}
                  />
                </label>
                <div className="pair">
                  <label>
                    Mức ưu tiên
                    <Select
                      name="priority"
                      defaultValue={original?.priority ?? ""}
                      first="Giữ nguyên"
                      items={priorities}
                    />
                  </label>
                  <label>
                    Hẹn rà soát
                    <input
                      name="follow_up"
                      defaultValue={original?.follow_up ?? ""}
                      required={kind === "Hẹn rà soát"}
                      min={original ? original.day || undefined : day}
                      type="date"
                    />
                  </label>
                </div>
                {kind === "Đánh giá" && (
                  <small>
                    Đánh giá này khép lại lịch hẹn cũ nếu không chọn ngày mới.
                  </small>
                )}
                {ph && !original && (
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
          {busy ? "Đang lưu…" : original ? "Lưu thay đổi" : "Lưu vào hồ sơ"}
        </button>
      </form>
    </dialog>
  );
}
createRoot(document.getElementById("root")).render(<App />);
