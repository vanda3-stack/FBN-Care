# FBN Care

React + Vite, Supabase Auth, PostgreSQL và Storage. Node 22.12+.
Cloudflare Pages dùng npm run build và dist trên main.
Cấu hình VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY. Chỉ sử dụng khóa công khai.
Dữ liệu nghiệp vụ phải ở Supabase, tránh lưu hồ sơ, tài liệu và bản xuất SQL trong kho Git.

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

- Học sinh → chọn lớp và học sinh → Ghi nhận. Dòng nhật ký lưu theo ngày sự việc, thời điểm nhập và người thực hiện. Người có quyền chỉnh sửa có thể cập nhật nội dung hoặc chuyển ghi nhận vào Thùng rác.
- Trao đổi PH lưu hình thức, người tham gia, nội dung, bước tiếp theo và một tệp PDF/JPG/PNG tới 5 MB. Tệp nằm trong care-private. Sao lưu cả tệp và DB theo quy trình của trường.
- Đánh giá ghi nhận định của người phụ trách. So sánh đánh giá cuối của hai kỳ liền nhau tính theo giờ Việt Nam, kỳ hiện tại gồm hôm nay. Không suy đoán từ nhận xét. Đánh giá mới không đặt hẹn sẽ kết thúc lịch cũ. Mức ưu tiên và tên GVCN trên danh sách dựa vào ghi nhận gần nhất tương ứng.
- Bản nhập ban đầu là ảnh chụp dữ liệu theo thời điểm, không đồng bộ Sheets. Không gán ngày giả cho nhận xét gốc.

## Đăng nhập và duyệt trình duyệt

Chạy sql/device.sql sau sql/setup.sql cho dự án mới. Bật active đúng từng lớp trong care_staff. Tài khoản có phân công trên trình duyệt đã duyệt vào thẳng Học sinh. Đăng ký chỉ trên trình duyệt cá nhân. Giao diện hiển thị 12 ký tự đầu của id trong care_devices, bỏ dấu gạch ngang. Không sử dụng mã này làm mật khẩu.

Xác minh trực tiếp với giáo viên qua kênh nội bộ đã biết. Đối chiếu user_id với UID trong Authentication và mã hiển thị với id của đúng một dòng care_devices. Chỉ bật approved cho dòng đó. Trang đang mở tự kiểm tra mỗi 15 giây khi hiển thị. Giáo viên cũng có thể bấm Kiểm tra quyền. Không duyệt theo tên hoặc chỉ theo yêu cầu trên website. Khi đổi máy, xóa bộ nhớ trình duyệt hoặc dùng cửa sổ riêng tư, cần duyệt lại. Tắt approved để thu hồi quyền của máy. Tắt active để thu hồi từng lớp.

Trên máy cá nhân đã duyệt, tùy chọn Ghi nhớ lưu phiên Supabase để mở thẳng danh sách lần sau. Tài khoản quản trị, máy chưa duyệt hoặc bỏ chọn Ghi nhớ chỉ dùng phiên trong bộ nhớ. Đăng xuất để xóa phiên đã lưu. Khi phiên hết hiệu lực cần đăng nhập lại. Không lưu mật khẩu hoặc hồ sơ học sinh vào localStorage.

Quyền truy cập được kiểm tra ở cơ sở dữ liệu theo lớp, tài khoản và phiên đã gắn với trình duyệt được duyệt. Đăng nhập lại trên cùng trình duyệt thay thế phiên cũ. Mật khẩu dùng chung vẫn có rủi ro mạo danh và thay đổi thông tin tài khoản. Nên dùng mật khẩu riêng.

## Danh sách và quản trị

Tiếp theo chạy sql/directory.sql rồi sql/accounts.sql khi cài mới. Giáo viên đăng nhập bằng email hoặc phần trước @fe.edu.vn. Tài khoản quản trị dùng tên admin và danh tính riêng do người quản lý Supabase thiết lập. Không tạo quản trị viên từ nút Thêm tài khoản.

Mọi tài khoản nhân viên có phân công hoạt động trên trình duyệt đã duyệt xem được tên và lớp toàn trường. Nội dung hồ sơ, tệp và quyền ghi vẫn theo phân công. Quản trị viên xác minh mã 12 ký tự cùng giáo viên qua kênh riêng, rồi mở Tài khoản → Chờ duyệt để duyệt đúng trình duyệt. Trình duyệt quản trị cần được chủ dự án xác minh độc lập. Không tự duyệt dựa trên mật khẩu chung.

Xóa tài khoản thu hồi phiên, xóa phân công và danh tính đăng nhập, giữ bản ghi người dùng đã vô hiệu hóa để bảo toàn lịch sử. Khóa truy cập khi muốn tạm dừng. Sau khi mở khóa cần duyệt lại thiết bị. Các thao tác trong care_ops.manage_accounts dùng cấu trúc Supabase Auth hiện tại, cần kiểm tra lại nếu thay đổi lược đồ Auth.

## Đọc hồ sơ toàn trường

Chạy sql/school_read.sql sau sql/directory.sql. Tất cả tài khoản nhân viên đang hoạt động trên trình duyệt đã duyệt được xem thông tin học sinh, toàn bộ nội dung đã nhập từ bảng nguồn (kể cả trao đổi PH trong bảng), ghi nhận học tập, rèn luyện và đánh giá không kèm tệp. Ghi nhật ký, biện pháp, trao đổi PH mới và tài liệu riêng vẫn theo phân công.

## Trang tổng quan

Chạy sql/overview.sql sau khi cài các bảng. Khách mở trang chủ xem được số học sinh, số lớp và phân bố theo cấp học cùng công cụ tính ngày rà soát. Bảng care_overview chỉ chứa một dòng số liệu tổng hợp, tự cập nhật khi danh sách thay đổi. Ẩn phân bố khi một trong hai nhóm có dưới 5 học sinh. Không cấp quyền khách trên hồ sơ, danh sách tên, nhật ký hay tệp.

Nút Mở danh sách học sinh mở phần xác thực khi cần truy cập dữ liệu cá nhân. Máy có phiên giáo viên còn hiệu lực mở thẳng danh sách sau khi kiểm tra quyền. Đăng xuất quay về tổng quan.

## Sửa và khôi phục hồ sơ

Chạy sql/record_edits.sql sau sql/overview.sql khi cài mới. Trang chủ dùng dữ liệu Supabase. Hai tệp Google Sheets chỉ dùng để nhập ban đầu. Website không đọc lại, ghi ngược hoặc xóa dòng trên Sheets. Mọi thay đổi bản mẫu trước đây vẫn tách riêng trong trình duyệt và không được nhập vào cơ sở dữ liệu.

Mở một học sinh rồi chọn Sửa hồ sơ hoặc Xóa học sinh. Từng ghi nhận cũng có nút sửa và xóa. Sau khi nhấn Lưu thay đổi, website đọc lại dữ liệu từ máy chủ. Khi một người khác đã lưu trước, tải lại để xem phiên bản mới nhất trước khi sửa. Ngày và tác giả của ghi nhận gốc được giữ nguyên.

Quyền trên máy đã xác nhận theo phạm vi lớp hoặc khối. Admin quản lý toàn trường. GVBM có thể thêm ghi nhận theo phân công. Thùng rác cho phép khôi phục học sinh cùng lịch sử, hoặc khôi phục từng ghi nhận đã xóa riêng. Không cấp quyền xóa vĩnh viễn cho người dùng web.
