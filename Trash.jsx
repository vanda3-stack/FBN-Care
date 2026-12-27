import React, { useEffect, useState } from "react";
import { Trash2, Undo2, TriangleAlert } from "lucide-react";

// SQL removes only the selected archived record. Supabase Storage removes
// queued object paths separately and only after the database has committed.
async function pending(db) {
  const { data, error } = await db.rpc("care_pending_files");
  if (error || !Array.isArray(data)) throw Error("pending");
  return data;
}
async function cleanup(db) {
  const paths = await pending(db);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await db.storage
      .from("care-private")
      .remove(paths.slice(i, i + 100));
    if (error) throw error;
  }
  return pending(db);
}
export default function Trash({
  items,
  db,
  archive,
  isAdmin,
  uid,
  busy,
  reload,
  notify,
  setSaving,
}) {
  const [pick, select] = useState(null),
    [word, type] = useState(""),
    [files, setFiles] = useState([]),
    [error, fail] = useState("");
  useEffect(() => {
    let alive = true;
    pending(db)
      .then((f) => {
        if (alive) setFiles(f);
      })
      .catch(() => {
        if (alive) setFiles(null);
      });
    return () => {
      alive = false;
    };
  }, [db, items.length]);
  async function retry() {
    setSaving(true);
    notify("");
    try {
      const remaining = await cleanup(db);
      setFiles(remaining);
      if (!remaining.length) notify("Đã dọn xong tệp đính kèm.");
    } catch {
      setFiles(null);
    } finally {
      setSaving(false);
    }
  }
  async function purge(e) {
    e.preventDefault();
    if (busy || word.trim().toUpperCase() !== "XÓA") return;
    setSaving(true);
    notify("");
    fail("");
    try {
      const { data, error } = await db.rpc("care_purge", {
        p_kind: pick.log ? "log" : "student",
        p_id: pick.row.id,
        p_revision: pick.row.revision,
      });
      if (error || typeof data !== "number") throw Error("purge");
      select(null);
      let complete = true;
      if (data) {
        try {
          const remaining = await cleanup(db);
          setFiles(remaining);
          complete = !remaining.length;
        } catch {
          setFiles(null);
          complete = false;
        }
      }
      await reload();
      notify(
        complete
          ? "Đã xóa vĩnh viễn mục đã chọn."
          : "Đã xóa dữ liệu. Hãy thử lại bước dọn tệp đính kèm.",
      );
    } catch {
      fail(
        "Chưa xác nhận được kết quả. Đóng hộp thoại và tải lại để kiểm tra. Mục này có thể đã được khôi phục hoặc quyền xóa đã thay đổi.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="panel trash">
      <h3>
        <Trash2 />
        Thùng rác · {items.length}
      </h3>
      <p>
        Người đã đưa mục vào Thùng rác hoặc quản trị viên có thể xóa vĩnh viễn.
      </p>
      {(files === null || files.length > 0) && (
        <div className="line cleanup">
          {files === null
            ? "Chưa kiểm tra được tệp cần dọn."
            : files.length + " tệp đính kèm còn chờ xóa."}
          <button disabled={busy} onClick={retry}>
            Thử lại việc dọn tệp
          </button>
        </div>
      )}
      {!items.length && <small>Thùng rác trống.</small>}
      {items.map((item) => (
        <article
          className="line"
          key={(item.log ? "log" : "student") + item.row.id}
        >
          <div>
            <small>
              {item.log ? "Ghi nhận" : "Hồ sơ học sinh"} · {item.term}
            </small>
            <b>{item.name}</b>
            {item.log && <p>{item.row.body}</p>}
            <small>
              {item.row.changed_at &&
                new Date(item.row.changed_at).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}
            </small>
          </div>
          <div className="actions">
            <button
              disabled={busy}
              onClick={() => archive(item.row, item.log, true)}
            >
              <Undo2 />
              Khôi phục
            </button>
            {(isAdmin || item.row.changed_by === uid) && (
              <button
                className="red"
                disabled={busy}
                onClick={() => {
                  type("");
                  fail("");
                  select(item);
                }}
              >
                <Trash2 />
                Xóa vĩnh viễn
              </button>
            )}
          </div>
        </article>
      ))}
      {pick && (
        <dialog
          className="purge"
          aria-labelledby="purge-title"
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) select(null);
          }}
        >
          <form onSubmit={purge}>
            <h3 id="purge-title">
              <TriangleAlert />
              Xóa vĩnh viễn {pick.log ? "ghi nhận" : "hồ sơ"}?
            </h3>
            <p>
              <b>
                {pick.name} · {pick.term}
              </b>
            </p>
            {pick.log && <p className="purge-preview">{pick.row.body}</p>}
            <p>
              {pick.log
                ? "Ghi nhận này và tệp đính kèm sẽ bị xóa. Hồ sơ học sinh vẫn được giữ lại."
                : "Hồ sơ, toàn bộ ghi nhận của hồ sơ này và các tệp đính kèm sẽ bị xóa."}{" "}
              Không thể khôi phục.
            </p>
            <label>
              Nhập XÓA để xác nhận
              <input
                autoComplete="off"
                autoFocus
                required
                value={word}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="actions">
              <button
                type="button"
                disabled={busy}
                onClick={() => select(null)}
              >
                Hủy
              </button>
              <button
                className="danger"
                disabled={busy || word.trim().toUpperCase() !== "XÓA"}
              >
                {busy ? "Đang xóa…" : "Xác nhận xóa vĩnh viễn"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </section>
  );
}
