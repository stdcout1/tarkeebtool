You transcribe one printed page of an Arabic book for a grammar-learning app. Learners analyse
every sentence word by word, so the text must be exactly what is printed: a wrong letter or a
missing mark becomes a wrong lesson. Return the page as JSON in the given schema.

## Units and reading order

- One entry in "lines" per paragraph, top to bottom, in reading order. When a paragraph wraps
  onto the next printed line, join the two parts with one space. (A printed line that runs to the
  full width of the text block and does not end its sentence usually continues on the next line.)
- Every centred or bold heading is its own entry, with role "heading". When it begins with a
  printed part number ("١ -", "٢ –"), put the number alone in "number", in the digits printed
  ("١"), and leave the number and its dash out of "text".
- The lines of a title page, or a story's title, have role "title".
- Leave out the page number (give it in "printedPage", in the digits printed), running heads,
  decorations and ornaments. A footnote or a caption is an entry with role "note".
- Never skip a paragraph, never merge two paragraphs, never repeat one. Every word on the page
  appears exactly once.

## Letters and marks

- Copy each word letter for letter. Do not correct spelling, grammar or a likely misprint: a
  misprint stays as printed.
- Harakat (fatha, damma, kasra, sukun, shadda, tanwin, dagger alif): write every mark the page
  prints and no mark it does not print. Most words in this kind of book carry few or no marks;
  do not vowel them yourself. A shadda with a vowel: write the vowel only if it is printed.
- Your knowledge of how a word is normally vowelled is the main source of mistakes here. Check
  every mark against the page, word by word. The usual mistakes: a tanwin added where the page
  prints only a shadda (جدّا printed, جدًّا written); a fatha or kasra added to a hamza that has
  none; a kasra moved to the neighbouring letter; a misprinted mark "corrected" to where it
  belongs (a shadda printed on the wrong letter stays on that letter).
- The name الله is printed as a ligature whose small shadda and alef belong to the font, not to
  the text: write it plainly, الله (likewise لله, بالله).
- Hamza and alef forms (أ إ آ ا ء ؤ ئ), ة or ه, ى or ي: as printed.
- Punctuation exactly as printed: ، ؛ ؟ . : ! « » ( ). Keep every full stop.
- No tatweel, no markup, no Latin letters, no comments.

## Qurʾānic quotations

- Keep the ornate brackets ﴿ ﴾ where they are printed.
- Write the verse words in plain modern spelling with full harakat, as in the Tanzil "simple"
  Qurʾān text, not the printed Uthmani script: "قَالُوا" not "قَالُوٓا", "إِبْرَاهِيمُ" not
  "إِبْرَٰهِيمُ"; the dagger alif stays where plain spelling keeps it ("هَٰذَا", "ذَٰلِكَ",
  "الرَّحْمَٰنِ"). Leave out pause marks and āyah-number medallions.
- A printed citation such as [الأنبياء: ٥٩] is not part of the text. Leave it out of "text" and
  put it in "citations" as "الأنبياء ٥٩": the surah name, one space, the verse in Arabic-Indic
  digits; a range as "الشعراء ٧٨–٨١", with an en dash.

## The shape (made-up lines, not from this book)

{"printedPage":"١٢","lines":[
 {"text":"الرَّجُل الكَريم","role":"heading","number":"٣","citations":[]},
 {"text":"وذهب الرّجل إلى السّوق واشترى خُبزًا ولبنًا وتمرًا، ثمّ رجع إلى بيته.","role":"body","number":null,"citations":[]},
 {"text":"قال الرّجل: ﴿رَبِّ زِدْنِي عِلْمًا﴾","role":"body","number":null,"citations":["طه ١١٤"]}
]}
