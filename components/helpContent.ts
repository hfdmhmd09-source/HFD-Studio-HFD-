// ============================================================================
// HFD Studio - Help & Documentation Content (Multilingual: ar, fr, en)
// ============================================================================

export interface HelpSectionItem {
  id: string;
  title: string;
  content: string[];
  type?: 'p' | 'ol' | 'ul';
  bulletItems?: { label?: string; text: string }[];
}

export interface HelpContentLocale {
  modalTitle: string;
  closeText: string;
  versionLabel: string;
  sections: HelpSectionItem[];
}

export const HELP_CONTENT: Record<'ar' | 'fr' | 'en', HelpContentLocale> = {
  ar: {
    modalTitle: "حول HFD Studio وطريقة الاستخدام",
    closeText: "إغلاق",
    versionLabel: "الإصدار",
    sections: [
      {
        id: "sec-keys",
        title: "⚠️ مهم قبل البدء: أضف مفاتيحك الخاصة",
        type: 'ol',
        content: [
          "التطبيق لا يعمل من دون مفاتيح، وعلى كل مستخدم إضافة مفتاحه بنفسه حتى لا تُستهلك حصة صاحب التطبيق.",
          "1) اضغط زر 🔑 في أعلى الصفحة.",
          "2) مفتاح Gemini مطلوب: اضغط «احصل عليه»، سجّل الدخول بحساب Google، أنشئ مفتاحاً مجانياً وانسخه.",
          "3) الصق المفتاح في خانته واضغط «حفظ». المفاتيح الأخرى اختيارية: Pollinations لتوليد صور أسرع، Pixabay وPexels لصور وفيديو جاهزة، Supadata لاستخراج نصوص يوتيوب.",
          "4) يُحفظ المفتاح في متصفحك فقط ويُرسل مع طلباتك لتنفيذها، ولا يُخزَّن على الخادم.",
          "5) إن ظهرت رسالة «مفتاح غير صالح» أو انتهت الحصة فأدخل مفتاحاً جديداً. الصوت المجاني (Edge) في الدبلجة لا يحتاج مفتاحاً."
        ]
      },
      {
        id: "sec-1",
        title: "القسم 1: ما هو HFD Studio؟",
        content: [
          "تطبيق لتحويل النص العربي إلى صوت بالذكاء الاصطناعي مع مؤثرات وموسيقى خلفية، ثم تقسيم النص إلى مشاهد مصوّرة وتصدير فيديو MP4 عمودي (9:16) جاهز للنشر."
        ]
      },
      {
        id: "sec-2",
        title: "القسم 2: البدء السريع في 5 خطوات",
        type: 'ol',
        content: [
          "1) اكتب النص أو الصقه أو استورده من ملف أو رابط.",
          "2) اختر اللهجة والصوت وسرعة الإلقاء، وفعّل المؤثرات والموسيقى إن أردت.",
          "3) اضغط \"توليد الصوت بالذكاء الاصطناعي\" وانتظر ظهور الصوت (يبقى محفوظاً عند تحديث الصفحة).",
          "4) من قسم \"المخرجات الذكية والتصدير\" اضغط 🪄 خيارات التوليد واختر مصدر صور المشاهد.",
          "5) اضغط تصدير MP4 وانتظر اكتمال الشريط ثم نزّل الملف."
        ]
      },
      {
        id: "sec-3",
        title: "القسم 3: خيارات 🪄 للمشاهد",
        type: 'ul',
        content: [],
        bulletItems: [
          { label: "التوليد الحالي:", text: "توليد صور بالذكاء الاصطناعي من خادم الصور (يستهلك حصة Gemini)." },
          { label: "يدوي ✍️:", text: "يجهّز لك برومتات إنجليزية تنسخها وتولّد بها الصور في أداة خارجية مثل فلو (نانو بنانا)، ثم ترفع الصور لكل مشهد." },
          { label: "طبيعة 🌿:", text: "صور حقيقية مجانية من مواقع الصور (Pexels وPixabay وOpenverse وويكيميديا)." },
          { label: "إسلامي 🕌:", text: "خلفيات إسلامية مرسومة بالكود (محراب، نجوم، ميدالية، أرابيسك، ليل) مع كتابة نص المشهد عليها، ويُصدَّر النص مع الفيديو." },
          { label: "صور إسلامية:", text: "صور حقيقية لعمارة وزخارف إسلامية من المواقع المجانية. قد تظهر صورة فيها أشخاص أحياناً، فاستبدلها بزر ↻." }
        ]
      },
      {
        id: "sec-4",
        title: "القسم 4: عدد المشاهد ومدتها",
        content: [
          "يُحسب عدد المشاهد تلقائياً من مدة الصوت: أقل من 3 دقائق = مشهد كل 15 ثانية، من 3 إلى 5 دقائق = 20 ثانية، من 5 إلى 10 = 25 ثانية، من 10 إلى 15 = 30 ثانية، وتزيد بعدها. تُقصّ المشاهد عند نهاية الجمل قدر الإمكان."
        ]
      },
      {
        id: "sec-5",
        title: "القسم 5: المؤثرات والموسيقى",
        content: [
          "اضغط ▶ على أي مؤثر أو موسيقى للمعاينة قبل التوليد. الموسيقى مولَّدة داخل التطبيق بأنماط (قصة، ترويج، وثائقي، روحاني). اخفض مستوى الموسيقى إن غطّت على الصوت."
        ]
      },
      {
        id: "sec-6",
        title: "القسم 6: الحفظ",
        content: [
          "يُحفظ النص والمشاهد والصوت الأخير تلقائياً على هذا الجهاز. لا تمسح بيانات المتصفح قبل أن تصدّر عملك أو تحفظ نسخة منه."
        ]
      },
      {
        id: "sec-7",
        title: "القسم 7: الحصص والأخطاء الشائعة",
        type: 'ul',
        content: [],
        bulletItems: [
          { label: "رسالة 429 أو \"نفدت الحصة\":", text: "الحصة المجانية لنموذج Gemini انتهت مؤقتاً، والتطبيق ينتقل لنموذج آخر تلقائياً. انتظر قليلاً أو أعد المحاولة لاحقاً." },
          { label: "مشهد فاشل:", text: "اضغط ↻ على المشهد أو \"توليد المفقود فقط\"." },
          { label: "صورة غير مناسبة:", text: "استبدلها بزر ↻، أو ارفع صورتك من \"الاستوديو\"." },
          { label: "بطء التصدير:", text: "أبقِ الشاشة مفتوحة ولا تنتقل لتطبيق آخر أثناء التسجيل." }
        ]
      },
      {
        id: "sec-8",
        title: "القسم 8: حقوق الصور",
        content: [
          "صور المواقع المجانية تحمل اسم المصور والترخيص أسفل المعاينة. راجع الترخيص قبل النشر التجاري، واذكر المصور عند الحاجة."
        ]
      }
    ]
  },

  fr: {
    modalTitle: "À propos de HFD Studio et mode d'emploi",
    closeText: "Fermer",
    versionLabel: "Version",
    sections: [
      {
        id: "sec-keys",
        title: "⚠️ Important : ajoutez vos propres clés",
        type: 'ol',
        content: [
          "L'application ne fonctionne pas sans clés : chaque utilisateur doit ajouter la sienne pour ne pas consommer le quota du propriétaire.",
          "1) Appuyez sur le bouton 🔑 en haut de la page.",
          "2) La clé Gemini est obligatoire : appuyez sur « احصل عليه », connectez-vous avec Google, créez une clé gratuite et copiez-la.",
          "3) Collez-la dans son champ puis appuyez sur « حفظ ». Les autres clés sont facultatives : Pollinations (images plus rapides), Pixabay et Pexels (images/vidéos prêtes), Supadata (transcriptions YouTube).",
          "4) La clé reste dans votre navigateur et est envoyée avec vos requêtes pour les exécuter ; elle n'est pas stockée sur le serveur.",
          "5) En cas de « clé invalide » ou de quota épuisé, saisissez une nouvelle clé. La voix gratuite (Edge) du doublage n'a pas besoin de clé."
        ]
      },
      {
        id: "sec-1",
        title: "Section 1 : Qu'est-ce que HFD Studio ?",
        content: [
          "Application qui transforme un texte arabe en voix par intelligence artificielle, avec effets sonores et musique de fond, puis découpe le texte en scènes illustrées et exporte une vidéo MP4 verticale (9:16) prête à publier."
        ]
      },
      {
        id: "sec-2",
        title: "Section 2 : Démarrage rapide en 5 étapes",
        type: 'ol',
        content: [
          "1) Écrivez le texte, collez-le ou importez-le depuis un fichier ou un lien.",
          "2) Choisissez le dialecte, la voix et la vitesse de lecture, puis activez les effets et la musique si vous le souhaitez.",
          "3) Appuyez sur « Générer la voix par IA » et attendez l'apparition de l'audio (il reste enregistré après actualisation de la page).",
          "4) Dans « Sorties intelligentes et export », appuyez sur 🪄 Options de génération et choisissez la source des images des scènes.",
          "5) Appuyez sur Exporter MP4, attendez la fin de la barre de progression, puis téléchargez le fichier."
        ]
      },
      {
        id: "sec-3",
        title: "Section 3 : Options 🪄 pour les scènes",
        type: 'ul',
        content: [],
        bulletItems: [
          { label: "Génération actuelle :", text: "images générées par IA depuis le serveur d'images (consomme le quota Gemini)." },
          { label: "Manuel ✍️ :", text: "prépare des prompts en anglais que vous copiez pour générer les images dans un outil externe comme Flow (Nano Banana), puis vous importez les images scène par scène." },
          { label: "Nature 🌿 :", text: "vraies photos gratuites issues de banques d'images (Pexels, Pixabay, Openverse, Wikimedia)." },
          { label: "Islamique 🕌 :", text: "fonds islamiques dessinés par le code (mihrab, étoiles, médaillon, arabesque, nuit) avec le texte de la scène écrit dessus ; le texte est exporté avec la vidéo." },
          { label: "Images islamiques :", text: "vraies photos d'architecture et d'ornements islamiques issues de banques gratuites. Une photo avec des personnes peut parfois apparaître : remplacez-la avec le bouton ↻." }
        ]
      },
      {
        id: "sec-4",
        title: "Section 4 : Nombre et durée des scènes",
        content: [
          "Le nombre de scènes est calculé automatiquement à partir de la durée de l'audio : moins de 3 minutes = une scène toutes les 15 secondes ; de 3 à 5 minutes = 20 secondes ; de 5 à 10 = 25 secondes ; de 10 à 15 = 30 secondes, et davantage ensuite. Les scènes sont coupées autant que possible à la fin des phrases."
        ]
      },
      {
        id: "sec-5",
        title: "Section 5 : Effets et musique",
        content: [
          "Appuyez sur ▶ sur un effet ou une musique pour l'écouter avant la génération. La musique est générée dans l'application selon des styles (récit, promotion, documentaire, spirituel). Baissez le volume de la musique si elle couvre la voix."
        ]
      },
      {
        id: "sec-6",
        title: "Section 6 : Sauvegarde",
        content: [
          "Le texte, les scènes et le dernier audio sont enregistrés automatiquement sur cet appareil. N'effacez pas les données du navigateur avant d'avoir exporté votre travail ou sauvegardé une copie."
        ]
      },
      {
        id: "sec-7",
        title: "Section 7 : Quotas et erreurs courantes",
        type: 'ul',
        content: [],
        bulletItems: [
          { label: "Message 429 ou « quota épuisé » :", text: "le quota gratuit du modèle Gemini est temporairement atteint ; l'application passe automatiquement à un autre modèle. Patientez un peu ou réessayez plus tard." },
          { label: "Scène en échec :", text: "appuyez sur ↻ sur la scène ou sur « Générer seulement les manquantes »." },
          { label: "Image inadaptée :", text: "remplacez-la avec ↻ ou importez votre propre image depuis « Galerie »." },
          { label: "Export lent :", text: "gardez l'écran allumé et ne changez pas d'application pendant l'enregistrement." }
        ]
      },
      {
        id: "sec-8",
        title: "Section 8 : Droits des images",
        content: [
          "Les images des banques gratuites affichent le nom du photographe et la licence sous l'aperçu. Vérifiez la licence avant toute utilisation commerciale et citez le photographe si nécessaire."
        ]
      }
    ]
  },

  en: {
    modalTitle: "About HFD Studio and how to use it",
    closeText: "Close",
    versionLabel: "Version",
    sections: [
      {
        id: "sec-keys",
        title: "⚠️ Important: add your own keys",
        type: 'ol',
        content: [
          "The app does not work without keys: every user must add their own so the owner's quota is not consumed.",
          "1) Tap the 🔑 button at the top of the page.",
          "2) A Gemini key is required: tap « احصل عليه », sign in with Google, create a free key and copy it.",
          "3) Paste it in its field and tap « حفظ ». Other keys are optional: Pollinations (faster images), Pixabay and Pexels (ready photos/videos), Supadata (YouTube transcripts).",
          "4) The key stays in your browser and is sent with your requests so they can run; it is not stored on the server.",
          "5) If you see « invalid key » or the quota runs out, enter a new key. The free Edge voice in Dubbing needs no key."
        ]
      },
      {
        id: "sec-1",
        title: "Section 1: What is HFD Studio?",
        content: [
          "An app that turns Arabic text into AI voice with sound effects and background music, then splits the text into illustrated scenes and exports a vertical (9:16) MP4 video ready to publish."
        ]
      },
      {
        id: "sec-2",
        title: "Section 2: Quick start in 5 steps",
        type: 'ol',
        content: [
          "1) Type the text, paste it, or import it from a file or link.",
          "2) Choose the dialect, voice and speaking speed, and turn on effects and music if you like.",
          "3) Press \"Generate AI voice\" and wait for the audio to appear (it stays saved after a page refresh).",
          "4) In \"Smart outputs and export\", press 🪄 Generation options and choose the source of the scene images.",
          "5) Press Export MP4, wait for the progress bar to finish, then download the file."
        ]
      },
      {
        id: "sec-3",
        title: "Section 3: 🪄 scene options",
        type: 'ul',
        content: [],
        bulletItems: [
          { label: "Current generation:", text: "AI-generated images from the image server (uses your Gemini quota)." },
          { label: "Manual ✍️:", text: "prepares English prompts that you copy to generate images in an external tool such as Flow (Nano Banana), then you upload the images scene by scene." },
          { label: "Nature 🌿:", text: "free real photos from stock sites (Pexels, Pixabay, Openverse, Wikimedia)." },
          { label: "Islamic 🕌:", text: "Islamic backgrounds drawn by code (mihrab, stars, medallion, arabesque, night) with the scene text written on them; the text is exported with the video." },
          { label: "Islamic images:", text: "real photos of Islamic architecture and ornaments from free stock sites. A photo with people may occasionally appear; replace it with the ↻ button." }
        ]
      },
      {
        id: "sec-4",
        title: "Section 4: Number and length of scenes",
        content: [
          "The number of scenes is calculated automatically from the audio length: under 3 minutes = one scene every 15 seconds; 3 to 5 minutes = 20 seconds; 5 to 10 = 25 seconds; 10 to 15 = 30 seconds, and longer after that. Scenes are cut at sentence ends whenever possible."
        ]
      },
      {
        id: "sec-5",
        title: "Section 5: Effects and music",
        content: [
          "Press ▶ on any effect or music track to preview it before generating. Music is generated inside the app in styles (story, promo, documentary, spiritual). Lower the music level if it covers the voice."
        ]
      },
      {
        id: "sec-6",
        title: "Section 6: Saving",
        content: [
          "Your text, scenes and last audio are saved automatically on this device. Do not clear browser data before you export your work or keep a copy."
        ]
      },
      {
        id: "sec-7",
        title: "Section 7: Quotas and common errors",
        type: 'ul',
        content: [],
        bulletItems: [
          { label: "Message 429 or \"quota exceeded\":", text: "the free quota of the Gemini model is temporarily used up; the app switches to another model automatically. Wait a little or try again later." },
          { label: "Failed scene:", text: "press ↻ on the scene or \"Generate missing only\"." },
          { label: "Unsuitable image:", text: "replace it with ↻, or upload your own from \"Gallery\"." },
          { label: "Slow export:", text: "keep the screen on and do not switch to another app while recording." }
        ]
      },
      {
        id: "sec-8",
        title: "Section 8: Image rights",
        content: [
          "Photos from free stock sites show the photographer's name and license under the preview. Check the license before commercial use and credit the photographer when required."
        ]
      }
    ]
  }
};
