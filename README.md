<div align="center">

# Daymark ⏱️
### High-Performance Local-First Personal Telemetry, Habit Engineering, Deep Work & Knowledge Vault OS

[![Version](https://img.shields.io/badge/Release-v3.16.3-blue.svg?style=for-the-badge&logo=tauri)](https://github.com/Abolfazl-Afkhami/Daymark/releases/tag/v3.16.3)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0078D6.svg?style=for-the-badge&logo=windows)](https://github.com/Abolfazl-Afkhami/Daymark/releases/tag/v3.16.3)
[![Core](https://img.shields.io/badge/Core-Rust%20(MSVC)-DEA584.svg?style=for-the-badge&logo=rust)](https://www.rust-lang.org/)
[![Database](https://img.shields.io/badge/Database-SQLite%20(WAL%20Bundled)-003B57.svg?style=for-the-badge&logo=sqlite)](https://sqlite.org/)
[![UI](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB.svg?style=for-the-badge&logo=react)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](./LICENSE)

---

### [🇮🇷 فارسی](#-فارسی---مستندات-جامع-مهندسی) | [🇬🇧 English](#-english---comprehensive-engineering-documentation) | [🇸🇦 العربية](#-العربية---التوثيق-الهندسي-الشامل) | [🇪🇸 Español](#-español---documentación-técnica-integral)

---

#### ⬇️ Download Official Binaries (v3.16.3)
[**Daymark_3.16.3_x64-setup.exe (Installer)**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/Daymark_3.16.3_x64-setup.exe) • [**daymark.exe (Standalone Portable)**](https://github.com/Abolfazl-Afkhami/Daymark/releases/download/v3.16.3/daymark.exe)

</div>

---

# 🇮🇷 فارسی - مستندات جامع مهندسی

## ۱. معماری و فلسفه طراحی (Architecture & Principles)

**Daymark** یک سیستم‌عامل دسکتاپ تک‌کاربره برای مدیریت انضباط شخصی، کار عمیق (Deep Work)، رهگیری عادت‌ها، پیشبرد پروژه‌ها و تثبیت دانش است که با بازنویسی کامل در نسخه **v3.16.3**، بر بستر **Tauri v2** و هسته بومی **Rust (MSVC)** طراحی گردیده است.

### اصول بنیادین:
1. **تقدم محلی (Local-First):** هیچ سرور خارجی، کلود اجباری یا اشتراک ماهانه‌ای وجود ندارد. دیتابیس مستقیماً در مسیر `%APPDATA%\com.daymark.app\daymark.db` ساکن است.
2. **عدم رهگیری و امنیت داده (Zero-Telemetry):** حریم خصوصی ۱۰۰٪ تضمین شده است. هیچ درخواست شبکه یا متریال تحلیلی از سیستم کاربر خارج نمی‌شود.
3. **هم‌روندی با ژورنالینگ WAL در SQLite:** اجرای خودکار `PRAGMA journal_mode = WAL`، `PRAGMA synchronous = NORMAL` و کنترل صف با `busy_timeout = 5000` مانع از بروز قفل جدول، خطای Disk I/O یا از دست رفتن اتمیسیته تراکنش‌ها در بارهای سنگین پردازشی می‌شود.
4. **سیستم تقویم و زبان ماژولار:** تفکیک کامل زمان مدنی (Civil Date) بر مبنای استاندارد `ISO 8601` در سطح دیتابیس از نحوه نمایش آن با تقویم‌های هجری خورشیدی، میلادی و هجری قمری در رابط کاربری.

---

## ۲. ماژول‌های فنی و زیرسیستم‌های نرم‌افزار

### ۱. میز فرمان روزانه (Today Mission Control)
* **نوار پیوستگی اتمیک (Continuity Strip):** پایش نرخ انجام عادت‌ها، پایش ساعات کار عمیق و محاسبه پیوسته استریک روزانه.
* **آشکارساز شکاف‌های ثبت‌نشده (Retroactive Gap Detector):** شناسایی روزهای ثبت‌نشده با الگوریتم فاصله‌سنج تقویمی و ارائه امکان ثبت گذشته‌نگر یا معافیت (Skip) جهت حفاظت از انگیزه و جلوگیری از شکست ناعادلانه زنجیره‌ها.
* **سکوی دسترسی سریع (Quick Launchpad):** راه‌اندازی با یک کلیک برای شروع تمرکز عمیق، حل تست‌های مبحثی، ثبت کارنامه و یادداشت فرمول‌ها.

### ۲. موتور عادات و استریک‌های منعطف (Habit Telemetry Engine)
* **مدل‌های داده‌ای:** پشتیبانی هم‌زمان از عادات بولین (`BINARY`) و عادات مقداری کمّی (`QUANTITATIVE`) با واحد شمارش دلخواه.
* **معافیت رسمی (Skip Protocol):** توانایی رد کردن یک روز به دلیل استراحت، بیماری یا سفر بدون صفر شدن زنجیره استریک.
* **قوانین بازگشت (Recurrence Rules):** پشتیبانی از دوره‌های روزانه و روزهای برگزیده هفته.

### ۳. اتاق تمرکز عمیق و تله‌متری زمان (Deep Focus & Active Break)
* **تایمر دو حالته:** کرونومتر و تایمر معکوس پومودورو بدون تداخل با پردازش‌های پس‌زمینه.
* **پروتکل استراحت فعال ۴ مرحله‌ای (Active Break Protocol):** کاهش پرش‌های دوپامینی با گام‌های تنفس، تمرینات فیزیکی، بازبینی اهداف و جلوگیری از سرگردانی ذهنی.
* **اتصال اتمیک به پروژه‌ها و اهداف:** محاسبه خودکار زمان کار عمیق و تجمیع مستقیم آن در اهداف کمّی متناظر.
* **نویزهای مهارکننده صوتی:** تولید بومی نویز قهوه‌ای و سفید به‌صورت آفلاین از طریق Web Audio API.

### ۴. خزانه دانش، مرور لایتنر SM-2 و مدیریت آزمون‌ها (Vault & SRS)
* **موتور مرور با فاصله SuperMemo-2:** زمان‌بندی محاسباتی تکرار فرمول‌ها و مفاهیم بر اساس ضریب بازآوری، درجه سختی (Grade 0-5) و فاکتور سهولت (`Ease Factor`).
* **تحلیل‌گر تراز آزمون‌ها:** ثبت درصدهای تراز، تعیین رتبه شهری و کشوری، سقف تراز مؤسسات (قلم‌چی، ماز، گاج، خیلی سبز و...) و نرمال‌سازی داده‌ها برای مقایسه عملکرد تحصیلی.

### ۵. مدیریت اهداف و پروژه‌ها (Two-Tier Projects & Goals)
* **پایش پیشرفت گام‌به‌گام (Burn-up Tracking):** تعریف اهداف با واحدهای تستی، زمانی یا صفحات کتاب همراه با تعیین مهلت و بازخوردهای سرعت حرکت (`Ahead`, `On Track`, `Behind`).
* **چک‌لیست پروژه‌ها:** طبقه‌بندی وظایف بر مبنای ۴ اولویت کم، متوسط، بالا و فوری.

### ۶. سامانه چندزبانه و تقویم سه‌گانه
* بومی‌سازی ۴ زبانه کامل تایپ‌اسکریپتی بدون رشته‌های هاردکدشده: فارسی، انگلیسی، عربی و اسپانیایی.
* پشتیبانی از تقویم جلالی، میلادی و هجری قمری همراه با تنظیم آفست روزانه برای همگام‌سازی با رویت هلال ماه.

---

## ۳. پیش‌نیازهای نصب و توسعه

* **سیستم‌عامل:** Windows 10/11 x64
* **کامپایلر Rust:** تارگت `x86_64-pc-windows-msvc` (از طریق `rustup`)
* **ابزارهای ساخت C++ مایکروسافت:** نصب کامپوننت `Desktop development with C++` به همراه `MSVC v143` و `Windows 10/11 SDK`.
* **محیط Node.js و پکیج منیجر pnpm:** نسخه Node 18+ و pnpm 9+.

### دستورات کامپایل و بیلد نهایی:
```bash
# نصب پکیج‌ها در ریشه و پوشه نرم‌افزار
pnpm install

# اجرای تست‌های واحد ۶ گانه
pnpm --dir v3.16.3 vitest run

# بررسی صحت تایپ‌ها
pnpm --dir v3.16.3 tsc --noEmit

# کامپایل خروجی اجرایی و نصاب ویندوز
pnpm --dir v3.16.3 tauri build
```

---

# 🇬🇧 English - Comprehensive Engineering Documentation

## 1. Architectural Overview & Core Principles

**Daymark** is a local-first, privacy-engineered personal operating system designed for deep work telemetry, habit tracking, multi-tier project execution, and algorithmic knowledge retention. Version **v3.16.3** represents a full-scale native rewrite targeting the **Tauri v2** framework coupled with an optimized **Rust (MSVC)** backend.

### Engineering Tenets:
1. **Local-First Sovereign Storage:** Absolute zero cloud lock-in. Daymark operates entirely on the local device, persisting all transactional data to `%APPDATA%\com.daymark.app\daymark.db`.
2. **Zero Telemetry & Private Computing:** No external phone-home requests, no analytics collection, and zero third-party dependencies during runtime.
3. **Robust WAL Concurrency:** Integrated SQLite compiled directly into the binary with `PRAGMA journal_mode = WAL`, `PRAGMA synchronous = NORMAL`, and `busy_timeout = 5000` to eliminate database deadlocks, handle multi-threaded queries reliably, and ensure transaction durability.
4. **Decoupled Temporal Layer:** Strict normalization of dates using `ISO 8601` (`YYYY-MM-DD`) at the persistence layer, while abstracting formatters dynamically across Persian (Jalali), Gregorian, and Hijri calendars.

---

## 2. Technical Subsystems & Feature Breakdown

### 1. Today Mission Control
* **Continuity Strip:** Real-time bi-temporal evaluation of active habits, cumulative focus metrics, and uninterrupted streaks.
* **Retroactive Gap Detector:** Deterministic calendar-scanning algorithm that identifies unlogged historic days (`gap-detector`) and offers friction-free retroactive logging or legitimate exemptions (`Skip`) to safeguard user consistency.
* **Quick Launchpad:** Single-click zero-latency dispatchers for focus timers, practice session logs, exam score entries, and mathematical formulas.

### 2. Habit Telemetry & Streak Resilience
* **Dual Execution Models:** Native handling of `BINARY` (Boolean completion) and `QUANTITATIVE` (target value with dynamic units, e.g., pages, test problems, hours).
* **Streak Exemption Protocol:** Allows flagging planned rest days, illness, or travel as `SKIPPED`, preventing punitive chain breakage while preserving audit integrity.
* **Algorithmic Recurrence:** Daily scheduling or weekday-constrained recurrence filters.

### 3. Deep Focus & Active Break System
* **Bimodal Time Telemetry:** High-precision Pomodoro countdown and forward stopwatch modes backed by system tray and window-to-front triggers.
* **Active Break Protocol:** 4-stage cognitive decompression sequence (Physiological sigh, isometric posture correction, intention resetting) designed to curb dopamine hijacking between study blocks.
* **Atomic Linkage:** Seamlessly attributes session durations to active projects and milestones, automatically incrementing quantitative targets upon session persistence.
* **Synthesized Audio:** Offline procedural White Noise and Brown Noise generator powered directly by the Web Audio API without network dependencies.

### 4. Knowledge Vault & SM-2 Spaced Repetition (SRS)
* **SuperMemo-2 SRS Algorithm:** Mathematically schedules interval repetitions based on ease factors, review repetition count, and recall quality score (0 to 5) via `study-engine.ts`.
* **Standardized Examination Telemetry:** Records mock exam results across educational institutes (Ghalamchi, Maze, Classino, etc.), accounts for standard negative-marking penalties, and computes normalized percentiles and institute-ceiling metrics (`taraz`).

### 5. Multi-Tier Projects & Milestone Tracking
* **Burn-up Trajectory:** Quantifiable milestones tracking numerical indicators against concrete deadlines, computing dynamic progress pacing states (`Ahead`, `On Track`, `Behind`).
* **Hierarchical Task Checklists:** Project deliverables sorted into 4 strict priority queues: `LOW`, `MEDIUM`, `HIGH`, and `URGENT`.

### 6. 4-Language Localization Matrix & Triple Calendar
* 100% typed internationalization engine supporting English (`en`), Persian (`fa`), Arabic (`ar`), and Spanish (`es`) with zero unlocalized hardcoded strings.
* First-class triple-calendar support (Gregorian, Jalali, and lunar Hijri with manual offset calibration).

---

## 3. Development & Build Pipeline

* **Operating System:** Windows 10/11 x64
* **Rust Toolchain:** Target `x86_64-pc-windows-msvc` (installed via `rustup`)
* **Microsoft C++ Build Tools:** `Desktop development with C++` containing `MSVC v143` and `Windows 10/11 SDK`.
* **Node.js & pnpm:** Node.js 18+ and pnpm 9+.

### Build Commands:
```bash
# Install workspace dependencies
pnpm install

# Run comprehensive test suite (21 unit tests)
pnpm --dir v3.16.3 vitest run

# Run strict TypeScript compiler verification
pnpm --dir v3.16.3 tsc --noEmit

# Compile production standalone binary & NSIS setup installer
pnpm --dir v3.16.3 tauri build
```

---

# 🇸🇦 العربية - التوثيق الهندسي الشامل

## ١. المعمارية الهندسية وفلسفة التصميم

نظام **Daymark** هو بيئة عمل مكتبية متكاملة ومصممة خصيصاً للعمل الفردي المستقل، تهدف إلى إدارة الانضباط الشخصي، وجلسات التركيز العميق (Deep Work)، ورصد العادات اليومية، وإدارة المشاريع الهندسية وترسيخ المعرفة العلمية. تم بناء الإصدار **v3.16.3** كلياً باستخدام إطار عمل **Tauri v2** ونواة محرك الأداء العالي **Rust (MSVC)**.

### المبادئ الهندسية الأساسية:
1. **أولوية التخزين المحلي (Local-First):** لا حاجة للاتصال بسحابة خارجية أو خوادم وسيطة. يتم حفظ قاعدة البيانات بالكامل على جهاز المستخدم في `%APPDATA%\com.daymark.app\daymark.db`.
2. **انعدام التتبع والخصوصية المطلقة (Zero-Telemetry):** حماية كاملة بنسبة 100% للبيانات الشخصية دون أي إرسال تتبعي للخارج.
3. **تزامن WAL في SQLite:** تطبيق أوامر `PRAGMA journal_mode = WAL`، `PRAGMA synchronous = NORMAL` مع تعيين مهلة `busy_timeout = 5000` لضمان سرعة المعالجة الفائقة ومنع قفل الجداول أو انهيار المعاملات تحت الضغط.
4. **تجريد البعد الزمني:** تخزين التواريخ المدنية وفق معيار `ISO 8601` الموحد، مع توفير واجهات مرنة للتحويل اللحظي بين التقويم الهجري الشمسي، والميلادي، والهجري القمري.

---

## ٢. الأنظمة الفرعية والخصائص التقنية

### ١. لوحة القيادة اليومية (Today Mission Control)
* **شريط الاستمرارية:** متابعة فورية لمعدلات إنجاز العادات وساعات التركيز وسلاسل الالتزام المتصلة.
* **كاشف الفجوات الزمنية:** خوارزمية ذكية لمسح الأيام السابقة غير المسجلة مع إتاحة التسجيل بأثر رجعي أو التخطي المصرح به لحماية سلاسل الإنجاز.
* **منصة الإطلاق السريع:** بدء مؤقت التركيز بنقرة واحدة، وتسجيل المسائل المحلولة، وإدراج بطاقات درجات الاختبارات.

### ٢. محرك قياس العادات اليومية
* **نماذج العادات:** دعم العادات الثنائية (`BINARY` - نعم/لا) والكمية (`QUANTITATIVE` - ذات مقادير ووحدات قياس قابلة للتخصيص).
* **نظام التخطي المعتمد:** إمكانية وسم أيام الراحة أو المرض بحالة `SKIPPED` دون كسر سلسلة الأيام المتتالية.

### ٣. مؤقت التركيز العميق وبروتوكول الاستراحة النشطة
* **مؤقت ثنائي:** دعم ساعة الإيقاف ومؤقت بومودورو مع استدعاء نافذة البرنامج للأمام عند انتهاء الجلسة.
* **بروتوكول الاستراحة النشطة (Active Break):** نظام استراحة مكوّن من 4 مراحل يهدف إلى تجنب المشتتات واستعادة التركيز الذهني.
* **تكامل اتميكي:** ربط أوقات الدراسة بالأهداف والمشاريع تلقائياً.
* **مولد الضوضاء الصوتية:** إنتاج أصوات الضوضاء البيضاء والبنية داخلياً عبر Web Audio API دون ملفات صوتية خارجية.

### ٤. بنك المعرفة والتكرار المتباعد SM-2
* **خوارزمية SuperMemo-2:** جدولة آلية لبطاقات المراجعة وفق معايير جودة الاسترجاع وعامل السهولة.
* **إدارة درجات الاختبارات:** تسجيل نتائج الاختبارات، وحساب النسب المئوية مع تطبيق درجات الخصم على الإجابات الخاطئة، وتوحيد التراز الأكاديمي.

### ٥. إدارة المشاريع والأهداف ثنائية المستوى
* **متابعة إنجاز الأهداف:** مؤشرات دقيقة للتقدم مع تحديد المهل الزمنية وحساب وتيرة الإنجاز (`متقدم`، `في المسار`، `متأخر`).
* **قوائم مهام المشاريع:** تصنيف المهام بحسب الأولويات: منخفضة، متوسطة، عالية، وعاجلة.

### ٦. نظام التوطين والتقويم الثلاثي
* دعم كامل للغات الأربع: العربية، الفارسية، الإنجليزية، والإسبانية مع ضبط اتجاه النصوص (RTL/LTR).
* دعم شامل للتقويم الميلادي والشمسي والهجري القمري مع إمكانية تعديل فرق الأيام.

---

## ٣. متطلبات التشغيل والأوامر البرمجية

* **نظام التشغيل:** Windows 10/11 x64
* **بيئة Rust:** المنصة المستهدفة `x86_64-pc-windows-msvc`.
* **أدوات تطوير C++ من مايكروسوفت:** حزمة `Desktop development with C++` متضمنة `MSVC v143`.
* **بيئة Node.js و pnpm:** الإصدار 18 فما فوق.

```bash
# تثبيت التبعيات البرمجية
pnpm install

# تشغيل الاختبارات الآلية (21 اختباراً)
pnpm --dir v3.16.3 vitest run

# التحقق من سلامة الأنماط
pnpm --dir v3.16.3 tsc --noEmit

# بناء الحزمة النهائية وملف التثبيت لنظام ويندوز
pnpm --dir v3.16.3 tauri build
```

---

# 🇪🇸 Español - Documentación Técnica Integral

## 1. Visión General de la Arquitectura y Principios de Diseño

**Daymark** es un sistema operativo de escritorio de alto rendimiento diseñado para la autodisciplina, el trabajo profundo (Deep Work), el monitoreo de hábitos, el seguimiento de proyectos de ingeniería y la retención algorítmica del conocimiento. La versión **v3.16.3** representa una reescritura nativa completa basada en **Tauri v2** y un núcleo robusto compilado en **Rust (MSVC)**.

### Principios Fundamentales:
1. **Prioridad Local (Local-First):** Sin dependencia de la nube ni suscripciones forzosas. La base de datos reside localmente en `%APPDATA%\com.daymark.app\daymark.db`.
2. **Cero Telemetría y Máxima Privacidad:** 100% privado y seguro. Ningún dato analítico ni registro de usuario abandona el dispositivo local.
3. **Concurrencia SQLite WAL:** Configuración automática de `PRAGMA journal_mode = WAL`, `PRAGMA synchronous = NORMAL` y control de colas con `busy_timeout = 5000` para garantizar transacciones atómicas de ultra baja latencia sin bloqueos de tabla.
4. **Capa Temporal Desacoplada:** Normalización estricta de fechas según la norma `ISO 8601` en base de datos, con convertidores en tiempo real a calendarios Gregoriano, Persa (Jalali) e Hijri.

---

## 2. Subsistemas Técnicos y Módulos

### 1. Panel de Control Diario (Today Mission Control)
* **Banda de Continuidad:** Visualización en tiempo real del cumplimiento de hábitos, métricas de concentración y mantenimiento de rachas consecutivas.
* **Detector de Brechas Históricas:** Escaneo algorítmico de días no registrados (`gap-detector`) con opción de registro retroactivo o exención justificada (`Skip`) para preservar la motivación.
* **Lanzador Rápido:** Inicio inmediato del temporizador de concentración, registro de ejercicios resueltos, reporte de exámenes y fórmulas conceptuales.

### 2. Motor de Telemetría de Hábitos
* **Modelos Flexibles:** Hábitos binarios (`BINARY` - completado/no) y cuantitativos (`QUANTITATIVE` - con valores numéricos y unidades configurables).
* **Protocolo de Exención (Skip):** Posibilidad de marcar días de descanso, enfermedad o viajes sin penalizar ni romper la racha acumulada.

### 3. Sala de Enfoque Profundo y Descanso Activo
* **Temporizador Dual:** Cronómetro continuo y temporizador regresivo estilo Pomodoro con notificación al frente de la ventana al finalizar.
* **Protocolo de Descanso Activo:** Secuencia guiada de 4 fases (respiración fisiológica, corrección postural y reajuste de intenciones) para evitar la dispersión mental.
* **Vinculación Atómica:** Acumulación automática del tiempo de estudio en los proyectos y metas correspondientes.
* **Generador de Audio Procedural:** Emisión local de ruido blanco y marrón utilizando la Web Audio API nativa sin requerir archivos externos.

### 4. Bóveda de Conocimiento y Repetición Espaciada SM-2
* **Algoritmo SuperMemo-2 (SRS):** Cálculo automatizado de intervalos de revisión para tarjetas de estudio según el factor de facilidad y la calificación obtenida (0 a 5).
* **Telemetría de Exámenes:** Registro de simulacros, cálculo preciso de porcentajes con deducción por respuestas incorrectas y normalización de puntajes estándar (`taraz`).

### 5. Proyectos y Metas en Dos Niveles
* **Monitoreo de Metas (Burn-up):** Puntos de control cuantificables con cálculo de ritmo de avance (`Adelantado`, `En ritmo`, `Retrasado`).
* **Listas de Tareas para Proyectos:** Organización en 4 niveles de prioridad: Baja, Media, Alta y Urgente.

### 6. Matriz de Internacionalización y Calendario Triple
* Interfaz completamente traducida sin textos fijos a 4 idiomas: Español, Inglés, Persa y Árabe (con adaptación RTL/LTR).
* Compatibilidad completa con calendarios Gregoriano, Persa e Hijri (con ajuste de desfase lunar).

---

## 3. Guía de Compilación e Instalación

* **Sistema Operativo:** Windows 10/11 x64
* **Cadena de herramientas Rust:** Target `x86_64-pc-windows-msvc` (mediante `rustup`)
* **Herramientas de compilación C++ de Microsoft:** Carga de trabajo `Desktop development with C++` con `MSVC v143` y `Windows 10/11 SDK`.
* **Node.js y gestor pnpm:** Node.js 18+ y pnpm 9+.

```bash
# Instalar dependencias del proyecto
pnpm install

# Ejecutar la suite de pruebas unitarias (21 tests)
pnpm --dir v3.16.3 vitest run

# Validar el tipado con TypeScript
pnpm --dir v3.16.3 tsc --noEmit

# Compilar los ejecutables de producción (.exe e instalador NSIS)
pnpm --dir v3.16.3 tauri build
```

---

## 📁 ساختار پوشه‌های مهندسی پروژه (Directory Map)

```
Daymark/
├── v3.16.3/
│   ├── src-tauri/                     # کدهای هسته Rust و تنظیمات باینری Tauri
│   │   ├── src/
│   │   │   ├── db.rs                  # راه‌اندازی SQLite، اتصالات و مایگریشن بومی WAL
│   │   │   ├── lib.rs                 # رجیستری دستورات IPC و هندلرهای دیتابیس
│   │   │   └── main.rs                # نقطه ورود فایل باینری ویندوز
│   │   ├── Cargo.toml                 # وابستگی‌های Rust (rusqlite, tauri v2, serde, etc.)
│   │   └── tauri.conf.json            # تنظیمات پنجره، نام برنامه (Daymark) و باندلر NSIS
│   ├── src/
│   │   ├── application/               # لایه اکشن‌ها و سرویس‌های تراکنشی دیتابیس
│   │   ├── components/                # کامپوننت‌های ماژولار UI، مودال‌ها و نمودارها
│   │   ├── db/                        # کلاینت پراکسی IPC دیتابیس و اسکیمای Drizzle
│   │   ├── domain/                    # منطق خالص تجاری (الگوریتم SM-2، عادات، تقویم و ۵۰ نقل‌قول)
│   │   ├── lib/                       # سیستم بومی‌سازی ۴زبانه، تم‌ها، اعتبارسنجی و صوت
│   │   ├── views/                     # صفحات اصلی (Today, Focus, Vault, Habits, Goals, Projects, Analytics, Settings)
│   │   └── tests/                     # سوئیت ۲۱ تست واحد Vitest
│   ├── index.html                     # نقطه ورود وب کلاینت
│   ├── package.json                   # نسخه 3.16.3 و وابستگی‌های React/TypeScript
│   └── vite.config.ts                 # پیکربندی بهینه Vite
├── LICENSE                            # پروانه نرم‌افزاری MIT
└── README.md                          # مستندات جامع مهندسی ۴ زبانه
```

---

## 🛡️ بازیابی اطلاعات و امنیت (Data Disaster Recovery)

* **خروجی چندفرمت:** تهیه پشتیبان کامل از دیتابیس در قالب فایل اصلی SQLite (`.db`)، اکسل چندبرگی بومی (`.xlsx`)، فرمت استاندارد `JSON v2` و فایل‌های جدولی `CSV` با انکودینگ UTF-8 BOM.
* **اعتبارسنجی یکپارچگی پشتیبان:** بررسی هش و Checksum با الگوریتم SHA-256 جهت جلوگیری از بازیابی فایل‌های خراب یا دستکاری‌شده.

---

## 👨‍💻 سازنده و ارتباط با توسعه‌دهنده (Author & Developer)

طراحی، مهندسی و پیاده‌سازی توسط **ابوالفضل افخمی (Abolfazl Afkhami)**:

* 🌐 **GitHub:** [https://github.com/Abolfazl-Afkhami](https://github.com/Abolfazl-Afkhami)
* ✈️ **Telegram:** [https://t.me/Afkhami_AI](https://t.me/Afkhami_AI)
* 💼 **LinkedIn:** [https://linkedin.com/in/abolfazl-afkhami](https://linkedin.com/in/abolfazl-afkhami)

---

## 📜 پروانه نرم‌افزار (License)

این پروژه تحت پروانه متن‌باز **[MIT License](./LICENSE)** منتشر شده است. استفاده، تکثیر، شخصی‌سازی و توزیع آن با حفظ حق نشر سازنده آزاد است.
