# FBN Care

React + Vite, Supabase Auth, PostgreSQL và Storage. Node 22.12+.
Cloudflare Pages dùng npm run build và dist trên main.
Cấu hình VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY. Chỉ sử dụng khóa công khai.
Dữ liệu nghiệp vụ phải ở Supabase, tránh lưu hồ sơ, tài liệu và bản xuất SQL trong kho Git.

## Quyền trên website

| Người sử dụng | Quyền |
|---|---|
| Khách | Đọc số học sinh, số lớp và số ghi nhận trong bảng tổng hợp, tính thử ngày rà soát |
| Giáo viên đang hoạt động đã đăng nhập và có quyền | Đọc, thêm, sửa, chuyển vào Thùng rác và khôi phục hồ sơ, ghi nhận toàn trường |
| Admin đã đăng nhập và có quyền | Toàn bộ quyền của giáo viên và quản lý tài khoản, phân công, thiết bị của giáo viên |

Trang chủ lấy số liệu từ một dòng trong `care_overview`. Hệ thống ẩn phân bố khi một trong hai cấp có dưới 5 học sinh. Khách không được truy cập danh sách tên, hồ sơ, nhật ký, tệp hoặc tài khoản. Supabase kiểm tra quyền trên từng yêu cầu.

## Cài đặt lần đầu

1. Trong Supabase tắt đăng ký công khai. Chạy lần lượt từng tệp trong thư mục `sql` một lần bằng SQL Editor. Với dự án có sẵn, chỉ chạy những tệp còn thiếu theo thứ tự dưới đây.
2. Tạo tài khoản quản trị riêng trong Authentication với địa chỉ dành cho tên đăng nhập admin theo `main.jsx`. Dùng mật khẩu mạnh và riêng biệt. Thêm phân công trong `care_staff` với `user_id` là UID quản trị, `staff_name` là tên hiển thị, `duty` là Admin, `scope` là * và `active` bật.
3. Đăng nhập quản trị trên máy cá nhân và xác nhận thiết bị theo hướng dẫn bên dưới. Mở Tài khoản để tạo giáo viên.

Thứ tự chạy các tệp SQL

1. `setup.sql`
2. `device.sql`
3. `directory.sql`
4. `accounts.sql`
5. `school_read.sql`
6. `overview.sql`
7. `record_edits.sql`
8. `teacher_access.sql`
9. `summary_counts.sql`
10. `student_notes.sql`
11. `direct_staff.sql`
12. `login_mode.sql`

Tệp `teacher_access.sql` cấp quyền chỉnh sửa toàn trường cho các phân công giáo viên hiện có và đặt giá trị mặc định của `school_editor` thành true cho phân công mới. Kiểm tra danh sách người dùng trước khi áp dụng. Mỗi người có thể có nhiều phân công GVCN, GVBM, CTHĐ theo lớp và Khối trưởng theo khối. Khi thêm ghi nhận, chọn đúng vai trò.

## Đăng nhập và quản trị

Khi triển khai `direct_staff.sql`, kiểm tra danh sách tài khoản trước khi chạy. Tệp này ghi nhận một lần các UID giáo viên FE và admin đang hoạt động, đã xác nhận email. Những tài khoản này vào thẳng khi đăng nhập bằng mật khẩu với phiên Supabase mới còn hiệu lực. Mọi phân quyền dữ liệu vẫn áp dụng. Nếu đang chờ mã máy từ phiên cũ, hãy đăng xuất rồi đăng nhập lại. Khóa truy cập trong Tài khoản để thu hồi phiên.

Tài khoản tạo sau thời điểm này cần duyệt máy lần đầu. Trạng thái từng tài khoản hiển thị trong Tài khoản.

- Giáo viên nhập email FE hoặc phần trước @fe.edu.vn, quản trị viên dùng tên `admin`. Nên cấp mật khẩu riêng cho từng người. Dùng chung mật khẩu có nguy cơ bị mạo danh.
- Với tài khoản quản trị ngoài danh sách đăng nhập trực tiếp, chủ dự án xác minh độc lập danh tính, UID và mã máy hiển thị. Đối chiếu mã với 12 ký tự đầu của id sau khi bỏ dấu gạch ngang trong `care_devices`. Chỉ bật `approved` nếu khớp duy nhất một dòng của đúng UID. Mã máy dùng để đối chiếu, không phải mật khẩu.
- Với giáo viên ngoài danh sách đăng nhập trực tiếp, admin đối chiếu mã trực tiếp qua kênh riêng đã biết rồi vào Tài khoản → Chờ duyệt. Trang đang mở tự kiểm tra sau khoảng 15 giây. Khi đổi trình duyệt hoặc xóa dữ liệu trang, cần xác nhận lại.
- Ghi nhớ trên máy cá nhân lưu phiên Supabase sau khi vào được hồ sơ. Phiên chờ duyệt hoặc bỏ chọn Ghi nhớ chỉ dùng phiên trong bộ nhớ. Đăng xuất để xóa phiên đã lưu. Khi phiên hết hiệu lực cần đăng nhập lại. Website không lưu mật khẩu hoặc hồ sơ vào localStorage.
- Admin có thể thêm, sửa, khóa, mở khóa và xóa tài khoản giáo viên. Sau khi mở khóa, chỉ tài khoản ngoài danh sách trực tiếp cần duyệt lại thiết bị. Xóa tài khoản thu hồi phiên, xóa phân công và danh tính đăng nhập, giữ bản ghi vô hiệu hóa để bảo toàn lịch sử. Kiểm tra lại `care_ops.manage_accounts` khi thay đổi cấu trúc Supabase Auth.

## Hồ sơ học sinh

Chọn học sinh từ danh sách. Dùng mũi tên để chuyển hồ sơ trong nhóm đang xem. Bốn nút thêm nhanh mở mẫu tương ứng, còn các nút kèm số đếm bên dưới lọc lịch sử. Có thể tìm không dấu theo nội dung, tên người ghi, ngày hoặc môn. Các bản nhập cũ đồng thời xuất hiện trong bộ lọc Bảng nguồn nên không cộng số đếm các nhóm.

- GVCN dùng cho nhận xét chung và theo dõi học tập, rèn luyện.
- GVBM yêu cầu chọn môn học. Chọn Môn khác để tự nhập tên môn.
- CTHS dùng cho sự việc, biện pháp và kế hoạch theo dõi.
- Trao đổi với PH lưu từng lần làm việc, ngày, hình thức, người tham gia, phương án nhà trường, phản hồi, việc đã thống nhất, người phụ trách và ngày hẹn. Chọn tệp khi tạo ghi nhận mới.

Nhóm ghi nhận độc lập với vai trò đăng nhập. Tác giả và phân công được kiểm tra tại cơ sở dữ liệu. Khi cần so sánh tiến bộ, trong GVCN, GVBM hoặc CTHS chọn Loại nội dung → Đánh giá. Các nút +7, +14 và +30 ngày tính từ hôm nay.

## Lưu dữ liệu

- Học sinh → chọn lớp và học sinh → Ghi nhận. Dòng nhật ký lưu theo ngày sự việc, thời điểm nhập và người thực hiện. Người có quyền chỉnh sửa có thể cập nhật nội dung hoặc chuyển ghi nhận vào Thùng rác.
- Trao đổi PH lưu hình thức, người tham gia, nội dung, bước tiếp theo và một tệp PDF/JPG/PNG tới 5 MB. Tệp nằm trong care-private. Sao lưu cả tệp và DB theo quy trình của trường.
- Đánh giá ghi nhận định của người phụ trách. So sánh đánh giá cuối của hai kỳ liền nhau tính theo giờ Việt Nam, kỳ hiện tại gồm hôm nay. Không suy đoán từ nhận xét. Đánh giá mới không đặt hẹn sẽ kết thúc lịch cũ. Mức ưu tiên và tên GVCN trên danh sách dựa vào ghi nhận gần nhất tương ứng.
- Bản nhập ban đầu là ảnh chụp dữ liệu theo thời điểm, không đồng bộ Sheets. Không gán ngày giả cho nhận xét gốc.

## Sửa và khôi phục

Mở một học sinh rồi chọn Sửa hồ sơ hoặc Xóa học sinh. Từng ghi nhận cũng có nút sửa và xóa. Sau khi nhấn Lưu thay đổi, website đọc lại dữ liệu từ máy chủ. Khi một người khác đã lưu trước, tải lại để xem phiên bản mới nhất trước khi sửa. Tác giả của ghi nhận gốc được giữ nguyên. Có thể bổ sung ngày theo tài liệu thực tế. Trường ngày của bản nhập cũ mặc định để trống nếu thiếu thông tin.

Thùng rác cho phép khôi phục học sinh cùng lịch sử hoặc khôi phục từng ghi nhận đã xóa riêng. Website không xóa vĩnh viễn hồ sơ. Các thay đổi chỉ lưu trong Supabase và không ghi ngược về Google Sheets.
