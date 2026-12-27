import React, { useState, useEffect } from "react";
import { Plus, ShieldCheck, Trash2, Pencil, RefreshCw, X } from "lucide-react";
const blankRole = () => ({ duty: "GVCN", scope: "" });
const fresh = () => ({
  name: "",
  email: "",
  roles: [blankRole()],
  active: true,
});
const short = (id) => id.replaceAll("-", "").slice(0, 12).toUpperCase();
export default function Accounts({ db }) {
  const [people, list] = useState([]),
    [busy, wait] = useState(false),
    [note, set] = useState(""),
    [edit, open] = useState(null),
    [q, search] = useState(""),
    [pending, filter] = useState(false),
    [problem, err] = useState("");
  async function run(task = "list", payload = {}) {
    if (busy) return;
    wait(true);
    err("");
    set("");
    try {
      if (task !== "list") {
        const { error } = await db.rpc("care_accounts", { task, payload });
        if (error) throw error;
        set(
          {
            create: "Đã thêm tài khoản giáo viên.",
            save: "Đã lưu thay đổi.",
            delete: "Đã xóa tài khoản. Lịch sử ghi nhận được giữ nguyên.",
            approve: "Đã duyệt máy.",
            revoke: "Đã thu hồi quyền của máy.",
          }[task],
        );
        if (task === "create") {
          search("");
          filter(false);
        }
        open(null);
      }
      const { data, error } = await db.rpc("care_accounts", { task: "list" });
      if (error) throw error;
      list(
        data.map((person) =>
          person.direct_login ? { ...person, devices: [] } : person,
        ),
      );
    } catch (e) {
      err(
        e.code === "23505"
          ? "Trùng email hoặc phân công."
          : e.code === "42501"
            ? "Phiên quản trị không còn quyền. Vui lòng đăng nhập lại."
            : "Không thể cập nhật. Kiểm tra kết nối, email, lớp hoặc khối và mật khẩu.",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  const shown = people.filter(
    (a) =>
      (!pending || a.devices.some((d) => !d.approved)) &&
      [
        a.name,
        a.email,
        ...a.roles.map((r) => r.scope),
        ...a.devices.map((d) => short(d.id)),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  const change = (i, value) =>
    open({
      ...edit,
      roles: edit.roles.map((r, index) =>
        index === i ? { ...r, ...value } : r,
      ),
    });
  return (
    <section className="panel accounts">
      <div className="line">
        <h3>{people.length} tài khoản giáo viên</h3>
        <div className="actions">
          <button disabled={busy} onClick={() => run()}>
            <RefreshCw /> Làm mới
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={() => {
              err("");
              open(fresh());
            }}
          >
            <Plus />
            Thêm tài khoản
          </button>
        </div>
      </div>
      <div className="user-counts">
        <span>{people.filter((a) => a.active).length} đang hoạt động</span>
        <span>
          {people.filter((a) => a.active && a.direct_login).length} đăng nhập
          trực tiếp
        </span>
        <span>{people.filter((a) => !a.active).length} đã khóa</span>
      </div>
      <div className="filters">
        <input
          type="search"
          style={{ flex: 1 }}
          placeholder="Tìm theo tên, email, lớp hoặc mã máy…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button
          className={pending ? "selected" : ""}
          onClick={() => filter(!pending)}
        >
          Chờ duyệt (
          {people.flatMap((p) => p.devices).filter((d) => !d.approved).length})
        </button>
      </div>
      <p className="hint">
        Tài khoản đăng nhập trực tiếp được mở hồ sơ ngay sau khi nhập đúng mật
        khẩu. Dùng Sửa → Khóa truy cập để ngừng quyền truy cập. Chỉ duyệt máy cho tài
        khoản mới sau khi đối chiếu mã với giáo viên.
      </p>
      {note && <p role="status">{note}</p>}
      {!edit && problem && <p role="alert">{problem}</p>}
      {!busy && !shown.length && <p>Không có kết quả.</p>}
      {shown.map((a) => (
        <article key={a.id}>
          <div className="line">
            <div style={{ minWidth: 0 }}>
              <b>{a.name}</b> · {a.active ? "Đang dùng" : "Đã khóa"}
              <small>
                {a.email} ·{" "}
                {a.direct_login ? "Đăng nhập trực tiếp" : "Duyệt máy lần đầu"}
              </small>
              {a.roles.map((r) => r.duty + " " + r.scope).join(" · ")}
              <small>
                {a.last
                  ? "Đăng nhập gần nhất · " +
                    new Date(a.last).toLocaleString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                    })
                  : "Chưa đăng nhập"}
              </small>
            </div>
            <div className="actions">
              <button
                disabled={busy}
                onClick={() => {
                  err("");
                  open(a);
                }}
              >
                <Pencil />
                Sửa
              </button>
              <button
                className="red"
                disabled={busy}
                onClick={() =>
                  confirm(
                    "Xóa tài khoản " +
                      a.email +
                      " và thu hồi quyền đăng nhập? Lịch sử nhận xét vẫn được giữ.",
                  ) && run("delete", { id: a.id })
                }
              >
                <Trash2 />
                Xóa
              </button>
            </div>
          </div>
          {a.devices.map((d) => (
            <div
              className="line"
              key={d.id}
              style={{
                background: "#f4f8fa",
                padding: 10,
                borderRadius: 12,
                marginTop: 10,
              }}
            >
              <div>
                <b>{short(d.id)}</b> · {d.approved ? "Đã duyệt" : "Chưa duyệt"}
                <small>{new Date(d.created).toLocaleString("vi-VN")}</small>
              </div>
              <button
                disabled={busy || !a.active}
                onClick={() =>
                  confirm(
                    (d.approved
                      ? "Thu hồi quyền của"
                      : "Đã đối chiếu với giáo viên và muốn duyệt") +
                      " máy " +
                      short(d.id) +
                      " của " +
                      a.name +
                      "?",
                  ) &&
                  run(d.approved ? "revoke" : "approve", {
                    id: a.id,
                    device: d.id,
                  })
                }
              >
                <ShieldCheck />
                {d.approved ? "Thu hồi" : "Duyệt máy"}
              </button>
            </div>
          ))}
        </article>
      ))}
      {edit && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) open(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const { id, name, email, roles, active } = edit;
              run(id ? "save" : "create", {
                id,
                name,
                email: email.trim().toLowerCase(),
                roles,
                active,
                password: e.currentTarget.elements.password.value,
              });
            }}
          >
            <div className="line">
              <h3>{edit.id ? "Sửa" : "Thêm"} tài khoản</h3>
              <button type="button" disabled={busy} onClick={() => open(null)}>
                <X />
              </button>
            </div>
            <label>
              Họ và tên
              <input
                required
                value={edit.name}
                onChange={(e) => open({ ...edit, name: e.target.value })}
              />
            </label>
            <label>
              Email FE
              <input
                required
                type="email"
                placeholder="ten@fe.edu.vn"
                pattern="[a-zA-Z0-9._+\-]+@[fF][eE][.][eE][dD][uU][.][vV][nN]"
                title="Dùng địa chỉ email @fe.edu.vn"
                value={edit.email}
                onChange={(e) => open({ ...edit, email: e.target.value })}
              />
            </label>
            <label>
              {edit.id ? "Mật khẩu mới · Để trống nếu giữ nguyên" : "Mật khẩu"}
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={6}
                required={!edit.id}
              />
            </label>
            <small>
              Phân công dùng để ghi tên và vai trò khi nhận xét. Quyền chỉnh sửa
              áp dụng cho toàn trường.
            </small>
            {edit.roles.map((r, i) => (
              <div key={i} className="actions">
                <label>
                  Vai trò
                  <select
                    value={r.duty}
                    onChange={(e) => change(i, { duty: e.target.value })}
                  >
                    {["GVCN", "GVBM", "CTHĐ", "Khối trưởng"].map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
                <label style={{ flex: 1 }}>
                  {r.duty === "Khối trưởng" ? "Khối" : "Lớp"}
                  <input
                    required
                    placeholder={r.duty === "Khối trưởng" ? "9" : "9A3"}
                    pattern={
                      r.duty === "Khối trưởng"
                        ? "([6-9]|1[012])"
                        : "([6-9]|1[012])[A-Z]+[0-9]+"
                    }
                    title={
                      r.duty === "Khối trưởng"
                        ? "Nhập khối từ 6 đến 12"
                        : "Nhập tên lớp, ví dụ 9A3"
                    }
                    value={r.scope}
                    onChange={(e) =>
                      change(i, { scope: e.target.value.toUpperCase() })
                    }
                  />
                </label>
                <button
                  type="button"
                  disabled={edit.roles.length === 1}
                  onClick={() =>
                    open({
                      ...edit,
                      roles: edit.roles.filter((_, j) => j !== i),
                    })
                  }
                >
                  <X />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                open({ ...edit, roles: [...edit.roles, blankRole()] })
              }
            >
              <Plus />
              Thêm phân công
            </button>
            <label>
              Trạng thái
              <select
                value={String(edit.active)}
                onChange={(e) =>
                  open({ ...edit, active: e.target.value === "true" })
                }
              >
                <option value="true">Hoạt động</option>
                <option value="false">Khóa truy cập</option>
              </select>
            </label>
            <small>
              Đổi email, đặt lại mật khẩu hoặc khóa tài khoản sẽ thu hồi các phiên đăng nhập hiện có.
            </small>
            {problem && <p role="alert">{problem}</p>}
            <button disabled={busy} className="primary">
              Lưu tài khoản
            </button>
          </form>
        </dialog>
      )}
    </section>
  );
}
