// Quran, Hud 11:25–49. These original short paraphrases are NOT a translation.
// The parent supplies the exact, selected translation and recitation per ayah.
// No invented chronology, count, names, geography or depictions of prophets.
export const SURAH=11,FIRST=25,LAST=49,COUNT=25,GLOBAL_FIRST=1498;
export const VERSES=Object.freeze([
 [25,'Предостережение','Нух был послан к своему народу с ясным предостережением.',[0,1]],
 [26,'Поклонение одному Аллаху','Нух призвал поклоняться только Аллаху и предостерёг от мучительного наказания.',[2]],
 [27,'Отказ вельмож','Неверующие вельможи отвергли призыв: они пренебрегали уверовавшими и считали их лжецами.',[3]],
 [28,'Ясное доказательство','Нух указал на доказательство и милость Господа: нельзя навязать их тем, кто не желает принять.',[4,5]],
 [29,'Не ради богатства','Нух не просил богатства за призыв и не отгонял уверовавших. Его награда у Аллаха.',[6,7]],
 [30,'Не отгонять верующих','Нух спросил, кто защитит его от Аллаха, если он отгонит уверовавших.',[8]],
 [31,'Знание сокровенного','Нух не притязал на сокровищницы Аллаха, знание сокровенного или положение ангела. Аллах знает сердца людей.',[9,10]],
 [32,'Требование наказания','Отвергнувшие призыв потребовали того наказания, которым их предостерегали.',[11]],
 [33,'Воля Аллаха','Нух ответил, что наказание наступит, если Аллах пожелает, и избежать Его решения невозможно.',[12]],
 [34,'Наставление','Добрый совет не поможет тому, кого Аллах пожелает оставить в заблуждении. Возвращение к Нему.',[13]],
 [35,'Обвинение в вымысле','Аят отвечает на обвинение в вымысле: каждый несёт ответственность за собственное деяние.',[14]],
 [36,'Оставшиеся верующие','Нуху было открыто, что больше никто из его народа не уверует, кроме уже уверовавших.',[15]],
 [37,'Повеление строить ковчег','Нуху было велено построить ковчег по откровению Аллаха и не просить за несправедливых.',[16,17]],
 [38,'Строительство ковчега','Нух строил ковчег, а проходившие вельможи насмехались над ним.',[18,19]],
 [39,'Предупреждение о наказании','Нух предостерёг, что станет известно, кого постигнет позоряющее и непреходящее наказание.',[20]],
 [40,'Начало потопа','Когда пришло повеление, из печи хлынула вода. На ковчег надлежало взять пары живых существ, семью с оговорённым исключением и уверовавших.',[21,22,23]],
 [41,'Отплытие','Нух призвал подняться на ковчег: с именем Аллаха его плавание и остановка.',[24]],
 [42,'Волны, словно горы','Ковчег плыл среди огромных волн. Нух призвал своего сына подняться на него.',[25,26]],
 [43,'Разделившая волна','Сын надеялся укрыться на горе, но волна разделила их. Защита лишь по милости Аллаха.',[27,28]],
 [44,'Вода убывает','Дождь прекратился, вода убыла. Ковчег остановился на аль-Джуди.',[29,30]],
 [45,'Мольба Нуха','Нух обратился к Господу о сыне, признавая истинность Его обещания и справедливость суда.',[31]],
 [46,'Ответ на мольбу','Нуху было указано не просить о том, чего он не знает: деяние сына было неправедным.',[32]],
 [47,'Просьба о прощении','Нух попросил защиты от просьб без знания, прощения и милости.',[33]],
 [48,'Мир и благословения','Нуху было велено сойти с миром и благословениями; аят также предостерегает будущие народы.',[34,35]],
 [49,'Терпение','Этот рассказ из сокровенного был открыт в откровении. Аят призывает к терпению: благой исход за богобоязненными.',[36]]
].map(([ayah,title,text,art])=>Object.freeze({ayah,verse:'11:'+ayah,title,text,art:Object.freeze(art)})));
const P={
 day:['#1b3850','#689b9d','#cce5cb'], amber:['#53333b','#cd8851','#ffda91'],
 blue:['#16284e','#517db0','#b6ddf7'], teal:['#123b45','#37999a','#b5f0d7'],
 storm:['#10263d','#337f9f','#92e7e2'], flood:['#0d3248','#2f8295','#a3e6e2'],
 timber:['#49301e','#b67a43','#ffd598'], calm:['#24584b','#73ab81','#ffedb3'],
 night:['#17233e','#526d9a','#c5dcf2'], dawn:['#4f3d54','#d58e76','#ffe7b4']
};
const A=(id,label,kind,palette,options={})=>Object.freeze({id,label,kind,palette:P[palette],...options});
// Illustrations are code-built symbolic landscapes or plausible stylized
// objects, not a reconstruction of ancient locations, people or the ark's
// unknown exact dimensions. Camera values are distinct local framing poses.
export const ARTS=Object.freeze([
 A('village-dawn','Долина','village','amber',{variant:0,camera:[.90,1.08,-.05,-.02,.08,.04]}),
 A('open-road','Дорога','valley','day',{variant:1,camera:[1.14,.91,.08,-.06,-.02,.05]}),
 A('single-path','Ясный путь','valley','amber',{variant:2,camera:[.87,1.02,0,.03,.10,-.01]}),
 A('high-settlement','Поселение','village','blue',{variant:3,camera:[1.10,1.00,-.08,.04,0,.06]}),
 A('open-pass','Перевал','valley','teal',{variant:4,camera:[.98,1.12,-.06,.08,.05,-.03]}),
 A('two-roads','Два направления','valley','day',{variant:5,camera:[1.04,.93,.06,-.05,.03,.08]}),
 A('earthly-goods','Песчаный край','terraces','amber',{variant:6,camera:[.96,1.13,-.04,.02,.08,0]}),
 A('shelter','Укрытие','village','teal',{variant:7,camera:[1.10,.96,.04,-.03,-.02,.05]}),
 A('quiet-path','Тихая долина','valley','blue',{variant:8,camera:[.88,1.07,.04,-.05,.10,.01]}),
 A('night-sky','Ночное небо','sky','night',{variant:9,camera:[1.08,.93,-.03,.05,.02,.09]}),
 A('light-horizon','Горизонт','valley','dawn',{variant:10,camera:[.92,1.08,-.03,.06,.02,-.05]}),
 A('gathering-clouds','Тучи','clouds','storm',{variant:11,storm:.25,camera:[.91,1.08,.05,-.05,.05,-.02]}),
 A('distant-thunder','Далёкий горизонт','clouds','night',{variant:12,storm:.38,camera:[1.12,.93,-.06,.02,-.02,.04]}),
 A('winding-valley','Извилистая дорога','valley','night',{variant:13,camera:[.91,1.06,.05,-.04,.09,-.03]}),
 A('separate-ridges','Два хребта','terraces','night',{variant:14,camera:[1.06,.98,-.05,.07,.06,-.02]}),
 A('dim-settlement','Сумерки','village','blue',{variant:15,storm:.2,camera:[1.05,.90,.04,-.06,.01,.07]}),
 A('timber','Материалы','build','timber',{build:0,variant:16,camera:[.93,1.12,-.07,.05,.04,-.04]}),
 A('framework','Каркас','build','timber',{build:1,variant:17,camera:[1.12,.97,.06,-.06,-.02,.05]}),
 A('hull','Корпус','build','timber',{build:2,variant:18,camera:[.90,1.10,-.04,.05,.04,-.04]}),
 A('ark-ready','Ковчег','build','amber',{build:3,variant:19,camera:[1.02,.89,.06,-.05,-.02,.05]}),
 A('darkening-sky','Грозовые тучи','build','storm',{build:3,variant:20,storm:.45,camera:[.93,1.06,.04,-.04,.09,.01]}),
 A('water-rising','Вода поднимается','spring','flood',{variant:21,storm:.6,camera:[1.10,.93,-.05,.05,-.04,.05]}),
 A('floodplain','Поднимающаяся вода','flood','flood',{water:.45,boat:1,variant:22,storm:.75,camera:[.91,1.06,-.04,.05,.04,-.04]}),
 A('pairs-boarding','Пары и ковчег','boarding','storm',{water:.50,boat:1,variant:23,storm:.63,camera:[1.03,.92,.05,-.04,-.02,.05]}),
 A('departure','Отплытие','flood','teal',{water:.56,boat:1,variant:24,storm:.63,camera:[.89,1.07,-.04,.06,.08,-.03]}),
 A('mountain-waves','Волны, словно горы','flood','storm',{water:.66,boat:1,variant:25,storm:1,camera:[1.09,.92,.08,-.08,-.03,.07]}),
 A('storm-journey','Среди волн','flood','flood',{water:.75,boat:1,variant:26,storm:1,camera:[.91,1.08,-.07,.06,.07,-.03]}),
 A('far-ridge','Далёкая гора','flood','night',{water:.68,boat:1,ridge:true,variant:27,storm:.95,camera:[1.10,.89,.03,-.08,-.04,.06]}),
 A('wall-of-water','Разделившая волна','flood','storm',{water:.80,boat:.65,ridge:true,barrier:true,variant:28,storm:1,camera:[.93,1.09,-.07,.06,.04,-.04]}),
 A('rain-ceasing','Тучи расходятся','flood','teal',{water:.55,boat:1,variant:29,storm:.25,camera:[1.08,.92,.05,-.04,-.04,.05]}),
 A('judi','Аль-Джуди','rest','calm',{variant:30,boat:1,water:.26,camera:[.88,1.05,-.04,.04,.07,-.04]}),
 A('still-ark','Тишина ковчега','rest','blue',{variant:31,boat:1,water:.18,camera:[1.10,.98,.06,-.03,-.02,.05]}),
 A('mountain-silence','Горная тишина','terraces','blue',{variant:32,camera:[.94,1.07,-.06,.05,.06,-.02]}),
 A('quiet-dawn','Тихий рассвет','valley','dawn',{variant:33,camera:[1.06,.91,.05,-.04,-.04,.05]}),
 A('disembark','Мирный берег','rest','calm',{variant:34,boat:1,water:.13,camera:[.92,1.08,-.04,.05,.06,-.04]}),
 A('green-valley','Долина мира','valley','calm',{variant:35,camera:[1.10,.94,.06,-.05,-.02,.05]}),
 A('final-horizon','Горизонт терпения','sky','dawn',{variant:36,camera:[.97,1.08,0,.01,.04,.06]})
]);
export const verseByIndex=i=>VERSES[Math.max(0,Math.min(COUNT-1,i))];
// Each multi-beat verse develops throughout its full duration and spends
// 18–24% in each smooth internal morph. At verse breaks the next art is
// approached without starting its reading before the player's 1.25s gap.
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function visualAt(index,progress,transition=0,reduced=false){
 const v=verseByIndex(index),ids=v.art,u=clamp(progress);
 if(reduced)return{art:ids.at(-1),next:ids.at(-1),blend:0,local:u,label:ARTS[ids.at(-1)].label};
 if(transition>0&&index<COUNT-1){
  const at=ids.at(-1),next=verseByIndex(index+1).art[0];return{art:at,next,blend:ease(transition),local:1,label:ARTS[at].label};
 }
 const n=ids.length,phase=Math.min(n-1,Math.floor(u*n)),p=clamp(u*n-phase),at=ids[phase];
 const next=ids[Math.min(phase+1,n-1)],blend=phase===n-1?0:ease((p-.64)/.36);
 return{art:at,next,blend,local:p,label:ARTS[blend>.5?next:at].label};
}
