---
title: 'Mengganti Runtime PHP Buatan Sendiri dengan serversideup/php'
description: 'Bagaimana sebuah Dockerfile Laravel berubah dari image nginx + php-fpm yang dirakit manual menjadi satu base image terawat, dan jebakan nginx yang menyertainya.'
routeSlug: replacing-hand-rolled-php-runtime
publishDate: 2025-12-10
tags: ['docker', 'laravel', 'devops']
lang: id
---

Tahap production pada Dockerfile kami telah tumbuh menjadi proyek kecil
tersendiri. Semuanya dimulai dari `php:8.4-fpm-alpine`, lalu memasang nginx
dengan `apk`, menambahkan supervisor untuk menjaga kedua proses tetap hidup,
mengompilasi ekstensi dengan `docker-php-ext-install`, dan mengirimkan beberapa
berkas konfigurasi untuk menyatukan semuanya. Itu berhasil, tetapi setiap kali
base image diperbarui, kami harus memeriksa ulang apakah bagian-bagian manual
itu masih selaras.

Perubahan yang akhirnya membuahkan hasil adalah menghapus sebagian besarnya.

## Masalah merakit runtime sendiri

Ketika Anda membangun runtime dari image PHP polos, Anda memiliki setiap bagian
yang bergerak. Konfigurasi nginx menjadi tanggung jawab Anda, konfigurasi
supervisor juga milik Anda, dan daftar ekstensi dikompilasi pada setiap build.
Tidak ada yang salah dengan itu — tetapi itulah cakupan permukaan, dan di
sanalah kerusakan build bersembunyi.

Tahap production melakukan persis hal itu:

```dockerfile
FROM php:8.4-fpm-alpine3.21

RUN apk add --no-cache nginx supervisor \
  && docker-php-ext-install pdo pdo_mysql opcache mbstring
```

Dua supervisor proses, `nginx/default.conf` yang ditulis tangan, sebuah
`supervisord.conf`, dan skrip healthcheck — semuanya ada untuk mendekati apa
yang sudah diberikan image web PHP yang terawat.

## Beralih ke image web server

Penggantinya adalah `serversideup/php:8.4-fpm-nginx-alpine`. Image itu membundel
nginx dan php-fpm di bawah s6-overlay, dan sudah menyertakan opcache serta
mbstring. Tahapnya menyusut hampir menjadi tidak ada:

```dockerfile
FROM serversideup/php:8.4-fpm-nginx-alpine
```

Dengan itu, baris `apk add nginx supervisor`, kompilasi ekstensi, konfigurasi
supervisor, dan skrip healthcheck mandiri semuanya hilang. Dalam angka, pull
request-nya kira-kira 121 baris ditambahkan untuk 216 dihapus — sebuah
penghapusan bersih.

## Memusatkan konfigurasi PHP

Pengaturan yang dulu tersebar di variabel lingkungan `PHP_*` kini berada dalam
satu berkas, `docker/php.ini`, yang dimuat sebagai
`/usr/local/etc/php/conf.d/zzz-app.ini` sehingga menimpa default image:

```ini
max_execution_time = 60
display_errors = Off
memory_limit = 256M
upload_max_filesize = 100M
post_max_size = 100M
opcache.enable = 1
opcache.max_accelerated_files = 4000
opcache.revalidate_freq = 0
```

Awalan `zzz-` disengaja: berkas konfigurasi dimuat sesuai urutan alfabet, dan
nama yang diurutkan terakhir akan menang. Itu cara termurah agar satu berkas
menjadi otoritatif tanpa menyunting image.

## Memindahkan entrypoint ke init hook

Entrypoint khusus menjadi `docker/entrypoint.d/60-bagipakai-init.sh`, yang
berjalan di dalam urutan init image yang sudah ada. Skrip itu membersihkan
cache, membuat app key, dan menghangatkan cache config, route, view, serta
event. Satu perbaikan kecil ikut menyertai: `chown` kini hanya berjalan saat
kontainer adalah root, sehingga skrip tidak gagal di bawah pengguna non-root
yang sebenarnya menjalankannya.

## Yang kami jaga agar tetap sama

Migrasi seperti ini hanya aman jika perilaku yang Anda andalkan tidak berubah.
Invarian yang layak disebut:

- Kontainer tetap mendengarkan di **port 80**, sehingga pemetaan port platform
  deploy tidak berubah.
- Tetap berjalan sebagai **non-root** (`www-data`).
- Aplikasi tetap berada di `/var/www`, dipertahankan melalui `APP_BASE_DIR` dan
  `NGINX_WEBROOT`, sehingga tata letak volume platform tetap bekerja.
- Aset ter-hash tetap `Cache-Control: public, max-age=31536000, immutable`.
- Kunci RSA untuk enkripsi kata sandi tetap dibuat secara idempoten, dan
  direktori kunci dibuat di dalam image sebagai `www-data` sehingga named
  volume kosong mewarisi kepemilikan yang tepat.
- `HEALTHCHECK_PATH=/up` menjaga healthcheck bawaan menunjuk ke route yang
  benar.

Kami juga menghapus queue worker sepenuhnya. Tidak ada `app/Jobs` di aplikasi
ini dan `QUEUE_CONNECTION=sync`, jadi proses supervisor tidak mengawasi apa pun.

## Jebakannya: image diam-diam mengganti konfigurasi nginx kami

Inilah bagian yang layak mendapat paragrafnya sendiri. Beralih ke
`serversideup/php` menghapus `docker/nginx/default.conf` khusus kami bersama
sisa setup yang dirakit manual. Image menyediakan situs default yang berfungsi,
jadi semuanya tampak hijau — `/up` mengembalikan 200, `/` mengembalikan 200,
healthcheck melaporkan sehat.

Tetapi "berfungsi" tidak sama dengan "berperilaku seperti sebelumnya". Blok
server khusus membawa hal-hal yang tidak dimiliki situs default:

- `Cache-Control: immutable` pada aset ter-hash di `/build/`,
- `try_files $uri =404` sehingga berkas build yang hilang mengembalikan **404**
  nginx alih-alih jatuh ke halaman Laravel,
- `client_max_body_size 100M` untuk unggahan,
- pengkabelan `fastcgi_pass` dan `root`.

Jadi perubahan lanjutan memulihkan konfigurasi nginx dan, yang krusial, membuat
image benar-benar memakainya:

```dockerfile
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
```

Langkah `enable_nginx_site` pada image menggunakan ulang konfigurasi yang sudah
ada di jalur itu alih-alih membuatnya sendiri. Log init mengonfirmasinya:

```
NOTICE (init-webserver-config): /etc/nginx/conf.d/default.conf already exists,
so we'll use the provided configuration.
```

Setelah itu, aset ter-hash kembali immutable, berkas `/build/*` yang hilang
mengembalikan 404 nginx yang sebenarnya, dan unggahan tidak lagi dibatasi
default image.

## Pelajarannya

Mengadopsi base image terawat adalah kemenangan yang jelas — lebih sedikit yang
dibangun, lebih sedikit yang rusak. Tetapi ketika sebuah image "langsung
berfungsi", ia juga bisa diam-diam mengganti default-nya dengan milik Anda.
Perlakukan log init sebagai bagian dari tinjauan: baris yang memberi tahu bahwa
konfigurasi Anda digunakan ulang adalah baris yang sama yang memberi tahu ketika
ia tidak.

Hapus apa yang tidak Anda butuhkan, simpan daftar eksplisit perilaku yang Anda
andalkan, dan verifikasi setiap item terhadap kontainer yang berjalan — bukan
terhadap fakta bahwa health check berwarna hijau.
