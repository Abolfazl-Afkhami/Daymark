// src/domain/quotes/discipline-quotes.ts

export interface DisciplineQuote {
  id: string;
  quote: {
    fa: string;
    en: string;
    ar: string;
    es: string;
  };
  author: {
    fa: string;
    en: string;
    ar: string;
    es: string;
  };
}

export const DISCIPLINE_QUOTES: DisciplineQuote[] = [
  {
    "id": "quote-1",
    "quote": {
      "fa": "درد یا لذت کاری که انجام میدی نمیمونه، اما افتخار یا شرمندگیش چرا.",
      "en": "The pain or pleasure of what you do fades, but the honor or shame remains.",
      "ar": "ألم أو متعة العمل الذي تقوم به لا يدوم، لكن فخره أو خجله يبقى دائماً.",
      "es": "El dolor o el placer de lo que haces se desvanece, pero el honor o la vergüenza perduran."
    },
    "author": {
      "fa": "ویتو پارسا",
      "en": "Vito Parsa",
      "ar": "فيتو بارسا",
      "es": "Vito Parsa"
    }
  },
  {
    "id": "quote-2",
    "quote": {
      "fa": "همهٔ ما ناچاریم یکی از دو درد را تجربه کنیم: دردِ انضباط یا دردِ پشیمانی و ناامیدی.",
      "en": "We must all suffer one of two things: the pain of discipline or the pain of regret and disappointment.",
      "ar": "علينا جميعاً أن نعاني أحد أمرين: ألم الانضباط أو ألم الندم وخيبة الأمل.",
      "es": "Todos debemos sufrir una de dos cosas: el dolor de la disciplina o el dolor del arrepentimiento."
    },
    "author": {
      "fa": "جیم ران",
      "en": "Jim Rohn",
      "ar": "جيم رون",
      "es": "Jim Rohn"
    }
  },
  {
    "id": "quote-3",
    "quote": {
      "fa": "امروز کارهایی را انجام میدهم که دیگران حاضر نیستند انجام دهند، تا فردا کارهایی را انجام دهم که دیگران قادر نیستند انجام دهند.",
      "en": "Today I do what others won't, so tomorrow I can do what others can't.",
      "ar": "اليوم أفعل ما يرفض الآخرون فعله، حتى أتمكن غداً من فعل ما لا يستطيع الآخرون فعله.",
      "es": "Hoy hago lo que otros no quieren hacer, para que mañana pueda hacer lo que otros no pueden."
    },
    "author": {
      "fa": "محمد پیام بهرامپور",
      "en": "M. P. Bahrampour",
      "ar": "محمد بيام بهرامبور",
      "es": "M. P. Bahrampour"
    }
  },
  {
    "id": "quote-4",
    "quote": {
      "fa": "تنها راه انجامدادن کاری بزرگ این است که کاری را که انجام میدهی، دوست داشته باشی.",
      "en": "The only way to do great work is to love what you do.",
      "ar": "الطريقة الوحيدة للقيام بعمل عظيم هي أن تحب ما تفعله.",
      "es": "La única forma de hacer un gran trabajo es amar lo que haces."
    },
    "author": {
      "fa": "استیو جابز",
      "en": "Steve Jobs",
      "ar": "ستيف جوبز",
      "es": "Steve Jobs"
    }
  },
  {
    "id": "quote-5",
    "quote": {
      "fa": "انضباط پلی است میان اهداف و دستاوردها.",
      "en": "Discipline is the bridge between goals and accomplishment.",
      "ar": "الانضباط هو الجسر بين الأهداف والإنجازات.",
      "es": "La disciplina es el puente entre las metas y los logros."
    },
    "author": {
      "fa": "جیم ران",
      "en": "Jim Rohn",
      "ar": "جيم رون",
      "es": "Jim Rohn"
    }
  },
  {
    "id": "quote-6",
    "quote": {
      "fa": "پیروزی بر خود، نخستین و بزرگترین پیروزیهاست.",
      "en": "The first and greatest victory is to conquer oneself.",
      "ar": "الانتصار الأول والأعظم هو الانتصار على النفس.",
      "es": "La primera y mayor victoria es conquistarse a uno mismo."
    },
    "author": {
      "fa": "افلاطون",
      "en": "Plato",
      "ar": "أفلاطون",
      "es": "Platón"
    }
  },
  {
    "id": "quote-7",
    "quote": {
      "fa": "انضباط یعنی انتخاب میان آنچه اکنون میخواهی و آنچه بیش از هر چیز میخواهی.",
      "en": "Discipline is choosing between what you want now and what you want most.",
      "ar": "الانضباط هو الاختيار بين ما تريده الآن وما تريده أكثر من أي شيء.",
      "es": "La disciplina es elegir entre lo que quieres ahora y lo que más quieres."
    },
    "author": {
      "fa": "آبراهام لینکلن",
      "en": "Abraham Lincoln",
      "ar": "أبراهام لينكولن",
      "es": "Abraham Lincoln"
    }
  },
  {
    "id": "quote-8",
    "quote": {
      "fa": "ما همان چیزی هستیم که مکرراً انجام میدهیم؛ پس برتری یک عمل نیست، بلکه یک عادت است.",
      "en": "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
      "ar": "نحن ما نفعله باستمرار؛ فالتميز إذن ليس فعلاً، بل هو عادة.",
      "es": "Somos lo que hacemos repetidamente. La excelencia, por tanto, no es un acto, sino un hábito."
    },
    "author": {
      "fa": "ویل دورانت",
      "en": "Will Durant",
      "ar": "ويل ديورانت",
      "es": "Will Durant"
    }
  },
  {
    "id": "quote-9",
    "quote": {
      "fa": "انضباط برابر با آزادی است.",
      "en": "Discipline equals freedom.",
      "ar": "الانضباط يساوي الحرية.",
      "es": "La disciplina equivale a la libertad."
    },
    "author": {
      "fa": "جوکو ویلینک",
      "en": "Jocko Willink",
      "ar": "جوكو ويلينك",
      "es": "Jocko Willink"
    }
  },
  {
    "id": "quote-10",
    "quote": {
      "fa": "من از هر دقیقهی تمرین متنفر بودم، اما گفتم تسلیم نشو؛ حالا زجر بکش و بقیهی عمرت را مثل یک قهرمان زندگی کن.",
      "en": "I hated every minute of training, but I said, 'Don't quit. Suffer now and live the rest of your life as a champion.'",
      "ar": "كرهت كل دقيقة من التدريب، لكني قلت: لا تستسلم؛ تألم الآن وعش بقية حياتك كبطل.",
      "es": "Odié cada minuto de entrenamiento, pero me dije: 'No te rindas. Sufre ahora y vive el resto de tu vida como un campeón'."
    },
    "author": {
      "fa": "محمدعلی کلی",
      "en": "Muhammad Ali",
      "ar": "محمد علي كلاي",
      "es": "Muhammad Ali"
    }
  },
  {
    "id": "quote-11",
    "quote": {
      "fa": "اگر خودت را فتح نکنی، توسط خودت فتح خواهی شد.",
      "en": "If you do not conquer self, you will be conquered by self.",
      "ar": "إذا لم تفتح نفسك وتنتصر عليها، ستهزمك نفسك.",
      "es": "Si no te conquistas a ti mismo, serás conquistado por ti mismo."
    },
    "author": {
      "fa": "ناپلئون هیل",
      "en": "Napoleon Hill",
      "ar": "نابليون هيل",
      "es": "Napoleon Hill"
    }
  },
  {
    "id": "quote-12",
    "quote": {
      "fa": "موفقیت نتیجهی انباشت اقدامات کوچک، هوشمندانه و پیوسته در طول زمان است.",
      "en": "Success is the compound effect of small, smart, and consistent choices over time.",
      "ar": "النجاح هو الأثر التراكمي للإجراءات الصغيرة والذكية والمستمرة بمرور الوقت.",
      "es": "El éxito es el resultado compuesto de acciones pequeñas, inteligentes y consistentes en el tiempo."
    },
    "author": {
      "fa": "دارن هاردی",
      "en": "Darren Hardy",
      "ar": "دارين هاردي",
      "es": "Darren Hardy"
    }
  },
  {
    "id": "quote-13",
    "quote": {
      "fa": "شما به سطح اهداف خود صعود نمیکنید، بلکه به سطح سیستمهای خود سقوط میکنید.",
      "en": "You do not rise to the level of your goals. You fall to the level of your systems.",
      "ar": "أنت لا ترتقي إلى مستوى أهدافك، بل تسقط إلى مستوى أنظمتك.",
      "es": "No te elevas al nivel de tus metas. Caes al nivel de tus sistemas."
    },
    "author": {
      "fa": "جیمز کلیر",
      "en": "James Clear",
      "ar": "جيمس كلير",
      "es": "James Clear"
    }
  },
  {
    "id": "quote-14",
    "quote": {
      "fa": "آزادی واقعی بدون انضباط فردی توهمی بیش نیست.",
      "en": "True freedom without self-discipline is nothing but an illusion.",
      "ar": "الحرية الحقيقية دون انضباط ذاتي ليست سوى وهم.",
      "es": "La verdadera libertad sin autodisciplina no es más que una ilusión."
    },
    "author": {
      "fa": "سنکا",
      "en": "Seneca",
      "ar": "سينيكا",
      "es": "Séneca"
    }
  },
  {
    "id": "quote-15",
    "quote": {
      "fa": "انضباط فردی آغاز تمام پیروزیهای ماندگار در زندگی بشر است.",
      "en": "Self-discipline is the starting point of all lasting victories in human life.",
      "ar": "الانضباط الذاتي هو نقطة البداية لجميع الانتصارات الدائمة في حياة الإنسان.",
      "es": "La autodisciplina es el punto de partida de todas las victorias duraderas en la vida humana."
    },
    "author": {
      "fa": "برایان تریسی",
      "en": "Brian Tracy",
      "ar": "براين تريسي",
      "es": "Brian Tracy"
    }
  },
  {
    "id": "quote-16",
    "quote": {
      "fa": "کار را وقتی تمام شد متوقف کن، نه وقتی که خسته شدی.",
      "en": "Stop when you're done, not when you're tired.",
      "ar": "توقف عندما تنتهي، وليس عندما تتعب.",
      "es": "Detente cuando hayas terminado, no cuando estés cansado."
    },
    "author": {
      "fa": "دیوید گاگینز",
      "en": "David Goggins",
      "ar": "ديفيد غوغنز",
      "es": "David Goggins"
    }
  },
  {
    "id": "quote-17",
    "quote": {
      "fa": "هیچ استعدادی بدون انضباط آهنین به شکوفایی پایدار نرسیده است.",
      "en": "No talent has ever reached sustained brilliance without iron discipline.",
      "ar": "لم تصل أي موهبة إلى الازدهار المستدام دون انضباط حديدي.",
      "es": "Ningún talento ha alcanzado el brillo duradero sin una disciplina férrea."
    },
    "author": {
      "fa": "چت اتکینز",
      "en": "Chet Atkins",
      "ar": "شيت أتكينز",
      "es": "Chet Atkins"
    }
  },
  {
    "id": "quote-18",
    "quote": {
      "fa": "اگر نتوانید خود را در امور کوچک کنترل کنید، در امور بزرگ مغلوب خواهید شد.",
      "en": "If you cannot master yourself in small matters, you will be conquered in great ones.",
      "ar": "إذا لم تتمكن من التحكم بنفسك في الأمور الصغيرة، فستُهزم في الأمور الكبيرة.",
      "es": "Si no puedes controlarte en los asuntos pequeños, serás derrotado en los grandes."
    },
    "author": {
      "fa": "کنفوسیوس",
      "en": "Confucius",
      "ar": "كونفوشيوس",
      "es": "Confucio"
    }
  },
  {
    "id": "quote-19",
    "quote": {
      "fa": "اراده شبیه به یک عضله است؛ هر چه بیشتر آن را به کار بگیرید، نیرومندتر میشود.",
      "en": "Willpower is like a muscle; the more you exercise it, the stronger it gets.",
      "ar": "الإرادة مثل العضلة؛ كلما دربتها واستخدمتها أكثر، أصبحت أقوى.",
      "es": "La fuerza de voluntad es como un músculo: cuanto más lo ejercitas, más fuerte se vuelve."
    },
    "author": {
      "fa": "روی بائومایستر",
      "en": "Roy Baumeister",
      "ar": "روي بوميستر",
      "es": "Roy Baumeister"
    }
  },
  {
    "id": "quote-20",
    "quote": {
      "fa": "تنها مانع میان تو و هدفت، توجیههای بیاساسی است که مدام برای خودت بازگو میکنی.",
      "en": "The only thing standing between you and your goal is the bullshit story you keep telling yourself.",
      "ar": "العائق الوحيد بينك وبين هدفك هو التبريرات الواهية التي تكررها لنفسك باستمرار.",
      "es": "El único obstáculo entre tú y tu meta son las excusas infundadas que te repites constantemente."
    },
    "author": {
      "fa": "جردن بلفورت",
      "en": "Jordan Belfort",
      "ar": "جوردان بلفورت",
      "es": "Jordan Belfort"
    }
  },
  {
    "id": "quote-21",
    "quote": {
      "fa": "هرگز برای دستاوردی که بدون زحمت حاصل شده اعتباری قائل نشوید؛ ارزش در تابآوری است.",
      "en": "Never assign value to achievements gained without struggle; true worth lies in resilience.",
      "ar": "لا تعتد بأي إنجاز تحقق دون عناء؛ فالقيمة الحقيقية تكمن في الصمود والمقاومة.",
      "es": "Nunca des valor a un logro obtenido sin esfuerzo; el verdadero mérito reside en la resiliencia."
    },
    "author": {
      "fa": "مارکوس اورلیوس",
      "en": "Marcus Aurelius",
      "ar": "ماركوس أوريليوس",
      "es": "Marco Aurelio"
    }
  },
  {
    "id": "quote-22",
    "quote": {
      "fa": "انگیزه شما را به حرکت وامیدارد، اما انضباط تنها عاملی است که شما را در مسیر رشد نگه میدارد.",
      "en": "Motivation gets you going, but discipline keeps you growing.",
      "ar": "الدافع يحركك، لكن الانضباط هو العامل الوحيد الذي يبقيك في مسار النمو.",
      "es": "La motivación te pone en marcha, pero la disciplina te mantiene creciendo."
    },
    "author": {
      "fa": "جان سی ماکسول",
      "en": "John C. Maxwell",
      "ar": "جون سي ماكسويل",
      "es": "John C. Maxwell"
    }
  },
  {
    "id": "quote-23",
    "quote": {
      "fa": "وقتی کاری باید انجام شود، نپرسید آیا حال و حوصلهاش را دارم یا نه؛ فقط اقدام کنید.",
      "en": "When work needs to be done, never ask if you are in the mood; simply execute.",
      "ar": "عندما يجب القيام بعمل ما، لا تسأل عما إذا كنت في مزاج مناسب؛ فقط باشر التنفيذ.",
      "es": "Cuando haya que hacer un trabajo, no te preguntes si tienes ganas; simplemente actúa."
    },
    "author": {
      "fa": "پیتر دراکر",
      "en": "Peter Drucker",
      "ar": "بيتر دراكر",
      "es": "Peter Drucker"
    }
  },
  {
    "id": "quote-24",
    "quote": {
      "fa": "انضباط مداوم، خط تمایز قطعی میان افراد معمولی و شخصیتهای برجسته است.",
      "en": "Consistent discipline is the definitive dividing line between ordinary people and extraordinary achievers.",
      "ar": "الانضباط المستمر هو الفاصل الحاسم بين الأشخاص العاديين والشخصيات الاستثنائية.",
      "es": "La disciplina constante es la línea divisoria definitiva entre las personas ordinarias y los líderes sobresalientes."
    },
    "author": {
      "fa": "رابین شارما",
      "en": "Robin Sharma",
      "ar": "روبين شارما",
      "es": "Robin Sharma"
    }
  },
  {
    "id": "quote-25",
    "quote": {
      "fa": "بیشتر مردم شکست میخورند نه به خاطر کمبود هدف، بلکه به دلیل کمبود تعهد به اجرای روزانه.",
      "en": "Most people fail not for lack of goals, but for lack of commitment to daily execution.",
      "ar": "يفشل معظم الناس ليس لنقص الأهداف، بل لغياب الالتزام بالتنفيذ اليومي.",
      "es": "La mayoría de las personas fracasan no por falta de metas, sino por falta de compromiso con la ejecución diaria."
    },
    "author": {
      "fa": "زیگ زیگلار",
      "en": "Zig Ziglar",
      "ar": "زيغ زيغلار",
      "es": "Zig Ziglar"
    }
  },
  {
    "id": "quote-26",
    "quote": {
      "fa": "برای رسیدن به آنچه تا به حال نداشتهای، باید به کسی تبدیل شوی که تا به حال نبودهای.",
      "en": "In order to have what you really want, you must become someone you've never been.",
      "ar": "للوصول إلى ما لم تملكه من قبل، يجب أن تصبح شخصاً لم تكنه من قبل.",
      "es": "Para lograr lo que nunca has tenido, debes convertirte en alguien que nunca has sido."
    },
    "author": {
      "fa": "لِس براون",
      "en": "Les Brown",
      "ar": "ليس براون",
      "es": "Les Brown"
    }
  },
  {
    "id": "quote-27",
    "quote": {
      "fa": "تسلیم شدن آسانترین کار دنیاست؛ قهرمان کسی است که در غیاب انگیزه، کارش را پیش میبرد.",
      "en": "Giving up is the easiest thing in the world; a champion keeps pushing forward in the complete absence of motivation.",
      "ar": "الاستسلام هو أسهل شيء في العالم؛ البطل هو من يمضي في عمله حتى مع غياب الدافع والتحفيز.",
      "es": "Rendirse es lo más fácil del mundo; el campeón es quien sigue adelante incluso en ausencia de motivación."
    },
    "author": {
      "fa": "آرنولد شوارتزنگر",
      "en": "Arnold Schwarzenegger",
      "ar": "أرنولد شوارزنيجر",
      "es": "Arnold Schwarzenegger"
    }
  },
  {
    "id": "quote-28",
    "quote": {
      "fa": "بدون انضباط، استعداد چیزی جز یک پتانسیل تباهشده نیست.",
      "en": "Without discipline, talent is nothing more than wasted potential.",
      "ar": "بدون انضباط، لا تعد الموهبة سوى طاقة مهدورة.",
      "es": "Sin disciplina, el talento no es más que un potencial desperdiciado."
    },
    "author": {
      "fa": "الکس فرگوسن",
      "en": "Alex Ferguson",
      "ar": "أليكس فيرغسون",
      "es": "Alex Ferguson"
    }
  },
  {
    "id": "quote-29",
    "quote": {
      "fa": "اگر روزتان را با برنامه فتح نکنید، جریان روز شما را خواهد بلعید.",
      "en": "If you don't conquer your day with a deliberate plan, the chaos of the day will swallow you.",
      "ar": "إذا لم تفتح يومك بخطة واضحة، فسوف تبتلعك فوضى اليوم.",
      "es": "Si no conquistas tu día con un plan firme, el torbellino del día te devorará."
    },
    "author": {
      "fa": "رابین شارما",
      "en": "Robin Sharma",
      "ar": "روبين شارما",
      "es": "Robin Sharma"
    }
  },
  {
    "id": "quote-30",
    "quote": {
      "fa": "راز پیشرفت این است که انرژیات را روی ساختن عادات تازه متمرکز کنی، نه ستیز با عادات کهنه.",
      "en": "The secret of change is to focus all your energy not on fighting the old, but on building the new.",
      "ar": "سر التغيير يكمن في تركيز كل طاقتك على بناء العادات الجديدة، وليس على محاربة العادات القديمة.",
      "es": "El secreto del cambio reside en enfocar toda tu energía no en luchar contra lo viejo, sino en construir lo nuevo."
    },
    "author": {
      "fa": "دن میلمن",
      "en": "Dan Millman",
      "ar": "دان ميلمان",
      "es": "Dan Millman"
    }
  },
  {
    "id": "quote-31",
    "quote": {
      "fa": "ارزش هر انسانی به اندازهی همت و ارادهی اوست.",
      "en": "The value of a man is according to the measure of his courage and resolve.",
      "ar": "قَدْرُ الرَّجُلِ عَلَى قَدْرِ هِمَّتِهِ.",
      "es": "El valor de una persona se mide por la grandeza de su determinación y voluntad."
    },
    "author": {
      "fa": "علی بن ابیطالب",
      "en": "Ali ibn Abi Talib",
      "ar": "علي بن أبي طالب",
      "es": "Ali ibn Abi Talib"
    }
  },
  {
    "id": "quote-32",
    "quote": {
      "fa": "انضباط یعنی بیدار شدن در ساعت مشخص و اجرای وظیفه، حتی وقتی تمام تمایلت به خوابیدن است.",
      "en": "Discipline is waking up at the designated hour and executing your mission, even when every fiber in you wants to stay asleep.",
      "ar": "الانضباط هو الاستيقاظ في الوقت المحدد وتنفيذ الواجب، حتى لو كانت رغبتك بالكامل في النوم.",
      "es": "La disciplina es levantarse a la hora señalada y cumplir con el deber, incluso cuando todo tu cuerpo desea seguir durmiendo."
    },
    "author": {
      "fa": "جوکو ویلینک",
      "en": "Jocko Willink",
      "ar": "جوكو ويلينك",
      "es": "Jocko Willink"
    }
  },
  {
    "id": "quote-33",
    "quote": {
      "fa": "هر پیروزی بر یک وسوسه، سنگبنای شکلگیری ارادهای شکستناپذیر است.",
      "en": "Every triumph over temptation is a cornerstone in forging an invincible will.",
      "ar": "كل انتصار على إغراء عابر هو حجر زاوية في بناء إرادة لا تقهر.",
      "es": "Cada victoria sobre la tentación es una piedra angular en la formación de una voluntad inquebrantable."
    },
    "author": {
      "fa": "مهاتما گاندی",
      "en": "Mahatma Gandhi",
      "ar": "المهاتما غاندي",
      "es": "Mahatma Gandhi"
    }
  },
  {
    "id": "quote-34",
    "quote": {
      "fa": "هیچ مسیر میانبری به مقصدهایی که ارزش رسیدن دارند وجود ندارد.",
      "en": "There are no shortcuts to any place worth going.",
      "ar": "لا توجد طرق مختصرة لأي وجهة تستحق الذهاب إليها.",
      "es": "No hay atajos hacia ningún destino que realmente valga la pena."
    },
    "author": {
      "fa": "بورلی سیلز",
      "en": "Beverly Sills",
      "ar": "بيفرلي سيلز",
      "es": "Beverly Sills"
    }
  },
  {
    "id": "quote-35",
    "quote": {
      "fa": "تسلط بر امیال زودگذر، والاترین جلوه هوشمندی انسان است.",
      "en": "Mastering momentary impulses is the highest manifestation of human intelligence.",
      "ar": "السيطرة على الرغبات العابرة هي أسمى تجليات الحكمة الإنسانية.",
      "es": "El dominio sobre los impulsos pasajeros es la más alta manifestación de la inteligencia humana."
    },
    "author": {
      "fa": "بنجامین فرانکلین",
      "en": "Benjamin Franklin",
      "ar": "بنجامين فرانكلين",
      "es": "Benjamin Franklin"
    }
  },
  {
    "id": "quote-36",
    "quote": {
      "fa": "برای به سرانجام رساندن هر کار، ابتدا باید جرات آغاز بدون بهانه را داشته باشی.",
      "en": "To finish any pursuit, you must first have the courage to begin without excuses.",
      "ar": "لإتمام أي عمل بنجاح، يجب أولاً أن تمتلك الشجاعة لبدئه دون أعذار.",
      "es": "Para culminar cualquier tarea, primero debes tener la valentía de comenzar sin excusas."
    },
    "author": {
      "fa": "یوسین بولت",
      "en": "Usain Bolt",
      "ar": "يوسين بولت",
      "es": "Usain Bolt"
    }
  },
  {
    "id": "quote-37",
    "quote": {
      "fa": "تعلل و به تعویق انداختن وظایف، گورستان تمام فرصتهای بزرگ است.",
      "en": "Procrastination is the cemetery where all great opportunities are buried.",
      "ar": "التسويف وتأجيل المهام هو المقبرة التي تُدفن فيها جميع الفرص العظيمة.",
      "es": "La procrastinación es el cementerio donde se sepultan todas las grandes oportunidades."
    },
    "author": {
      "fa": "بروس لی",
      "en": "Bruce Lee",
      "ar": "بروس لي",
      "es": "Bruce Lee"
    }
  },
  {
    "id": "quote-38",
    "quote": {
      "fa": "انسان تا زمانی که دست از تلاش و انضباط نکشیده، شکستخورده محسوب نمیشود.",
      "en": "A person is never defeated until they surrender effort and discipline.",
      "ar": "لا يُعد الإنسان مهزوماً طالما أنه لم يتخلَّ عن المحاولة والانضباط.",
      "es": "Una persona nunca está derrotada mientras no haya renunciado al esfuerzo y la disciplina."
    },
    "author": {
      "fa": "آلبرت اینشتین",
      "en": "Albert Einstein",
      "ar": "ألبرت أينشتاين",
      "es": "Albert Einstein"
    }
  },
  {
    "id": "quote-39",
    "quote": {
      "fa": "آنچه در خلوت و به دور از دید دیگران تمرین میکنی، جایگاهت را در صحنه عمل میسازد.",
      "en": "What you practice in the shadows when nobody is watching defines your place in the arena.",
      "ar": "ما تتدرب عليه في الخفاء وبعيداً عن الأعين هو ما يصنع مكانتك فوق منصة الإنجاز.",
      "es": "Lo que practicas en soledad lejos de las miradas ajenas define tu lugar en el escenario de la acción."
    },
    "author": {
      "fa": "کوبی برایانت",
      "en": "Kobe Bryant",
      "ar": "كوبي براينت",
      "es": "Kobe Bryant"
    }
  },
  {
    "id": "quote-40",
    "quote": {
      "fa": "تمرکز واقعی یعنی توانایی گفتن «نه» به صدها ایده و محرک جذاب دیگر.",
      "en": "Focus means saying no to the hundred other good ideas that there are.",
      "ar": "التركيز الحقيقي يعني القدرة على قول «لا» لمئات الأفكار والمغريات الجذابة الأخرى.",
      "es": "El enfoque real significa la habilidad de decir 'no' a cientos de otras ideas atractivas."
    },
    "author": {
      "fa": "استیو جابز",
      "en": "Steve Jobs",
      "ar": "ستيف جوبز",
      "es": "Steve Jobs"
    }
  },
  {
    "id": "quote-41",
    "quote": {
      "fa": "اگر کاری دشوار است، آن را در نخستین ساعات روز اجرا کن تا مقاومت ذهنی شکسته شود.",
      "en": "If a task is difficult, tackle it in the earliest hours of the day to crush mental resistance.",
      "ar": "إذا كان العمل صعباً، فأنجزه في أولى ساعات اليوم لكسر حاجز المقاومة الذهنية.",
      "es": "Si una tarea es difícil, ejecútala en las primeras horas del día para quebrar la resistencia mental."
    },
    "author": {
      "fa": "مارک تواین",
      "en": "Mark Twain",
      "ar": "مارك توين",
      "es": "Mark Twain"
    }
  },
  {
    "id": "quote-42",
    "quote": {
      "fa": "یک برنامه خوب که امروز با قاطعیت اجرا شود، بسیار برتر از برنامهای بینقص است که فردا رها شود.",
      "en": "A good plan violently executed now is better than a perfect plan next week.",
      "ar": "خطة جيدة تُنفذ بحزم اليوم أفضل بكثير من خطة مثالية تُهمل غداً.",
      "es": "Un buen plan ejecutado con determinación hoy es mucho mejor que un plan perfecto abandonado mañana."
    },
    "author": {
      "fa": "جورج پاتون",
      "en": "George S. Patton",
      "ar": "جورج باتون",
      "es": "George Patton"
    }
  },
  {
    "id": "quote-43",
    "quote": {
      "fa": "انضباط به معنای رنج کشیدن نیست، بلکه به دست گرفتن سکان سرنوشت خویش است.",
      "en": "Discipline is not about suffering; it is about taking the helm of your own destiny.",
      "ar": "الانضباط لا يعني المعاناة، بل يعني الإمساك بزمام مصيرك وتوجيهه.",
      "es": "La disciplina no significa sufrir, sino tomar el timón de tu propio destino."
    },
    "author": {
      "fa": "آنتونی رابینز",
      "en": "Tony Robbins",
      "ar": "توني روبنز",
      "es": "Tony Robbins"
    }
  },
  {
    "id": "quote-44",
    "quote": {
      "fa": "هیچ نبوغی بدون کار سخت و چشمپوشی از آسودگی کوتاهمدت به ثمر نمینشیند.",
      "en": "No genius ever bears fruit without hard work and renouncing short-term comfort.",
      "ar": "لا تؤتي أي عبقرية ثمارها دون عمل دؤوب والتخلي عن الراحة المؤقتة.",
      "es": "Ningún genio da frutos sin trabajo arduo y renuncia a la comodidad a corto plazo."
    },
    "author": {
      "fa": "یوهان ولفگانگ فون گوته",
      "en": "J. W. von Goethe",
      "ar": "يوهان غوته",
      "es": "J. W. von Goethe"
    }
  },
  {
    "id": "quote-45",
    "quote": {
      "fa": "اگر خود را با سختی انضباط هدایت نکنید، با سنگینی پشیمانی مجازات خواهید شد.",
      "en": "If you don't steer yourself through the rigor of discipline, you will be punished by the weight of regret.",
      "ar": "إذا لم تقُد نفسك بصرامة الانضباط، فستُعاقب بثقل الندم والحسرة.",
      "es": "Si no te guías con el rigor de la disciplina, serás castigado con el peso del arrepentimiento."
    },
    "author": {
      "fa": "رابرت کیوساکی",
      "en": "Robert Kiyosaki",
      "ar": "روبرت كيوساكي",
      "es": "Robert Kiyosaki"
    }
  },
  {
    "id": "quote-46",
    "quote": {
      "fa": "کسانی که توانایی کنترل رفتار روزمره خود را ندارند، ناگزیر به اطاعت از اراده دیگران خواهند بود.",
      "en": "Those who cannot command their daily conduct will inevitably find themselves forced to obey the will of others.",
      "ar": "أولئك الذين لا يملكون القدرة على التحكم في سلوكهم اليومي، سيضطرون حتماً لإطاعة إرادة الآخرين.",
      "es": "Quienes no tienen la capacidad de controlar su conducta cotidiana, inevitablemente tendrán que obedecer la voluntad de otros."
    },
    "author": {
      "fa": "فریدریش نیچه",
      "en": "Friedrich Nietzsche",
      "ar": "فريدريك نيتشه",
      "es": "Friedrich Nietzsche"
    }
  },
  {
    "id": "quote-47",
    "quote": {
      "fa": "تاوان کوتاهی امروز، اضطراب مضاعف فرداست.",
      "en": "The price of today's negligence is tomorrow's multiplied anxiety.",
      "ar": "ثمن التقصير اليوم هو القلق المضاعف في الغد.",
      "es": "El precio de la negligencia de hoy es la doble ansiedad de mañana."
    },
    "author": {
      "fa": "ویکتور هوگو",
      "en": "Victor Hugo",
      "ar": "فيكتور هوغو",
      "es": "Víctor Hugo"
    }
  },
  {
    "id": "quote-48",
    "quote": {
      "fa": "قهرمانی یک اتفاق ناگهانی نیست، بلکه پیامد اجرای دقیق روتینهای طاقتفرساست.",
      "en": "Championship is not a sudden accident; it is the compound result of grueling routines executed with perfection.",
      "ar": "البطولة ليست صدفة مفاجئة، بل هي نتيجة التنفيذ الدقيق لروتين يومي شاق.",
      "es": "El campeonato no es un suceso repentino, sino la consecuencia de ejecutar rutinas extenuantes con rigor."
    },
    "author": {
      "fa": "مایکل فلپس",
      "en": "Michael Phelps",
      "ar": "مايكل فيلبس",
      "es": "Michael Phelps"
    }
  },
  {
    "id": "quote-49",
    "quote": {
      "fa": "بهای هر چیز، مقدار عمری است که برای آن هزینه میکنید؛ پس آن را صرف اتلاف وقت نکنید.",
      "en": "The price of anything is the amount of life you exchange for it; do not spend it on wasted time.",
      "ar": "ثمن أي شيء هو مقدار العمر الذي تبذله في سبيله؛ فلا تهدره في تضييع الوقت.",
      "es": "El costo de una cosa es la cantidad de vida que intercambias por ella; no la malgastes en perder el tiempo."
    },
    "author": {
      "fa": "هنری دیوید ثورو",
      "en": "Henry David Thoreau",
      "ar": "هنري ديفيد ثورو",
      "es": "Henry David Thoreau"
    }
  },
  {
    "id": "quote-50",
    "quote": {
      "fa": "عمل گرایی منظم، درمان قطعی تمام تردیدها و ترسهای ذهنی است.",
      "en": "Disciplined action is the decisive cure for all mental doubts and fears.",
      "ar": "العمل المنظم هو العلاج القاطع لجميع الشكوك والمخاوف الذهنية.",
      "es": "La acción disciplinada es la cura definitiva para todas las dudas y temores mentales."
    },
    "author": {
      "fa": "رالف والدو امرسون",
      "en": "Ralph Waldo Emerson",
      "ar": "رالف والدو إمرسون",
      "es": "Ralph Waldo Emerson"
    }
  }
];
