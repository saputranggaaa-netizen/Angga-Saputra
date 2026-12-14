# Bukti uji kandidat

| Modul | Metode | Diharapkan | Aktual |
|---|---|---|---|
| Master | Sheets baca saja dan parser JS sintetis | Header V23, nol depan utuh, tanpa eskalasi jabatan | 7 NIK unik, ID sintetis setelah baris 32 terbaca, duplikat ditolak |
| Feedback | fixture batch Sheets | Lewati Deleted | 16/17 sintetis, runtime NOT TESTED |
| BNPL | simulasi handler | Role terdaftar diterima, submit bersamaan ditolak | 201 tiga role dan 201/409, rekonsiliasi Sheets NOT TESTED |
| Access Log | JS dengan mock D1 | Admin saja, batas WIB | 403 Staff/PIC, 200 Admin, 400 filter invalid, 503 flag off |
| Scorecard | JS hasil transformasi | Semua assertion formula | 24/24, sumber Try On belum terkonfirmasi |
| Blackbook | Handler JS dengan adapter SQL ke D1 Preview, identitas simulasi | 403 Staff/PIC, 201 Admin, verifikasi dan pembatalan | Sesuai, Major 0→10→10→0, audit 5 entri, record sintetis Cancelled |
| Spec | PDFKit | 31 halaman | 14 persegi dan 17 persegi panjang, cetak NOT TESTED |
| Issue | Handler JS dan adapter D1 Preview | Tolak kode asing, kelompokkan dua kejadian | 400, 202, 202, occurrenceCount 2 |

Belum UAT PASS. Adapter REST D1 tidak menguji autentikasi Pages atau jaminan transaksi native batch. Wajib uji role, perangkat, tema, kegagalan sumber, regresi menu existing dan rollback sebelum rilis.

Filter gabungan tanggal WIB, akun, perangkat dan aktivitas juga diuji terhadap satu baris D1 Preview menggunakan adapter SQL. Admin 200, satu baris sesuai seluruh kriteria. Staff dan PIC 403.
