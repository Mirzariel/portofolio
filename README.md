# Situs portofolio

Buka `index.html` di browser. Tidak ada langkah build: ubah berkasnya, lalu muat ulang halaman.

| Yang ingin diubah | Berkas |
| --- | --- |
| Judul dan keterangan foto atau video | `content/media.js` |
| Isi halaman kegiatan (PMSE, AURORA, dan lainnya) | `content/activities.js` |
| Susunan beranda, dinding foto, "More than one word" | `content/home.js` |
| Gunung, jalurnya, dan jam tiap foto | `content/mountains.js` |
| Angka dan teks di demo kecil | `content/demos.js` |
| Judul bagian dan teks tetap | `index.html` |
| Warna, huruf, dan tata letak | `css/`, satu berkas per bagian, `base.css` untuk yang dipakai bersama |
| Perilaku | `js/`, satu berkas per bagian, `helpers.js` untuk yang dipakai bersama |

## Menambah foto

1. Simpan foto di `img/`, atau video di `img/klip/` beserta gambar pembukanya (nama sama, `.jpg`).
2. Tambahkan satu baris di `content/media.js`, lalu pakai kuncinya di tempat foto itu tampil.
3. Jalankan `python tools/prepare_media.py`. Skrip ini memeriksa berkas yang hilang dan membuat versi kecil di `img/small/`.
