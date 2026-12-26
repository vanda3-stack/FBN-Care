# FBN Care

React + Vite, Supabase Auth, PostgreSQL và Storage. Node 22.12+.
Cloudflare Pages dùng npm run build và dist trên main.
Cấu hình VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY. Chỉ sử dụng khóa công khai.
Bản mẫu nằm trong bộ nhớ. Dữ liệu nghiệp vụ phải ở Supabase, tránh lưu hồ sơ, tài liệu và bản xuất SQL trong kho Git.

## Cài đặt lần đầu

1. Tạo dự án Supabase riêng. Chạy sql/setup.sql một lần bằng SQL Editor. Nếu đã chạy gói khởi tạo riêng kèm dữ liệu thì bỏ qua bước này.
2. Tắt đăng ký công khai trong Authentication. Tạo tài khoản giáo viên trong Authentication → Users. Xác minh danh tính rồi sao chép UID.
3. Trong Table Editor → care_staff thêm từng phân công. id tự sinh. user_id là UID, staff_name là tên hiển thị. Không dùng khóa quản trị ở trình duyệt.

| duty | scope | Phạm vi |
|---|---|---|
| GVCN | 9A3 | Một lớp |
| GVBM | 9A3 | Một lớp, ghi học tập và rèn luyện theo môn. Không đọc nhật ký PH, biện pháp và các ghi chú riêng |
| Khối trưởng | 9 | Tất cả lớp thuộc khối 9 |
| CTHĐ | 9A3 | Một lớp, thêm dòng cho từng lớp được giao |
| Admin | * | Tất cả hồ sơ, chỉ dành cho người có thẩm quyền |

Người kiêm nhiệm có nhiều dòng cùng UID. Quyền đọc là hợp các phân công. Khi thêm nhật ký, chọn đúng vai trò. Để thu hồi quyền, xóa phân công trong care_staff. Tài khoản chưa được gán quyền không xem được hồ sơ. Kiểm tra với từng tài khoản trước khi mở cho giáo viên. Dữ liệu trong các trường học tập và rèn luyện được chia sẻ trong phạm vi lớp, cần rà soát các trường này trước khi cấp quyền GVBM.

## Sử dụng

- Học sinh → chọn lớp và học sinh → Ghi nhận. Dòng nhật ký lưu theo ngày sự việc, thời điểm nhập và người thực hiện. Thêm dòng mới để đính chính.
- Trao đổi PH lưu hình thức, người tham gia, nội dung, bước tiếp theo và một tệp PDF/JPG/PNG tới 5 MB. Tệp nằm trong care-private. Sao lưu cả tệp và DB theo quy trình của trường.
- Đánh giá ghi nhận định của người phụ trách. So sánh đánh giá cuối của hai kỳ liền nhau tính theo giờ Việt Nam, kỳ hiện tại gồm hôm nay. Không suy đoán từ nhận xét. Đánh giá mới không đặt hẹn sẽ kết thúc lịch cũ. Mức ưu tiên và tên GVCN trên danh sách dựa vào ghi nhận gần nhất tương ứng.
- Bản nhập ban đầu là ảnh chụp dữ liệu theo thời điểm, không đồng bộ Sheets. Không gán ngày giả cho nhận xét gốc. Khi tải lại trang phải đăng nhập lại.

## Xác nhận phân công

Các dòng care_staff mới mặc định active=false. Giáo viên đăng nhập, đặt mật khẩu riêng rồi xác nhận danh tính và lớp với quản trị viên qua kênh độc lập. Chỉ sau khi xác minh, quản trị viên bật active cho từng dòng đúng lớp trong Table Editor. Đăng nhập lại bằng mật khẩu riêng để có phiên mới. Không dùng mật khẩu chung lâu dài. Với dự án mới hãy tạo mật khẩu riêng ngay từ đầu. Dự án đã triển khai có kiểm tra bổ sung để chặn kích hoạt khi còn dùng mật khẩu khởi tạo.
