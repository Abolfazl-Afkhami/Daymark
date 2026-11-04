<div align="center">

# Daymark ⏱️
### High-Performance Local-First Desktop OS for Deep Work, Habit Tracking & Knowledge Retention

[![Release v3.16.3](https://img.shields.io/badge/Download_Release-v3.16.3-2563EB.svg?style=for-the-badge&logo=windows)](https://github.com/Abolfazl-Afkhami/Daymark/releases/tag/v3.16.3)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(64--bit)-0078D6.svg?style=for-the-badge&logo=windows)](https://github.com/Abolfazl-Afkhami/Daymark/releases/tag/v3.16.3)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](./LICENSE)
[![Local-First](https://img.shields.io/badge/Privacy-100%25%20Offline%20Local--First-10B981.svg?style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark)

<br/>

### ⬇️ دانلود مستقیم و اجرای آنی نرم‌افزار / Direct Download & Instant Run (v3.16.3)

نرم‌افزار کاملاً مستقل، کامپایل‌شده و بدون نیاز به نصب هیچ‌گونه پیش‌نیاز، فریم‌ورک یا نرم‌افزار جانبی است:

| نوع فایل (Package Type) | پیوند دانلود مستقیم (Direct Link) | توضیحات |
| :--- | :--- | :--- |
| **نسخه نصاب خودکار (Installer)** *(پیشنهادی)* | [**Daymark_3.16.3_x64-setup.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/Daymark_3.16.3_x64-setup.exe) | نصب خودکار، ایجاد میانبر دسکتاپ و مدیریت کامل برنامه (حجم: ۳.۴۶ مگابایت) |
| **نسخه پرتابل مستقل (Standalone Portable)** | [**daymark.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/daymark.exe) | اجرای آنی با دو بار کلیک بدون نیاز به نصب — مناسب فلش‌مموری و سیستم‌های دانشگاهی |

---

### [🇮🇷 فارسی](#-راهنمای-کاربری-و-فنی-فارسی) | [🇬🇧 English](#-english-user--engineering-guide) | [🇸🇦 العربية](#-دليل-المستخدم-والتوثيق-الهندسي-بالعربية) | [🇪🇸 Español](#-guía-de-usuario-y-especificaciones-en-español)

---

</div>

# 🇮🇷 راهنمای کاربری و فنی (فارسی)

## ۱. نصب و اجرای آنی (بدون هیچ‌گونه پیش‌نیاز)

نرم‌افزار **Daymark نسخه ۳.۱۶.۳** به‌صورت یک باینری فوق‌سریع و بومی ویندوز کامپایل شده است. **شما برای استفاده از این برنامه به هیچ ابزار توسعه، پایتون، نودجی‌اس یا تنظیمات سیستمی نیاز ندارید.**

* **روش اول (نصاب ویندوز - پیشنهادی):** فایل `Daymark_3.16.3_x64-setup.exe` را دانلود و باز کنید. ظرف ۳ ثانیه نصب شده و آیکون آن روی دسکتاپ قرار می‌گیرد.
* **روش دوم (پرتابل بدون نصب):** فایل `daymark.exe` را دانلود کرده و مستقیماً با دو بار کلیک اجرا کنید؛ تمام اطلاعات، دیتابیس و تنظیمات شما به‌صورت محلی روی سیستم در امنیت کامل ذخیره می‌شوند.

---

## ۲. چیستی Daymark و چرا به آن نیاز دارید؟

Daymark یک سیستم‌عامل جامع برای مدیریت زمان، انضباط شخصی، تثبیت مفاهیم تحصیلی و پیشبرد پروژه‌ها است که ویژه دانش‌پژوهان، کنکوری‌ها، دانشجویان علوم پایه و مهندسان طراحی شده است:

* 🛡️ **۱۰۰٪ آفلاین و امنیت مطلق (Local-First):** هیچ داده‌ای از سیستم شما به سرور خارجی یا کلود ارسال نمی‌شود؛ هیچ اتصال اینترنتی الزامی نیست و تمام داده‌ها در مسیر استاندارد سیستم (`%APPDATA%\com.daymark.app\daymark.db`) ذخیره می‌گردند.
* ⏱️ **اتاق تمرکز و مهار حواس‌پرتی:** تایمر پومودورو و کرونومتر کار عمیق همراه با پروتکل استراحت فعال ۴ مرحله‌ای و نویزهای صوتی متمرکزکننده (White Noise و Brown Noise).
* 🔄 **مهندسی عادت‌ها با محافظ استریک:** پشتیبانی از عادات مقداری (مثل مطالعه ۴۰ صفحه یا حل ۵۰ تست) و عادات بولین، با امکان زدن مرخصی موجه (`Skip`) بدون شکسته شدن ناعادلانه زنجیره روزهای متوالی.
* 🧠 **جعبه لایتنر هوشمند (SM-2 SRS):** فلش‌کارت فرمول‌ها و مفاهیم کلیدی با زمان‌بندی علمی مرور بر اساس الگوریتم دقیق SuperMemo-2.
* 📊 **تحلیل آزمون‌ها و تراز:** ثبت درصدهای آزمون‌های آزمایشی، محاسبه دقیق نمره منفی، و نرمال‌سازی تراز مؤسسات (قلم‌چی، ماز، گاج و...).
* 📅 **تقویم سه‌گانه و ۴ زبان:** هجری شمسی، میلادی و قمری به همراه پشتیبانی کامل از زبان‌های فارسی، انگلیسی، عربی و اسپانیایی.

---

## ۳. پشتیبان‌گیری و انتقال داده‌ها

از منوی **تنظیمات (Settings)**، می‌توانید در هر لحظه بدون قطعی:
* فایل کامل دیتابیس (`.db`) را بردارید و در سیستم دیگر بارگذاری (Restore) کنید.
* خروجی کامل اکسل چندبرگی (`.xlsx`) یا فایل استاندارد `JSON v2` از تمام زمان‌های مطالعه و عادات خود دریافت نمایید.

---

<details>
<summary>🛠️ راهنمای توسعه‌دهندگان (کامپایل از سورس‌کد)</summary>

اگر توسعه‌دهنده هستید و قصد شخصی‌سازی یا توسعه کدهای برنامه را دارید:
1. ابزارهای `Rust` و `Node.js 18+` را نصب کنید.
2. دستورات زیر را اجرا نمایید:
```bash
pnpm install
pnpm --dir v3.16.3 vitest run
pnpm --dir v3.16.3 tauri build
```
</details>

---

# 🇬🇧 English User & Engineering Guide

## 1. Instant Plug & Play (Zero Prerequisites Required)

**Daymark v3.16.3** is distributed as a fully standalone, pre-compiled native Windows desktop application. **End-users do NOT need to install Node.js, Python, Rust, database drivers, or runtime environments.**

* **Method 1 (Recommended Windows Setup):** Download [**Daymark_3.16.3_x64-setup.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/Daymark_3.16.3_x64-setup.exe) and launch it. It installs in seconds and provides a clean desktop launcher.
* **Method 2 (Standalone Portable):** Download [**daymark.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/daymark.exe) and double-click to run immediately from any folder, USB flash drive, or laboratory workstation.

---

## 2. Core Capabilities & Capabilities Matrix

Daymark bridges the gap between atomic habit trackers and heavy project management suites, tailoring every telemetry pipeline for high-performance self-directed operators:

* 🛡️ **100% Sovereign Local-First Architecture:** Absolute zero cloud telemetry. Database is stored on your machine at `%APPDATA%\com.daymark.app\daymark.db` with high-performance SQLite WAL concurrency.
* ⏱️ **Deep Work Telemetry & Active Break Protocol:** Pomodoro countdowns and precision stopwatches coupled with a 4-phase cognitive reset sequence to prevent dopamine loops. Includes native procedural White/Brown noise synthesis.
* 🔄 **Resilient Habit Engineering:** Quantitative (page count, question count) and binary habits, featuring a legitimate `Skip` protocol that protects your streaks during illness, travel, or scheduled rest days.
* 🧠 **Algorithmic Knowledge Vault (SM-2 SRS):** Scientific spaced repetition engine scheduling formulas and concepts based on recall difficulty factors.
* 📊 **Exam Telemetry & Institute Benchmarking:** Standard negative-score percentiles and normalized institution score calculations.
* 📅 **Triple-Calendar & Full Quad-Lingual UI:** Seamlessly switch between Persian (Jalali), Gregorian, and Hijri calendars, with complete translations in English, Persian, Arabic, and Spanish.

---

## 3. Data Portability & Disaster Recovery

From the **Settings** view:
* Export the complete SQLite database (`.db`) or restore backups safely with SHA-256 integrity validation.
* Generate multi-tab spreadsheets (`.xlsx`), standard `JSON v2`, or UTF-8 BOM CSV exports anytime.

---

<details>
<summary>🛠️ Developer Guide (Compiling from Source)</summary>

For software engineers wishing to contribute or customize the source code:
```bash
# Clone and install workspace dependencies
pnpm install

# Run unit test suite (21 tests)
pnpm --dir v3.16.3 vitest run

# Build release binaries
pnpm --dir v3.16.3 tauri build
```
</details>

---

# 🇸🇦 دليل المستخدم والتوثيق الهندسي (بالعربية)

## ١. التثبيت الفوري والتشغيل المباشر (بدون أي متطلبات سابقة)

تطبيق **Daymark الإصدار 3.16.3** هو برنامج مكتبي أصيل ومترجم وجاهز للتشغيل مباشرة على نظام ويندوز. **لا يحتاج المستخدم العادي إلى تثبيت أي برمجيات مساعدة، أو بيئات تطوير، أو خوادم خارجية.**

* **الطريقة الأولى (ملف التثبيت التلقائي - مستحسن):** قم بتحميل [**Daymark_3.16.3_x64-setup.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/Daymark_3.16.3_x64-setup.exe) وتشغيله؛ سيتم التثبيت خلال ثوانٍ وإضافة اختصار مباشر على سطح المكتب.
* **الطريقة الثانية (نسخة محمولة Portable):** قم بتنزيل [**daymark.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/daymark.exe) والنقر عليه مرتين للعمل فوراً من أي مجلد أو وحدة تخزين USB دون الحاجة لأي تثبيت.

---

## ٢. أبرز ميزات نظام Daymark

* 🛡️ **خصوصية مطلقة وعمل محلي 100% (Local-First):** لا يتم نقل أي بيانات خارج جهازك نهائياً؛ قاعدة البيانات محفوظة محلياً في مجلدك الآمن مع اعتماد نظام SQLite WAL فائق السرعة.
* ⏱️ **غرفة التركيز العميق (Deep Focus):** مؤقت بومودورو وساعة إيقاف مع بروتوكول استراحة نشطة لمنع التشتت ومولد لأصوات التركيز (الضوضاء البيضاء والبنية).
* 🔄 **إدارة العادات وسلاسل الالتزام المرنة:** دعم الأهداف الكمية (عدد الصفحات، المسائل، الدقائق) مع خاصية التخطي المبرر (`Skip`) لحماية سلاسل الإنجاز أثناء فترات الراحة.
* 🧠 **بنك المعرفة والتكرار المتباعد (SM-2 SRS):** بطاقات استذكار علمية للمفاهيم والصيغ الرياضية تعتمد خوارزمية SuperMemo-2 لتحديد مواعيد المراجعة بدقة.
* 📊 **سجل الاختبارات والتحليلات:** رصد درجات الاختبارات، وتطبيق معادلات خصم الإجابات الخاطئة، وحساب المعدلات الموزونة.
* 📅 **تقويم ثلاثي ولغات متعددة:** دعم كامل للتقويم الهجري الشمسي والميلادي والهجري القمري، مع واجهات كاملة باللغة العربية، والفارسية، والإنجليزية، والإسبانية.

---

## ٣. إدارة البيانات والنسخ الاحتياطي

من قسم **الإعدادات (Settings)**:
* تصدير واسترجاع قاعدة البيانات الكاملة (`.db`) مع التحقق من سلامة البيانات عبر خوارزمية SHA-256.
* استخراج ملفات إكسل متعددة الصفحات (`.xlsx`) وملفات `JSON v2` بضغطة زر واحدة.

---

<details>
<summary>🛠️ دليل المطورين (البناء من الكود المصدري)</summary>

للمطورين الراغبين في بناء المشروع بأنفسهم:
```bash
pnpm install
pnpm --dir v3.16.3 vitest run
pnpm --dir v3.16.3 tauri build
```
</details>

---

# 🇪🇸 Guía de Usuario y Especificaciones (en Español)

## 1. Instalación Inmediata Sin Requisitos Previos (Plug & Play)

**Daymark v3.16.3** es una aplicación de escritorio nativa para Windows, totalmente compilada y autónoma. **Los usuarios NO necesitan instalar Node.js, Python, Rust, bases de datos ni ningún software adicional.**

* **Método 1 (Instalador recomendado):** Descargue [**Daymark_3.16.3_x64-setup.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/Daymark_3.16.3_x64-setup.exe) y ejecútelo. Se instalará en cuestión de segundos creando un acceso directo en el escritorio.
* **Método 2 (Versión portátil ejecutable):** Descargue [**daymark.exe**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/daymark.exe) y haga doble clic para usar el programa al instante sin necesidad de instalación (ideal para memorias USB).

---

## 2. Capacidades y Módulos Principales

* 🛡️ **Privacidad Absoluta y Filosofía Local-First:** Funciona 100% fuera de línea sin servidores externos. La base de datos SQLite con modo WAL reside en `%APPDATA%\com.daymark.app\daymark.db`.
* ⏱️ **Telemetría de Trabajo Profundo (Deep Focus):** Temporizador Pomodoro y cronómetro con protocolo guiado de descanso activo y generador de ruido blanco y marrón.
* 🔄 **Ingeniería de Hábitos Resiliente:** Hábitos cuantitativos y binarios con sistema de exención justificada (`Skip`) para preservar rachas en días de descanso o enfermedad.
* 🧠 **Bóveda de Conocimiento y Repetición Espaciada (SM-2 SRS):** Tarjetas de memoria científicas con intervalos automáticos calculados mediante el algoritmo SuperMemo-2.
* 📊 **Telemetría de Exámenes y Métricas:** Registro de simulacros, cálculo automático de penalización por respuestas incorrectas y percentiles ponderados.
* 📅 **Triple Calendario y 4 Idiomas:** Soporte dinámico para calendarios Gregoriano, Persa e Hijri; completamente traducido al español, inglés, persa y árabe.

---

## 3. Respaldo y Portabilidad de Datos

Desde el menú de **Ajustes (Settings)**:
* Exportación y restauración de la base de datos completa (`.db`) protegida con sumas de verificación SHA-256.
* Generación instantánea de hojas de cálculo de Excel (`.xlsx`), archivos `JSON v2` y tablas CSV.

---

<details>
<summary>🛠️ Guía para Desarrolladores (Compilación desde el código fuente)</summary>

Si desea modificar o compilar el código fuente por su cuenta:
```bash
pnpm install
pnpm --dir v3.16.3 vitest run
pnpm --dir v3.16.3 tauri build
```
</details>

---

## 👨‍💻 توسعه‌دهنده و سازنده (Author & Developer)

طراحی و پیاده‌سازی توسط **ابوالفضل افخمی (Abolfazl Afkhami)**:
* 🌐 **GitHub:** [https://github.com/Abolfazl-Afkhami](https://github.com/Abolfazl-Afkhami)
* ✈️ **Telegram:** [https://t.me/Afkhami_AI](https://t.me/Afkhami_AI)
* 💼 **LinkedIn:** [https://linkedin.com/in/abolfazl-afkhami](https://linkedin.com/in/abolfazl-afkhami)

## 📜 پروانه نرم‌افزار (License)
این نرم‌افزار به صورت متن‌باز تحت پروانه **[MIT License](./LICENSE)** منتشر شده است.
