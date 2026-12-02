# JAX — bốn tập ngắn (three.js + Remotion, không Blender)

Bộ phim ngắn chia **4 tập**, tổng **1442 frame = 48,07 s**, khung **720x1280 dọc**, **30 fps**.
Mỗi tập là một shot file riêng, render bằng ba.js chạy trong Chrome headless qua Remotion. Chỉ cần Node —
không Blender, không MCP, không API ngoài. Render được cả CPU (SwiftShader) lẫn GPU của bạn.

## Nội dung

Một thị trấn mà mỗi mùa đông, ngọn lửa đòi một cái tên. Bà đã trao tên mình. Bánh mì cháy vẫn là bánh mì ngon nhất.
Cuối cùng thằng bé tự viết tên mình lên giấy.

| Tập | File | Shot | Frame | Thời lượng | Bối cảnh | Look |
|---|---|---|---|---|---|---|
| 1 | `projects/bundle/ep1.json` | 3 | 230 | 7,67 s | `fireStreet` → `fireCourtyard` | `NIGHT_EMBER` |
| 2 | `projects/bundle/ep2.json` | 5 | 408 | 13,60 s | `fireCourtyard` (cổng mở) | `NIGHT_EMBER` |
| 3 | `projects/bundle/ep3.json` | 5 | 402 | 13,40 s | `kitchen` | `INTERIOR_NEUTRAL` |
| 4 | `projects/bundle/ep4.json` | 5 | 402 | 13,40 s | `nightField` | `NIGHT_EMBER` → `FIRE_WARM` |

## Từng cảnh

| Tập | id | Frame | Khung | Bối cảnh | Nhân vật | Góc máy |
|---|---|---|---|---|---|---|
| 1 | `e1_wide` | 96 | 0–96 | phố, đốt than | jax | toàn cảnh 24,7 → 5,1 stud, dolly vào mặt |
| 1 | `e1_tien` | 54 | 96–150 | sân, cổng | tien + jax | medium 8,5 → 8,0 |
| 1 | `e1_mcu` | 80 | 150–230 | sân, cổng | tien + jax | MCU 6,0 → 5,4 |
| 2 | `e2_wide` | 96 | 0–96 | sân, cổng mở | jax + tien | 11,6 → 5,0, kết ở mặt |
| 2 | `e2_tien` | 66 | 96–162 | sân | tien + jax | medium 9,0 → 8,4 |
| 2 | `e2_jax` | 84 | 162–246 | sân | jax + tien | MCU 6,2 → 5,7 |
| 2 | `e2_gate` | 96 | 246–342 | sân, cổng | jax + tien | medium 7,6 → 18,7 (mở ra) |
| 2 | `e2_after` | 66 | 342–408 | sân | jax + tien | MCU 7,0 → 6,4 |
| 3 | `e3_room` | 96 | 0–96 | bếp | jax + ba | 8,8 → 5,3, vào mặt thằng bé |
| 3 | `e3_plate` | 72 | 96–168 | bếp, bàn | ba + jax | close 5,0 → 4,4, đĩa bánh trong khung |
| 3 | `e3_face` | 84 | 168–252 | bếp | ba + jax | MCU 5,9 → 5,3 (mặt bà) |
| 3 | `e3_insert` | 60 | 252–312 | bếp, bàn | — | insert đĩa bánh cháy 5,0 → 4,6 |
| 3 | `e3_jax` | 90 | 312–402 | bếp | jax | MCU 6,2 → 5,5 |
| 4 | `e4_wide` | 96 | 0–96 | cánh đồng đêm | tien + jax | 19,1 → 6,5, vào mặt bà |
| 4 | `e4_tien` | 84 | 96–180 | cánh đồng | tien | 11,3 → 10,7 |
| 4 | `e4_burst` | 56 | 180–236 | cánh đồng, lửa | tien + jax | 9,8 → 9,3, lia theo cột lửa |
| 4 | `e4_jax` | 90 | 236–326 | cánh đồng, tro | jax | MCU 6,6 → 6,0 |
| 4 | `e4_after` | 76 | 326–402 | cánh đồng | jax | MCU 5,6 → 4,8 rồi lùi ra 10,1 |

## Đồ vật trong cảnh (đã thêm vào engine)

Bốn tập này không dựa vào may mắn: vật thể nào xuất hiện trong khung cũng là hình học thật trong set.

| Set | Vật | Tham số |
|---|---|---|
| `fireStreet` | đài phun nước đá (bồn + cột + chậu) | `fountain: { x, z, radius }` |
| `fireStreet` | xe kéo hai bánh, thùng hàng | `cart: { x, z, yaw }` |
| `fireStreet` | đèn lồng treo cột sắt dọc lề | `lanterns: { x, z, step, count }` |
| `fireStreet` | chậu than (có lửa) | `bowls: { x, z0, z1, step, ... }` |
| `fireCourtyard` | hai cánh cổng gỗ có bản lề sắt | `door: { open: 0..1 }` |
| `kitchen` | giá gỗ hai tầng, 12 hũ sành | `shelf: { x, y }` |
| `kitchen` | bếp gang, nồi, cửa lò than hồng | `stove: [x, z]` |
| `kitchen` | bàn gỗ 15x2,6, ghế nhựa | `table`, `chairs` |
| `nightField` | bàn viết: hai giá, mặt ván, cuộn giấy, bút, nghiên mực | `platform: [x, z]` |

Mỗi cảnh khai báo đúng những gì nó cần trong `setParams`, ví dụ:

```json
"setParams": { "door": { "open": 0.9 } }
```

## Luật máy quay đã áp

1. **Cảnh 1 của mỗi tập luôn mở toàn cảnh rồi thu vào mặt nhân vật** (yêu cầu của bạn): khoảng cách key đầu
   11,6–24,7 stud, key cuối 5,0–6,5 stud, FOV giữ nguyên, rig chạy liên tục, còn đang chạy ở frame cắt.
   Tỉ lệ đầu nhân vật trong khung ở key cuối: **28–31 %** chiều cao khung.
2. Khoảng cách key luôn nằm trong bảng vai: close-up 4,2–5,5 · medium 6,0–8,7 · player 9–16 · wide 17–40 stud.
   Validator chặn dưới 4,2 stud (ống kính sát mặt quá mức) và trên 40 stud.
3. Ống kính không bao giờ đi vào trong tường, cột, bàn, bếp hay xuyên qua người — `scripts/audit.ts` kiểm tra từng frame.
4. Ống kính chỉ nhìn theo trục nhân vật đứng: nhân vật quay mặt về phía máy (`yaw` ≈ yaw của máy) để decal mặt
   luôn nằm trong nửa trước đầu, không bị tóc che.

## Kiểm tra trước khi render

```bash
npx tsx scripts/validate.ts projects/bundle/ep1.json   # schema, set/look/biểu cảm/clip, cự ly ống kính
npx tsx scripts/audit.ts    projects/bundle/ep1.json   # replay camera từng frame: lens trong set, không xuyên vật thể, đầu nhân vật trong khung
```

`validate.ts` in ra bảng `id frames d0->d1 role direction` và dòng `VALID`. `audit.ts` in ra tỉ lệ đầu-nhân-vật
-trong-khung và khoảng cách gần nhất tới nhân vật/vật thể cho từng cảnh; mã thoát 1 nếu có lỗi.

Kết quả hiện tại (đã chạy): cả 4 tập `VALID`, 1442 frame, **100 %** frame giữ đầu nhân vật trong khung
(trừ 2 cảnh cố ý bám hiệu ứng: `e3_insert` bám đĩa bánh, `e4_burst` bám cột lửa).

## Render trên máy có GPU của bạn

```bash
npm install          # một lần
bash render.sh       # render cả 4 tập rồi nối thành out/jax_series.mp4
```

`render.sh` chạy tuần tự từng tập, kiểm tra, render ra chuỗi ảnh `out/frames/<ep>/element-<n>.jpeg`, mux `out/<ep>.mp4`,
rồi `concat` thành `out/jax_series.mp4`. Có thể truyền danh sách tập: `bash render.sh ep1 ep3`.

Biến môi trường:

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `GL` | `angle` | `angle` dùng GPU (D3D11/Metal/Vulkan qua ANGLE); `swangle` = software (máy không GPU) |
| `CONCURRENCY` | `2` | số tab Chrome; CPU 2 vCPU để `1`, GPU để `2`–`4` |
| `CRF` | `18` | chất lượng x264 |

Render tay một tập:

```bash
npx remotion render src/index.ts Final out/ep1.mp4 \
  --props=projects/bundle/ep1.json --gl=angle --concurrency=2
```

Muốn render ra chuỗi ảnh để chạy tiếp khi bị ngắt (Colab hay mất phiên):

```bash
npx remotion render src/index.ts Final out/frames/ep1 --sequence \
  --props=projects/bundle/ep1.json --gl=swangle --concurrency=1 --image-format=jpeg
ffmpeg -y -framerate 30 -i out/frames/ep1/element-%d.jpeg -c:v libx264 -crf 18 -pix_fmt yuv420p out/ep1.mp4
```

**Chi phí (CPU 2 vCPU, swangle):** cảnh wide/player 15–25 s/frame, cảnh close-up đầu (shadow map phủ cả phố)
~200–300 s/frame. Trên GPU của bạn, cùng file, nhanh hơn khoảng **10–20 lần**.

## Cấu trúc

| Đường dẫn | Việc |
|---|---|
| `projects/bundle/ep1..4.json` | shot file: 4 tập, mỗi file có `shots.fps/width/height/shots[]/cast` + `captions` |
| `scripts/validate.ts` | kiểm schema + sự tồn tại của set/look/biểu cảm/clip + cự ly ống kính |
| `scripts/audit.ts` | replay camera từng frame, kiểm ống kính với hình học set và khung hình nhân vật |
| `src/engine/**` | engine studio: avatar R6, biểu cảm, set (`fireStreet`, `fireCourtyard`, `kitchen`, `nightField`), camera eval, post, vfx |
| `src/schema/shots.ts` | hợp đồng dữ liệu (zod) mà mọi file tập phải khớp |
| `src/remotion/**` | `Final` composition, host WebGL, phụ đề |
| `params/`, `data/`, `public/fonts/` | tham số look, dữ liệu avatar (`avatars_classic/jax.json`…), font phụ đề |

## Phụ đề

Chữ thường, không dấu chấm, mỗi lần một từ, `Bin` viết hoa, SFX viết hoa. Nhịp 3 frame/từ. Từ cuối của đoạn luôn
nằm trước frame cắt để câu không bị chặt giữa chừng.

## Lỗi thường gặp

| Hiện tượng | Nguyên nhân | Sửa |
|---|---|---|
| Frame chỉ có trời và đất | camera ra ngoài set (ngoài hành lang phố, ngoài 4 bức tường bếp) | chạy `audit.ts`, giữ `|x| < 8` ở phố, `|x| < 14,4`/`|z| < 10,4` trong bếp |
| Mặt nhân vật tối đen | nhân vật quay lưng về phía đèn, hoặc `yaw` lệch > 60° so với máy | đặt `yaw` ≈ yaw máy, hoặc đổi look |
| Nhân vật lơ lửng / lún sàn | `pos` là `[x, z]` (2 số), không phải `[x, y, z]` | sửa về 2 số |
| `INVALID [... Expected object, received array]` | file thiếu vỏ `{ shots: {...}, captions, audio }` | bọc lại đúng dạng |
