import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'

const labels=['Tất cả','Ưu tiên cao','Đang hỗ trợ','Có tiến bộ']
const rows=[
 ['01','9A3','Học tập',1,'GVCN cùng học sinh lập lịch ôn tập theo tuần.'],
 ['02','8A2','Chuyên cần',2,'GVCN trao đổi với gia đình về giờ đến lớp.'],
 ['03','10A1','Tham gia hoạt động',3,'Học sinh đã chủ động nhận nhiệm vụ trong nhóm.'],
 ['04','9A3','Học tập',2,'GVBM kiểm tra tiến độ bài tập vào thứ Sáu.'],
 ['05','11A2','Kỹ năng tự học',3,'Học sinh đã duy trì kế hoạch tự học trong hai tuần.']
]
const url=import.meta.env.VITE_SUPABASE_URL
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url||'') && key?.startsWith('sb_publishable_')
function App(){
 const [status,setStatus]=useState(0),[q,search]=useState(''),[detail,show]=useState(null)
 const matched=rows.filter(r=>('HS-'+r[0]+' '+r[1]).toLowerCase().includes(q.trim().toLowerCase()))
 const visible=matched.filter(r=>!status||r[3]===status)
 return <><header><nav><strong>FBN <i>Care</i></strong> Bản thử nghiệm · Dữ liệu giả lập</nav></header>
 <main><h1>Học sinh cần lưu tâm</h1><p>Chọn nhóm theo dõi hoặc tìm theo lớp. Nhấn vào mã học sinh để xem ghi chú.</p>
 <section>{labels.map((name,i)=><button key={name} aria-pressed={status===i} onClick={()=>setStatus(i)}>{name}<b>{matched.filter(r=>!i||r[3]===i).length}</b></button>)}</section>
 <section><input aria-label="Tìm theo lớp hoặc mã" placeholder="Tìm theo lớp hoặc mã, ví dụ 9A3" value={q} onChange={e=>search(e.target.value)}/>{visible.length} học sinh</section>
 {visible.map(r=><article key={r[0]}><button onClick={()=>show(r)}>HS-{r[0]} · {r[1]}</button>{r[2]}<em style={{background:['','#ffe6d6','#e7efff','#d8f6ec'][r[3]]}}>{labels[r[3]]}</em></article>)}
 {!visible.length&&<button onClick={()=>{search('');setStatus(0)}}>Không có kết quả · Xóa bộ lọc</button>}
 <small>{configured?'Đã nhận URL và khóa công khai Supabase. Chưa kiểm tra kết nối.':'Kiểm tra lại hai biến cấu hình Supabase trên Cloudflare.'} Bản này chưa đọc hoặc ghi hồ sơ thật.</small>
 {detail&&<dialog ref={d=>{if(d&&!d.open)d.showModal()}} onClose={()=>show(null)}><strong>HS-{detail[0]} · {detail[1]}</strong><h3>{detail[2]}</h3><p>{detail[4]}</p><form method="dialog"><button>Đóng</button></form></dialog>}
 </main></>
}
createRoot(document.getElementById('root')).render(<App/>)
