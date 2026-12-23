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

Muhammad al-Luhaidan (Мухаммад аль-Люхайдан): v83 uses the official
[MP3Quran v4 audio API](https://docs.mp3quran.net/play-audio), recitation
`muhammad-luhaidan/r1`, with 114 surahs and provider-supplied verse clips.
The provider may queue a clip on the initial request; the player retries
the same verse up to three times (5, 10, 15 seconds), warms at most the next
verse, and cancels pending retries when stopping or changing track.
The player does not silently skip unavailable verses or award listening
credit for partial pages. Manual page marking is unchanged. Recordings
are streamed directly from the provider, never rehosted.
The earlier full-surah-only reciter entry has been removed.
The v4 verse-timing catalogue was checked for every surah: all 6,236 unique
numbered ayahs are present. Surah 14 has two timing rows for ayah 50; the
provider's resulting audio clip is 17.868 seconds, covering both adjacent
ranges (969.030–986.857 seconds). Sample MP3s were decoded and metadata checked
for sections of surahs 1, 2, 14, 18 and 114; not every clip was downloaded or
audited by ear.

Chechen reciters: a separate curated catalogue in reader settings lists
publicly published selections of nine readers. None is claimed to cover
the complete Quran. Links open the original publisher/platform and do not
copy recordings to the application, select a misleading whole-Quran audio
edition, or automatically credit khatm. See the catalogue for individual sources.
