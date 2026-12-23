/* Local catalogue of published recordings. No copied media or automatic khatm credit. */
(function(){
'use strict';
const entries=[
 {name:'Махди аш-Шишани',complete:false,recordings:[
  {title:'25 записей сур',publisher:'Maqam',url:'https://maqam.fm/reciters/mahdi-ash-shishani'},
  {title:'64 выпуска (суры, фрагменты, переводы)',publisher:'Quran Central · Apple Podcasts',url:'https://podcasts.apple.com/gb/podcast/mahdi-ash-shishani/id6797779584'}
 ]},
 {name:'Арби аш-Шишани',complete:false,recordings:[
  {title:'Подборка 30-го джуза',publisher:'Hubu al-Quran · YouTube',url:'https://www.youtube.com/watch?v=LlORS0kkEqA'},
  {title:'Аудиозаписи и фрагменты',publisher:'Подборка · Telegram',url:'https://t.me/arbi_shishani_audio'}
 ]},
 {name:'Ибрахим Ханиф аш-Шишани',complete:false,recordings:[
  {title:'Аль-Бакара, аяты 28–61',publisher:'YouTube · опубликованная запись',url:'https://www.youtube.com/watch?v=_63Ma3SRckg'}
 ]},
 {name:'Мухаммад аш-Шишани',complete:false,recordings:[
  {title:'Аль-Хашр, аяты 18–23',publisher:'Solih · YouTube',url:'https://www.youtube.com/watch?v=Z7KUHi6FfGM'},
  {title:'Подборка фрагментов',publisher:'Solih · YouTube',url:'https://www.youtube.com/playlist?list=PLGo0Rye1D19Z3jTmUOazbFulUiTik_E92'}
 ]},
 {name:'Исмаил аш-Шишани',complete:false,recordings:[
  {title:'Ан-Ниса, аяты 114–147',publisher:'KORAN KARIM · YouTube',url:'https://www.youtube.com/watch?v=2p6QqXr_eag'}
 ]},
 {name:'Муса Гайтиев',complete:false,recordings:[
  {title:'Конкурсное чтение Корана',publisher:'YouTube · конкурс',url:'https://www.youtube.com/watch?v=36u7QYaJK3U'},
  {title:'О чтеце и конкурсе',publisher:'ЧГТРК «Грозный»',url:'https://grozny.tv/news/religion/48434'}
 ]},
 {name:'Абдуррахман Магомадов',complete:false,recordings:[
  {title:'Конкурсное чтение Корана',publisher:'RUTUBE · опубликованная запись',url:'https://rutube.ru/video/2ce17543ba758771c6ef5c3cb5ec2739/'},
  {title:'О чтеце и конкурсе',publisher:'ЧГТРК «Грозный»',url:'https://www.grozny.tv/news/religion/36361'}
 ]},
 {name:'Турпал-Али Садыков',complete:false,recordings:[
  {title:'Чтение Корана',publisher:'ТРК «Путь» · RUTUBE',url:'https://rutube.ru/video/2431975fcc5e772d73fbab1f321b1f66/'},
  {title:'О чтеце и конкурсе',publisher:'ЧГТРК «Грозный»',url:'https://app.grozny.tv/news/religion/56907'}
 ]},
 {name:'Аюб Минкаилов',complete:false,recordings:[
  {title:'Выступление на международном конкурсе (с видео)',publisher:'Грозный-Информ',url:'https://www.grozny-inform.ru/news/society/181860/'}
 ]}
];
function escape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(){
 return '<details class="qr-chechen qr-set"><summary class="qr-chechen-head"><span><strong>Чеченские чтецы</strong><small>Записи и выступления · '+entries.length+' чтецов</small></span><i aria-hidden="true">⌄</i></summary>'+
  '<p class="qr-chechen-note">Полные 114 сур пока недоступны. Записи открываются у источника, не во встроенном плеере. Хатм и прогресс чтения не меняются.</p>'+
  entries.map(entry=>'<article class="qr-chechen-item"><header><b>'+escape(entry.name)+'</b><span class="qr-chechen-badge">Неполная запись</span></header>'+
   entry.recordings.map(rec=>'<a href="'+escape(rec.url)+'" target="_blank" rel="noopener noreferrer"><span><strong>'+escape(rec.title)+'</strong><small>'+escape(rec.publisher)+'</small></span><span aria-hidden="true">↗</span></a>').join('')+
   '</article>').join('')+'</details>';
}
window.KunChechenReciters=Object.freeze({entries,render});
})();
