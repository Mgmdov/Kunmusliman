// ========== КОРАН v4 — ридер по страницам мусхафа (в стиле Sajda) ==========
(function(){
'use strict';
var S=[
{n:1,a:'الفاتحة',r:'Аль-Фатиха',c:7,t:'Мекканская'},{n:2,a:'البقرة',r:'Аль-Бакара',c:286,t:'Мединская'},
{n:3,a:'آل عمران',r:'Аль Имран',c:200,t:'Мединская'},{n:4,a:'النساء',r:'Ан-Ниса',c:176,t:'Мединская'},
{n:5,a:'المائدة',r:'Аль-Маида',c:120,t:'Мединская'},{n:6,a:'الأنعام',r:'Аль-Анам',c:165,t:'Мекканская'},
{n:7,a:'الأعراف',r:'Аль-Араф',c:206,t:'Мекканская'},{n:8,a:'الأنفال',r:'Аль-Анфаль',c:75,t:'Мединская'},
{n:9,a:'التوبة',r:'Ат-Тауба',c:129,t:'Мединская'},{n:10,a:'يونس',r:'Юнус',c:109,t:'Мекканская'},
{n:11,a:'هود',r:'Худ',c:123,t:'Мекканская'},{n:12,a:'يوسف',r:'Юсуф',c:111,t:'Мекканская'},
{n:13,a:'الرعد',r:'Ар-Раад',c:43,t:'Мединская'},{n:14,a:'ابراهيم',r:'Ибрахим',c:52,t:'Мекканская'},
{n:15,a:'الحجر',r:'Аль-Хиджр',c:99,t:'Мекканская'},{n:16,a:'النحل',r:'Ан-Нахль',c:128,t:'Мекканская'},
{n:17,a:'الإسراء',r:'Аль-Исра',c:111,t:'Мекканская'},{n:18,a:'الكهف',r:'Аль-Кахф',c:110,t:'Мекканская'},
{n:19,a:'مريم',r:'Марьям',c:98,t:'Мекканская'},{n:20,a:'طه',r:'Та Ха',c:135,t:'Мекканская'},
{n:21,a:'الأنبياء',r:'Аль-Анбия',c:112,t:'Мекканская'},{n:22,a:'الحج',r:'Аль-Хадж',c:78,t:'Мединская'},
{n:23,a:'المؤمنون',r:'Аль-Муминун',c:118,t:'Мекканская'},{n:24,a:'النور',r:'Ан-Нур',c:64,t:'Мединская'},
{n:25,a:'الفرقان',r:'Аль-Фуркан',c:77,t:'Мекканская'},{n:26,a:'الشعراء',r:'Аш-Шуара',c:227,t:'Мекканская'},
{n:27,a:'النمل',r:'Ан-Намль',c:93,t:'Мекканская'},{n:28,a:'القصص',r:'Аль-Касас',c:88,t:'Мекканская'},
{n:29,a:'العنكبوت',r:'Аль-Анкабут',c:69,t:'Мекканская'},{n:30,a:'الروم',r:'Ар-Рум',c:60,t:'Мекканская'},
{n:31,a:'لقمان',r:'Лукман',c:34,t:'Мекканская'},{n:32,a:'السجدة',r:'Ас-Саджда',c:30,t:'Мекканская'},
{n:33,a:'الأحزاب',r:'Аль-Ахзаб',c:73,t:'Мединская'},{n:34,a:'سبإ',r:'Саба',c:54,t:'Мекканская'},
{n:35,a:'فاطر',r:'Фатыр',c:45,t:'Мекканская'},{n:36,a:'يس',r:'Йа Син',c:83,t:'Мекканская'},
{n:37,a:'الصافات',r:'Ас-Саффат',c:182,t:'Мекканская'},{n:38,a:'ص',r:'Сад',c:88,t:'Мекканская'},
{n:39,a:'الزمر',r:'Аз-Зумар',c:75,t:'Мекканская'},{n:40,a:'غافر',r:'Гафир',c:85,t:'Мекканская'},
{n:41,a:'فصلت',r:'Фуссилят',c:54,t:'Мекканская'},{n:42,a:'الشورى',r:'Аш-Шура',c:53,t:'Мекканская'},
{n:43,a:'الزخرف',r:'Аз-Зухруф',c:89,t:'Мекканская'},{n:44,a:'الدخان',r:'Ад-Духан',c:59,t:'Мекканская'},
{n:45,a:'الجاثية',r:'Аль-Джасия',c:37,t:'Мекканская'},{n:46,a:'الأحقاف',r:'Аль-Ахкаф',c:35,t:'Мекканская'},
{n:47,a:'محمد',r:'Мухаммад',c:38,t:'Мединская'},{n:48,a:'الفتح',r:'Аль-Фатх',c:29,t:'Мединская'},
{n:49,a:'الحجرات',r:'Аль-Худжурат',c:18,t:'Мединская'},{n:50,a:'ق',r:'Каф',c:45,t:'Мекканская'},
{n:51,a:'الذاريات',r:'Аз-Зарият',c:60,t:'Мекканская'},{n:52,a:'الطور',r:'Ат-Тур',c:49,t:'Мекканская'},
{n:53,a:'النجم',r:'Ан-Наджм',c:62,t:'Мекканская'},{n:54,a:'القمر',r:'Аль-Камар',c:55,t:'Мекканская'},
{n:55,a:'الرحمن',r:'Ар-Рахман',c:78,t:'Мединская'},{n:56,a:'الواقعة',r:'Аль-Вакиа',c:96,t:'Мекканская'},
{n:57,a:'الحديد',r:'Аль-Хадид',c:29,t:'Мединская'},{n:58,a:'المجادلة',r:'Аль-Муджадала',c:22,t:'Мединская'},
{n:59,a:'الحشر',r:'Аль-Хашр',c:24,t:'Мединская'},{n:60,a:'الممتحنة',r:'Аль-Мумтахана',c:13,t:'Мединская'},
{n:61,a:'الصف',r:'Ас-Сафф',c:14,t:'Мединская'},{n:62,a:'الجمعة',r:'Аль-Джумуа',c:11,t:'Мединская'},
{n:63,a:'المنافقون',r:'Аль-Мунафикун',c:11,t:'Мединская'},{n:64,a:'التغابن',r:'Ат-Тагабун',c:18,t:'Мединская'},
{n:65,a:'الطلاق',r:'Ат-Талак',c:12,t:'Мединская'},{n:66,a:'التحريم',r:'Ат-Тахрим',c:12,t:'Мединская'},
{n:67,a:'الملك',r:'Аль-Мульк',c:30,t:'Мекканская'},{n:68,a:'القلم',r:'Аль-Калям',c:52,t:'Мекканская'},
{n:69,a:'الحاقة',r:'Аль-Хакка',c:52,t:'Мекканская'},{n:70,a:'المعارج',r:'Аль-Мааридж',c:44,t:'Мекканская'},
{n:71,a:'نوح',r:'Нух',c:28,t:'Мекканская'},{n:72,a:'الجن',r:'Аль-Джинн',c:28,t:'Мекканская'},
{n:73,a:'المزمل',r:'Аль-Муззаммиль',c:20,t:'Мекканская'},{n:74,a:'المدثر',r:'Аль-Муддассир',c:56,t:'Мекканская'},
{n:75,a:'القيامة',r:'Аль-Кияма',c:40,t:'Мекканская'},{n:76,a:'الانسان',r:'Аль-Инсан',c:31,t:'Мединская'},
{n:77,a:'المرسلات',r:'Аль-Мурсалят',c:50,t:'Мекканская'},{n:78,a:'النبإ',r:'Ан-Наба',c:40,t:'Мекканская'},
{n:79,a:'النازعات',r:'Ан-Назиат',c:46,t:'Мекканская'},{n:80,a:'عبس',r:'Абаса',c:42,t:'Мекканская'},
{n:81,a:'التكوير',r:'Ат-Таквир',c:29,t:'Мекканская'},{n:82,a:'الانفطار',r:'Аль-Инфитар',c:19,t:'Мекканская'},
{n:83,a:'المطففين',r:'Аль-Мутаффифин',c:36,t:'Мекканская'},{n:84,a:'الانشقاق',r:'Аль-Иншикак',c:25,t:'Мекканская'},
{n:85,a:'البروج',r:'Аль-Бурудж',c:22,t:'Мекканская'},{n:86,a:'الطارق',r:'Ат-Тарик',c:17,t:'Мекканская'},
{n:87,a:'الأعلى',r:'Аль-Аъля',c:19,t:'Мекканская'},{n:88,a:'الغاشية',r:'Аль-Гашия',c:26,t:'Мекканская'},
{n:89,a:'الفجر',r:'Аль-Фаджр',c:30,t:'Мекканская'},{n:90,a:'البلد',r:'Аль-Балад',c:20,t:'Мекканская'},
{n:91,a:'الشمس',r:'Аш-Шамс',c:15,t:'Мекканская'},{n:92,a:'الليل',r:'Аль-Лейль',c:21,t:'Мекканская'},
{n:93,a:'الضحى',r:'Ад-Духа',c:11,t:'Мекканская'},{n:94,a:'الشرح',r:'Аш-Шарх',c:8,t:'Мекканская'},
{n:95,a:'التين',r:'Ат-Тин',c:8,t:'Мекканская'},{n:96,a:'العلق',r:'Аль-Алак',c:19,t:'Мекканская'},
{n:97,a:'القدر',r:'Аль-Кадр',c:5,t:'Мекканская'},{n:98,a:'البينة',r:'Аль-Баййина',c:8,t:'Мединская'},
{n:99,a:'الزلزلة',r:'Аз-Зальзаля',c:8,t:'Мединская'},{n:100,a:'العاديات',r:'Аль-Адият',c:11,t:'Мекканская'},
{n:101,a:'القارعة',r:'Аль-Кариа',c:11,t:'Мекканская'},{n:102,a:'التكاثر',r:'Ат-Такасур',c:8,t:'Мекканская'},
{n:103,a:'العصر',r:'Аль-Аср',c:3,t:'Мекканская'},{n:104,a:'الهمزة',r:'Аль-Хумаза',c:9,t:'Мекканская'},
{n:105,a:'الفيل',r:'Аль-Филь',c:5,t:'Мекканская'},{n:106,a:'قريش',r:'Курайш',c:4,t:'Мекканская'},
{n:107,a:'الماعون',r:'Аль-Маун',c:7,t:'Мекканская'},{n:108,a:'الكوثر',r:'Аль-Каусар',c:3,t:'Мекканская'},
{n:109,a:'الكافرون',r:'Аль-Кяфирун',c:6,t:'Мекканская'},{n:110,a:'النصر',r:'Ан-Наср',c:3,t:'Мединская'},
{n:111,a:'المسد',r:'Аль-Масад',c:5,t:'Мекканская'},{n:112,a:'الإخلاص',r:'Аль-Ихлас',c:4,t:'Мекканская'},
{n:113,a:'الفلق',r:'Аль-Фалак',c:5,t:'Мекканская'},{n:114,a:'الناس',r:'Ан-Нас',c:6,t:'Мекканская'}
];
// Стартовые страницы сур (мусхаф Медины, 604 стр.). Это только запасной вариант: в первую очередь
// страница суры запрашивается у API и кэшируется, а ридер сам исправляет сдвиг на соседнюю страницу.
var SP=[1,2,50,77,106,128,151,177,187,208,221,235,249,255,262,267,282,293,305,312,322,332,342,350,359,367,377,385,396,404,411,415,418,428,434,440,446,453,458,467,477,483,489,496,499,502,507,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,566,568,570,572,574,575,577,578,580,582,583,585,586,587,587,589,590,591,591,592,593,594,595,595,596,596,597,597,598,598,599,599,600,600,601,601,601,602,602,602,603,603,603,604,604,604];
var FONTS=[
  {id:'hafs',n:'KFGQPC Hafs',c:"'KFGQPC Hafs','Amiri Quran',serif"},
  {id:'quran',n:'Amiri Quran',c:"'Kun Amiri Quran','Amiri Quran','Amiri',serif"},
  {id:'amiri',n:'Amiri',c:"'Kun Amiri','Amiri',serif"},
  {id:'scheherazade',n:'Scheherazade',c:"'Kun Scheherazade','Scheherazade New','Scheherazade',serif"}
];
var RECS=[
  {id:'ar.alafasy',n:'Мишари Альфасы',bit:128,ea:'Alafasy_128kbps'},
  {id:'ar.husary',n:'Махмуд аль-Хусари',bit:128,ea:'Husary_128kbps'},
  {id:'ar.abdurrahmaansudais',n:'Абдуррахман ас-Судайс',bit:192,ea:'Abdurrahmaan_As-Sudais_192kbps'},
  {id:'ar.minshawi',n:'Мухаммад аль-Миншави',bit:128,ea:'Minshawy_Murattal_128kbps'},
  {id:'ar.abdulbasitmurattal',n:'Абдуль-Басит (мурраттал)',bit:192,ea:'Abdul_Basit_Murattal_192kbps'},
  {id:'ar.yasseraldossari',n:'Ясир ад-Досари',ea:'Yasser_Ad-Dussary_128kbps'},
  {id:'ar.muhammadalluhaidan',n:'Мухаммад аль-Люхайдан',clip:true,base:'https://api.mp3quran.net/v4/recitations/muhammad-luhaidan/r1/surahs/'}
];
// Catalog from NextTokens/quranapi and original EveryAyah, MP3Quran, QuranicAudio providers.
// Preserve all seven existing reader IDs and exact timing/audio preference paths.
RECS=RECS.concat([{"id":"api.ghamadi","n":"Саад аль-Гамиди","ea":"Ghamadi_40kbps","ayahApi":"https://alfurqan.online/api/v1/audio/ghamadi/surah/{surah}/ayah/{ayah}"},{"id":"api.saood-ash-shuraym","n":"Сауд аш-Шурайм","ea":"Saood_ash-Shuraym_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/saood-ash-shuraym/surah/{surah}/ayah/{ayah}"},{"id":"api.nasser-alqatami","n":"Насир аль-Катами","ea":"Nasser_Alqatami_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/nasser-alqatami/surah/{surah}/ayah/{ayah}"},{"id":"api.abu-bakr-shatri","n":"Абу Бакр аш-Шатри","ea":"Abu_Bakr_Ash-Shaatree_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/abu-bakr-shatri/surah/{surah}/ayah/{ayah}"},{"id":"api.ahmed-al-ajamy","n":"Ахмад аль-Аджми","ea":"ahmed_ibn_ali_al_ajamy_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/ahmed-al-ajamy/surah/{surah}/ayah/{ayah}"},{"id":"api.hani-rifai","n":"Хани ар-Рифаи","ea":"Hani_Rifai_192kbps","ayahApi":"https://alfurqan.online/api/v1/audio/hani-rifai/surah/{surah}/ayah/{ayah}"},{"id":"api.muhammad-ayyoub","n":"Мухаммад Айюб","ea":"Muhammad_Ayyoub_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/muhammad-ayyoub/surah/{surah}/ayah/{ayah}"},{"id":"api.abdullaah-al-juhaynee","n":"Абдуллах Аввад аль-Джухани","ea":"Abdullaah_3awwaad_Al-Juhaynee_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/abdullaah-al-juhaynee/surah/{surah}/ayah/{ayah}"},{"id":"api.muhsin-al-qasim","n":"Абдуль-Мухсин аль-Касим","ea":"Muhsin_Al_Qasim_192kbps","ayahApi":"https://alfurqan.online/api/v1/audio/muhsin-al-qasim/surah/{surah}/ayah/{ayah}"},{"id":"api.salah-al-budair","n":"Салах аль-Будайр","ea":"Salah_Al_Budair_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/salah-al-budair/surah/{surah}/ayah/{ayah}"},{"id":"api.fares-abbad","n":"Фарис Аббад","ea":"Fares_Abbad_64kbps","ayahApi":"https://alfurqan.online/api/v1/audio/fares-abbad/surah/{surah}/ayah/{ayah}"},{"id":"api.abdullah-basfar","n":"Абдуллах Басфар","ea":"Abdullah_Basfar_192kbps","ayahApi":"https://alfurqan.online/api/v1/audio/abdullah-basfar/surah/{surah}/ayah/{ayah}"},{"id":"api.hudhaify","n":"Али аль-Хузайфи","ea":"Hudhaify_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/hudhaify/surah/{surah}/ayah/{ayah}"},{"id":"api.ali-jaber","n":"Али Джабир","ea":"Ali_Jaber_64kbps","ayahApi":"https://alfurqan.online/api/v1/audio/ali-jaber/surah/{surah}/ayah/{ayah}"},{"id":"api.muhammad-jibreel","n":"Мухаммад Джибриль","ea":"Muhammad_Jibreel_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/muhammad-jibreel/surah/{surah}/ayah/{ayah}"},{"id":"api.abdullah-matroud","n":"Абдуллах Матруд","ea":"Abdullah_Matroud_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/abdullah-matroud/surah/{surah}/ayah/{ayah}"},{"id":"api.mohammad-tablaway","n":"Мухаммад ат-Таблави","ea":"Mohammad_al_Tablaway_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/mohammad-tablaway/surah/{surah}/ayah/{ayah}"},{"id":"api.salaah-bukhatir","n":"Салах Абдуррахман Бухатир","ea":"Salaah_AbdulRahman_Bukhatir_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/salaah-bukhatir/surah/{surah}/ayah/{ayah}"},{"id":"api.ahmed-neana","n":"Ахмад Нуайна","ea":"Ahmed_Neana_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/ahmed-neana/surah/{surah}/ayah/{ayah}"},{"id":"api.muhammad-abdulkareem","n":"Мухаммад Абдуль-Карим","ea":"Muhammad_AbdulKareem_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/muhammad-abdulkareem/surah/{surah}/ayah/{ayah}"},{"id":"api.khalefa-al-tunaiji","n":"Халифа ат-Тунайджи","ea":"khalefa_al_tunaiji_64kbps","ayahApi":"https://alfurqan.online/api/v1/audio/khalefa-al-tunaiji/surah/{surah}/ayah/{ayah}"},{"id":"api.khaalid-al-qahtaanee","n":"Халид Абдуллах аль-Кахтани","ea":"Khaalid_Abdullaah_al-Qahtaanee_192kbps","ayahApi":"https://alfurqan.online/api/v1/audio/khaalid-al-qahtaanee/surah/{surah}/ayah/{ayah}"},{"id":"api.sahl-yassin","n":"Сахль Ясин","ea":"Sahl_Yassin_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/sahl-yassin/surah/{surah}/ayah/{ayah}"},{"id":"api.akram-alalaqimy","n":"Акрам аль-Алякими","ea":"Akram_AlAlaqimy_128kbps","ayahApi":"https://alfurqan.online/api/v1/audio/akram-alalaqimy/surah/{surah}/ayah/{ayah}"},{"id":"api.ibrahim-akhdar","n":"Ибрахим аль-Ахдар","ea":"Ibrahim_Akhdar_32kbps","ayahApi":"https://alfurqan.online/api/v1/audio/ibrahim-akhdar/surah/{surah}/ayah/{ayah}"},{"id":"api.mustafa-ismail","n":"Мустафа Исмаил","ea":"Mustafa_Ismail_48kbps","ayahApi":"https://alfurqan.online/api/v1/audio/mustafa-ismail/surah/{surah}/ayah/{ayah}"}]);
var DECK_FULL_SOURCES={"ar.yasseraldossari":["https://alfurqan.online/api/v1/surah-audio/yasser-ad-dussary/{surah}","https://cdn.mp3quran.net/audio/yasser-dosari/r1/{surah3}.mp3"],"ar.abdulbasitmurattal":["https://alfurqan.online/api/v1/surah-audio/abdul-basit-murattal/{surah}","https://download.quranicaudio.com/quran/abdul_basit_murattal/{surah3}.mp3"],"ar.husary":["https://alfurqan.online/api/v1/surah-audio/husary/{surah}","https://cdn.mp3quran.net/audio/mahmoud-husary/r1/{surah3}.mp3"],"ar.minshawi":["https://alfurqan.online/api/v1/surah-audio/minshawy-murattal/{surah}","https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/{surah3}.mp3"],"api.ghamadi":["https://alfurqan.online/api/v1/surah-audio/ghamadi/{surah}","https://cdn.mp3quran.net/audio/saad-ghamdi/r1/{surah3}.mp3"],"api.saood-ash-shuraym":["https://alfurqan.online/api/v1/surah-audio/saood-ash-shuraym/{surah}","https://cdn.mp3quran.net/audio/saud-shuraim/r1/{surah3}.mp3"],"api.nasser-alqatami":["https://alfurqan.online/api/v1/surah-audio/nasser-alqatami/{surah}","https://cdn.mp3quran.net/audio/nasser-qatami/r1/{surah3}.mp3"],"api.abu-bakr-shatri":["https://alfurqan.online/api/v1/surah-audio/abu-bakr-shatri/{surah}","https://download.quranicaudio.com/quran/abu_bakr_ash-shaatree/{surah3}.mp3"],"api.ahmed-al-ajamy":["https://alfurqan.online/api/v1/surah-audio/ahmed-al-ajamy/{surah}","https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/{surah3}.mp3"],"api.hani-rifai":["https://alfurqan.online/api/v1/surah-audio/hani-rifai/{surah}","https://download.quranicaudio.com/quran/rifai/{surah3}.mp3"],"api.muhammad-ayyoub":["https://alfurqan.online/api/v1/surah-audio/muhammad-ayyoub/{surah}","https://download.quranicaudio.com/quran/muhammad_ayyoob/{surah3}.mp3"],"api.abdullaah-al-juhaynee":["https://alfurqan.online/api/v1/surah-audio/abdullaah-al-juhaynee/{surah}","https://cdn.mp3quran.net/audio/abdullah-juhani/r1/{surah3}.mp3"],"api.muhsin-al-qasim":["https://alfurqan.online/api/v1/surah-audio/muhsin-al-qasim/{surah}","https://download.quranicaudio.com/quran/abdul_muhsin_alqasim/{surah3}.mp3"],"api.salah-al-budair":["https://alfurqan.online/api/v1/surah-audio/salah-al-budair/{surah}","https://download.quranicaudio.com/quran/salahbudair/{surah3}.mp3"],"api.fares-abbad":["https://alfurqan.online/api/v1/surah-audio/fares-abbad/{surah}","https://download.quranicaudio.com/quran/fares/{surah3}.mp3"],"api.abdullah-basfar":["https://alfurqan.online/api/v1/surah-audio/abdullah-basfar/{surah}","https://cdn.mp3quran.net/audio/abdullah-basfar/r1/{surah3}.mp3"],"api.hudhaify":["https://alfurqan.online/api/v1/surah-audio/hudhaify/{surah}","https://download.quranicaudio.com/quran/huthayfi/{surah3}.mp3"],"api.ali-jaber":["https://alfurqan.online/api/v1/surah-audio/ali-jaber/{surah}","https://download.quranicaudio.com/quran/ali_jaber/{surah3}.mp3"],"api.muhammad-jibreel":["https://alfurqan.online/api/v1/surah-audio/muhammad-jibreel/{surah}","https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/{surah3}.mp3"],"api.abdullah-matroud":["https://alfurqan.online/api/v1/surah-audio/abdullah-matroud/{surah}","https://download.quranicaudio.com/quran/abdullah_matroud/{surah3}.mp3"],"api.mohammad-tablaway":["https://alfurqan.online/api/v1/surah-audio/mohammad-tablaway/{surah}","https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/{surah3}.mp3"],"api.salaah-bukhatir":["https://alfurqan.online/api/v1/surah-audio/salaah-bukhatir/{surah}","https://download.quranicaudio.com/quran/salaah_bukhaatir/{surah3}.mp3"],"api.ahmed-neana":["https://alfurqan.online/api/v1/surah-audio/ahmed-neana/{surah}","https://cdn.mp3quran.net/audio/ahmad-naina/r1/{surah3}.mp3"],"api.muhammad-abdulkareem":["https://alfurqan.online/api/v1/surah-audio/muhammad-abdulkareem/{surah}","https://download.quranicaudio.com/quran/muhammad_abdulkareem/{surah3}.mp3"],"api.khalefa-al-tunaiji":["https://alfurqan.online/api/v1/surah-audio/khalefa-al-tunaiji/{surah}","https://cdn.mp3quran.net/audio/khalifa-tunaiji/r1/{surah3}.mp3"],"api.khaalid-al-qahtaanee":["https://alfurqan.online/api/v1/surah-audio/khaalid-al-qahtaanee/{surah}","https://download.quranicaudio.com/quran/khaalid_al-qahtaanee/{surah3}.mp3"],"api.sahl-yassin":["https://alfurqan.online/api/v1/surah-audio/sahl-yassin/{surah}","https://cdn.mp3quran.net/audio/sahl-yassin/r1/{surah3}.mp3"],"api.akram-alalaqimy":["https://alfurqan.online/api/v1/surah-audio/akram-alalaqimy/{surah}","https://cdn.mp3quran.net/audio/akram-alaqmi/r1/{surah3}.mp3"],"api.ibrahim-akhdar":["https://alfurqan.online/api/v1/surah-audio/ibrahim-akhdar/{surah}","https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/{surah3}.mp3"],"api.mustafa-ismail":["https://alfurqan.online/api/v1/surah-audio/mustafa-ismail/{surah}","https://download.quranicaudio.com/quran/mostafa_ismaeel/{surah3}.mp3"],"ar.alafasy":["https://cdn.mp3quran.net/audio/mishary-alafasy/r1/{surah3}.mp3","https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/{surah3}.mp3"],"ar.abdurrahmaansudais":["https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/{surah3}.mp3"],"ar.muhammadalluhaidan":["https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/{surah3}.mp3"]};
function deckFullUrls(id,s){return (DECK_FULL_SOURCES[id]||[]).map(function(url){return url.replace('{surah3}',p3(s)).replace('{surah}',String(s));});}
var BASES=['https://api.alquran.cloud/v1','https://alquran.api.alislam.ru/v1'];
var MAX_CACHED_PAGES=60;

// ---------- хранилище ----------
function lsGet(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
// These local values survive upgrades and interrupted writes. Treat their shape
// as untrusted; keep legitimate records, ignore invalid ones, and never inject
// a persisted string into numeric markup or a link.
function qrRecord(v){return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
function qrPageNumber(v){return Number.isInteger(v)&&v>=1&&v<=604;}
function qrSurahAyah(s,a){return Number.isInteger(s)&&s>=1&&s<=114&&Number.isInteger(a)&&a>=1&&a<=S[s-1].c;}
function qrPageList(k){var v=lsGet(k);return Array.isArray(v)?Array.from(new Set(v.filter(qrPageNumber))):[];}
function qrSurahPages(){var v=qrRecord(lsGet('qr_sp')),out={};for(var i=1;i<=114;i++)if(qrPageNumber(v[i]))out[i]=v[i];return out;}
function qrLast(){var v=qrRecord(lsGet('qr_last'));return qrPageNumber(v.p)&&qrSurahAyah(v.s,v.a)?{p:v.p,s:v.s,a:v.a}:null;}
function gs(){return qrRecord(lsGet('qr_s'));}
function ss(o){lsSet('qr_s',o);}
function setting(k,d){
  var s=gs(),v=s[k];if(v===undefined)return d;
  if(k==='fs'||k==='rusize'){var lo=k==='fs'?20:14,hi=k==='fs'?60:26;return typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,Math.round(v))):d;}
  if(k==='sp')return [1,1.25,1.5,.85].includes(v)?v:d;
  var choices={mode:['medina','mushaf','tr'],readerTheme:['auto','light','dark'],readerColor:['auto','emerald','gold','contrast'],spacing:['1.75','2.05','2.35','2.7']};
  if(Object.hasOwn(choices,k))return choices[k].includes(v)?v:d;
  if(k==='tr')return typeof v==='string'&&Object.hasOwn(EDITIONS,v)?v:d;
  if(k==='rec')return RECS.some(function(r){return r.id===v;})?v:d;
  if(k==='fi'||k==='medinaFont')return FONTS.some(function(f){return f.id===v;})||k==='medinaFont'&&v==='medina'?v:d;
  if(['auto','automark','follow','showar','showtr','tajweed','translit','tafsir','medinaLens'].includes(k))return typeof v==='boolean'?v:d;
  return v;
}
function putSetting(k,v){var s=gs();s[k]=v;ss(s);}
function getBM(){
  if(typeof st!=='undefined'&&st.context==='group')return [];
  var b=lsGet('qr_bm'),seen=new Set();if(!Array.isArray(b))return [];
  return b.filter(function(x){if(!x||!qrSurahAyah(x.s,x.a)||x.p!==undefined&&x.p!==0&&!qrPageNumber(x.p))return false;var key=x.s+':'+x.a;if(seen.has(key))return false;seen.add(key);return true;}).map(function(x){return {s:x.s,a:x.a,p:x.p||0,n:typeof x.n==='string'?x.n:surahName(x.s),t:Number.isFinite(x.t)?x.t:0};});
}
function isBM(s,a){return getBM().some(function(b){return b.s===s&&b.a===a;});}
function toggleBM(s,a,p){
  if(typeof st!=='undefined'&&st.context==='group')return false;
  var b=getBM(),i=b.findIndex(function(x){return x.s===s&&x.a===a;});
  if(i>=0){b.splice(i,1);lsSet('qr_bm',b);return false;}
  b.push({s:s,a:a,p:p||0,n:(S[s-1]||{}).r||'',t:Date.now()});lsSet('qr_bm',b);return true;
}

// ---------- утилиты ----------
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function cleanBase(t){return String(t??'').replace(/^\ufeff/,'').trim();}
function an(n){var d=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];return String(n).replace(/\d/g,function(c){return d[+c];});}
function p3(n){return ('00'+n).slice(-3);}
function fontCss(){var id=setting('mode','medina')==='medina'?setting('medinaFont','medina'):setting('fi','hafs');var f=FONTS.filter(function(x){return x.id===id;})[0]||FONTS[0];return f.c;}
function rec(){var id=setting('rec','ar.alafasy');return RECS.filter(function(r){return r.id===id;})[0]||RECS[0];}
function autoMarkAllowed(){return !P.deck&&window.kunWalletLegacyMutationAllowed?.()!==false&&st.context!=='juma'&&P.context!=='juma'&&st.context!=='group'&&P.context!=='group'&&!rec().full&&!rec().clip;}
var DIAC=/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g;
const RULES={h:['Хамзат аль-васл','Особенность соединения','tj-h'],s:['Непроизносимая буква','Буква не читается в данном соединении','tj-s'],l:['Лям шамсийя','Слияние звука лям','tj-l'],n:['Мадд естественный','Продление на два счёта','tj-n'],p:['Мадд допустимый','Продление по правилу','tj-p'],m:['Мадд обязательный','Удлинение по правилу','tj-m'],o:['Мадд необходимый','Удлинение по правилу','tj-o'],q:['Калькала','Отчётливый отрыв звука','tj-q'],i:['Иклаб','Преобразование звука нун в мим','tj-i'],f:['Ихфа шафави','Губное скрытие','tj-f'],w:['Идгам шафави','Губное слияние','tj-w'],g:['Гунна','Носовой звук','tj-g'],a:['Идгам с гунной','Слияние с носовым звуком','tj-a'],u:['Идгам без гунны','Слияние без носового звука','tj-u'],d:['Идгам мутаджанисайн','Слияние однородных букв','tj-d'],c:['Ихфа шафави','Губное скрытие с мим','tj-c'],b:['Идгам мутақарибайн','Слияние близких букв','tj-b']};
function colorUnits(t,tag=''){const units=[];for(const c of String(t)){if(/\p{M}/u.test(c)||c==='ـ'||c==='ٲ'){if(units.length){units[units.length-1].text+=c;if(tag&&!units[units.length-1].tag)units[units.length-1].tag=tag}else units.push({text:c,letter:'',tag});continue}const letter=/\p{L}/u.test(c)?c.replace(/ٱ/g,'ا').replace(/ى/g,'ي'):'';units.push({text:c,letter,tag})}return units}
function colored(tagged,base){const plain=cleanBase(base);if(!tagged)return esc(plain);const source=[];let last=0;const rx=/\[([a-z])(?::\d+)?\[([^\]]*)\]/gi;let m;
  const add=(part,rule='')=>{for(const u of colorUnits(part,rule)){if(!u.letter&&u.text&&/^[\p{M}ـٲ]+$/u.test(u.text)&&source.length){source[source.length-1].text+=u.text;if(rule&&!source[source.length-1].tag)source[source.length-1].tag=rule}else source.push(u)}};
  while((m=rx.exec(tagged))){add(tagged.slice(last,m.index));add(m[2],RULES[m[1]]?m[1]:'');last=rx.lastIndex}add(tagged.slice(last));
  const b=colorUnits(plain),a=source.filter(x=>x.letter),bl=b.filter(x=>x.letter);if(source.some(x=>/[\[\]]/.test(x.text))||a.map(x=>x.letter).join('')!==bl.map(x=>x.letter).join(''))return esc(plain);
  let i=0,html='',part='',active='';const flush=()=>{if(part)html+=active?'<span class="'+RULES[active][2]+'">'+esc(part)+'</span>':esc(part);part=''};
  for(const u of b){const rule=u.letter?a[i++].tag:'';if(rule!==active){flush();active=rule}part+=u.text}flush();return html}

function norm(w){return w.replace(DIAC,'').replace(/[\u0671\u0622\u0623\u0625]/g,'\u0627');}
// В тексте аята 1 издания quran-uthmani уже есть басмала: показываем её отдельной строкой, поэтому убираем из аята.
function stripBismillah(text){
  var w=text.split(' ');
  if(w.length>4&&norm(w.slice(0,4).join(' '))==='بسم الله الرحمن الرحيم')return w.slice(4).join(' ');
  return text;
}
var BISMILLAH='بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
function surahName(n){return (S[n-1]||{}).r||('Сура '+n);}
function juzStart(j){return j===1?1:2+20*(j-1);}

// ---------- API и кэш страниц ----------
function apiGet(path){
  var i=0;
  function next(){
    if(i>=BASES.length)return Promise.reject(new Error('network'));
    var base=BASES[i++];
    var ctrl=window.AbortController?new AbortController():null;
    var t=setTimeout(function(){if(ctrl)ctrl.abort();},12000);
    return fetch(base+path,ctrl?{signal:ctrl.signal}:undefined)
      .then(function(r){clearTimeout(t);if(!r.ok){var e=new Error('http '+r.status);e.status=r.status;throw e;}return r.json();})
      .then(function(j){if(j.code!==200||j.data==null){var e=new Error('api '+j.code);e.status=j.code;throw e;}return j.data;})
      .catch(function(e){clearTimeout(t);if(e&&e.status===404)throw e;return next();});
  }
  return next();
}
var mem={}, extraMem={};
var EDITIONS={'ru.kuliev':'Эльмир Кулиев','ru.osmanov':'Магомед-Нури Османов','ru.abuadel':'Абу Адель','ru.krachkovsky':'Игнатий Крачковский','ru.porokhova':'Валерия Порохова','ru.sablukov':'Гордий Саблуков'};
// Guard remote page identity using Medina page endpoints from quran-uthmani (Al Quran Cloud, 604 pages, 6236 ayahs).
// Only numeric identifiers are embedded; no religious text is modified.
var QR_PAGE_ENDS=Object.freeze([7,12,23,31,36,44,55,64,68,76,83,90,95,100,108,112,119,126,133,141,148,152,160,170,176,183,188,193,197,203,209,217,222,226,231,237,240,244,252,255,259,263,266,271,276,281,288,289,293,302,308,315,322,330,338,345,354,363,370,376,384,393,401,408,414,425,433,441,446,450,458,466,473,479,487,493,499,504,507,512,516,519,526,530,537,544,552,558,567,572,579,584,587,594,598,606,614,620,627,633,640,647,655,663,668,671,674,678,682,686,692,700,705,710,714,719,726,733,739,745,751,758,764,772,777,782,789,797,807,816,824,833,841,848,857,862,870,879,883,890,899,907,913,920,926,931,935,940,946,954,965,976,984,991,997,1005,1011,1021,1027,1035,1041,1049,1058,1074,1084,1091,1097,1103,1109,1113,1117,1124,1132,1141,1149,1160,1168,1176,1185,1193,1200,1205,1212,1221,1229,1235,1241,1248,1255,1261,1266,1271,1275,1282,1289,1296,1303,1307,1314,1321,1328,1334,1341,1346,1352,1357,1364,1370,1378,1384,1389,1397,1406,1417,1425,1434,1442,1452,1461,1470,1478,1485,1492,1501,1510,1518,1526,1535,1544,1554,1561,1570,1581,1590,1600,1610,1618,1626,1633,1639,1648,1659,1665,1674,1682,1691,1699,1707,1712,1720,1725,1735,1741,1749,1755,1760,1768,1774,1783,1792,1802,1817,1833,1853,1872,1892,1907,1915,1927,1935,1943,1955,1965,1973,1980,1988,1994,2003,2011,2019,2029,2036,2046,2056,2067,2078,2087,2095,2104,2115,2125,2133,2144,2155,2160,2167,2174,2185,2193,2201,2214,2223,2237,2250,2261,2275,2288,2301,2314,2326,2345,2360,2385,2399,2412,2424,2435,2446,2461,2473,2483,2493,2507,2518,2527,2540,2555,2564,2573,2584,2595,2600,2610,2618,2625,2633,2641,2650,2659,2667,2673,2690,2700,2715,2732,2747,2762,2777,2791,2801,2811,2818,2822,2827,2834,2844,2849,2852,2857,2866,2875,2887,2898,2910,2922,2932,2951,2971,2992,3015,3043,3068,3091,3115,3138,3159,3172,3181,3194,3203,3214,3222,3235,3247,3257,3265,3273,3280,3287,3295,3302,3311,3322,3329,3336,3346,3354,3363,3370,3378,3385,3392,3403,3414,3424,3433,3441,3450,3459,3469,3480,3488,3497,3503,3514,3523,3533,3539,3548,3555,3563,3568,3576,3583,3587,3595,3606,3613,3620,3628,3637,3645,3654,3663,3671,3678,3690,3698,3704,3717,3732,3745,3759,3775,3788,3812,3839,3864,3890,3914,3941,3970,3986,3996,4012,4031,4053,4063,4068,4079,4089,4098,4105,4114,4125,4132,4140,4149,4158,4166,4173,4182,4191,4199,4210,4218,4229,4238,4247,4256,4264,4272,4282,4287,4294,4303,4316,4323,4335,4347,4358,4372,4385,4398,4414,4432,4453,4473,4486,4495,4505,4515,4524,4530,4538,4545,4556,4564,4574,4583,4592,4598,4606,4611,4616,4623,4630,4645,4665,4681,4705,4726,4749,4766,4784,4810,4828,4852,4873,4895,4917,4941,4968,4995,5029,5055,5078,5086,5093,5099,5104,5110,5115,5125,5129,5135,5142,5150,5155,5161,5168,5177,5185,5192,5199,5208,5217,5222,5229,5236,5241,5253,5267,5286,5313,5331,5357,5385,5414,5429,5447,5460,5475,5494,5512,5542,5570,5596,5616,5641,5672,5702,5727,5758,5800,5829,5854,5882,5909,5931,5963,5993,6016,6043,6072,6098,6125,6137,6155,6176,6193,6207,6221,6236]);
var QR_SURAH_ENDS=[];S.reduce(function(sum,x){sum+=x.c;QR_SURAH_ENDS.push(sum);return sum;},0);
function qrVerseIdentity(n,s,a){return Number.isInteger(n)&&Number.isInteger(s)&&s>=1&&s<=114&&Number.isInteger(a)&&a>=1&&a<=S[s-1].c&&n===(s===1?0:QR_SURAH_ENDS[s-2])+a;}
function qrPageBounds(p){return Number.isInteger(p)&&p>=1&&p<=604?[p===1?1:QR_PAGE_ENDS[p-2]+1,QR_PAGE_ENDS[p-1]]:null;}
function qrValidateRemotePage(page,data,edition){
  var bounds=qrPageBounds(page);if(!bounds||!data||data.number!==page||data.edition?.identifier!==edition||!Array.isArray(data.ayahs)||data.ayahs.length!==bounds[1]-bounds[0]+1)return false;
  return data.ayahs.every(function(a,i){return a&&a.page===page&&a.number===bounds[0]+i&&qrVerseIdentity(a.number,a.surah?.number,a.numberInSurah)&&typeof a.text==='string'&&a.text.trim()!=='';});
}
function qrValidateCachedModel(page,m){
  var bounds=qrPageBounds(page);if(!bounds||!m||m.page!==page||!Array.isArray(m.ayahs)||!m.ayahs.length)return false;
  var first=m.ayahs[0]?.n,last=m.ayahs[m.ayahs.length-1]?.n;if(!Number.isInteger(first)||!Number.isInteger(last))return false;
  // Old records without an edition are tolerated only when all supplied identities agree with this page.
  // Current cache always includes edition and must contain the entire canonical page.
  if(first<bounds[0]||last>bounds[1]||(typeof m.edition==='string'&&(first!==bounds[0]||last!==bounds[1])))return false;
  return m.ayahs.every(function(a,i){return a&&a.n===first+i&&qrVerseIdentity(a.n,a.s,a.a)&&typeof a.t==='string'&&a.t.trim()!=='';});
}

function extraEdition(page,ed){
  var k=page+':'+ed;
  if(extraMem[k])return extraMem[k];
  var promise=apiGet('/page/'+page+'/'+ed).then(function(d){
    if(!qrValidateRemotePage(page,d,ed))throw Error('invalid supplemental Quran page');
    var map={};(d.ayahs||[]).forEach(function(a){map[a.surah.number+':'+a.numberInSurah]=a.text;});return map;
  }).catch(function(){delete extraMem[k];return null;});
  extraMem[k]=promise;
  if(Object.keys(extraMem).length>40)delete extraMem[Object.keys(extraMem)[0]];
  return promise;
}
var supplementalEpoch=0;
function loadSupplemental(m){
  if(!m||m.localReadOnly)return;
  var token=++supplementalEpoch, eds=[];
  if(setting('mode','medina')==='medina')return;
  if(setting('tajweed',true))eds.push('quran-tajweed');
  if(setting('mode','medina')==='tr'){
    if(setting('translit',false))eds.push('ru.transliteration');
    if(setting('tafsir',false))eds.push('ru.kuliev-alsaadi');
    if(setting('showtr',true)&&setting('tr','ru.kuliev')!==(m.edition||'ru.kuliev'))eds.push(setting('tr','ru.kuliev'));
  }
  if(!eds.length)return;
  Promise.all(eds.map(function(ed){return extraEdition(m.page,ed).then(function(map){return [ed,map]})})).then(function(rows){
    if(token!==supplementalEpoch||st.data!==m||st.view!=='page')return;
    m.extras=m.extras||{};
    var added=false;rows.forEach(function(row){if(row[1]){m.extras[row[0]]=row[1];added=true;}});
    if(!added)return;
    // Do not discard the just-restored ayah focus when optional colors or
    // translations repaint the page before its initial scroll has happened.
    var focused=body()?.querySelector('.qr-ay.focus');
    renderPage(focused?{s:+focused.dataset.s,a:+focused.dataset.a}:null,true);
  });
}
function extraText(m,a,ed){return m.extras&&m.extras[ed]&&m.extras[ed][a.s+':'+a.a]||'';}
function readerTheme(){var t=setting('readerTheme','auto');return t==='light'||t==='dark'?t:(document.body.classList.contains('theme-light')?'light':'dark');}
function applyReaderPrefs(){var o=overlay();if(!o)return;o.dataset.readerTheme=readerTheme();o.dataset.readerColor=setting('readerColor','auto');o.style.setProperty('--qr-ar-font',fontCss());o.style.setProperty('--qr-ru-size',Math.max(14,Math.min(26,+setting('rusize',17)))+'px');o.style.setProperty('--qr-ar-line',setting('spacing','2.05')); }

function cacheSave(m){
  mem[m.page]=m;
  var ok=lsSet('qrp_'+m.page,m);
  var idx=qrPageList('qr_pidx');
  idx=idx.filter(function(x){return x!==m.page;});idx.push(m.page);
  while(idx.length>MAX_CACHED_PAGES){try{localStorage.removeItem('qrp_'+idx.shift());}catch(e){}}
  if(!ok){while(idx.length>5&&!lsSet('qrp_'+m.page,m)){try{localStorage.removeItem('qrp_'+idx.shift());}catch(e){}}}
  lsSet('qr_pidx',idx);
}
function fetchTranslation(page){
  var ed=setting('tr','ru.kuliev');
  return apiGet('/page/'+page+'/'+ed).catch(function(e){
    if(!(e&&e.status===404))throw e;
    // редакция с таким кодом не найдена — берём первый русский перевод из списка API
    return apiGet('/edition/language/ru').then(function(list){
      var pick=(list||[]).filter(function(x){return x.type==='translation'&&x.format==='text';})[0];
      if(!pick)throw new Error('no ru edition');
      putSetting('tr',pick.identifier);
      return apiGet('/page/'+page+'/'+pick.identifier);
    });
  });
}
function buildModel(page,ar,tr){
  if(!qrValidateRemotePage(page,ar,'quran-uthmani'))throw Error('invalid Quran page identity');
  if(tr&&!qrValidateRemotePage(page,tr,setting('tr','ru.kuliev')))tr=null;
  var ru={};
  if(tr&&tr.ayahs)tr.ayahs.forEach(function(a){ru[a.number]=a.text;});
  var ays=(ar.ayahs||[]).map(function(a){return {s:a.surah.number,a:a.numberInSurah,n:a.number,t:a.text,j:a.juz,sj:!!a.sajda,ru:ru[a.number]||''};});
  return {page:page,ayahs:ays,hasTr:!!(tr&&tr.ayahs&&tr.ayahs.length),edition:tr&&tr.edition&&tr.edition.identifier||setting('tr','ru.kuliev')};
}
function getPage(page){
  if(qrValidateCachedModel(page,mem[page]))return Promise.resolve(mem[page]);
  var c=lsGet('qrp_'+page);
  if(qrValidateCachedModel(page,c)){mem[page]=c;return Promise.resolve(c);}
  return Promise.all([
    apiGet('/page/'+page+'/quran-uthmani'),
    fetchTranslation(page).catch(function(){return null;})
  ]).then(function(r){
    var m=buildModel(page,r[0],r[1]);
    if(!m.ayahs.length)throw new Error('empty page');
    cacheSave(m);return m;
  });
}
// The bundled, unchanged Medina 1405H layout already contains all 604 pages.
// Use its page/verse identifiers only to enable read-only display when the
// online edition is unavailable. The original component draws the exact
// bundled Arabic lines; this fallback never constructs an edition, caches
// an API model, or supplies unverified text/coverage to any reward/audio path.
var localMedinaManifest=null,localMedinaShards={};
var LOCAL_MEDINA_BASE='js/vendor/madina-lib/assets/db/v2/Madina-1405H/';
function localMedinaJSON(file){return fetch(LOCAL_MEDINA_BASE+file).then(function(r){if(!r.ok)throw Error('local Medina data unavailable');return r.json();});}
function checkedMedinaManifest(){
  if(!localMedinaManifest)localMedinaManifest=localMedinaJSON('manifest.json').then(function(m){
    if(m.version!==2||m.layout!=='1405H'||m.n_pages!==604||m.content_hash!=='c26846ab0809'||m.pages?.length!==604||m.juz?.length!==30||m.suras?.length!==114||m.suras.some(function(x,i){return x[1]!==S[i].c+2;}))throw Error('local Medina manifest mismatch');
    return m;
  }).catch(function(e){localMedinaManifest=null;throw e;});
  return localMedinaManifest;
}
function localMedinaShard(j){
  if(!localMedinaShards[j])localMedinaShards[j]=localMedinaJSON('juz-'+('0'+(j+1)).slice(-2)+'.json').then(function(d){
    if(d.j!==j||!Array.isArray(d.d))throw Error('local Medina shard mismatch');
    return d.d.filter(function(row){return row[1]>=2;}).map(function(row){
      if(!Array.isArray(row[3])||!row[3].length||row[3].some(function(part){return typeof part.t!=='string';}))throw Error('local Medina verse mismatch');
      return [row[0],row[1],row[2]];
    });
  }).catch(function(e){delete localMedinaShards[j];throw e;});
  return localMedinaShards[j];
}
function localMedinaPage(page){
  return checkedMedinaManifest().then(function(m){
    var range=m.pages[page-1],items=[],needed=[],offset=0;
    if(!Array.isArray(range)||range.length!==4||!range.every(Number.isInteger)||range[0]<0||range[2]>=114||range[0]>range[2])throw Error('invalid local Medina page');
    function juzFor(si,idx){var j=0;for(var k=0;k<m.juz.length;k++){var x=m.juz[k];if(x[0]<si||x[0]===si&&x[1]<=idx)j=k;else break;}return j;}
    for(var si=0;si<S.length;si++){
      if(si>=range[0]&&si<=range[2]){
        var first=Math.max(2,si===range[0]?range[1]:2),last=Math.min(S[si].c+1,si===range[2]?range[3]:S[si].c+1);
        for(var ix=first;ix<=last;ix++){
          var j=juzFor(si,ix);if(!needed.includes(j))needed.push(j);
          items.push({s:si+1,a:ix-1,n:offset+ix-1,j:j+1,t:'',ru:'',sj:false});
        }
      }
      offset+=S[si].c;
    }
    if(!items.length||offset!==6236)throw Error('empty local Medina page');
    return Promise.all(needed.map(localMedinaShard)).then(function(shards){
      var rows=shards.flatMap(function(d){return d.filter(function(row){return row[2]===page;});});
      if(rows.length!==items.length||rows.some(function(row,k){var a=items[k];return row[0]!==a.s-1||row[1]!==a.a+1;}))throw Error('local Medina verse mismatch');
      return {page:page,ayahs:items,hasTr:false,localReadOnly:true};
    });
  });
}
function getReaderPage(page){
  var c=mem[page]||lsGet('qrp_'+page);
  if(qrValidateCachedModel(page,c))return getPage(page);
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return localMedinaPage(page);
  return getPage(page).catch(function(e){return localMedinaPage(page).catch(function(){throw e;});});
}
function ensureTranslation(m){
  if(m.localReadOnly)return Promise.reject(Error('translation unavailable offline'));
  if(m.hasTr)return Promise.resolve(m);
  var ed=setting('tr','ru.kuliev');
  return fetchTranslation(m.page).then(function(tr){
    // Unlike the initial page load, this request arrives later, after the
    // user may have changed editions. Never attach a mismatched translation.
    if(ed!==setting('tr','ru.kuliev')||!qrValidateRemotePage(m.page,tr,ed))throw Error('invalid Quran translation identity');
    var ru={};tr.ayahs.forEach(function(a){ru[a.number]=a.text;});
    m.ayahs.forEach(function(a){a.ru=ru[a.n]||a.ru;});
    m.hasTr=true;m.edition=ed;cacheSave(m);return m;
  });
}
window.khatmSurahStart = n => qrSurahPages()[n] || SP[n-1] || 1;
function resolveSurahPage(n){
  var c=qrSurahPages();
  if(c[n])return Promise.resolve(c[n]);
  return apiGet('/ayah/'+n+':1').then(function(d){if(!qrPageNumber(d?.page))throw Error('invalid Quran page');c[n]=d.page;lsSet('qr_sp',c);return d.page;}).catch(function(){return SP[n-1]||1;});
}

// ---------- состояние ----------
var st={view:'home',tab:'surahs',page:1,data:null,navTok:0,sheet:null,query:'',context:'main'};
var P={q:[],i:-1,urlIdx:0,page:1,context:'main',deck:false,deckHold:false};
var au=null,audioDeck=false,audioDirect=false;
var deckVolume=Number(setting('deckVolume',1));if(!Number.isFinite(deckVolume))deckVolume=1;deckVolume=Math.max(0,Math.min(1,deckVolume));
var playEpoch=0,sleepUntil=0,sleepTick=null,sleepMenuOpen=false,miniExpanded=false,miniAudioFailed=false,miniAudible=false;
var clipRetry=null,clipAttempts=0,clipSeq=0,clipWaiting=false,lastPrefetch='';
var histPushed=false,skipPop=false;

function $(id){return document.getElementById(id);}
function overlay(){return $('qrOverlay');}
function body(){return $('qrBody');}
function toast(t){
  if(typeof window.kunNotify==='function'){window.kunNotify(String(t));return;}
  var o=overlay();if(!o){try{if(typeof window.showNotification==='function')window.showNotification(t);}catch(e){}return;}
  var el=document.createElement('div');el.className='qr-toast';el.textContent=t;o.appendChild(el);
  setTimeout(function(){el.classList.add('out');},1800);setTimeout(function(){if(el.parentNode)el.remove();},2200);
}

// ---------- оболочка ----------
function buildShell(){
  var old=overlay();if(old)old.remove();
  document.body.classList.add('qr-open');
  var o=document.createElement('div');o.id='qrOverlay';o.className='qr-overlay';
  if(window.kunWalletLegacyMutationAllowed?.()===false&&window.kunWalletManagedReader?.active()){o.dataset.managedQuran='true';o.style.zIndex='2147483641';}
  o.innerHTML=
    '<div class="qr-bg"></div>'+
    '<div class="qr-app">'+
      '<div class="qr-top" id="qrTop"></div>'+
      '<div class="qr-body" id="qrBody"></div>'+
      '<div class="qr-player" id="qrPlayer" hidden></div>'+
      '<div class="qr-bottom" id="qrBottom"></div><button class="qr-medina-exit" data-act="close" aria-label="Выйти из Корана"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H5v16h5M9 12h12m-4-4 4 4-4 4"/></svg></button><button class="qr-medina-gear" data-act="settings" aria-label="Настройки чтения"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m9.7 2-.6 2.4-1.6.9-2.4-.7L3 8.2l1.8 1.7v2.2L3 13.8l2.1 3.6 2.4-.7 1.6.9.6 2.4h4.2l.6-2.4 1.6-.9 2.4.7 2.1-3.6-1.8-1.7V9.9l1.8-1.7-2.1-3.6-2.4.7-1.6-.9-.6-2.4Z"/></svg></button><button class="qr-medina-folio" id="qrMedinaFolio" data-act="jump" aria-label="Перейти к странице"></button><button class="qr-exit-focus" data-act="exit-focus">Показать управление</button>'+
    '</div>'+
    '<div class="qr-sheet-wrap" id="qrSheetWrap" hidden><div class="qr-sheet-dim" data-act="sheet-close"></div><div class="qr-sheet" id="qrSheet"></div></div>';
  document.body.appendChild(o);
  applyReaderPrefs();
  o.addEventListener('click',onClick);
  o.addEventListener('input',onInput);
  o.addEventListener('change',onChange);
  var b=body(),sx=0,sy=0,t0=0;
  b.addEventListener('touchstart',function(e){var t=e.touches[0];sx=t.clientX;sy=t.clientY;t0=Date.now();},{passive:true});
  b.addEventListener('touchend',function(e){
    if(st.view!=='page'||st.sheet||setting('mode','medina')==='medina')return;
    var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;
    if(Date.now()-t0<700&&Math.abs(dx)>70&&Math.abs(dy)<45){go(st.page+(dx<0?1:-1));}
  },{passive:true});
  requestAnimationFrame(function(){o.classList.add('active');});
  if(!histPushed){try{history.pushState({qr:1},'');histPushed=true;}catch(e){}}
  return o;
}
function closeQR(fromPop){
  cleanupMedina();
  st.navTok++;supplementalEpoch++;
  if(st.context==='group'){window.returnToGroupKhatm?.();stopAudio();st.group=null;st.context='main';}
  else if(!(au&&P.i>=0&&!au.paused))stopAudio();
  document.body.classList.remove('qr-open');
  var o=overlay();
  if(o){o.classList.add('closing');setTimeout(function(){if(o.parentNode)o.remove();renderMini();},250);}
  if(histPushed&&!fromPop){histPushed=false;skipPop=true;try{history.back();}catch(e){skipPop=false;}}
  else histPushed=false;
}
window._qClose=function(){closeQR(false);};
window.kunWalletReaderClose=function(){if(overlay()?.dataset.managedQuran==='true'){stopAudio();closeQR(false);}};
window.kunWalletReaderRefresh=function(){if(overlay()?.dataset.managedQuran==='true')renderBottom();};
window.addEventListener('popstate',function(){
  if(skipPop){skipPop=false;return;}
  if(!overlay())return;
  histPushed=false;
  if(st.sheet){closeSheet();try{history.pushState({qr:1},'');histPushed=true;}catch(e){}return;}
  if(st.view==='page'&&(st.context==='juma'||st.context==='group')){closeQR(true);return;}
  if(st.view==='page'){showHome();try{history.pushState({qr:1},'');histPushed=true;}catch(e){}return;}
  closeQR(true);
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&overlay()){if(overlay().classList.contains('qr-focus')){overlay().classList.remove('qr-focus');return;}if(st.sheet)closeSheet();else if(st.view==='page')showHome();else closeQR(false);}
});

// ---------- шапка и нижняя панель ----------
function renderTop(){
  var t=$('qrTop');if(!t)return;var full=st.view==='page';overlay().classList.toggle('qr-medina-full',full);if($('qrMedinaFolio')){$('qrMedinaFolio').textContent=String(st.page||1);$('qrMedinaFolio').setAttribute('aria-label','Перейти к странице '+(st.page||1));}
  var back='<button class="qr-ic qr-back" data-act="close" aria-label="Закрыть">'+miniIcon('back')+'</button>';
  var gear='<button class="qr-ic" data-act="settings" aria-label="Настройки чтения">Aa</button>';
  if(st.view==='home'){
    t.innerHTML='<div class="qr-headline">'+back+'<div class="qr-top-title"><b>Священный Коран</b><small>القرآن الكريم</small></div>'+gear+'</div>';
    return;
  }
  var m=st.data,names=[],seen={};
  if(m)m.ayahs.forEach(function(a){if(!seen[a.s]){seen[a.s]=1;names.push(surahName(a.s));}});
  var juz=m&&m.ayahs[0]?m.ayahs[0].j:'';
  var mode=setting('mode','medina');
  t.innerHTML='<div class="qr-headline">'+back+
    '<div class="qr-top-title"><b>'+esc(names.join(' · ')||'Коран')+'</b><small>Джуз '+esc(juz)+' · стр. '+st.page+(st.context==='juma'?' · вне хатма':st.context==='group'?' · групповой хатм':'')+'</small></div>'+
    '<span class="qr-page-badge">'+st.page+'</span></div>';
  updateMiniStatus();
}
function khatmPage(){var k=window.userData&&window.userData.khatm;return k?Math.max(1,Math.min(604,Math.trunc(Number(k.currentPage)||1))):0;}
function renderBottom(){
  var b=$('qrBottom');if(!b)return;
  if(st.view!=='page'){b.innerHTML='';b.hidden=true;return;}
  b.hidden=false;
  if(st.data?.localReadOnly){b.innerHTML='<button data-act="read" aria-label="Офлайн: отметка прочтения недоступна" class="qr-read-quick" disabled><span>Офлайн</span></button>';return;}
  var managed=window.kunWalletLegacyMutationAllowed?.()===false, managedReader=window.kunWalletManagedReader, group=st.context==='group';
  var input={page:st.page,model:st.loadedTok===st.navTok?st.data:null,context:st.context,group:st.group};
  var state=managed&&(st.context==='main'&&!managedReader?.group||group&&managedReader?.group)
    ?managedReader?.readerState(input):!managed&&group?window.groupKhatmReaderState?.(st.page,st.group):null;
  var rp=st.context==='juma'?(st.jumaPages||[]):managed||group?[]:qrPageList('qr_readpages'),kp=st.context==='main'&&!managedReader?.group?khatmPage():0;
  var done=state?state.done:rp.includes(st.page)&&(kp!==st.page||window.checkKhatmCooldown?.());
  var label=group?(done?'Зачтено в группе':'Зачесть в группе'):done?'✓ Страница прочитана':(kp===st.page?'✓ Прочитал страницу · хатм +1':'✓ Прочитал страницу');
  var readTitle=group?(done?'Зачтено в группе':'Зачесть в группе'):done?'Прочитано':'Прочитал';
  b.innerHTML='<button data-act="read" aria-label="'+esc(label)+'" class="qr-read-quick '+(done?'done':'')+'">'+miniIcon('check')+'<span>'+esc(readTitle)+'</span></button>';
  if(group||managed&&st.context==='main'){var read=b.querySelector('[data-act="read"]');if(read)read.disabled=!state?.ready||state.done||st.loadedTok!==st.navTok||st.data?.page!==st.page;}

}
function readingActions(){
  if(st.view!=='page')return '';
  var kp=st.context==='main'?khatmPage():0,a=P.i>=0&&P.q[P.i],playing=a&&au&&!au.paused&&!clipWaiting;
  return '<h3 class="qr-setting-title">Страница</h3><div class="qr-setting-group qr-settings-page-actions">'+
    '<div class="qr-page-actions-nav">'+
    '<button data-act="prev" class="qr-btn ghost" aria-label="Предыдущая страница" '+(st.page<=1?'disabled':'')+'>'+miniIcon('back')+'</button>'+
    '<button data-act="jump" class="qr-btn ghost" aria-label="Перейти к странице '+st.page+'">Стр. '+st.page+' / 604</button>'+
    '<button data-act="next" class="qr-btn ghost" aria-label="Следующая страница" '+(st.page>=604?'disabled':'')+'>'+miniIcon('chevron')+'</button></div>'+
    '<button class="qr-btn ghost" data-act="play"'+(st.data?.localReadOnly?' disabled':'')+'>'+miniIcon(playing?'pause':'play')+' '+(playing?'Пауза':a?'Воспроизвести':'Слушать')+'</button>'+
    '<button class="qr-btn ghost" data-act="home">'+miniIcon('list')+' Оглавление</button>'+
    (st.context==='group'?'':'<button class="qr-btn ghost" data-act="open-bookmarks">'+miniIcon('bookmark')+' Закладки</button>')+
    '<button class="qr-btn ghost" data-act="tajweed">Таджвид</button>'+
    (kp&&kp!==st.page?'<button class="qr-btn ghost" data-act="goto-khatm">Позиция хатма · стр. '+kp+'</button>':'')+
    '<button class="qr-btn ghost" data-act="close">Выйти из Корана</button></div>';
}
// ---------- главный экран ----------
function showHome(){
  cleanupMedina();if(body())body().classList.remove('qr-medina-body');
  if(st.context==='juma'||st.context==='group'){closeQR(false);return;}
  st.navTok++;supplementalEpoch++;
  if(overlay())overlay().classList.remove('qr-focus');
  st.view='home';st.sheet=null;
  var w=$('qrSheetWrap');if(w)w.hidden=true;
  renderTop();renderBottom();renderHome();
}
function renderHome(){
  var b=body();if(!b)return;
  var last=qrLast(),h='';
  var k=window.userData?.khatm,managed=window.kunWalletManagedReader;
  if(st.context==='main'&&managed?.group!==true&&window.kunWalletLegacyMutationAllowed?.()===false&&k?.currentPage&&window.userData?.walletKhatmState)last={p:k.currentPage,s:k.currentSura,a:k.currentAyah};
  if(last&&qrPageNumber(last.p)&&qrSurahAyah(last.s,last.a)){
    h+='<button class="qr-continue" data-act="goto-ayah" data-p="'+last.p+'" data-s="'+last.s+'" data-a="'+last.a+'"><span>Продолжить чтение</span><b>'+esc(surahName(last.s))+' · аят '+last.a+'</b><small>страница '+last.p+'</small></button>';
  }
  var kp=khatmPage();
  if(kp)h+='<button class="qr-khatm-card" data-act="open-page" data-p="'+kp+'">📖 Мой хатм: страница '+kp+' из 604 <i>Открыть</i></button>';
  h+='<div class="qr-tabs"><button data-act="tab-surahs" class="'+(st.tab==='surahs'?'on':'')+'">Суры</button><button data-act="tab-juz" class="'+(st.tab==='juz'?'on':'')+'">Джузы</button><button data-act="tab-bm" class="'+(st.tab==='bm'?'on':'')+'">Закладки</button></div>';
  if(st.tab==='surahs')h+='<input id="qrSearch" class="qr-search" type="search" placeholder="Название, номер суры или 2:255" value="'+esc(st.query)+'" autocomplete="off"><div id="qrList">'+surahListHtml(st.query)+'</div>';
  else if(st.tab==='juz')h+=juzListHtml();
  else h+=bookmarksHtml();
  b.innerHTML=h;b.scrollTop=0;
}
function unlockedSurahs(){var u=window.userData&&window.userData.unlockedSurahs;return Array.isArray(u)?u:[];}
function surahListHtml(q){
  q=(q||'').trim().toLowerCase();
  var m=q.match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/),h='',un=unlockedSurahs(),cache=qrSurahPages();
  if(m){
    var s=+m[1],a=+m[2];
    if(s>=1&&s<=114&&a>=1&&a<=S[s-1].c)h+='<button class="qr-item qr-item-go" data-act="goto-ayah" data-s="'+s+'" data-a="'+a+'"><span class="qr-num">'+s+':'+a+'</span><span class="qr-item-main"><b>Перейти к аяту</b><small>'+esc(surahName(s))+', аят '+a+'</small></span></button>';
    else h+='<div class="qr-empty">Такого аята нет</div>';
    return h;
  }
  S.forEach(function(x){
    if(q&&!(x.r.toLowerCase().indexOf(q)>=0||x.a.indexOf(q)>=0||String(x.n)===q))return;
    h+='<button class="qr-item" data-act="open-surah" data-n="'+x.n+'"><span class="qr-num">'+x.n+'</span><span class="qr-item-main"><b>'+esc(x.r)+'</b><small>'+x.t+' · '+x.c+' аятов · стр. '+(cache[x.n]||SP[x.n-1])+'</small></span><span class="qr-item-ar">'+(un.indexOf(x.n)>=0?'<i class="qr-chk" title="Карточка получена">✓</i>':'')+esc(x.a)+'</span></button>';
  });
  return h||'<div class="qr-empty">Ничего не найдено</div>';
}
function juzListHtml(){
  var h='<div class="qr-grid">';
  for(var j=1;j<=30;j++)h+='<button class="qr-juz" data-act="open-page" data-p="'+juzStart(j)+'"><b>'+j+'</b><small>Джуз · стр. '+juzStart(j)+'</small></button>';
  return h+'</div>';
}
function bookmarksHtml(){
  var b=getBM().slice().sort(function(x,y){return y.t-x.t;});
  if(!b.length)return '<div class="qr-empty">Закладок пока нет<br><small>Нажмите на аят и выберите «Закладка»</small></div>';
  return b.map(function(x){
    return '<div class="qr-item qr-bm"><button class="qr-bm-main" data-act="goto-ayah" data-s="'+x.s+'" data-a="'+x.a+'"'+(x.p?' data-p="'+x.p+'"':'')+'><span class="qr-num">'+x.s+':'+x.a+'</span><span class="qr-item-main"><b>'+esc(x.n||surahName(x.s))+'</b><small>аят '+x.a+(x.p?' · стр. '+x.p:'')+'</small></span></button><button class="qr-bm-del" data-act="bm-del" data-s="'+x.s+'" data-a="'+x.a+'" aria-label="Удалить">✕</button></div>';
  }).join('');
}

// ---------- страница мусхафа ----------
function showLoading(text){
  cleanupMedina();
  var b=body();if(!b)return;
  b.innerHTML='<div class="qr-loading"><div class="qr-spin"></div><div>'+(text||'Загрузка…')+'</div></div>';
}
function showError(p,e){
  cleanupMedina();if(body())body().classList.remove('qr-medina-body');
  var b=body();if(!b)return;
  var cached=qrPageList('qr_pidx').length;
  b.innerHTML='<div class="qr-error"><div class="qr-error-ico">✦</div><div>Не удалось загрузить страницу '+p+'</div><small>'+(e&&e.message==='network'?'Нет соединения с сервером Корана.':esc(e&&e.message||''))+(cached?' Уже прочитанные страницы ('+cached+') доступны без интернета.':'')+'</small><button class="qr-btn" data-act="retry" data-p="'+p+'">Повторить</button><button class="qr-btn ghost" data-act="home">К оглавлению</button></div>';
}
function has(m,f){return m.ayahs.some(function(a){return a.s===f.s&&a.a===f.a;});}
function go(p,opts){
  if(medinaState?.lens)dismissMedinaLens(medinaState,true);
  opts=opts||{};
  p=Math.max(1,Math.min(604,p|0));
  if(!opts.keepAudio&&!(P.i>=0&&P.q[P.i]&&P.q[P.i].full))stopAudio();
  st.view='page';st.sheet=null;
  var w=$('qrSheetWrap');if(w)w.hidden=true;
  var tok=++st.navTok;
  if(!opts.hops&&!opts.carryMedina){renderTop();renderBottom();showLoading();}
  return (opts.readerModel?.page===p?Promise.resolve(opts.readerModel):getReaderPage(p)).then(function(m){
    if(tok!==st.navTok)return;
    var f=opts.focus;
    if(f&&!has(m,f)&&(opts.hops||0)<3){
      var first=m.ayahs[0],last=m.ayahs[m.ayahs.length-1];
      var dir=(last.s<f.s||(last.s===f.s&&last.a<f.a))?1:((first.s>f.s||(first.s===f.s&&first.a>f.a))?-1:0);
      if(dir&&p+dir>=1&&p+dir<=604){
        var o2={};for(var k in opts)o2[k]=opts[k];o2.hops=(opts.hops||0)+1;o2.keepAudio=true;
        return go(p+dir,o2);
      }
    }
    st.page=p;st.data=m;st.loadedTok=tok;
    if(!m.localReadOnly)saveLast(m,f);
    renderTop();renderBottom();renderPage(f);loadSupplemental(m);
    if(!m.localReadOnly&&p<604)getPage(p+1).catch(function(){});
    if(!m.localReadOnly&&setting('mode','medina')==='tr'&&!m.hasTr)ensureTranslation(m).then(function(){if(st.data===m&&setting('mode','medina')==='tr')renderPage();}).catch(function(){});
  }).catch(function(e){if(tok===st.navTok){if(opts.carryMedina&&medinaState){medinaState.busy=false;medinaState.carry=null;clearBookCurl(medinaState);toast('Не удалось загрузить страницу');}else showError(p,e);}});
}
function saveLast(m,f){
  if(st.context==='juma'||st.context==='group'||window.kunWalletLegacyMutationAllowed?.()===false)return;
  var a=f&&has(m,f)?f:m.ayahs[0];
  lsSet('qr_last',{p:m.page,s:a.s,a:a.a,t:Date.now()});
}
function banner(s){
  var x=S[s-1]||{};
  return '<div class="qr-banner"><div class="qr-banner-ar">سورة '+esc(x.a)+'</div><div class="qr-banner-ru">'+esc(x.r)+' · '+esc(x.t)+' · '+x.c+' аятов</div></div>'+(s!==9&&s!==1?'<div class="qr-bism">'+BISMILLAH+'</div>':'');
}
var medinaState=null;
function medinaFontId(){return setting('medinaFont','medina');}
function isFixedMedina(){return medinaFontId()==='medina'&&(+setting('fs',40)||40)<=40;}
function medinaFlowHtml(m){
  var h='',open=false;
  m.ayahs.forEach(function(a){
    if(a.a===1){if(open){h+='</p>';open=false;}h+=banner(a.s);}
    if(!open){h+='<p class="qr-flow">';open=true;}
    var text=(a.a===1&&a.s!==1)?stripBismillah(a.t):a.t;
    h+='<span class="qr-ay'+(isBM(a.s,a.a)?' bm':'')+'" data-s="'+a.s+'" data-a="'+a.a+'" data-n="'+a.n+'">'+esc(cleanBase(text))+' <span class="qr-end">'+(a.sj?'۩ ':'')+'۝'+an(a.a)+'</span></span> ';
  });
  return h+(open?'</p>':'');
}
// Magnify the exact visible Medinan plate, without another data request,
// custom-element re-render, text conversion, or any reading/reward callbacks.
function medinaLensGeometry(source,x,y,size,zoom,outer,sampleY=y){
  return {left:x-outer/2,top:y-outer-22,tx:size/2-(x-source.left)*zoom,ty:size/2-(sampleY-source.top)*zoom};
}
// Sample one rendered line earlier while the floating glass stays above the
// actual finger. Only sampling is bounded to the real page, not lens placement.
function medinaLensSampleY(source,rect,y,fixed){
  var rows=Array.from(source.querySelectorAll(fixed?'quran-madina-html-line':'.qr-flow'));
  var gap=0;
  if(fixed){
    var centers=rows.map(function(row){var r=row.getBoundingClientRect();return r.top+r.height/2;});
    if(centers.length>1){
      var nearest=centers.reduce(function(best,center,i){return Math.abs(center-y)<Math.abs(centers[best]-y)?i:best;},0);
      gap=nearest>0?centers[nearest]-centers[nearest-1]:centers[1]-centers[0];
    }
  }else if(rows.length){
    var distance=function(row){var r=row.getBoundingClientRect();return Math.max(r.top-y,0,y-r.bottom);};
    var line=rows.reduce(function(best,row){return distance(row)<distance(best)?row:best;},rows[0]);
    gap=parseFloat(getComputedStyle(line).lineHeight)*(rect.height/source.offsetHeight);
  }
  if(!Number.isFinite(gap)||gap<0)gap=0;
  return Math.max(rect.top,Math.min(rect.bottom,y-gap));
}
function medinaLensSource(state){
  var panel=state.track.querySelector('.qr-medina-panel[data-page="'+state.page+'"]');
  if(!panel||panel.getAttribute('aria-hidden')==='true')return null;
  var source=panel.querySelector(state.fixed?'quran-madina-html':'.qr-medina-flow');
  if(!source||!source.offsetWidth||!source.offsetHeight||state.fixed&&!source.querySelector('quran-madina-html-line')||!source.childNodes.length)return null;
  return source;
}
function dismissMedinaLens(state,suppress){
  var lens=state.lens;if(!lens)return;state.lens=null;clearTimeout(lens.timer);
  if(lens.frame)cancelAnimationFrame(lens.frame);
  if(lens.node)lens.node.remove();
  if(lens.active){if(suppress)state.suppress=performance.now()+350;state.drag=null;try{if(state.stage.hasPointerCapture?.(lens.id))state.stage.releasePointerCapture(lens.id);}catch(_){}}
}
function moveMedinaLens(state,x,y){
  var l=state.lens;if(!l?.active)return;l.x=x;l.y=y;
  if(l.frame)return;
  l.frame=requestAnimationFrame(function(){
    l.frame=0;if(state.lens!==l||medinaState!==state||!l.source.isConnected)return;
    var r=l.source.getBoundingClientRect(),size=l.size,z=l.zoom;
    var sampleY=medinaLensSampleY(l.source,r,l.y,state.fixed);
    var g=medinaLensGeometry(r,l.x,l.y,size,z,l.node.offsetWidth,sampleY);
    l.node.style.transform='translate3d('+g.left+'px,'+g.top+'px,0)';
    l.copy.style.transform='translate3d('+g.tx+'px,'+g.ty+'px,0) scale('+(r.width/l.source.offsetWidth*z)+','+(r.height/l.source.offsetHeight*z)+')';
  });
}
function beginMedinaLens(state,e){
  if(!setting('medinaLens',true)||window.getSelection?.()?.isCollapsed===false)return;
  if(e.pointerType!=='touch'&&e.pointerType!=='pen'||!e.target.closest?.('.qr-medina-fit')||e.target.closest('button,a,input,select,textarea,[role="button"],[data-act]'))return;
  var source=medinaLensSource(state);if(!source)return;
  var r=source.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  var l={id:e.pointerId,x:e.clientX,y:e.clientY,source,active:false,node:null,frame:0};state.lens=l;
  l.timer=setTimeout(function(){
    if(!setting('medinaLens',true)||medinaState!==state||state.lens!==l||state.busy||st.sheet||state.drag?.active||medinaLensSource(state)!==source)return dismissMedinaLens(state,false);
    var bounds=state.stage.getBoundingClientRect(),size=Math.floor(Math.min(174,bounds.width-8,bounds.height-8));if(size<80)return dismissMedinaLens(state,false);
    var lens=document.createElement('div'),copy=document.createElement('div'),computed=getComputedStyle(source);
    // A neutral host holding cloned *rendered* line nodes, not a second
    // <quran-madina-html> element (whose connectedCallback would fetch/render).
    lens.className='qr-medina-lens';lens.setAttribute('aria-hidden','true');lens.inert=true;
    copy.className='qr-medina-lens-copy'+(state.fixed?' qr-medina-lens-fixed':' qr-medina-flow');
    copy.setAttribute('dir','rtl');copy.setAttribute('lang','ar');copy.inert=true;
    copy.style.cssText=source.style.cssText;copy.style.setProperty('position','absolute','important');
    copy.style.setProperty('margin','0','important');copy.style.setProperty('top','0','important');copy.style.setProperty('left','0','important');copy.style.setProperty('right','auto','important');
    copy.style.boxSizing=computed.boxSizing;copy.style.width=computed.width;copy.style.height=computed.height;
    copy.style.display=computed.display;copy.style.flexDirection=computed.flexDirection;copy.style.alignItems=computed.alignItems;copy.style.justifyContent=computed.justifyContent;
    copy.style.fontFamily=computed.fontFamily;copy.style.fontSize=computed.fontSize;copy.style.fontWeight=computed.fontWeight;copy.style.lineHeight=computed.lineHeight;copy.style.color=computed.color;
    copy.style.direction=computed.direction;copy.style.letterSpacing=computed.letterSpacing;copy.style.whiteSpace=computed.whiteSpace;
    copy.style.setProperty('--medina-line-gap',computed.getPropertyValue('--medina-line-gap'));
    copy.style.setProperty('--medina-flow-line',computed.getPropertyValue('--medina-flow-line'));
    source.childNodes.forEach(function(n){copy.appendChild(n.cloneNode(true));});
    copy.querySelectorAll('[id]').forEach(function(n){n.removeAttribute('id');});
    copy.querySelectorAll('.qr-ay').forEach(function(n){n.classList.remove('qr-ay');n.classList.add('qr-lens-ay');n.removeAttribute('data-n');n.removeAttribute('data-s');n.removeAttribute('data-a');});
    lens.style.width=size+'px';lens.style.height=size+'px';lens.appendChild(copy);overlay().appendChild(lens);
    l.active=true;l.node=lens;l.copy=copy;l.size=size;l.zoom=1.8;state.drag=null;
    try{state.stage.setPointerCapture(l.id);}catch(_){}
    moveMedinaLens(state,l.x,l.y);
  },440);
}
function cleanupMedina(){
  if(!medinaState)return;
  dismissMedinaLens(medinaState,true);medinaState.lensAbort?.abort();
  medinaState.observer&&medinaState.observer.disconnect();
  medinaState.resize&&medinaState.resize.disconnect();
  if(medinaState.timer)clearTimeout(medinaState.timer);
  if(medinaState.curlFrame)cancelAnimationFrame(medinaState.curlFrame);
  medinaState=null;
}
function renderMedina(focus){
  var b=body(),m=st.data;if(!b||!m)return;
  var fixed=!!m.localReadOnly||isFixedMedina(),old=medinaState;
  if(old&&old.fixed===fixed&&b.contains(old.stage)){
    if(old.page===st.page){old.model=m;old.focus=focus;old.sync();markPlaying(false);return;}
    if(Math.abs(old.page-st.page)===1&&old.carry===st.page){
      // Promote the exact neighbouring DOM node; don't detach/remount the visible page.
      var delta=st.page-old.page;
      dismissMedinaLens(old,true);clearBookCurl(old);
      old.track.style.transition='none';
      if(delta===1){old.track.lastElementChild.remove();old.track.prepend(old.panel(st.page+1));}
      else{old.track.firstElementChild.remove();old.track.append(old.panel(st.page-1));}
      old.page=st.page;old.model=m;old.focus=focus;old.carry=null;old.busy=false;old.drag=null;
      old.track.style.transform='translateX(0px)';
      Array.from(old.track.children).forEach(function(panel){if(+panel.dataset.page===st.page)panel.removeAttribute('aria-hidden');else panel.setAttribute('aria-hidden','true');});
      old.sync();markPlaying(false);return;
    }
  }
  cleanupMedina();b.classList.add('qr-medina-body');b.scrollTop=0;
  b.innerHTML='<div class="qr-medina-stage"><div class="qr-medina-track"></div></div>';
  var stage=b.firstElementChild,track=stage.firstElementChild;
  var state={page:st.page,model:m,focus:focus,fixed:fixed,stage:stage,track:track,drag:null,busy:false,suppress:0,timer:null,observer:null,resize:null,carry:null,curlFrame:null,curlProgress:0,curlDirection:0};
  medinaState=state;
  state.panel=function(p){
    var panel=document.createElement('section');panel.className='qr-medina-panel';panel.dataset.page=p;
    if(p!==st.page)panel.setAttribute('aria-hidden','true');
    if(p<1||p>604)return panel;
    if(fixed)panel.innerHTML='<div class="qr-medina-fit"><div class="qr-medina-surface"><quran-madina-html page="'+p+'" headless="true" actions="none" quotes="no" lang="ar"></quran-madina-html></div></div>';
    else{
      panel.innerHTML='<div class="qr-medina-fit qr-medina-reflow"><div class="qr-medina-flow" dir="rtl"></div></div>';
      function fill(data){if(medinaState!==state)return;panel.querySelector('.qr-medina-flow').innerHTML=medinaFlowHtml(data);panel.dataset.ready='true';state.fit&&state.fit();}
      if(p===st.page)fill(state.model);else getPage(p).then(fill).catch(function(){panel.dataset.ready='error';});
    }
    return panel;
  };
  [st.page+1,st.page,st.page-1].forEach(function(p){track.appendChild(state.panel(p));});
  function fit(){
    if(medinaState!==state)return;
    var size=Math.max(20,Math.min(60,+setting('fs',40)||40)),spacing=setting('spacing','2.05');
    var gap={'1.75':0,'2.05':1.6,'2.35':4,'2.7':7}[spacing]??1.6;
    if(!fixed){
      track.querySelectorAll('.qr-medina-flow').forEach(function(el){
        var box=el.parentElement;var px=Math.max(14,Math.min(42,box.clientWidth/15.4376)*size/40);
        el.style.fontFamily=fontCss();el.style.fontSize=px+'px';el.style.setProperty('--medina-flow-line',spacing);
      });
      return;
    }
    track.querySelectorAll('quran-madina-html').forEach(function(el){
      var surface=el.parentElement,box=surface.parentElement;if(!el.querySelector('quran-madina-html-line'))return;
      el.style.setProperty('--medina-line-gap',gap+'px');
      var w=el.offsetWidth,h=el.offsetHeight;if(!w||!h||!box.clientWidth||!box.clientHeight)return;
      var base=box.clientWidth/w,scale=Math.min(base,base*size/40);
      if(box.clientWidth>600)scale=Math.min(2.4*size/40,scale);
      var width=Math.min(box.clientWidth,Math.ceil(w*scale)),height=Math.ceil(h*scale);
      surface.style.width=width+'px';surface.style.height=height+'px';surface.style.marginBlockStart=Math.max(0,(box.clientHeight-height)/2)+'px';
      el.style.transform='scale('+scale+')';
    });
  }
  state.fit=fit;
  state.sync=function(){
    if(medinaState!==state)return;
    var current=track.querySelector('.qr-medina-panel[data-page="'+state.page+'"]'),map={};
    state.model.ayahs.forEach(function(a){map[a.s+':'+a.a]=a;});
    if(current)current.querySelectorAll('.quran-madina-html-part').forEach(function(part){
      var match=Array.from(part.classList).map(function(c){return c.match(/^quran-madina-html-(\d{3})-(\d{3})$/);}).find(Boolean);
      if(!match)return;var ay=map[(+match[1])+':'+(+match[2])];if(!ay)return;
      part.classList.add('qr-ay');part.dataset.s=ay.s;part.dataset.a=ay.a;part.dataset.n=ay.n;part.classList.toggle('bm',isBM(ay.s,ay.a));
    });
    if(current){current.querySelectorAll('.qr-ay').forEach(function(el){el.classList.toggle('bm',isBM(+el.dataset.s,+el.dataset.a));});
      var f=state.focus;if(f){var el=current.querySelector('.qr-ay[data-s="'+f.s+'"][data-a="'+f.a+'"]');if(el){state.focus=null;el.classList.add('focus');setTimeout(function(){el.classList.remove('focus');},2000);}}}
    fit();
  };
  state.observer=new MutationObserver(function(){state.sync();markPlaying(false);});
  state.observer.observe(track,{childList:true,subtree:true});
  if(window.ResizeObserver){state.resize=new ResizeObserver(fit);state.resize.observe(stage);}
  document.fonts&&document.fonts.ready.then(fit);
  state.sync();
  state.ready=function(p){var tile=track.querySelector('.qr-medina-panel[data-page="'+p+'"]');return !!tile&&(fixed?!!tile.querySelector('quran-madina-html-line'):tile.dataset.ready==='true');};
  state.lensAbort=new AbortController();
  document.addEventListener('pointerdown',function(e){if(state.lens&&e.pointerId!==state.lens.id){dismissMedinaLens(state,true);state.drag=null;}},{capture:true,signal:state.lensAbort.signal});
  document.addEventListener('selectionchange',function(){if(state.lens&&window.getSelection?.()?.isCollapsed===false)dismissMedinaLens(state,true);},{signal:state.lensAbort.signal});
  stage.addEventListener('pointerdown',function(e){
    if(state.busy||st.sheet||e.button!==0||!e.isPrimary)return;
    state.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),dx:0,active:false};
    beginMedinaLens(state,e);
  });
  stage.addEventListener('pointermove',function(e){
    if(state.lens?.active){if(e.pointerId===state.lens.id){if(e.cancelable)e.preventDefault();moveMedinaLens(state,e.clientX,e.clientY);}return;}
    var d=state.drag;if(!d||d.id!==e.pointerId)return;var dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(state.lens&&Math.hypot(dx,dy)>8)dismissMedinaLens(state,false);
    if(!d.active){
      if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){state.drag=null;return;}
      if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)*1.25)return;
      var candidate=state.page+(dx>0?1:-1);
      if(candidate<1||candidate>604||!state.ready(candidate))return;
      d.active=true;d.delta=dx>0?1:-1;d.yRatio=Math.max(.15,Math.min(.85,(d.y-stage.getBoundingClientRect().top)/stage.clientHeight));
      try{stage.setPointerCapture(e.pointerId);}catch(_){}
    }
    d.dx=dx;if(e.cancelable)e.preventDefault();
    var travel=Math.max(0,dx*d.delta);
    drawBookCurl(state,d.delta,Math.min(1,travel/stage.clientWidth),d.yRatio);
  });
  function release(e,cancel){
    if(state.lens?.id===e.pointerId){var wasActive=state.lens.active;dismissMedinaLens(state,wasActive);if(wasActive)return;}
    var d=state.drag;if(!d||d.id!==e.pointerId)return;state.drag=null;if(!d.active)return;state.suppress=performance.now()+350;
    var travel=Math.max(0,d.dx*d.delta),v=travel/Math.max(1,performance.now()-d.t),enough=travel>stage.clientWidth*.22||travel>45&&v>.4;
    if(!cancel&&enough&&st.page+d.delta>=1&&st.page+d.delta<=604)medinaMove(d.delta);
    else{state.busy=true;animateBookCurl(state,d.delta,0,180,function(){clearBookCurl(state);state.busy=false;});}
  }
  stage.addEventListener('pointerup',function(e){release(e,false);});
  stage.addEventListener('pointercancel',function(e){release(e,true);});
  stage.addEventListener('lostpointercapture',function(e){if(state.lens?.id===e.pointerId)release(e,true);});
  stage.addEventListener('touchmove',function(e){if(state.lens?.active&&e.touches.length===1&&e.cancelable)e.preventDefault();},{passive:false});
  stage.addEventListener('touchstart',function(e){if(e.touches.length>1&&state.lens){dismissMedinaLens(state,true);state.drag=null;}},{passive:true});
  stage.addEventListener('scroll',function(){if(state.lens)dismissMedinaLens(state,true);},true);
  stage.addEventListener('contextmenu',function(e){if(state.lens?.active){if(state.fixed){e.preventDefault();e.stopPropagation();}else dismissMedinaLens(state,true);}},true);
  stage.addEventListener('click',function(e){if(state.busy||performance.now()<state.suppress){e.preventDefault();e.stopPropagation();}},true);
}
// Existing three preloaded plates; neighbour moves underneath the currently
// visible leaf. Mirrored geometry for both directions without mirrored text.
function clearBookCurl(s){
  if(!s)return;
  if(s.curlFrame){cancelAnimationFrame(s.curlFrame);s.curlFrame=null;}
  s.curlProgress=0;s.curlDirection=0;s.curlY=.5;
  s.stage.classList.remove('qr-leaf-curling');
  s.track.style.transform='translateX(0px)';s.track.style.transition='none';
  Array.from(s.track.children).forEach(function(panel){panel.classList.remove('qr-leaf-front','qr-leaf-under');panel.style.removeProperty('transform');panel.style.removeProperty('clip-path');panel.style.removeProperty('-webkit-clip-path');});
  if(s.ribbon)s.ribbon.hidden=true;
}
function drawBookCurl(s,delta,progress,yRatio){
  if(medinaState!==s||!s.ready(s.page+delta))return;
  progress=Math.max(0,Math.min(1,progress));s.curlProgress=progress;s.curlDirection=delta;s.curlY=yRatio||s.curlY||.5;
  var stage=s.stage,w=stage.clientWidth,h=stage.clientHeight;
  var front=s.track.querySelector('[data-page="'+s.page+'"]'),under=s.track.querySelector('[data-page="'+(s.page+delta)+'"]');
  if(!front||!under||!w||!h)return;
  if(!s.ribbon){s.ribbon=document.createElement('div');s.ribbon.className='qr-leaf-ribbon';s.ribbon.setAttribute('aria-hidden','true');stage.appendChild(s.ribbon);}
  stage.classList.add('qr-leaf-curling');
  front.classList.add('qr-leaf-front');under.classList.add('qr-leaf-under');
  under.style.transform='translateX('+(delta*w)+'px)';
  var bend=Math.sin(progress*Math.PI)*Math.min(38,w*.10),slant=(.5-s.curlY)*2*bend;
  var cut=progress*w,top=Math.max(0,Math.min(w,cut+slant)),bottom=Math.max(0,Math.min(w,cut-slant));
  var poly=delta===1?'polygon('+top+'px 0,100% 0,100% 100%,'+bottom+'px 100%)':'polygon(0 0,'+(w-top)+'px 0,'+(w-bottom)+'px 100%,0 100%)';
  front.style.clipPath=poly;front.style.webkitClipPath=poly;
  var foldWidth=Math.sin(Math.PI*progress)*Math.min(60,w*.17),foldX=delta===1?cut: w-cut;
  var ribbon=s.ribbon;ribbon.hidden=progress<.005||progress>.995;ribbon.dataset.direction=String(delta);
  ribbon.style.width=foldWidth+'px';ribbon.style.left=(foldX-(delta===1?foldWidth:0))+'px';
  ribbon.style.transform='skewY('+(delta===1?slant:-slant)/Math.max(h,1)*90+'deg)';
  ribbon.style.opacity=String(Math.min(1,progress*9,(1-progress)*9));
}
function animateBookCurl(s,delta,goal,duration,callback){
  if(s.curlFrame)cancelAnimationFrame(s.curlFrame);
  var from=s.curlDirection===delta?s.curlProgress:0,begin=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function step(now){if(medinaState!==s)return;var t=reduced?1:Math.min(1,(now-begin)/duration),ease=1-Math.pow(1-t,3);drawBookCurl(s,delta,from+(goal-from)*ease,s.curlY);if(t<1)s.curlFrame=requestAnimationFrame(step);else{s.curlFrame=null;callback&&callback();}}
  s.curlFrame=requestAnimationFrame(step);
}
function medinaMove(delta){
  var s=medinaState;if(!s||s.page!==st.page)return false;
  if(s.busy||s.page+delta<1||s.page+delta>604)return true;
  dismissMedinaLens(s,true);s.busy=true;var target=s.page+delta;
  var revert=function(){if(medinaState!==s)return;animateBookCurl(s,delta,0,180,function(){clearBookCurl(s);s.busy=false;s.carry=null;toast('Страница ещё загружается. Попробуйте снова.');});};
  getReaderPage(target).then(function(model){
    if(medinaState!==s)return;
    // Reflow pages require the online text edition: never synthesize one to turn a leaf.
    if(model.localReadOnly&&!s.fixed){go(target,{readerModel:model});return;}
    var start=Date.now();
    function settle(){
      if(medinaState!==s)return;
      if(!s.ready(target)){if(Date.now()-start>3000){revert();return;}s.timer=setTimeout(settle,40);return;}
      s.fit();
      animateBookCurl(s,delta,1,Math.max(190,460*(1-(s.curlProgress||0))),function(){
        if(medinaState!==s)return;s.carry=target;if(model.localReadOnly)go(target,{carryMedina:true,readerModel:model});else go(target,{carryMedina:true});
      });
    }
    settle();
  }).catch(revert);
  return true;
}
function renderPage(focus,keepScroll){
  var b=body(),m=st.data;if(!b||!m)return;
  if(m.localReadOnly){renderMedina(focus);return;}
  if(setting('mode','medina')==='medina'){renderMedina(focus);return;}
  cleanupMedina();b.classList.remove('qr-medina-body');
  var oldScroll=b.scrollTop,mode=setting('mode','medina'),fs=setting('fs',40),h='',open=false,tr=mode==='tr';
  var bm=getBM();
  m.ayahs.forEach(function(a){
    if(a.a===1){if(open){h+='</p>';open=false;}h+=banner(a.s);}
    var text=(a.a===1&&a.s!==1)?stripBismillah(a.t):a.t;
    var cls='qr-ay'+(bm.some(function(x){return x.s===a.s&&x.a===a.a;})?' bm':'');
    var end='<span class="qr-end">'+(a.sj?'۩ ':'')+'۝'+an(a.a)+'</span>';
    var ar=setting('tajweed',true)?colored(extraText(m,a,'quran-tajweed'),text):esc(cleanBase(text));
    var translation=setting('tr','ru.kuliev')===(m.edition||'ru.kuliev')?a.ru:extraText(m,a,setting('tr','ru.kuliev'));
    if(tr){
      if(open){h+='</p>';open=false;}
      h+='<div class="'+cls+' qr-blk" data-s="'+a.s+'" data-a="'+a.a+'" data-n="'+a.n+'"><div class="qr-verse-meta"><span>'+a.s+':'+a.a+'</span><button data-act="verse-actions" data-s="'+a.s+'" data-a="'+a.a+'" aria-label="Действия для аята '+a.a+'">⋯</button></div>'+
      (setting('showar',true)?'<div class="qr-ar">'+ar+' '+end+'</div>':'')+
      (setting('showtr',true)?'<div class="qr-ru">'+(translation?esc(translation):'<span class="qr-muted">Перевод недоступен или загружается…</span>')+'</div>':'')+
      (setting('translit',false)&&extraText(m,a,'ru.transliteration')?'<div class="qr-ru qr-supplement">'+esc(extraText(m,a,'ru.transliteration'))+'</div>':'')+
      (setting('tafsir',false)&&extraText(m,a,'ru.kuliev-alsaadi')?'<div class="qr-ru qr-supplement"><b>Тафсир ас-Саади</b> '+esc(extraText(m,a,'ru.kuliev-alsaadi'))+'</div>':'')+'</div>';
    }else{
      if(!open){h+='<p class="qr-flow">';open=true;}
      h+='<span class="'+cls+'" data-s="'+a.s+'" data-a="'+a.a+'" data-n="'+a.n+'">'+ar+' '+end+'</span> ';
    }
  });
  if(open)h+='</p>';
  h+='<div class="qr-pageno">'+an(st.page)+'</div>';
  b.innerHTML='<div class="qr-page '+(tr?'qr-by-verse':'qr-mushaf')+'" style="font-family:'+fontCss()+';font-size:'+fs+'px">'+h+'</div>';
  b.scrollTop=keepScroll?oldScroll:0;
  if(focus){
    var el=b.querySelector('.qr-ay[data-s="'+focus.s+'"][data-a="'+focus.a+'"]');
    if(el){el.classList.add('focus');setTimeout(function(){try{el.scrollIntoView({block:'center'});}catch(e){}},30);setTimeout(function(){el.classList.remove('focus');},2600);}
  }
  markPlaying(!keepScroll);
}

// ---------- действия с аятом ----------
function openSheet(html){
  var w=$('qrSheetWrap'),s=$('qrSheet');if(!w||!s)return;
  s.classList.remove('qr-settings-sheet');s.innerHTML=html;w.hidden=false;st.sheet=true;
  requestAnimationFrame(function(){w.classList.add('show');});
}
function closeSheet(){
  var w=$('qrSheetWrap');if(!w)return;
  w.classList.remove('show');st.sheet=null;
  setTimeout(function(){if(!st.sheet)w.hidden=true;},200);
}
function findAyah(s,a){return st.data&&st.data.ayahs.filter(function(x){return x.s===s&&x.a===a;})[0];}
function sheetTranslation(m,ay,ed){return (m.edition||'ru.kuliev')===ed?ay.ru||'':extraText(m,ay,ed);}
function ayahSheet(s,a){
  if(st.data?.localReadOnly){toast('Без интернета: перевод и действия с аятом недоступны');return;}
  var ay=findAyah(s,a);if(!ay)return;
  var bm=isBM(s,a),m=st.data,ed=setting('tr','ru.kuliev'),ru=sheetTranslation(m,ay,ed);
  openSheet(
    '<div class="qr-sheet-h"><b>'+esc(surahName(s))+'</b><span>аят '+a+' · стр. '+st.page+'</span></div>'+
    '<div class="qr-sheet-ar" style="font-family:'+fontCss()+'">'+esc((a===1&&s!==1)?stripBismillah(ay.t):ay.t)+'</div>'+
    '<div class="qr-sheet-ru" id="qrSheetRu">'+(ru?esc(ru):'Загрузка перевода…')+'</div>'+
    '<div class="qr-sheet-btns">'+
      '<button data-act="play-from" data-s="'+s+'" data-a="'+a+'">'+miniIcon('play')+(rec().full?' Слушать суру с начала':' Слушать отсюда')+'</button>'+
      (st.context==='group'?'':'<button data-act="bm" data-s="'+s+'" data-a="'+a+'">'+(bm?'★ Убрать закладку':'☆ Закладка')+'</button>')+
      '<button data-act="copy" data-s="'+s+'" data-a="'+a+'">⧉ Копировать</button>'+
      '<button data-act="share" data-s="'+s+'" data-a="'+a+'">⇪ Поделиться</button>'+
    '</div>'
  );
  if(!ru){
    var t=$('qrSheetRu');
    function current(){return st.sheet&&st.data===m&&$('qrSheetRu')===t&&setting('tr','ru.kuliev')===ed;}
    var ready=!m.hasTr?ensureTranslation(m):extraEdition(m.page,ed).then(function(map){if(!map)throw Error('translation unavailable');m.extras=m.extras||{};m.extras[ed]=map;});
    ready.then(function(){if(current())t.textContent=sheetTranslation(m,ay,ed)||'Перевод недоступен';}).catch(function(){if(current())t.textContent='Перевод недоступен без интернета';});
  }
}
function ayahText(s,a){
  if(st.data?.localReadOnly)return '';
  var ay=findAyah(s,a);if(!ay)return '';
  var ru=sheetTranslation(st.data,ay,setting('tr','ru.kuliev'));
  return ((a===1&&s!==1)?stripBismillah(ay.t):ay.t)+' ﴿'+an(a)+'﴾\n'+(ru?ru+'\n':'')+'— '+surahName(s)+', '+s+':'+a;
}
function copyText(t){
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);
  return new Promise(function(res,rej){try{var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var ok=document.execCommand('copy');ta.remove();ok?res():rej();}catch(e){rej(e);}});
}

// ---------- настройки / переход ----------
function toggleRow(label,k,def,act){return '<div class="qr-set row qr-setting-row"><label>'+label+'</label><button data-act="'+act+'" data-key="'+k+'" class="qr-switch '+(setting(k,def)?'on':'')+'" role="switch" aria-checked="'+!!setting(k,def)+'" aria-label="'+esc(label)+'"><i></i></button></div>';}
function settingsSheet(){
  var fi=setting('mode','medina')==='medina'?setting('medinaFont','medina'):setting('fi','hafs'),fs=setting('fs',40),rc=rec().id,mode=setting('mode','medina'),theme=readerTheme(),color=setting('readerColor','auto');
  var sheet=$('qrSheet'),old=sheet?sheet.scrollTop:0,advanced=sheet&&sheet.querySelector('.qr-settings-advanced'),expanded=!!(advanced&&advanced.open);
  openSheet(
    '<div class="qr-settings-head"><span></span><b>Настройки чтения</b><button data-act="sheet-close" class="qr-btn ghost">Готово</button></div>'+
    (st.view==='page'&&st.data?.localReadOnly?'<p class="qr-medina-note">Без интернета доступен только оригинальный Мединский мусхаф. Перевод, аудио и отметка прочтения будут доступны после загрузки страницы онлайн.</p><button class="qr-btn ghost" data-act="retry" data-p="'+st.page+'">Обновить онлайн</button>':'')+
    '<h3 class="qr-setting-title">Режим чтения</h3><div class="qr-medina-modes qr-setting-group"><button data-act="mode-medina" class="'+(mode==='medina'?'on':'')+'"><b>Мединский мусхаф</b><small>604 страницы · оригинальные строки</small><span>✓</span></button><button data-act="mode-mushaf" class="'+(mode==='mushaf'?'on':'')+'"><b>Обычный мусхаф</b><small>Гибкий арабский текст</small><span>✓</span></button><button data-act="mode-tr" class="'+(mode==='tr'?'on':'')+'"><b>По аятам</b><small>Арабский текст и перевод</small><span>✓</span></button></div>'+
    (st.view==='page'?'<div class="qr-set qr-setting-group qr-settings-rows">'+toggleRow('Лупа','medinaLens',true,'set-lens')+'<p class="qr-audio-scope">Удерживайте палец на странице Мединского мусхафа, чтобы увеличить текст.</p></div>':'')+
    '<h3 class="qr-setting-title">Текст</h3><div class="qr-set qr-setting-group"><label>Шрифт</label><div class="qr-chips">'+(mode==='medina'?[{id:'medina',n:'Мединский оригинал'}].concat(FONTS):FONTS).map(function(f){return '<button data-act="set-font" data-id="'+f.id+'" class="'+(fi===f.id?'on':'')+'">'+f.n+'</button>';}).join('')+'</div></div>'+
    '<div class="qr-set qr-setting-group qr-size-group"><label>Арабский текст <span id="qrFsv">'+fs+'</span></label><div class="qr-size-control"><button data-act="size-step" data-d="-2" aria-label="Уменьшить арабский шрифт">A−</button><input type="range" min="20" max="60" value="'+fs+'" data-act="set-size" aria-label="Размер арабского текста"><button data-act="size-step" data-d="2" aria-label="Увеличить арабский шрифт">A+</button></div><label>Перевод <span id="qrRusv">'+setting('rusize',17)+'</span></label><input type="range" min="14" max="26" value="'+setting('rusize',17)+'" data-act="set-rusize" aria-label="Размер перевода"></div>'+
    '<h3 class="qr-setting-title">Перевод</h3><div class="qr-set qr-setting-group qr-settings-rows">'+toggleRow('Показывать перевод','showtr',true,'set-display')+
    '<div class="qr-set qr-settings-select-row"><label>Переводчик</label><select data-act="set-edition">'+Object.keys(EDITIONS).map(function(id){return '<option value="'+id+'"'+(setting('tr','ru.kuliev')===id?' selected':'')+'>'+EDITIONS[id]+'</option>'}).join('')+'</select></div>'+
    '</div>'+
    '<h3 class="qr-setting-title">Аудио</h3><div class="qr-set qr-setting-group qr-settings-rows">'+
    '<div class="qr-set qr-settings-select-row"><label>Чтец</label><select data-act="set-rec">'+RECS.map(function(r){return '<option value="'+r.id+'"'+(rc===r.id?' selected':'')+'>'+esc(r.n)+(r.full?' · суры целиком':r.clip?' · по аятам':'')+'</option>';}).join('')+'</select></div>'+
    '</div>'+
    '<h3 class="qr-setting-title">Тема</h3><div class="qr-theme-choice qr-setting-group">'+['light','dark'].map(function(t){return '<button data-act="set-theme" data-id="'+t+'" class="qr-theme-sample '+t+(theme===t?' on':'')+'"><span>ا ب ت</span><b>'+(t==='light'?'Светлая':'Тёмная')+'</b></button>'}).join('')+'</div>'+
    '<details class="qr-settings-advanced qr-setting-group"'+(expanded?' open':'')+'><summary>Дополнительно<span aria-hidden="true">⌄</span></summary><div class="qr-settings-advanced-body">'+
    readingActions()+
    '<div class="qr-setting-preview"><small>Предпросмотр · Аль-Фатиха 1:1</small><div class="qr-preview-ar" style="font-family:'+fontCss()+';font-size:'+fs+'px">'+BISMILLAH+'</div><p>Во имя Аллаха, Милостивого, Милосердного!</p></div>'+
    '<h3 class="qr-setting-title">Отображение</h3>'+
    '<div class="qr-set qr-setting-group qr-settings-rows">'+toggleRow('Арабский текст','showar',true,'set-display')+toggleRow('Таджвид','tajweed',true,'set-display')+toggleRow('Транскрипция','translit',false,'set-display')+toggleRow('Тафсир','tafsir',false,'set-display')+'</div>'+
    '<div class="qr-set qr-setting-group"><label>Межстрочный интервал</label><select data-act="set-spacing">'+[['1.75','Компактный'],['2.05','Обычный'],['2.35','Свободный'],['2.7','Очень свободный']].map(function(v){return '<option value="'+v[0]+'"'+(setting('spacing','2.05')===v[0]?' selected':'')+'>'+v[1]+'</option>'}).join('')+'</select></div>'+
    '<h3 class="qr-setting-title">Цвет текста</h3><div class="qr-chips qr-colors">'+[['auto','По теме'],['emerald','Изумруд'],['gold','Золото'],['contrast','Контраст']].map(function(v){return '<button data-act="set-color" data-id="'+v[0]+'" class="'+(color===v[0]?'on':'')+'">'+v[1]+'</button>'}).join('')+'</div><p class="qr-audio-scope">Правила таджвида сохраняют свои цвета.</p>'+
    (mode==='medina'?'<p class="qr-medina-note">Свайп вправо — следующая страница. Оригинальные строки сохраняются с мединским шрифтом при обычном размере. При увеличении или смене шрифта слова переносятся вниз, номер страницы не меняется. Все четыре интервала работают. Цветной таджвид доступен в обычных режимах. Перевод — при нажатии на аят. <a href="js/vendor/madina-lib/SOURCES.txt" target="_blank" rel="noopener noreferrer">Источники текста и шрифта</a>.</p>':'')+
    '<h3 class="qr-setting-title">Слушание</h3><div class="qr-set qr-setting-group qr-settings-rows">'+
    toggleRow('Следовать за чтецом','follow',true,'set-follow')+(window.KunChechenReciters?window.KunChechenReciters.render():'')+
    toggleRow(rec().full?'Автопереход к следующей суре':'Автопереход на следующую страницу','auto',true,'set-auto')+
    (rec().clip?'<p class="qr-audio-scope">Все 114 сур · по аятам. Запись иногда готовится несколько секунд. Отмечайте страницу вручную.</p>':rec().full?'<p class="qr-audio-scope">Записи целыми сурами. Подсветка отдельных аятов и автоотметка отключены.</p>':toggleRow('Автоотметка прочитанной страницы (хатм)','automark',true,'set-automark'))+
    '</div>'+
    '<h3 class="qr-setting-title">Уединение</h3><div class="qr-set"><button class="qr-btn ghost" data-act="focus-mode">Режим без отвлечений</button></div>'+
    '<div class="qr-set"><button class="qr-btn ghost" data-act="clear-cache">Очистить сохранённые страницы</button></div>'+
    '</div></details>'+
    '<button class="qr-btn qr-settings-done" data-act="sheet-close">Продолжить чтение</button>'
  );
  if(sheet){sheet.classList.add('qr-settings-sheet');sheet.scrollTop=old;}
}
function refreshSettings(load){applyReaderPrefs();if(st.view==='page'){renderTop();renderBottom();}if(st.view==='page'&&st.data){renderPage(null,true);if(load)loadSupplemental(st.data)}settingsSheet();}
function tajweedSheet(){openSheet('<div class="qr-sheet-h"><b>Таджвид</b><button class="qr-btn ghost" data-act="sheet-close">Готово</button></div>'+toggleRow('Цветовые правила чтения','tajweed',true,'toggle-tajweed')+Object.keys(RULES).map(function(k){return '<div class="qr-tajweed-rule"><i class="'+RULES[k][2]+'">●</i><span>'+RULES[k][0]+'</span></div>'}).join('')+'<p class="qr-audio-scope">Цвета из издания quran-tajweed. Если разметка недоступна, оригинальный текст сохранён без цвета.</p>');}
function jumpSheet(){
  openSheet(
    '<div class="qr-sheet-h"><b>Перейти к странице</b><span>1–604</span></div>'+
    '<div class="qr-set row"><input id="qrJump" class="qr-search" type="number" inputmode="numeric" min="1" max="604" value="'+st.page+'"><button class="qr-btn" data-act="jump-go">Перейти</button></div>'
  );
  setTimeout(function(){var i=$('qrJump');if(i){i.focus();i.select();}},60);
}

// ---------- таймер сна и фоновый плеер ----------
var SLEEP_MINUTES=[10,30,60,120];
function clearSleep(){
  if(sleepTick!==null){clearTimeout(sleepTick);sleepTick=null;}
  sleepUntil=0;sleepMenuOpen=false;
}
function sleepDue(){
  if(!sleepUntil||Date.now()<sleepUntil)return false;
  // Не отмечаем недослушанную страницу и не запускаем следующий аят.
  stopAudio();
  toast('Таймер сна завершён');
  return true;
}
function sleepRemaining(){
  var sec=Math.max(0,Math.ceil((sleepUntil-Date.now())/1000)),h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,n=sec%60;
  return (h?h+':'+String(m).padStart(2,'0'):String(m).padStart(2,'0'))+':'+String(n).padStart(2,'0');
}
function scheduleSleep(){
  if(sleepTick!==null)clearTimeout(sleepTick);
  sleepTick=null;
  if(!sleepUntil||sleepDue())return;
  sleepTick=setTimeout(function(){
    sleepTick=null;
    if(sleepDue())return;
    updateMiniStatus();scheduleSleep();
  },Math.max(1,Math.min(1000,sleepUntil-Date.now())));
}
function setSleep(minutes){
  if(minutes!==0&&SLEEP_MINUTES.indexOf(minutes)<0)return;
  clearSleep();
  if(minutes&&P.i>=0){sleepUntil=Date.now()+minutes*60000;scheduleSleep();}
  renderPlayer();
}
function mediaTime(v){
  var sec=Number.isFinite(v)&&v>=0?Math.floor(v):0,h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,n=sec%60;
  return (h?h+':'+String(m).padStart(2,'0'):String(m))+':'+String(n).padStart(2,'0');
}
function updateMiniStatus(){
  var m=$('qrMini'),p=$('qrPlayer');
  var pct=au&&Number.isFinite(au.duration)&&au.duration>0?Math.max(0,Math.min(100,100*au.currentTime/au.duration)):0;
  [m,p].forEach(function(el){
    if(!el)return;
    var remain=el.querySelector('.qr-mini-countdown,.qr-inner-countdown');if(remain&&sleepUntil)remain.textContent=sleepRemaining();
    var bar=el.querySelector('.qr-mini-progress,.qr-inner-progress'),fill=bar&&bar.querySelector('i');
    if(fill)fill.style.width=pct+'%';
    if(bar)bar.setAttribute('aria-valuenow',String(Math.round(pct)));
    var elapsed=el.querySelector('.qr-elapsed'),duration=el.querySelector('.qr-duration');
    if(elapsed)elapsed.textContent=mediaTime(au&&au.currentTime);
    if(duration)duration.textContent=au&&Number.isFinite(au.duration)?mediaTime(au.duration):'—:—';
  });
  var current=$('qrCurrentAyah'),a=P.i>=0&&P.q[P.i];
  if(current)current.textContent=a?(clipWaiting?'Готовится аят…':a.full?'Сура целиком':'Аят '+a.a):'';
  if(window.KunQuranDeckAudio)window.dispatchEvent(new CustomEvent('kun-quran-deck-state'));

}
function sleepSheet(){
  openSheet('<div class="qr-sheet-h"><b>Таймер сна</b>'+(sleepUntil?'<span>Осталось '+sleepRemaining()+'</span>':'')+'</div><p class="qr-audio-scope">Остановить воспроизведение через</p><div class="qr-sleep-options">'+SLEEP_MINUTES.map(function(n){return '<button class="qr-btn ghost" data-act="pl-sleep" data-minutes="'+n+'">'+(n===60?'1 час':n===120?'2 часа':n+' мин')+'</button>';}).join('')+'</div><button class="qr-btn ghost qr-sleep-off" data-act="pl-sleep" data-minutes="0">Выключить таймер</button>');
}
document.addEventListener('visibilitychange',function(){if(document.hidden)deckResumeSave(true);if(!sleepDue())updateMiniStatus();});
window.addEventListener('pageshow',function(){if(!sleepDue())updateMiniStatus();});
window.addEventListener('focus',function(){if(!sleepDue())updateMiniStatus();});

// ---------- аудио ----------
function audioUrls(a){
  var r=rec();
  if(P.deck&&a.full)return deckFullUrls(r.id,a.s);
  if(r.clip)return [r.base+a.s+'/clip?ayah='+a.a];
  if(a.full&&r.full)return [r.base+p3(a.s)+'.mp3'];
  var ea='https://everyayah.com/data/'+r.ea+'/'+p3(a.s)+p3(a.a)+'.mp3';
  // У ад-Досари есть полные записи по аятам в EveryAyah, а в AlQuran Cloud только по сурам.
  var cdn=r.bit?'https://cdn.islamic.network/quran/audio/'+r.bit+'/'+r.id+'/'+a.n+'.mp3':null;
  var W=window.QuranWordTimings;
  if(r.ayahApi)return [ea,r.ayahApi.replace('{surah}',String(a.s)).replace('{ayah}',String(a.a))];
  return cdn?(W&&W.folders.includes(r.ea)?[ea,cdn]:[cdn,ea]):[ea];
}
// Read-only snapshot for animated Quran stories; no reader progress or setting writes.
window.KunQuranStorySource=Object.freeze({
  get:function(surah,first,last){
    if(!Number.isInteger(surah)||!Number.isInteger(first)||!Number.isInteger(last)||first<1||last<first||last-first>30||!S[surah-1]||last>S[surah-1].c)return null;
    var selected=rec(),previous=S.slice(0,surah-1).reduce(function(sum,x){return sum+x.c;},0),verses=[];
    for(var a=first;a<=last;a++)verses.push(Object.freeze({surah:surah,ayah:a,urls:Object.freeze(audioUrls({s:surah,a:a,n:previous+a,full:false}))}));
    var edition=setting('tr','ru.kuliev');
    if(!Object.prototype.hasOwnProperty.call(EDITIONS,edition))edition='ru.kuliev';
    return Object.freeze({edition:edition,recitation:Object.freeze({id:selected.id,name:selected.n,verses:Object.freeze(verses)})});
  }
});
// MP3Quran may return HTTP 202 while preparing an individual clip.
function clearClipRetry(){
  if(clipRetry!==null)clearTimeout(clipRetry);
  clipRetry=null;clipWaiting=false;clipSeq++;
}
function retryClip(){
  if(clipRetry!==null||P.i<0||!rec().clip)return;
  if(clipAttempts>=3){toast('Запись аята пока недоступна. Попробуйте позже.');audioUnavailable();return;}
  if(clipAttempts===0)toast('Подготавливается запись аята…');
  clipAttempts++;clipWaiting=true;var token=clipSeq,idx=P.i;
  renderPlayer();
  clipRetry=setTimeout(function(){
    clipRetry=null;
    if(token!==clipSeq||P.i!==idx||sleepDue()||!rec().clip)return;
    clipWaiting=false;
    playIndex(idx,0,true);
  },[5000,10000,15000][clipAttempts-1]);
}
function prefetchClip(){
  if(!rec().clip||P.i<0||P.i+1>=P.q.length)return;
  var url=audioUrls(P.q[P.i+1])[0];
  if(url===lastPrefetch)return;lastPrefetch=url;
  // A single ahead-of-playback request warms the provider's clip queue.
  fetch(url).then(function(r){if(r.body&&r.body.cancel)return r.body.cancel();}).catch(function(){});
}
// A media "playing" event is not evidence that the remote stream advanced.
// Probe another full-surah source after 3s, but keep the first stream alive
// until a reserve is ready. Never play two recitations or switch mid-surah.
var deckWatch=null,deckAttempt=0;
var deckResumePending=null, deckResumeLastWrite=0;
function validDeckResume(key,v){
  var cut=key.lastIndexOf(':'),id=key.slice(0,cut),s=Number(key.slice(cut+1)),urls=Object.hasOwn(DECK_FULL_SOURCES,id)?DECK_FULL_SOURCES[id]:null;
  return cut>0&&String(s)===key.slice(cut+1)&&Number.isInteger(s)&&s>=1&&s<=114&&urls&&v&&Number.isFinite(v.elapsed)&&v.elapsed>0&&Number.isFinite(v.duration)&&v.duration>=v.elapsed&&Number.isInteger(v.source)&&v.source>=0&&v.source<urls.length;
}
function deckResumeMap(){
  var raw=qrRecord(lsGet('qr_deck_resume_v1')),map=Object.create(null);
  Object.keys(raw).forEach(function(k){if(validDeckResume(k,raw[k])){var v=raw[k];map[k]={elapsed:v.elapsed,duration:v.duration,source:v.source,at:Number.isFinite(v.at)?v.at:0};}});
  return map;
}
function deckResumeRead(id,s){var key=id+':'+s,v=qrRecord(lsGet('qr_deck_resume_v1'))[key];return validDeckResume(key,v)?v:null;}
function deckResumeSave(force,finished){
  if(!P.deck||P.i<0||!P.q[P.i]||!au)return;
  // Save the identity of the loaded media, not the next reciter selected in
  // reader settings. Otherwise a transition writes the old seconds onto a
  // different recording of the same surah.
  var key=(P.recordingReciter||rec().id)+':'+P.q[P.i].s,t=Number(au.currentTime),d=Number(au.duration);
  if(!finished&&(au.ended||deckResumePending||!Number.isFinite(t)||!Number.isFinite(d)||d<=0||t<0||t>d||(!force&&Date.now()-deckResumeLastWrite<750)))return;
  var map=deckResumeMap();if(finished||t===0)delete map[key];else{var value={elapsed:t,duration:d,source:P.urlIdx,at:Date.now()};if(validDeckResume(key,value))map[key]=value;}
  var keys=Object.keys(map).sort(function(a,b){return map[b].at-map[a].at;});keys.slice(120).forEach(function(k){delete map[k]});if(lsSet('qr_deck_resume_v1',map))deckResumeLastWrite=Date.now();
}
function deckResumeApply(a){var pending=deckResumePending;if(!pending||pending.a!==a||pending.attempt!==deckAttempt||!P.deck||au!==a)return;
  if(!Number.isFinite(a.duration)||a.duration<=0)return;
  var t=Math.max(0,Math.min(pending.elapsed,Math.max(0,a.duration-.25)));
  try{a.currentTime=t;deckResumePending=null;if(deckWatch)deckWatch.baseline=t;}catch(e){}
}
function deckResumeLast(id,s){try{localStorage.setItem('kun_deck_last_track_v1',JSON.stringify({id:id,surah:s}));}catch(e){}}
window.addEventListener('pagehide',function(){deckResumeSave(true);});

function clearDeckWatch(){
  var w=deckWatch;deckWatch=null;if(!w)return;
  clearTimeout(w.probeTimer);clearTimeout(w.deadline);
  if(w.probe)try{w.probe.removeAttribute('src');w.probe.load();}catch(e){}
}
function watchDeck(a,recovered,baseline){
  clearDeckWatch();if(!P.deck||P.deckHold||au!==a||P.i<0)return;
  var w={a:a,epoch:playEpoch,attempt:deckAttempt,baseline:Number.isFinite(baseline)?baseline:(Number(a.currentTime)||0),probe:null};deckWatch=w;
  function valid(){return deckWatch===w&&au===a&&P.deck&&!P.deckHold&&P.i>=0&&playEpoch===w.epoch&&deckAttempt===w.attempt;}
  w.probeTimer=setTimeout(function(){
    if(!valid()||deckProgress(a))return;
    if(recovered||w.baseline>.1)return;
    var urls=audioUrls(P.q[P.i]),idx=P.urlIdx+1<urls.length?P.urlIdx+1:P.urlIdx;
    // Same URL without WebAudio/CORS is also a useful recovery path.
    var probe=new Audio();w.probe=probe;w.reserveIndex=idx;probe.preload='auto';
    probe.addEventListener('canplay',function(){
      if(!valid()||deckProgress(a))return;
      playIndex(P.i,idx,false,false,true,true);
    });
    probe.src=urls[idx];try{probe.load();}catch(e){}
  },3000);
  w.deadline=setTimeout(function(){if(!valid()||deckProgress(a))return;
    if(!recovered&&w.baseline<=.1&&w.reserveIndex!==undefined){playIndex(P.i,w.reserveIndex,false,false,true,true);return;}
    toast('Не удалось запустить запись. Нажмите Play для повторной попытки.');audioUnavailable();
  },12000);
}
function deckProgress(a){
  var w=deckWatch;if(!P.deck||au!==a||P.deckHold||a.paused||!w||w.a!==a||a.seeking)return false;
  if(Number(a.currentTime)<=w.baseline+.05)return false;
  clearDeckWatch();miniAudible=true;miniAudioFailed=false;renderMini();markPlaying(true);syncMediaState();updateMiniStatus();return true;
}
// Cassette playback remains inspectable if a remote recitation fails to load.
// This is an honest stopped/error state, not synthetic playback or progress.
function audioUnavailable(){
  if(!P.deck){stopAudio();return;}
  clearDeckWatch();clearClipRetry();miniAudible=false;miniAudioFailed=true;if(au)au.pause();markPlaying(false);renderPlayer();syncMediaState();
}
function releaseAudio(){
  if(!au)return;var previous=au;au=null;
  window.KunDeckAmbience?.detachRecitation(previous);
  try{previous.pause();previous.removeAttribute('src');previous.load();}catch(e){}
}
function ensureAudio(forceDirect){
  var deck=!!P.deck,direct=!deck||!!forceDirect||!window.KunDeckAmbience?.context();
  if(au&&audioDeck===deck&&audioDirect===direct)return au;
  // A direct-only device can keep its plain HTML audio element; never carry
  // a connected WebAudio source from the cassette into the ordinary reader.
  if(au&&audioDirect&&direct){audioDeck=deck;try{au.volume=deck?deckVolume:1;}catch(e){}return au;}
  releaseAudio();audioDeck=deck;audioDirect=direct;
  var a=new Audio();a.preload='auto';
  // The full-surah providers accept anonymous CORS. Keep the normal reader
  // on its original direct audio path and isolate the cassette's WebAudio node.
  if(deck&&!direct){
    a.crossOrigin='anonymous';
    if(!window.KunDeckAmbience?.attachRecitation(a,deckVolume)){a=new Audio();a.preload='auto';audioDirect=true;}
  }
  au=a;
  try{a.volume=deck&&audioDirect?deckVolume:1;}catch(e){}
  a.addEventListener('ended',function(){if(au===a){clearDeckWatch();deckResumeSave(true,true);nextAyah(false);}});
  a.addEventListener('error',function(){
    if(au!==a||P.i<0)return;
    if(P.deck&&!audioDirect){playIndex(P.i,P.urlIdx,false,P.deckHold,true,false,deckResumeRead(rec().id,P.q[P.i].s));return;}
    if(!P.deck&&rec().clip){retryClip();return;}
    var urls=audioUrls(P.q[P.i]);
    if(P.urlIdx+1<urls.length)playIndex(P.i,P.urlIdx+1,false,P.deck&&P.deckHold);
    else{toast('Не удалось загрузить аудио');audioUnavailable();}
  });
  a.addEventListener('play',function(){if(au===a&&!sleepDue()){renderPlayer();syncMediaState();markPlaying(!P.deck);}});
  a.addEventListener('pause',function(){if(au!==a)return;deckResumeSave(true);miniAudible=false;renderPlayer();syncMediaState();markPlaying(false);});
  a.addEventListener('playing',function(){if(au!==a)return;if(P.deck){deckProgress(a);return;}miniAudible=true;miniAudioFailed=false;if(!P.deck&&rec().clip){clipWaiting=false;clipAttempts=0;updateMiniStatus();prefetchClip();}renderMini();markPlaying(true);updateMiniStatus();});
  ['waiting','stalled'].forEach(function(ev){a.addEventListener(ev,function(){if(au!==a)return;miniAudible=false;if(P.deck&&!P.deckHold&&!deckWatch)watchDeck(a,true);renderMini();markPlaying(false);updateMiniStatus();});});
  a.addEventListener('seeking',function(){if(au===a){clearWordFollow();if(P.deck&&!P.deckHold){miniAudible=false;clearDeckWatch();watchDeck(a,true);}}});
  ['timeupdate','durationchange','loadedmetadata','seeked'].forEach(function(ev){
    a.addEventListener(ev,function(){if(au===a&&!sleepDue()){if(P.deck){if(ev==='loadedmetadata'||ev==='durationchange')deckResumeApply(a);if(ev==='timeupdate'||ev==='seeked')deckResumeSave(ev==='seeked');if(ev==='seeked'&&deckWatch)deckWatch.baseline=Number(a.currentTime)||0;else if(ev==='timeupdate')deckProgress(a);}updateMiniStatus();if(overlay()&&st.view==='page')updateWordFollow();}});
  });
  return a;
}
function startSurah(s){
  deckResumeSave(true);deckResumePending=null;P.deck=false;
  if(sleepDue()||!rec().full||s<1||s>114)return;
  playEpoch++;P.context=st.context;P.q=[{s:s,a:0,n:0,full:true}];P.page=SP[s-1]||1;playIndex(0,0);
}
function startPlayback(from){
  deckResumeSave(true);deckResumePending=null;P.deck=false;
  if(!st.data||st.data.localReadOnly||sleepDue())return;
  if(rec().full){var item=st.data.ayahs[Math.max(0,Math.min(from||0,st.data.ayahs.length-1))];if(item)startSurah(item.s);return;}
  playEpoch++;
  P.context=st.context;P.q=st.data.ayahs.slice();P.page=st.page;playIndex(Math.max(0,Math.min(from||0,P.q.length-1)),0);
}
function playIndex(i,urlIdx,retry,hold,forceDirect,recovered,restore){
  if(sleepDue()||i<0||i>=P.q.length)return;
  clearDeckWatch();deckAttempt++;clearClipRetry();if(!retry)clipAttempts=0;miniAudioFailed=false;miniAudible=false;P.deckHold=!!(P.deck&&hold);
  if(P.deck&&!hold)window.KunDeckAmbience?.prime();
  var a=ensureAudio(forceDirect);
  P.i=i;P.urlIdx=urlIdx||0;P.recordingReciter=P.deck?rec().id:null;
  deckResumePending=P.deck&&restore&&restore.source===P.urlIdx?{a:a,attempt:deckAttempt,elapsed:restore.elapsed}:null;
  a.src=audioUrls(P.q[i])[P.urlIdx];
  if(deckResumePending)deckResumeApply(a);
  if(!P.q[i].full)loadWordTiming(rec().ea);
  a.playbackRate=setting('sp',1);
  var epoch=playEpoch,src=a.src,attempt=deckAttempt;
  if(P.deck&&!hold)watchDeck(a,recovered,restore&&restore.source===P.urlIdx?restore.elapsed:0);
  if(hold){a.pause();a.load();}else{var pr=a.play();if(pr&&pr.catch)pr.catch(function(){if(P.deck&&au===a&&epoch===playEpoch&&attempt===deckAttempt&&P.i===i&&a.src===src&&!P.deckHold){audioUnavailable();}});}
  markPlaying(false);renderPlayer();mediaMeta();
}
function nextAyah(manual){
  if(sleepDue()||P.i<0)return;
  clearClipRetry();
  var current=P.q[P.i];
  if(P.deck&&current&&current.full){if((manual||setting('auto',true))&&current.s<114)moveDeckSurah(1,!!(manual&&au&&au.paused),!manual);else stopAudio(!manual);return;}
  if(current&&current.full){
    // Полная сура не соответствует одной странице: никаких auto markRead, хатма или наград.
    if(P.context!=='juma'&&(manual||setting('auto',true))&&current.s<114)startSurah(current.s+1);else stopAudio();
    return;
  }
  if(P.i+1<P.q.length){playIndex(P.i+1,0);return;}
  if(P.deck){stopAudio();return;} // Cassette listening is independent of page-based khatm credit.
  // страница дослушана до конца: отмечаем её (хатм, карточки сур) и идём дальше
  var done=P.page;
  try{if(autoMarkAllowed()&&setting('automark',true))markRead(true,done);}catch(e){}
  if(setting('auto',true)&&done<604){
    var np=done+1,o=overlay(),epoch=playEpoch;
    if(o&&st.page===done){
      go(np,{keepAudio:true}).then(function(){if(epoch===playEpoch&&!sleepDue()&&st.data&&st.data.page===np)startPlayback(0);});
    }else{
      getPage(np).then(function(m){
        if(epoch!==playEpoch||sleepDue())return;
        P.q=m.ayahs.slice();P.page=np;
        if(!o){st.page=np;st.data=m;if(P.context!=='juma'&&P.context!=='group')saveLast(m);}
        playIndex(0,0);
        if(np<604)getPage(np+1).catch(function(){});
      }).catch(function(){if(epoch===playEpoch)stopAudio();});
    }
  }else stopAudio();
}
function prevAyah(){if(sleepDue()||P.i<0)return;var a=P.q[P.i];if(P.deck&&a&&a.full){moveDeckSurah(-1,!!(au&&au.paused));return;}if(a&&a.full){startSurah(Math.max(1,a.s-1));return;}if(P.i>0)playIndex(P.i-1,0);else if(P.i===0)playIndex(0,0);}
function stopAudio(finished){
  if(finished!==true)deckResumeSave(true);deckResumePending=null;playEpoch++;clearDeckWatch();clearClipRetry();clipAttempts=0;lastPrefetch='';miniAudioFailed=false;miniAudible=false;clearSleep();P.q=[];P.i=-1;P.context='main';P.deck=false;P.deckHold=false;P.recordingReciter=null;
  if(au){au.pause();au.removeAttribute('src');try{au.load();}catch(e){}}
  try{if('mediaSession' in navigator){navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState='none';}}catch(e){}
  markPlaying();renderPlayer();
}
// ---------- Подсветка слова по реальным меткам Quran Align ----------
// Только точное соответствие записи и её исходным временным меткам.
// При отсутствии данных/другом чтеце сохраняем обычное выделение аята.
var alignRows=Object.create(null),alignLoads=Object.create(null),wordPaintFrame=null;
function loadWordTiming(folder){
  var W=window.QuranWordTimings;
  if(!W||!W.folders.includes(folder)||alignRows[folder]||alignLoads[folder])return;
  alignLoads[folder]=true;
  fetch('js/data/quran-align/'+folder+'.json.gz?rev=93',{cache:'force-cache'}).then(function(r){
    if(!r.ok)throw Error('timing unavailable');return r.arrayBuffer();
  }).then(function(buf){
    var bytes=new Uint8Array(buf);
    if(bytes[0]===31&&bytes[1]===139){
      if(typeof DecompressionStream!=='function')throw Error('gzip unavailable');
      return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }).then(function(data){
    if(!data||typeof data!=='object'||Array.isArray(data))throw Error('timing schema');
    alignRows[folder]=data;markPlaying(false);
  }).catch(function(){alignRows[folder]=Object.create(null);});
}
function clearWordFollow(){
  var o=overlay();if(!o)return;
  o.querySelectorAll('.qr-word-follow,.qr-precise-word').forEach(function(el){el.classList.remove('qr-word-follow','qr-precise-word');});
  var layer=o.querySelector('.qr-word-range-layer');if(layer)layer.replaceChildren();
}
function updateWordFollow(){
  var o=overlay(),b=body(),W=window.QuranWordTimings;
  if(!o||!b)return false;
  clearWordFollow();
  var a=P.i>=0&&P.q[P.i],r=rec();
  if(!W||!a||a.full||!au||au.paused||au.seeking||au.ended||au.readyState<2||clipWaiting||!W.matchesRecording(au.currentSrc||au.src,r.ea,a.s,a.a))return false;
  var row=alignRows[r.ea]&&alignRows[r.ea][a.s+':'+a.a];
  if(!row)return false;
  var count=W.words(cleanBase((a.a===1&&a.s!==1)?stripBismillah(a.t):a.t)).length;
  var index=W.wordAt(row,count,au.currentTime,au.duration);
  if(index===null)return false;
  var parts=Array.from(b.querySelectorAll('.qr-ay')).filter(function(el){return Number(el.dataset.n)===a.n&&!el.closest('.qr-medina-panel[aria-hidden="true"]');});
  if(!parts.length)return false;
  var letters=/\p{L}/u;
  var nativeWords=parts.flatMap(function(el){return Array.from(el.querySelectorAll('.quran-madina-html-word')).filter(function(w){return letters.test(w.textContent);});});
  if(nativeWords.length){
    if(nativeWords.length!==count||!nativeWords[index])return false;
    parts.forEach(function(el){el.classList.add('qr-precise-word');});
    nativeWords[index].classList.add('qr-word-follow');
    return true;
  }
  var nodes=[],joined='';
  parts.forEach(function(el){
    var scope=el.querySelector('.qr-ar')||el,walk=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT,{acceptNode:function(node){
      return node.parentElement&&node.parentElement.closest('.qr-end,.qr-ru,.qr-verse-meta,.qr-supplement')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;
    }});
    var node;while(node=walk.nextNode()){nodes.push({node:node,start:joined.length,end:joined.length+node.length});joined+=node.nodeValue;}
  });
  var tokens=Array.from(joined.matchAll(/\S+/gu)).filter(function(m){return letters.test(m[0]);});
  if(tokens.length!==count||!tokens[index])return false;
  var token=tokens[index],start=token.index,end=start+token[0].length;
  var first=nodes.find(function(n){return n.start<=start&&n.end>start;}),last=nodes.find(function(n){return n.start<end&&n.end>=end;});
  if(!first||!last)return false;
  var range=document.createRange();range.setStart(first.node,start-first.start);range.setEnd(last.node,end-last.start);
  var layer=o.querySelector('.qr-word-range-layer');
  if(!layer){layer=document.createElement('div');layer.className='qr-word-range-layer';layer.setAttribute('aria-hidden','true');o.appendChild(layer);}
  var or=o.getBoundingClientRect(),br=b.getBoundingClientRect(),clip=parts[0].closest('.qr-medina-fit');
  if(clip){var cr=clip.getBoundingClientRect();br={left:Math.max(br.left,cr.left),right:Math.min(br.right,cr.right),top:Math.max(br.top,cr.top),bottom:Math.min(br.bottom,cr.bottom)};}
  Array.from(range.getClientRects()).forEach(function(rect){
    var x=Math.max(rect.left,br.left),y=Math.max(rect.top,br.top),right=Math.min(rect.right,br.right),bottom=Math.min(rect.bottom,br.bottom);
    if(right<=x||bottom<=y)return;
    var hi=document.createElement('i');hi.style.cssText='left:'+(x-or.left)+'px;top:'+(y-or.top)+'px;width:'+(right-x)+'px;height:'+(bottom-y)+'px';layer.appendChild(hi);
  });
  if(!layer.childElementCount)return false;
  parts.forEach(function(el){el.classList.add('qr-precise-word');});
  return true;
}
function scheduleWordFollow(){
  if(!wordPaintFrame)wordPaintFrame=requestAnimationFrame(function(){wordPaintFrame=null;updateWordFollow();});
}
window.addEventListener('resize',scheduleWordFollow,{passive:true});
document.addEventListener('scroll',function(e){var o=overlay();if(o&&o.contains(e.target))scheduleWordFollow();},{capture:true,passive:true});

function markPlaying(follow){
  var b=body();if(!b)return;
  clearWordFollow();
  [].forEach.call(b.querySelectorAll('.qr-ay.playing'),function(e){e.classList.remove('playing');e.removeAttribute('aria-current');});
  if(P.i<0||!P.q[P.i]||P.q[P.i].full||!au||au.paused||clipWaiting||au.ended||au.readyState<2)return;
  var el=b.querySelector('.qr-ay[data-n="'+P.q[P.i].n+'"]');
  if(el){el.classList.add('playing');el.setAttribute('aria-current','true');if(typeof medinaState!=='undefined'&&medinaState)[].forEach.call(b.querySelectorAll('.qr-ay[data-n="'+P.q[P.i].n+'"]'),function(part){part.classList.add('playing');part.setAttribute('aria-current','true');});
    if(follow!==false&&setting('follow',true)&&!st.sheet){try{
      var scrollBody=(typeof medinaState!=='undefined'&&medinaState&&el.closest('.qr-medina-fit'))||b;var r=el.getBoundingClientRect(),c=scrollBody.getBoundingClientRect(),mid=r.top+r.height/2;
      if(mid<c.top+c.height*.28||mid>c.top+c.height*.72)scrollBody.scrollTo({top:Math.max(0,scrollBody.scrollTop+mid-c.top-c.height*.48),behavior:window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }catch(e){}}}
  updateWordFollow();
}
function renderPlayer(){renderMini();renderPlayerInner();updateMiniStatus();}
function renderPlayerInner(){
  var p=$('qrPlayer'),o=overlay();if(!p)return;
  var a=P.i>=0&&P.q[P.i],playing=au&&!au.paused&&!clipWaiting;
  if(o)o.classList.toggle('qr-has-player',!!a);
  if(!a){p.hidden=true;p.innerHTML='';return;}
  p.hidden=false;
  var title=surahName(a.s)+(a.full?'':' · '+a.a);
  p.innerHTML='<div class="qr-inner-now"><img src="images/emerald/quran-player-cover.jpg" alt="" class="qr-inner-art"><div class="qr-pl-info" aria-label="'+esc(title+(a.full?' · Сура целиком':'')+' · '+rec().n)+'"><b>'+esc(title)+'</b><small>'+esc(rec().n)+'</small></div>'+
    '<button data-act="pl-prev" aria-label="'+(a.full?'Предыдущая сура':'Предыдущий аят')+'">'+miniIcon('previous')+'</button><button data-act="pl-toggle" class="big" aria-label="'+(playing?'Пауза':'Воспроизвести')+'">'+miniIcon(playing?'pause':'play')+'</button><button data-act="pl-next" aria-label="'+(a.full?'Следующая сура':'Следующий аят')+'">'+miniIcon('next')+'</button></div>'+
    '<div class="qr-inner-meter"><div class="qr-inner-timeline"><div class="qr-inner-progress" role="progressbar" aria-label="Прогресс воспроизведения" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><div class="qr-inner-time"><span class="qr-elapsed">0:00</span><span class="qr-duration">—:—</span></div></div><button data-act="pl-speed" class="sp" aria-label="Скорость воспроизведения">'+setting('sp',1)+'×</button><button data-act="pl-timer" class="qr-inner-timer'+(sleepUntil?' active':'')+'" aria-label="Таймер сна">'+miniIcon('timer')+(sleepUntil?'<span class="qr-inner-countdown">'+sleepRemaining()+'</span>':'')+'</button><button data-act="pl-stop" aria-label="Остановить">'+miniIcon('close')+'</button></div>';
}
function syncMediaState(){
  try{if('mediaSession' in navigator)navigator.mediaSession.playbackState=P.i<0?'none':(au&&!au.paused&&!clipWaiting&&(!P.deck||miniAudible)?'playing':'paused');}catch(e){}
}
function pauseAudio(){
  deckResumeSave(true);if(P.deck){P.deckHold=true;clearDeckWatch();}
  if(clipWaiting)clearClipRetry();
  if(au)au.pause();
  renderPlayer();syncMediaState();
}
function resumeAudio(){
  if(sleepDue()||!au||P.i<0)return;
  P.deckHold=false;
  if(P.deck)window.KunDeckAmbience?.prime();
  if(miniAudioFailed){var saved=P.deck&&deckResumeRead(rec().id,P.q[P.i].s);playIndex(P.i,saved?saved.source:0,false,false,false,false,saved);return;}
  if(!P.deck&&rec().clip&&(clipWaiting||au.error)){playIndex(P.i,0);return;}
  var a=au,epoch=playEpoch;if(P.deck)watchDeck(a,false);var pr=a.play();if(pr&&pr.catch)pr.catch(function(){if(P.deck&&au===a&&playEpoch===epoch&&!P.deckHold)audioUnavailable();});
}
function toggleAudio(){
  if(sleepDue()||!au||P.i<0)return;
  if(clipWaiting){pauseAudio();return;}
  if(au.paused)resumeAudio();else pauseAudio();
}
function mediaMeta(){
  if(!('mediaSession' in navigator)||!window.MediaMetadata||P.i<0)return;
  var a=P.q[P.i];
  try{
    navigator.mediaSession.metadata=new MediaMetadata({title:surahName(a.s)+(a.full?' · сура целиком':' · аят '+a.a),artist:rec().n,album:'Священный Коран',artwork:[{src:'images/emerald/quran-player-cover.jpg',sizes:'512x512',type:'image/jpeg'}]});
    syncMediaState();
    navigator.mediaSession.setActionHandler('play',resumeAudio);
    navigator.mediaSession.setActionHandler('pause',pauseAudio);
    navigator.mediaSession.setActionHandler('previoustrack',prevAyah);
    navigator.mediaSession.setActionHandler('nexttrack',function(){nextAyah(true);});
  }catch(e){}
}


// ---------- мини-плеер и фоновое прослушивание ----------
function miniIcon(name){
  var shapes={
    back:'<path d="m15 19-7-7 7-7"/>',
    chevron:'<path d="m9 19 7-7-7-7"/>',
    up:'<path d="m6 15 6-6 6 6"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    list:'<path d="M8 5h13M8 12h13M8 19h13"/><circle cx="3" cy="5" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="3" cy="19" r="1"/>',
    gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="8"/>',
    book:'<path d="M12 6C8 3 4 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-2-1-6-2-10 1Zm0 0v14"/>',
    check:'<path d="m5 12 4 4 10-10"/>',
    previous:'<path d="M5 5v14"/><path d="M19 5 8 12l11 7z" fill="currentColor" stroke="none"/>',
    next:'<path d="M19 5v14"/><path d="M5 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
    pause:'<rect x="7" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
    play:'<path d="M8 5v14l12-7z" fill="currentColor" stroke="none"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    timer:'<path d="M12 6v6l4 2M8 2h8"/><circle cx="12" cy="13" r="8"/>',bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>'
  };
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>';
}
// The device-local expanded state changes presentation only. The existing
// Audio element, queue, next/previous, playback position, timer and reader
// context remain the single source of truth; no extra audio or effects.
function miniCassette(playing){
  return '<div class="qr-cassette'+(playing?' is-playing':'')+'" aria-hidden="true"><div class="qr-cassette-label"><span>KUN MUSLIMAN</span><small>QURAN · RECITATION</small></div><div class="qr-cassette-shell"><div class="qr-cassette-window"><div class="qr-cassette-reel"><i></i></div><div class="qr-cassette-tape"></div><div class="qr-cassette-reel"><i></i></div></div><div class="qr-cassette-base"><i></i><i></i><i></i></div><i class="qr-cassette-screw left"></i><i class="qr-cassette-screw right"></i></div><span class="qr-cassette-caption">'+(miniAudioFailed?'ЗАПИСЬ НЕДОСТУПНА':playing?'ВОСПРОИЗВОДИТСЯ':'НА ПАУЗЕ')+'</span></div>';
}
// Presentation-only Vaul-like motion. The existing player/queue never changes
// while drawing or dismissing the expanded card.
function bindMiniDrag(m){
  var drag=null,motionTimer=null,suppressClickUntil=0,compactHeight=0;
  function reset(){
    clearTimeout(motionTimer);motionTimer=null;var old=drag;drag=null;
    if(old&&m.hasPointerCapture?.(old.id))try{m.releasePointerCapture(old.id)}catch(_){}
    m.classList.remove('qr-mini-dragging','qr-mini-settling');m.style.removeProperty?.('--qr-mini-drag');m.style.removeProperty?.('--qr-mini-duration');m.style.removeProperty?.('--qr-mini-ease');
  }
  m.kunMiniReset=reset;
  m.kunMiniRememberCompact=function(){compactHeight=m.getBoundingClientRect?.().height||compactHeight||64;};
  m.kunMiniSuppressClick=function(){if(Date.now()<suppressClickUntil){suppressClickUntil=0;return true;}return false;};
  function distance(){return Math.max(0,(m.getBoundingClientRect?.().height||compactHeight)-compactHeight);}
  function paint(offset){m.style.setProperty('--qr-mini-drag',Math.max(0,offset)+'px');}
  function settle(offset,target,collapse,velocity){
    var complete=function(){
      motionTimer=null;if(!m.isConnected)return;
      if(collapse){miniExpanded=false;sleepMenuOpen=false;renderMini();}
      reset();
    };
    if(typeof matchMedia!=='function'||matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement?.classList?.contains('km-still')||!m.style.setProperty||!m.getBoundingClientRect){
      if(collapse){miniExpanded=false;sleepMenuOpen=false;renderMini();}
      reset();return;
    }
    var duration=collapse?Math.max(190,Math.min(340,Math.round(Math.abs(target-offset)/Math.max(1.0,velocity||0)))):340;
    m.classList.add('qr-mini-dragging');paint(offset);void m.offsetHeight;
    m.style.setProperty('--qr-mini-duration',duration+'ms');m.style.setProperty('--qr-mini-ease',collapse?'var(--kun-motion-dismiss,cubic-bezier(.2,.78,.2,1))':'var(--kun-motion-rebound,cubic-bezier(.2,.78,.2,1))');
    m.classList.remove('qr-mini-dragging');m.classList.add('qr-mini-settling');paint(target);
    motionTimer=setTimeout(complete,duration+24);
  }
  m.kunMiniPresent=function(expand){
    if(drag||motionTimer)return;
    if(expand===miniExpanded)return;
    if(expand){
      m.kunMiniRememberCompact();miniExpanded=true;sleepMenuOpen=false;renderMini();
      if(m.getBoundingClientRect&&m.style.setProperty)settle(distance(),0,false,0);
    }else{
      settle(0,distance(),true,0);
    }
  };
  function finish(e,cancelled){
    if(!drag||e.pointerId!==drag.id)return;
    var d=drag,dy=e.clientY-d.y,recent=e.timeStamp-d.lastTime<115;drag=null;
    if(m.hasPointerCapture?.(d.id))try{m.releasePointerCapture(d.id)}catch(_){}
    if(!d.active)return;
    suppressClickUntil=Date.now()+320;
    if(!d.expanded){
      var expand=!cancelled&&(dy<=-52||(dy<=-28&&recent&&d.velocity<-.65));
      settle(d.offset,expand?0:d.distance,!expand,recent?Math.abs(d.velocity):0);
      return;
    }
    var dismiss=!cancelled&&(d.offset>=Math.min(138,Math.max(80,d.height*.28))||(d.offset>=48&&recent&&d.velocity>.65));
    settle(d.offset,dismiss?Math.max(d.distance,d.offset):0,dismiss,recent?Math.abs(d.velocity):0);
  }
  m.addEventListener('pointerdown',function(e){
    if(drag||motionTimer||!e.isPrimary||e.button!==0)return;
    var control=e.target.closest('button,input,select,a,textarea');
    if(control&&(miniExpanded||control.dataset?.m!=='expand'))return;
    if(miniExpanded&&!e.target.closest('.qr-mini-expanded-header'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,lastTime:e.timeStamp,velocity:0,height:m.getBoundingClientRect().height,expanded:miniExpanded,active:false,distance:0,offset:0};
    // For compact title buttons leave normal taps intact; capture only after an intentional swipe.
    if(!control)try{m.setPointerCapture(e.pointerId)}catch(_){}
  });
  m.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dy=e.clientY-drag.y,dx=e.clientX-drag.x,travel=drag.expanded?dy:-dy;
    if(!drag.active){
      if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){finish(e,true);return;}
      if(travel<7||Math.abs(dx)>travel)return;
      drag.active=true;
      try{m.setPointerCapture(e.pointerId)}catch(_){}
      if(!drag.expanded){m.kunMiniRememberCompact();miniExpanded=true;sleepMenuOpen=false;renderMini();}
      drag.distance=distance();
      m.classList.add('qr-mini-dragging');
    }
    var elapsed=e.timeStamp-drag.lastTime;
    if(elapsed>0){var instant=(e.clientY-drag.lastY)/elapsed;drag.velocity=elapsed>100?instant:drag.velocity*.25+instant*.75;drag.lastY=e.clientY;drag.lastTime=e.timeStamp;}
    drag.offset=drag.expanded?Math.min(drag.distance,Math.max(0,dy)):Math.min(drag.distance,Math.max(0,drag.distance+dy));
    paint(drag.offset);if(e.cancelable)e.preventDefault();
  });
  m.addEventListener('pointerup',function(e){finish(e,false)});
  m.addEventListener('pointercancel',function(e){finish(e,true)});
  m.addEventListener('lostpointercapture',function(e){if(e.target===m)finish(e,true)});
}
function renderMini(){
  var m=$('qrMini'),active=P.i>=0&&P.q[P.i]&&!overlay();
  if(!active){sleepMenuOpen=false;miniExpanded=false;if(m){m.kunMiniReset?.();m.remove();}document.body.classList.remove('qr-mini-visible','qr-mini-expanded');return;}
  if(!m){
    m=document.createElement('div');m.id='qrMini';m.className='qr-mini';m.setAttribute('role','region');m.setAttribute('aria-label','Фоновый плеер Корана');document.body.appendChild(m);
    m.addEventListener('click',function(e){
      var b=e.target.closest('[data-m]');if(!b)return;
      if(m.kunMiniSuppressClick?.()){e.preventDefault?.();e.stopPropagation();return;}
      var a=b.dataset.m;
      if(a==='expand'){m.kunMiniPresent(true);}
      else if(a==='collapse'){m.kunMiniPresent(false);}
      else if(a==='open')openFromMini();
      else if(a==='t')toggleAudio();
      else if(a==='n')nextAyah(true);else if(a==='p')prevAyah();else if(a==='x')stopAudio();
      else if(a==='timer'){miniExpanded=true;sleepMenuOpen=!sleepMenuOpen;renderMini();}
      else if(a==='sleep')setSleep(Number(b.dataset.minutes));
      e.stopPropagation();
    });
    bindMiniDrag(m);
  }
  if(!miniExpanded&&m.classList.contains?.('expanded'))m.kunMiniReset?.();
  document.body.classList.add('qr-mini-visible');document.body.classList.toggle('qr-mini-expanded',miniExpanded);m.classList.toggle('expanded',miniExpanded);
  var a2=P.q[P.i],playing=au&&!au.paused&&!clipWaiting;
  var title=esc(surahName(a2.s))+(a2.full?'':' · аят '+a2.a),artist=miniAudioFailed?esc(rec().n)+' · запись недоступна':clipWaiting?'Готовится запись аята…':esc(rec().n)+(a2.full?' · Сура целиком':'');
  var progress='<div class="qr-mini-progress" role="progressbar" aria-label="Прогресс воспроизведения" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>';
  var toggle='<button type="button" data-m="t" class="main" aria-label="'+(miniAudioFailed?'Повторить воспроизведение':playing?'Пауза':'Воспроизвести')+'">'+miniIcon(playing&&!miniAudioFailed?'pause':'play')+'</button>';
  if(!miniExpanded){
    m.innerHTML='<div class="qr-mini-head"><button type="button" data-m="expand" class="qr-mini-cover" aria-label="Развернуть плеер"><img src="images/emerald/quran-player-cover.jpg" alt=""></button><button type="button" data-m="expand" class="qr-mini-i" aria-label="Развернуть плеер Корана"><b>'+title+'</b><small>'+artist+'</small></button>'+toggle+'<button type="button" data-m="expand" class="qr-mini-expand" aria-label="Развернуть" aria-expanded="false">'+miniIcon('up')+'</button></div>'+progress;
  }else{
    var options=sleepMenuOpen?'<div class="qr-mini-menu" id="qrMiniSleepMenu" role="group" aria-label="Таймер сна"><div class="qr-mini-menu-title"><b>Таймер сна</b><small>Остановить воспроизведение через</small></div><div class="qr-mini-options">'+SLEEP_MINUTES.map(function(n){return '<button type="button" data-m="sleep" data-minutes="'+n+'">'+(n===60?'1 час':n===120?'2 часа':n+' мин')+'</button>';}).join('')+'</div><button type="button" class="qr-mini-cancel" data-m="sleep" data-minutes="0">Выключить таймер</button></div>':'';
    m.innerHTML='<div class="qr-mini-expanded-header"><i class="qr-mini-handle" aria-hidden="true"></i><button type="button" data-m="collapse" aria-label="Свернуть плеер" aria-expanded="true">'+miniIcon('down')+'</button><span>Священный Коран</span><button type="button" data-m="x" class="qr-mini-close" aria-label="Остановить">'+miniIcon('close')+'</button></div><div class="qr-mini-expanded-title"><b>'+title+'</b><small>'+artist+'</small></div>'+miniCassette(playing&&miniAudible&&!miniAudioFailed)+progress+'<div class="qr-mini-times"><span class="qr-elapsed">0:00</span><span class="qr-duration">—:—</span></div><div class="qr-mini-controls"><button type="button" data-m="p" class="qr-cassette-key"'+(miniAudioFailed?' disabled':'')+' aria-label="'+(a2.full?'Предыдущая сура':'Предыдущий аят')+'">'+miniIcon('previous')+'</button>'+toggle+'<button type="button" data-m="n" class="qr-cassette-key"'+(miniAudioFailed?' disabled':'')+' aria-label="'+(a2.full?'Следующая сура':'Следующий аят')+'">'+miniIcon('next')+'</button></div><div class="qr-mini-secondary"><button type="button" data-m="timer" class="qr-mini-timer'+(sleepUntil?' active':'')+'" aria-expanded="'+sleepMenuOpen+'"'+(sleepMenuOpen?' aria-controls="qrMiniSleepMenu"':'')+' aria-label="Таймер сна">'+miniIcon('timer')+(sleepUntil?'<span class="qr-mini-countdown">'+sleepRemaining()+'</span>':'<span>Таймер сна</span>')+'</button><button type="button" data-m="open" class="qr-mini-reading" aria-label="Открыть Коран">'+miniIcon('book')+'<span>К чтению</span></button></div>'+options;
  }
  if(!miniExpanded)m.kunMiniRememberCompact?.();
  updateMiniStatus();
}
document.addEventListener('click',function(e){
  if(sleepMenuOpen&&e.target.closest&&!e.target.closest('#qrMini')){sleepMenuOpen=false;renderMini();}
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&(sleepMenuOpen||miniExpanded)){if(sleepMenuOpen){sleepMenuOpen=false;renderMini();}else $('qrMini')?.kunMiniPresent(false);}
});
function openFromMini(){
  if(st.context==='group'&&overlay())return;
  if(P.context==='group'){if(st.context==='group'&&overlay())return;stopAudio();return;}
  if(P.context!=='juma'&&window.kunWalletLegacyMutationAllowed?.()===false&&(!window.kunWalletManagedReader?.active()||window.kunWalletManagedReader?.group)){window.kunWalletManagedNavigation?.entry('reader');return;}
  if(P.deck){openDeckPlaybackReader();return;}
  var pg=P.page;st.context=P.context||'main';buildShell();
  go(pg,{keepAudio:true}).then(function(){markPlaying();renderPlayer();});
}
window.quranListen=function(page){
  if(st.context==='group'&&overlay())return;
  deckResumeSave(true);deckResumePending=null;P.deck=false;st.context='main';P.context='main';
  var epoch=++playEpoch;
  var lp=qrLast()||{},p=Math.max(1,Math.min(604,(page|0)||lp.p||1));
  toast('Загружаю страницу '+p+'…');
  getPage(p).then(function(m){
    if(epoch!==playEpoch||sleepDue())return;
    if(rec().full){st.page=p;st.data=m;startSurah(m.ayahs[0].s);return;}
    P.q=m.ayahs.slice();P.page=p;st.page=p;st.data=m;saveLast(m);
    playIndex(0,0);
  }).catch(function(){toast('Не удалось загрузить аудио. Проверьте интернет');});
};
window.quranListenToggle=function(){if(P.i>=0&&au)toggleAudio();else window.quranListen();};

// Cassette deck. Reuses the existing Audio instance, validated
// Quran catalog and existing URL provider/fallbacks. No parallel player or
// fabricated timing, and no khatm/achievement credit for a surah playlist.
function deckState(){
  var a=P.i>=0&&P.q[P.i],duration=au&&Number.isFinite(au.duration)?au.duration:0;
  return {active:!!a,deck:!!P.deck,reciter:rec().id,surah:a?a.s:null,ayah:a&&!a.full?a.a:null,full:!!(a&&a.full),index:P.i,
    count:P.q.length,playing:!!(a&&au&&!au.paused&&!clipWaiting&&miniAudible&&!miniAudioFailed),
    pending:!!(a&&au&&!miniAudioFailed&&(clipWaiting||(P.deck&&!P.deckHold&&!!deckWatch)||(!au.paused&&!miniAudible))),
    paused:!!(a&&au&&au.paused&&!miniAudioFailed&&!clipWaiting&&!(P.deck&&!P.deckHold&&deckWatch)),
    failed:!!(a&&miniAudioFailed),elapsed:deckResumePending?deckResumePending.elapsed:a&&au&&Number.isFinite(au.currentTime)?au.currentTime:0,duration:a?duration:0,volume:audioDeck&&audioDirect&&au&&Number.isFinite(au.volume)?au.volume:deckVolume,volumeOnDevice:!!(audioDeck&&audioDirect&&au&&Math.abs(au.volume-deckVolume)>.04)};
}
function deckChooseReciter(id){
  if(!RECS.some(function(r){return r.id===id;}))return false;
  stopAudio();putSetting('rec',id);return true;
}
function startDeckSurah(id,s){
  s=Number(s);
  if(!Number.isInteger(s)||s<1||s>114||!RECS.some(function(r){return r.id===id;}))return false;
  stopAudio();putSetting('rec',id);playEpoch++;P.deck=true;P.context='main';P.page=SP[s-1]||1;
  P.q=[{s:s,a:0,n:0,full:true}];
  var resume=deckResumeRead(id,s),urls=audioUrls(P.q[0]);if(resume&&(!urls[resume.source]))resume=null;deckResumeLast(id,s);playIndex(0,resume?resume.source:0,false,false,false,false,resume);return true;
}
function moveDeckSurah(delta,hold,finished){
  if(!P.deck||P.i<0||sleepDue())return false;
  var current=P.q[P.i],s=current.s+delta;
  if(s<1){if(au)au.currentTime=0;return false;}if(s>114){stopAudio();return false;}
  if(!finished&&!au?.ended)deckResumeSave(true);deckResumePending=null;deckResumeLast(rec().id,s);playEpoch++;P.page=SP[s-1]||1;P.q=[{s:s,a:0,n:0,full:true}];playIndex(0,0,false,hold);return true;
}
function openDeckPlaybackReader(){
  if(window.kunWalletLegacyMutationAllowed?.()===false&&(!window.kunWalletManagedReader?.active()||window.kunWalletManagedReader?.group)){window.kunWalletManagedNavigation?.entry('reader');return;}
  if(st.context==='group'&&overlay())return;
  var a=P.i>=0&&P.q[P.i];
  if(!a){window.openQuranReader();return;}
  st.context='main';buildShell();
  var epoch=playEpoch,token=++st.navTok,s=a.s,ay=Math.max(1,a.a||1);
  apiGet('/ayah/'+s+':'+ay).then(function(d){
    if(qrNavigationCurrent(token)&&epoch===playEpoch)go(d.page||P.page,{keepAudio:true,focus:{s:s,a:ay}}).then(function(){markPlaying();renderPlayer();});
  }).catch(function(){if(qrNavigationCurrent(token)&&epoch===playEpoch)go(P.page,{keepAudio:true,focus:{s:s,a:ay}}).then(function(){markPlaying();renderPlayer();});});
}
window.KunQuranDeckAudio=Object.freeze({
  catalog:function(){return {reciters:RECS.map(function(r){return {id:r.id,name:r.n,clip:!!r.clip,fullSurah:!!DECK_FULL_SOURCES[r.id]};}),surahs:S.map(function(x){return {number:x.n,name:x.r,arabic:x.a,ayahs:x.c};})};},
  state:deckState,bookmark:deckResumeRead,choose:deckChooseReciter,start:startDeckSurah,
  pause:pauseAudio,resume:resumeAudio,stop:stopAudio,
  previous:function(){if(P.deck&&P.i>=0&&P.q[P.i].full){moveDeckSurah(-1,!!(au&&au.paused));return;}if(P.i>0){if(P.deck&&au&&au.paused)playIndex(P.i-1,0,false,true);else prevAyah();}},
  next:function(){if(P.deck&&P.i>=0&&P.q[P.i].full){moveDeckSurah(1,!!(au&&au.paused));return;}if(P.i>=0&&P.i+1<P.q.length){if(P.deck&&au&&au.paused)playIndex(P.i+1,0,false,true);else nextAyah(true);}},
  volume:function(value){
    if(Number.isFinite(value)){deckVolume=Math.max(0,Math.min(1,value));putSetting('deckVolume',deckVolume);
      if(au&&audioDeck){if(!window.KunDeckAmbience?.setRecitationVolume(au,deckVolume))try{au.volume=deckVolume;}catch(e){}}
      if(window.KunQuranDeckAudio)window.dispatchEvent(new CustomEvent('kun-quran-deck-state'));
    }
    return audioDeck&&audioDirect&&au&&Number.isFinite(au.volume)?au.volume:deckVolume;
  },
  seek:function(seconds){if(P.i>=0&&au&&Number.isFinite(au.duration)&&au.duration>0&&Number.isFinite(seconds)){deckResumePending=null;au.currentTime=Math.max(0,Math.min(au.duration,seconds));deckResumeSave(true);}},
  openReading:function(s){if(P.i>=0)openFromMini();else window.openQuranReader(Number(s)||1);}
});


// ---------- отметка страницы (хатм и карточки сур) ----------
function markRead(auto,pg){
  var p=pg||st.page;
  if(st.data?.localReadOnly&&p===st.data.page){if(!auto)toast('Отметка прочтения доступна после загрузки страницы онлайн');return;}
  if(st.context==='juma'||(auto&&P.context==='juma')){if(!auto){st.jumaPages||=[];if(!st.jumaPages.includes(p))st.jumaPages.push(p);toast('Страница прочитана · вне хатма');renderBottom();}return;}
  if(window.kunWalletLegacyMutationAllowed?.()===false){
    var managedReader=window.kunWalletManagedReader;
    if(auto||!managedReader?.active()||st.view!=='page'||!overlay()||overlay().classList.contains('closing')||!(st.loadedTok===st.navTok)||st.data?.page!==p||pg&&pg!==st.page)return;
    if(!!managedReader.group!==(st.context==='group'))return;
    var input={page:p,model:st.data,context:st.context,group:st.group,auto:false},state=managedReader.readerState(input);
    if(!state.ready||state.done)return;
    Promise.resolve(managedReader.readPage(input)).then(function(ok){if(overlay()&&st.page===p&&managedReader===window.kunWalletManagedReader){toast(ok?'Страница подтверждена сервером':'Не удалось подтвердить · синхронизируйте профиль');renderBottom();}}).catch(function(){if(overlay())renderBottom();});return;
  }
  if(st.context==='group'||(auto&&P.context==='group')){
    if(auto||st.view!=='page'||!overlay()||overlay().classList.contains('closing')||st.loadedTok!==st.navTok||st.data?.page!==p||p!==st.page)return;
    var scope=st.group;if(!window.groupKhatmReaderState?.(p,scope)?.ready)return;
    Promise.resolve(window.groupKhatmOnPage?.(p,scope)).then(function(){if(st.context==='group'&&st.group===scope&&st.page===p)renderBottom();});return;
  }
  var rp=qrPageList('qr_readpages');
  var atKhatm=khatmPage()===p,cool=window.checkKhatmCooldown?.();
  if(rp.indexOf(p)>=0 && (!atKhatm || cool)){if(!auto)toast('Эта страница уже отмечена');return;}
  if(rp.indexOf(p)<0){rp.push(p);lsSet('qr_readpages',rp);}
  try{
    if(atKhatm&&!cool&&typeof window.advanceKhatmPages==='function'){window.advanceKhatmPages(1);toast('Страница '+p+' прочитана · хатм +1');}
    else if(typeof window.trackKhatmCompletedSurahs==='function'){window.trackKhatmCompletedSurahs(p,p);toast('Страница '+p+' отмечена');}
    else toast('Страница '+p+' отмечена');
  }catch(e){console.warn('Не удалось отметить страницу',e);toast('Страница отмечена');}
  renderBottom();
}

// ---------- события ----------
function onClick(e){
  var ayEl=e.target.closest&&e.target.closest('.qr-ay');
  var t=e.target.closest&&e.target.closest('[data-act]');
  if(!t&&ayEl&&st.view==='page'){ayahSheet(+ayEl.dataset.s,+ayEl.dataset.a);return;}
  if(!t)return;
  var act=t.dataset.act,d=t.dataset;
  switch(act){
    case 'close':closeQR(false);break;
    case 'home':showHome();break;
    case 'settings':settingsSheet();break;
    case 'verse-actions':ayahSheet(+d.s,+d.a);break;
    case 'open-bookmarks':if(st.context!=='group'){st.tab='bm';showHome();}break;
    case 'tajweed':tajweedSheet();break;
    case 'toggle-tajweed':putSetting('tajweed',!setting('tajweed',true));if(st.data){renderPage(null,true);loadSupplemental(st.data)}tajweedSheet();break;
    case 'set-display':if(['showar','showtr','tajweed','translit','tafsir'].indexOf(d.key)<0)break;if(d.key==='showar'&&setting('showar',true)){putSetting('mode','tr');putSetting('showtr',true)}if(d.key==='showtr'&&setting('showtr',true)&&!setting('showar',true))putSetting('showar',true);putSetting(d.key,!setting(d.key,d.key==='showar'||d.key==='showtr'||d.key==='tajweed'));refreshSettings(true);break;
    case 'set-theme':if(['light','dark'].indexOf(d.id)>=0){putSetting('readerTheme',d.id);refreshSettings(false)}break;
    case 'set-color':if(['auto','emerald','gold','contrast'].indexOf(d.id)>=0){putSetting('readerColor',d.id);refreshSettings(false)}break;
    case 'set-follow':putSetting('follow',!setting('follow',true));refreshSettings(false);break;
    case 'set-lens':{
      if(st.view!=='page')break;
      var enabled=!setting('medinaLens',true);putSetting('medinaLens',enabled);
      if(!enabled&&medinaState?.lens){dismissMedinaLens(medinaState,true);medinaState.drag=null;}
      settingsSheet();break;
    }
    case 'size-step':putSetting('fs',Math.max(20,Math.min(60,+setting('fs',40)+Number(d.d))));refreshSettings(false);break;
    case 'focus-mode':if(st.view==='page'){closeSheet();overlay().classList.remove('qr-focus');}else toast('Сначала откройте страницу');break;
    case 'exit-focus':overlay().classList.remove('qr-focus');break;
    case 'set-automark':if(!autoMarkAllowed())break;putSetting('automark',!setting('automark',true));settingsSheet();break;
    case 'sheet-close':closeSheet();break;
    case 'tab-surahs':st.tab='surahs';renderHome();break;
    case 'tab-juz':st.tab='juz';renderHome();break;
    case 'tab-bm':st.tab='bm';renderHome();break;
    case 'open-page':go(+d.p);break;
    case 'open-surah':openSurah(+d.n);break;
    case 'goto-ayah':gotoAyah(+d.s,+d.a,d.p?+d.p:0);break;
    case 'bm-del':toggleBM(+d.s,+d.a);renderHome();break;
    case 'prev':if(st.sheet)closeSheet();if(st.data?.localReadOnly||setting('mode','medina')==='medina'){if(!medinaMove(-1))go(st.page-1);break;}go(st.page-1);break;
    case 'next':if(st.sheet)closeSheet();if(st.data?.localReadOnly||setting('mode','medina')==='medina'){if(!medinaMove(1))go(st.page+1);break;}if(st.view==='page'&&st.data&&autoMarkAllowed()&&setting('automark',true))markRead(true);go(st.page+1);break;
    case 'jump':jumpSheet();break;
    case 'jump-go':{var v=parseInt(($('qrJump')||{}).value,10);if(v>=1&&v<=604){closeSheet();go(v);}else toast('Введите номер от 1 до 604');break;}
    case 'goto-khatm':if(st.context==='main')go(khatmPage());break;
    case 'retry':go(+d.p);break;
    case 'read':if(st.data&&st.data.page===st.page&&!body().querySelector('.qr-loading,.qr-error'))markRead();break;
    case 'mode-medina':case 'mode-mushaf':case 'mode-tr':{
      var nm=act==='mode-tr'?'tr':act==='mode-medina'?'medina':'mushaf';putSetting('mode',nm);if(nm!=='tr')putSetting('showar',true);renderTop();renderBottom();
      if(st.data){renderPage(null,true);loadSupplemental(st.data);if(nm==='tr'&&!st.data.localReadOnly&&!st.data.hasTr){var m0=st.data;ensureTranslation(m0).then(function(){if(st.data===m0&&setting('mode','medina')==='tr')renderPage();}).catch(function(){toast('Перевод недоступен без интернета');});}}
      if(st.sheet)settingsSheet();break;}
    case 'play':
      if(st.data?.localReadOnly)break;
      if(st.sheet)closeSheet();
      if(P.i>=0&&au)toggleAudio();
      else startPlayback(0);
      break;
    case 'play-from':{
      if(st.data?.localReadOnly)break;
      closeSheet();
      var idx=st.data.ayahs.findIndex(function(x){return x.s===+d.s&&x.a===+d.a;});
      startPlayback(Math.max(0,idx));break;}
    case 'pl-toggle':toggleAudio();break;
    case 'pl-prev':prevAyah();break;
    case 'pl-next':nextAyah(true);break;
    case 'pl-timer':sleepSheet();break;
    case 'pl-sleep':setSleep(Number(d.minutes));closeSheet();break;
    case 'pl-stop':stopAudio();break;
    case 'pl-speed':{var sp=setting('sp',1),sq=[1,1.25,1.5,0.85],ni=(sq.indexOf(sp)+1)%sq.length;putSetting('sp',sq[ni]);if(au)au.playbackRate=sq[ni];renderPlayer();break;}
    case 'bm':{if(st.context==='group'||st.data?.localReadOnly)break;var on=toggleBM(+d.s,+d.a,st.page);closeSheet();toast(on?'Закладка добавлена':'Закладка удалена');if(st.data)renderPage();break;}
    case 'copy':if(st.data?.localReadOnly)break;copyText(ayahText(+d.s,+d.a)).then(function(){closeSheet();toast('Скопировано');}).catch(function(){toast('Не удалось скопировать');});break;
    case 'share':{if(st.data?.localReadOnly)break;var tx=ayahText(+d.s,+d.a);if(navigator.share){navigator.share({text:tx}).catch(function(){});}else copyText(tx).then(function(){toast('Скопировано');}).catch(function(){});break;}
    case 'set-font':if(FONTS.some(function(f){return f.id===d.id;})||d.id==='medina'&&setting('mode','medina')==='medina'){putSetting(setting('mode','medina')==='medina'?'medinaFont':'fi',d.id);refreshSettings(false);}break;
    case 'set-auto':putSetting('auto',!setting('auto',true));settingsSheet();break;
    case 'clear-cache':{qrPageList('qr_pidx').forEach(function(p){try{localStorage.removeItem('qrp_'+p);}catch(x){}});lsSet('qr_pidx',[]);mem={};extraMem={};toast('Сохранённые страницы удалены');break;}
  }
}
function onInput(e){
  var t=e.target;
  if(t.id==='qrSearch'){st.query=t.value;var l=$('qrList');if(l)l.innerHTML=surahListHtml(st.query);}
  else if(t.dataset&&t.dataset.act==='set-size'){
    var v=parseInt(t.value,10);putSetting('fs',v);var s=$('qrFsv');if(s)s.textContent=v;
    if(st.view==='page'&&st.data&&(st.data.localReadOnly||setting('mode','medina')==='medina'))renderMedina(null);var pg=document.querySelector('.qr-page');if(pg)pg.style.fontSize=v+'px';var prev=document.querySelector('.qr-preview-ar');if(prev)prev.style.fontSize=v+'px';
  }else if(t.dataset&&t.dataset.act==='set-rusize'){var v=+t.value;putSetting('rusize',v);applyReaderPrefs();var el=$('qrRusv');if(el)el.textContent=v;}
}
function onChange(e){
  var t=e.target;
  if(t.dataset&&t.dataset.act==='set-edition'){if(EDITIONS[t.value]){putSetting('tr',t.value);refreshSettings(true)}return;}
  if(t.dataset&&t.dataset.act==='set-spacing'){if(['1.75','2.05','2.35','2.7'].includes(t.value)){putSetting('spacing',t.value);refreshSettings(false)}return;}
  if(t.dataset&&t.dataset.act==='set-rec'){
    var old=P.i>=0&&P.q[P.i];putSetting('rec',t.value);
    if(old&&!sleepDue()){
      if(rec().full)startSurah(old.s);
      else if(old.full){if(st.data)startPlayback(0);else{var pg=P.page;stopAudio();window.quranListen(pg);}}
      else playIndex(P.i,0);
    }
    settingsSheet();
  }
}
function qrNavigationCurrent(token){var o=overlay();return token===st.navTok&&o&&!o.classList.contains('closing');}
function openSurah(n){
  if(!qrSurahAyah(n,1))return;
  var token=++st.navTok;
  st.view='page';renderTop();renderBottom();showLoading();
  resolveSurahPage(n).then(function(p){if(qrNavigationCurrent(token))go(p,{focus:{s:n,a:1}});});
}
function gotoAyah(s,a,p){
  if(!qrSurahAyah(s,a))return;
  if(qrPageNumber(p)){go(p,{focus:{s:s,a:a}});return;}
  var token=++st.navTok;
  st.view='page';renderTop();renderBottom();showLoading();
  apiGet('/ayah/'+s+':'+a).then(function(d){if(!qrPageNumber(d?.page))throw Error('invalid Quran page');if(qrNavigationCurrent(token))go(d.page,{focus:{s:s,a:a}});}).catch(function(){if(qrNavigationCurrent(token))go(SP[s-1]||1,{focus:{s:s,a:a}});});
}

// ---------- публичный вход ----------
window.openFridayQuran=function(){if(st.context==='group')window.returnToGroupKhatm?.();st.group=null;stopAudio();st.context='juma';st.jumaPages=[];buildShell();renderMini();openSurah(18);};
window.openQuranReader=function(arg){
  if(window.kunWalletLegacyMutationAllowed?.()===false&&(!window.kunWalletManagedReader?.active()||window.kunWalletManagedReader?.group)){window.kunWalletManagedNavigation?.entry('reader');return;}
  if(st.context==='group')window.returnToGroupKhatm?.();st.group=null;st.context='main';
  if((P.context==='juma'||P.context==='group')&&P.i>=0)stopAudio();
  if(arg===undefined&&P.deck&&P.i>=0){openDeckPlaybackReader();return;}
  buildShell();
  renderMini();
  if(arg===undefined&&P.i>=0&&P.q[P.i]){go(P.page,{keepAudio:true}).then(function(){markPlaying();renderPlayer();});return;}
  if(typeof arg==='number'&&arg>=1&&arg<=114){openSurah(arg);return;}
  showHome();
};
window.openQuranPage=function(p){if(window.kunWalletLegacyMutationAllowed?.()===false&&(!window.kunWalletManagedReader?.active()||window.kunWalletManagedReader?.group)){window.kunWalletManagedNavigation?.entry('reader');return;}if(st.context==='group')window.returnToGroupKhatm?.();st.group=null;st.context='main';if((P.context==='juma'||P.context==='group')&&P.i>=0)stopAudio();buildShell();go(+p||1);};
window.openGroupQuranPage=function(p,scope){
  if(!qrPageNumber(p)||!scope||typeof scope.uid!=='string')return false;
  if(window.kunWalletLegacyMutationAllowed?.()===false){if(!window.kunWalletManagedReader?.active()||!window.kunWalletManagedReader.group)return false;}
  else if(!window.groupKhatmReaderState?.(p,scope)?.ready)return false;
  stopAudio();st.context='group';st.group=scope;buildShell();go(p);return true;
};
console.log('📖 Коран v4 (страницы мусхафа, перевод, аудио)');
})();
