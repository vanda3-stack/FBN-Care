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
  BookOpen,
  MessagesSquare,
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
    if (verified && remember && !staff.some((a) => a.duty === "Admin")) {
      localStorage.setItem(authKey, session);
      temporary.delete(authKey);
    } else {
      temporary.set(authKey, session);
      localStorage.removeItem(authKey);
    }
  } catch {} // Storage may be unavailable on a restricted device.
}
// The public sample works entirely on this browser. Only the internal page
// initializes a Supabase client.
const internalPage = location.pathname.replace(/\/+$/, "") === "/noi-bo";
const db =
  internalPage &&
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
    subject: j ? null : "Trao đổi với gia đình",
    outcome: j ? null : "Rà soát việc nộp bài vào cuối tuần.",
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
const sampleKey = "fbn.sample.v1";
function readSample() {
  try {
    const raw = localStorage.getItem(sampleKey);
    if (raw) {
      const { students, logs } = JSON.parse(raw);
      if (
        !Array.isArray(students) ||
        !Array.isArray(logs) ||
        !students.every(
          (s) =>
            typeof s?.name === "string" &&
            typeof s.room === "string" &&
            typeof s.id === "string",
        ) ||
        !logs.every(
          (e) =>
            typeof e?.body === "string" &&
            typeof e.student_id === "string" &&
            typeof e.day === "string",
        )
      )
        throw Error();
      return { students, logs, staff: demoStaff, raw };
    }
  } catch {
    return {
      students: samples,
      logs: examples,
      staff: demoStaff,
      unavailable: true,
    };
  }
  return { students: samples, logs: examples, staff: demoStaff, raw: null };
}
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
function Overview({ children, preview }) {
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
        .select("students,classes,lower_students,upper_students")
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
            <ShieldCheck /> Hồ sơ nội bộ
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
            <h2>Đồng hành cùng học sinh</h2>
            {[
              [
                BookOpen,
                "Học tập và rèn luyện",
                "Ghi lại hành vi quan sát được, ngày ghi nhận và mục tiêu cụ thể.",
              ],
              [
                MessagesSquare,
                "Phối hợp với gia đình",
                "Lưu nội dung trao đổi, biện pháp đã thống nhất và người phụ trách.",
              ],
              [
                TrendingUp,
                "Đánh giá tiến bộ",
                "Đối chiếu với mục tiêu ban đầu và chọn bước hỗ trợ tiếp theo.",
              ],
            ].map(([Icon, title, body]) => (
              <div className="step" key={title}>
                <i>
                  <Icon size={21} />
                </i>
                <div>
                  <b>{title}</b>
                  <p>{body}</p>
                </div>
              </div>
            ))}
            <button onClick={preview}>
              Xem thử với dữ liệu mẫu <ArrowRight />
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
              Để đặt lịch hoặc ghi nhận cho từng học sinh, hãy mở hồ sơ nội bộ.
            </small>
            <button className="primary" onClick={() => setInternal(true)}>
              Mở hồ sơ nội bộ <ArrowRight />
            </button>
          </section>
        </div>
      </main>
      {internal && (
        <dialog
          ref={modal}
          onClose={() => setInternal(false)}
          aria-label="Hồ sơ nội bộ"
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
        demo={false}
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
    <Overview preview={() => location.assign("/")}>
      <form className="login" onSubmit={login}>
        <ShieldCheck className="green" size={36} />
        <h2>Hồ sơ nội bộ</h2>
        <p>
          Đăng nhập bằng tài khoản của trường. Trên máy cá nhân đã được duyệt,
          lần sau thầy cô sẽ vào thẳng danh sách học sinh.
        </p>
        <label>
          Tên đăng nhập hoặc email
          <input
            required
            name="email"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Tên trước @fe.edu.vn hoặc email đầy đủ"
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
        <label style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <input
            style={{ width: 18, height: 18, padding: 0, flexShrink: 0 }}
            type="checkbox"
            defaultChecked
            name="personal"
          />
          Ghi nhớ trên máy cá nhân của giáo viên
        </label>
        {!db && <p role="alert">Chưa có cấu hình Supabase hợp lệ.</p>}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={!db || busy}>
          Đăng nhập <ArrowRight />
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
            ? "Đăng nhập quản trị thành công. Gửi mã trình duyệt bên dưới trong cuộc trò chuyện thiết lập FBN Care để xác nhận máy quản trị lần đầu."
            : "Thầy cô đã đăng nhập. Gửi mã bên dưới cho quản trị viên qua kênh nội bộ để xem hồ sơ học sinh toàn trường."}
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
function Dashboard({ demo, exit }) {
  const [data, save] = state(() => (demo ? readSample() : null)),
    [error, err] = state(""),
    [loading, wait] = state(false);
  const [undo, setUndo] = state(null),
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
  effect(() => {
    if (!demo) return;
    function refreshSample(e) {
      if (e.key !== sampleKey && e.key !== null) return;
      save(readSample());
      setUndo(null);
      M("");
      open(null);
      notify("Danh sách đã thay đổi ở một thẻ khác.");
    }
    window.addEventListener("storage", refreshSample);
    return () => window.removeEventListener("storage", refreshSample);
  }, [demo]);
  function commitSample(students, logs, label, allowUndo = true) {
    if (!demo) throw Error("Chỉ dùng cho bản mẫu.");
    const next = { students, logs, staff: demoStaff };
    if (data.unavailable) next.unavailable = true;
    else {
      if (localStorage.getItem(sampleKey) !== data.raw)
        throw Error("Dữ liệu đã thay đổi. Hãy tải lại trang.");
      next.raw = JSON.stringify({ students, logs });
      localStorage.setItem(sampleKey, next.raw);
    }
    setUndo(allowUndo ? { students: data.students, logs: data.logs } : null);
    save(next);
    notify(label);
  }
  function removeSample(entry) {
    if (!demo || !student) return;
    const question = entry
      ? "Xóa ghi nhận này?"
      : "Xóa hồ sơ " +
        student.name +
        " cùng " +
        student.logs.length +
        " ghi nhận?";
    if (!window.confirm(question)) return;
    try {
      if (entry)
        commitSample(
          students,
          logs.filter((l) => l.id !== entry.id),
          "Đã xóa ghi nhận.",
        );
      else {
        commitSample(
          students.filter((s) => s.id !== student.id),
          logs.filter((l) => l.student_id !== student.id),
          "Đã xóa hồ sơ và các ghi nhận liên quan.",
        );
        jump(1);
      }
    } catch {
      notify("Không thể lưu. Hãy kiểm tra bộ nhớ và tải lại trang.");
    }
  }
  function restoreSample() {
    if (!undo || !demo) return;
    try {
      commitSample(undo.students, undo.logs, "Đã hoàn tác.", false);
      if (sid && !undo.students.some((s) => s.id === sid)) jump(1);
    } catch {
      notify("Không thể hoàn tác. Hãy tải lại trang.");
    }
  }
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
  const isAdmin =
    !demo && !data.device && staff.some((a) => a.duty === "Admin");
  const nav = [
    ["Tổng quan", LayoutDashboard],
    ["Học sinh", Users],
    ["Lịch rà soát", CalendarDays],
    ...(isAdmin ? [["Tài khoản", ShieldCheck]] : []),
  ];
  const roles = demo
    ? demoStaff
        .filter((a) => a.duty !== "Admin")
        .map((a) => ({
          ...a,
          scope: student
            ? a.duty === "Khối trưởng"
              ? String(parseInt(student.room))
              : student.room
            : a.scope,
        }))
    : staff.filter((a) => !student || allowed(a, student));
  const manager = !data.device && roles.some((a) => a.duty !== "GVBM");
  async function insert(row) {
    const add = modal === "new",
      table = add ? "students" : "log";
    if (demo) {
      const profile = add || modal === "edit";
      const original = modal === "edit" ? student : modal.entry;
      const copy = {
        ...row,
        id: original?.id ?? crypto.randomUUID(),
        created_at: original?.created_at ?? new Date().toISOString(),
      };
      const items = profile ? students : logs;
      const next = original
        ? items.map((item) => (item.id === original.id ? copy : item))
        : [...items, copy];
      commitSample(
        profile ? next : students,
        profile ? logs : next,
        (original ? "Đã cập nhật " : "Đã thêm ") +
          (profile ? "hồ sơ." : "ghi nhận."),
      );
      if (profile) {
        jump(1);
        visit(copy);
      }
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
          {demo ? (
            <>
              <b>Dữ liệu mẫu</b>
              <small>Chỉ trên trình duyệt này</small>
            </>
          ) : (
            <>
              <b>{staff[0].staff_name}</b>
              <small>
                {staff.map((a) => a.duty + " " + a.scope).join(" · ")}
              </small>
            </>
          )}
        </div>
        {demo ? (
          <button onClick={() => location.assign("/noi-bo")}>
            <School />
            Toàn trường
          </button>
        ) : (
          <button onClick={exit}>
            <LogOut />
            Đăng xuất
          </button>
        )}
      </aside>
      <main>
        {demo && (
          <>
            <div className="notice">
              <b>Bản mẫu</b> ·{" "}
              {data.unavailable
                ? "Không truy cập được bộ nhớ. Thay đổi chỉ giữ đến khi đóng hoặc tải lại trang."
                : "Thay đổi được lưu riêng trên trình duyệt này."}{" "}
              Không nhập thông tin thật.
            </div>
            {message && (
              <div className="line sample-status" role="status">
                <span>{message}</span>
                {undo && (
                  <button onClick={restoreSample}>
                    <Undo2 />
                    Hoàn tác
                  </button>
                )}
              </div>
            )}
          </>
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
            {demo && student && (
              <>
                <button onClick={() => M("edit")}>
                  <Pencil />
                  Sửa hồ sơ
                </button>
                <button className="red" onClick={() => removeSample(null)}>
                  <Trash2 />
                  Xóa học sinh
                </button>
              </>
            )}
            {!demo && (
              <button title="Tải lại" onClick={load} disabled={loading}>
                <RefreshCw />
              </button>
            )}
            {!data.device && view !== 3 && (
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
            {view !== 3 && (student ? roles.length > 0 : manager) && (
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
        {isAdmin && view === 3 ? (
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
            {...{ student, days, tab, B, manager, demo }}
            editEntry={(entry) => M({ entry })}
            removeEntry={removeSample}
            readOnly={!roles.length}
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
              {demo && (
                <small style={{ marginBottom: 12 }}>
                  Chọn học sinh để sửa hồ sơ, xóa hoặc thêm ghi nhận.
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
        {modal && roles.length > 0 && (
          <Entry
            {...{ roles, demo, insert }}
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
  demo,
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
            {demo && (
              <div className="actions sample-tools">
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
function Entry({ student, roles, demo, insert, close, original }) {
  const [role, A] = state(
      roles.find((a) => a.duty === original?.duty)?.id ?? roles[0].id,
    ),
    [kind, K] = state(original?.kind ?? kinds[0]),
    [day, Y] = state(original?.day ?? date()),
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
          (!demo && !roles.some((r) => r.duty !== "GVBM" && allowed(r, row)))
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
        if (!demo && file?.size) {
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
        {demo && <small>Dữ liệu mẫu · Không nhập thông tin thật</small>}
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
                  defaultValue={original?.subject ?? ""}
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
                    required={ph}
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
          {busy ? "Đang lưu…" : original ? "Lưu thay đổi" : "Lưu vào hồ sơ"}
        </button>
      </form>
    </dialog>
  );
}
createRoot(document.getElementById("root")).render(
  internalPage ? <App /> : <Dashboard demo />,
);
