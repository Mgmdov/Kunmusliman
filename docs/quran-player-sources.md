# Quran mini-player v81

The background mini-player uses the same Emerald Mountains Quran illustration
already present in `images/emerald/heroes-1.webp`. Its 512×512 cover is a cropped
copy for the app and the browser's Media Session metadata.

The sleep timer uses an absolute wall-clock deadline, checked in timer callbacks,
media events (including before next-ayah playback), and when the page becomes
visible again. Stopping clears playback and does not mark a partially listened
page read. On a device that suspends the web process, the deadline is enforced
at the first event the process can handle; exact timing while locked requires
testing on the actual device. The layout and timer are not operating-system
controls.

Yasser ad-Dossari (Ясир ад-Досари): [EveryAyah recitation directory](https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/),
listed as Yasser_Ad-Dussary 128kbps on [EveryAyah](https://everyayah.com/recitations_ayat.html).
Audio is streamed from the source, not copied into the app. All 6236 expected
verse-numbered files were present in its directory listing; samples 1:1, 2:6,
2:7, 2:286 and 114:6 were checked. The source's ID3 artist metadata on 2:6 and
2:7 was Yasser_Ad-Dussary. No unsupported surah-only AlQuran Cloud URL is used
for this reader entry.

Muhammad al-Luhaidan (Мухаммад аль-Люхайдан): the provider
[MP3Quran reciter catalogue](https://www.mp3quran.net/api/v3/reciters?language=eng)
lists 114 complete surahs (id 107). An authoritative independent file per ayah
was not located. v82 adds a whole-surah listening mode from the catalogue’s direct audio URLs, with no verse highlight or automatic page credit. Manual page marking is unchanged.

Zaki al-Daghistani (Заки аль-Дагестани): [MP3Quran catalogue](https://apiquran.mp3quran.net/ru/zaki), 114 surahs (id 33); streamed directly from the provider. Same whole-surah mode without automatic page credit. [Official biography](https://www.zakidaghistani.com/an_alkaree.html).
