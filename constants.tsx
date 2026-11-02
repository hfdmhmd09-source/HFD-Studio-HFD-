
import { StudioPreset } from './types';

export interface VoiceProfile {
  name: string;
  gender: 'male' | 'female';
  voiceType: string;
  category: string;
  categoryKey: 'doc' | 'ads' | 'cartoon' | 'podcast' | 'novels' | 'youtube' | 'drama' | 'edu' | 'corporate';
  description: string;
}

export interface DialectInfo {
  id: string;
  title: string;
  description: string;
  profiles: VoiceProfile[];
}

export interface VoiceField {
  id: string;
  title: string;
  description: string;
  color: string;
  glow: string;
}

export const CATEGORY_STYLES = {
  doc: { color: 'from-slate-600 to-black', icon: 'mic-documentary' },
  ads: { color: 'from-amber-400 to-orange-600', icon: 'mic-ads' },
  cartoon: { color: 'from-yellow-400 via-pink-500 to-purple-600', icon: 'mic-kids' },
  podcast: { color: 'from-blue-800 to-indigo-950', icon: 'mic-podcast' },
  novels: { color: 'from-purple-800 to-fuchsia-950', icon: 'mic-book' },
  youtube: { color: 'from-red-600 to-red-800', icon: 'mic-youtube' },
  drama: { color: 'from-rose-700 to-fuchsia-900', icon: 'mic-drama' },
  edu: { color: 'from-teal-500 to-cyan-600', icon: 'mic-edu' },
  corporate: { color: 'from-slate-500 to-slate-800', icon: 'mic-corp' }
};

export const DIALECTS: DialectInfo[] = [
  {
    id: 'egyptian',
    title: 'اللهجة المصرية',
    description: 'صوت خفيف الظل، سريع الوتيرة، مثالي للإعلانات والدراما والكوميديا.',
    profiles: [
      { name: 'يوسف', gender: 'male', voiceType: 'بالغ', category: 'وثائقي قوي', categoryKey: 'doc', description: 'صوت رجولي عميق يناسب الأفلام الوثائقية والروايات التاريخية بنبرة حاكمة مؤثرة.' },
      { name: 'مالك', gender: 'male', voiceType: 'بالغ', category: 'إعلاني سريع', categoryKey: 'ads', description: 'صوت سريع وجذاب مخصص لصناعة الإعلانات والمؤثرات التسويقية بأسلوب مرحّب لامع.' },
      { name: 'رامي', gender: 'male', voiceType: 'بالغ', category: 'بودكاست هادئ', categoryKey: 'podcast', description: 'صوت محايد وواضح مناسب للبودكاست العربي والمحتوى الهادئ المباشر.' },
      { name: 'سيف', gender: 'male', voiceType: 'بالغ', category: 'درامي عاطفي', categoryKey: 'drama', description: 'نبرة عميقة مشحونة بالإحساس، مثالية للمشاهد المؤثرة والدراما الإذاعية.' },
      { name: 'زيد', gender: 'male', voiceType: 'بالغ', category: 'روايات درامية', categoryKey: 'novels', description: 'صوت مصري ذكوري عميق ومليء بالحيوية يناسب الروايات الدرامية الطويلة والإلقاء المؤثر.' },
      { name: 'لوجين', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتونية مرِحة', categoryKey: 'cartoon', description: 'صوت مصري أنثوي مرتفع النبرة مليء بالضحك والطاقة، مناسب للشخصيات الكوميدية والرسوم المتحركة للأطفال.' },
      { name: 'نورا', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتونية خيالية', categoryKey: 'cartoon', description: 'صوت مصري ناعم بأسلوب ساحر وخيالي، مثالي للقصص السحرية ومحتوى الأنيمي والقصص الصوتية الخيالية.' },
      { name: 'جمانة', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتونية شريرة', categoryKey: 'cartoon', description: 'صوت مصري أنثوي درامي منخفض النبرة ببراعة تمثيلية، مناسب لتقديم شخصية الشريرة والمحتوى الكوميدي الأسود.' },
      { name: 'فارس', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني كوميدي', categoryKey: 'cartoon', description: 'صوت مصري ذكوري سريع ومُبالغ بنبرة مرحة ساخرة، مناسب لمحتوى الرسوم الكوميدية والشخصيات الخفيفة.' },
      { name: 'زيدان', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني بطل', categoryKey: 'cartoon', description: 'صوت مصري رجولي شبابي ذو نبرة بطولية وواثقة، مناسب لشخصيات الأبطال الكارتونية والمحتوى التشويقي.' },
      { name: 'مؤمن', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني شرير', categoryKey: 'cartoon', description: 'صوت مصري ذكوري منخفض بمؤثرات درامية، مناسب لتقديم شخصية الخصم الشرير في القصص المصورة والكارتون.' },
      { name: 'مريم', gender: 'female', voiceType: 'بالغ', category: 'صوت قصصي', categoryKey: 'novels', description: 'صوت ناعم ودافئ باللهجة المصرية، مناسب لسرد الحكايات والقصص الخيالية بنبرة هادئة ممتعة.' },
      { name: 'ليلى', gender: 'female', voiceType: 'بالغ', category: 'إعلان وتسويق', categoryKey: 'ads', description: 'لهجة مصرية أنثوية واضحة ونشيطة، مناسبة للإعلانات التجارية السريعة والفواصل الترويجية.' },
      { name: 'سما', gender: 'female', voiceType: 'بالغ', category: 'بودكاست ومحتوى اجتماعي', categoryKey: 'podcast', description: 'صوت مصري أنثوي طبيعي ومحايد، مناسب للبودكاست والمحتوى الاجتماعي.' }
    ]
  },
  {
    id: 'saudi',
    title: 'اللهجة السعودية',
    description: 'رصين، فخم، يعكس الهوية السعودية بوضوح واتزان عالي.',
    profiles: [
      { name: 'ناصر', gender: 'male', voiceType: 'بالغ', category: 'وثائقي رسمي', categoryKey: 'doc', description: 'صوت سعودي ذكوري عميق ورسمي يناسب الأفلام الوثائقية والتقارير الجادة.' },
      { name: 'راكان', gender: 'male', voiceType: 'بالغ', category: 'إعلان تجاري', categoryKey: 'ads', description: 'صوت سعودي شبابي سريع ومؤثر مناسب للإعلانات والمحتوى الترويجي.' },
      { name: 'عبد العزيز', gender: 'male', voiceType: 'بالغ', category: 'بودكاست هادئ', categoryKey: 'podcast', description: 'نبرة سعودية واضحة وطبيعية مناسبة للحوارات والبودكاست الصوتي.' },
      { name: 'فهد', gender: 'male', voiceType: 'بالغ', category: 'روايات درامية', categoryKey: 'novels', description: 'صوت سعودي مليء بالعاطفة مناسب للروايات الطويلة والسرد القصصي.' },
      { name: 'محسن', gender: 'male', voiceType: 'بالغ', category: 'صوت شركات', categoryKey: 'corporate', description: 'صوت رسمي قوي مناسب للتقديم المؤسسي والعروض المهنية.' },
      { name: 'الجوهرة', gender: 'female', voiceType: 'بالغ', category: 'وثائقي أنثوي', categoryKey: 'doc', description: 'نبرة رسمية قوية، مناسبة للروايات والقصص الوثائقية.' },
      { name: 'أفنان', gender: 'female', voiceType: 'بالغ', category: 'إعلان وتسويق', categoryKey: 'ads', description: 'صوت سعودي أنثوي سريع وجذاب للإعلانات والفواصل الدعائية.' },
      { name: 'منى', gender: 'female', voiceType: 'بالغ', category: 'بودكاست اجتماعي', categoryKey: 'podcast', description: 'صوت هادئ وطبيعي مناسب للمحتوى الاجتماعي والحوارات الصوتية.' },
      { name: 'هيا', gender: 'female', voiceType: 'بالغ', category: 'روايات صوتية', categoryKey: 'novels', description: 'صوت غني بالإحساس والأداء مناسب للروايات والقصص الطويلة.' },
      { name: 'بدور', gender: 'female', voiceType: 'بالغ', category: 'تعليم وشروحات', categoryKey: 'edu', description: 'صوت واضح ومفهوم مناسب للدروس التعليمية والشروحات.' },
      { name: 'لولو', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتونية مرحة أنثى', categoryKey: 'cartoon', description: 'صوت سعودي خفيف مناسب للمحتوى الكوميدي الكارتوني.' },
      { name: 'فواز', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني ساخر ذكر', categoryKey: 'cartoon', description: 'صوت سعودي مرح مناسب للشخصيات الفكاهية والأنيمي.' }
    ]
  },
  {
    id: 'levantine',
    title: 'اللهجة الشامية',
    description: 'صوت عذب، موسيقي، رائع للروايات والقصص الرومانسية والدراما.',
    profiles: [
      { name: 'ربيع', gender: 'male', voiceType: 'بالغ', category: 'وثائقي درامي', categoryKey: 'doc', description: 'صوت ذكوري شامي عميق ومؤثر يناسب الوثائقيات الروايات التاريخية بنبرة درامية قوية.' },
      { name: 'جاد', gender: 'male', voiceType: 'بالغ', category: 'إعلان تجاري', categoryKey: 'ads', description: 'صوت شبابي سريع وروّاق باللهجة الشامية مناسب للإعلانات والفواصل الدعائية.' },
      { name: 'يوسف شامي', gender: 'male', voiceType: 'بالغ', category: 'بودكاست', categoryKey: 'podcast', description: 'صوت هادئ ومباشر مناسب للمحتوى الحواري الشامي والبودكاست التعليمي.' },
      { name: 'ميلاد', gender: 'male', voiceType: 'بالغ', category: 'روايات', categoryKey: 'novels', description: 'صوت شامي ناعم ورنان مناسب للقصص والروايات الطويلة مع تفاصيل أداء دقيقة.' },
      { name: 'لين', gender: 'female', voiceType: 'بالغ', category: 'قصص رومانسية', categoryKey: 'novels', description: 'صوت نسائي شامي دافئ مناسب للروايات الرومانسية والمشاهد الوجدانية.' },
      { name: 'رهف', gender: 'female', voiceType: 'بالغ', category: 'إعلانات', categoryKey: 'ads', description: 'نبرة تجارية واضحة باللهجة الشامية مناسبة للإعلانات والفيديوهات السريعة.' },
      { name: 'نور', gender: 'female', voiceType: 'بالغ', category: 'بودكاست', categoryKey: 'podcast', description: 'صوت هاديء باللهجة الشامية مناسب للحوارات والمحتوى الاجتماعي.' },
      { name: 'بيبو', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني فكاهي ذكوري', categoryKey: 'cartoon', description: 'صوت مرح ومتحرك باللهجة الشامية مناسب لشخصيات الرسوم المتحركة الكوميدية.' },
      { name: 'ليليا', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتونية لطيفة أنثى', categoryKey: 'cartoon', description: 'صوت أنثوي شامي خيالي مناسب للقصص الصوتية الكارتونية والأنمي.' }
    ]
  },
  {
    id: 'iraqi',
    title: 'اللهجة العراقية',
    description: 'عميق، شجي، يحمل قوة التعبير والأصالة الرافدينية العريقة.',
    profiles: [
      { name: 'علي', gender: 'male', voiceType: 'بالغ', category: 'قصص شعبية', categoryKey: 'drama', description: 'صوت ذكوري عراقي عاطفي غني بالتعبير الشعبي، مناسب للروايات التراثية والمحتوى الدرامي.' },
      { name: 'مهند', gender: 'male', voiceType: 'بالغ', category: 'إعلان تجاري', categoryKey: 'ads', description: 'صوت عراقي شبابي سريع ومؤثر يناسب الإعلانات والمحتوى التسويقية.' },
      { name: 'حيدر', gender: 'male', voiceType: 'بالغ', category: 'بودكاست واقعي', categoryKey: 'podcast', description: 'نبرة عراقية هادئة ومباشرة مناسبة للبودكاست والنقاش الاجتماعي.' },
      { name: 'سمر', gender: 'female', voiceType: 'بالغ', category: 'قصص شعبية', categoryKey: 'drama', description: 'صوت أنثوي عراقي مليء بالأصالة والروح العربية، مناسب للقصص الحوارات الإنسانية.' },
      { name: 'زهراء', gender: 'female', voiceType: 'بالغ', category: 'بودكاست', categoryKey: 'podcast', description: 'صوت واضح وطبيعي باللهجة العراقية مناسب للمحتوى التثقيفي والحوار الودي.' },
      { name: 'ميمو', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني فكاهي', categoryKey: 'cartoon', description: 'صوت مضحك وسريع باللهجة العراقية مناسب لشخصيات الرسوم المتحركة الكوميدية.' },
      { name: 'لولي', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتوني خيالي', categoryKey: 'cartoon', description: 'صوت لطيف وخيالي باللهجة العراقية مناسب للقصص الصوتية الكارتونية.' }
    ]
  },
  {
    id: 'algerian',
    title: 'اللهجة الجزائرية',
    description: 'لهجة غنية، تمزج بين القوة والنعومة، مثالية للوصول لجمهور المغرب العربي بوضوح.',
    profiles: [
      { name: 'أنور', gender: 'male', voiceType: 'بالغ', category: 'محتوى وثائقي', categoryKey: 'doc', description: 'صوت ذكوري جزائري عميق بنبرة هادئة، مناسب للأفلام الوثائقية والمحتوى التاريخي.' },
      { name: 'قيس', gender: 'male', voiceType: 'بالغ', category: 'إعلان تجاري', categoryKey: 'ads', description: 'صوت جزائري شبابي سريع ومؤثر، مناسب للإعلانات والمحتوى التسويقي.' },
      { name: 'حكيم', gender: 'male', voiceType: 'بالغ', category: 'بودكاست ثقافي', categoryKey: 'podcast', description: 'صوت واضح وطبيعي باللهجة الجزائرية مناسب للحوار الثقافي والبودكاست.' },
      { name: 'عايدة', gender: 'female', voiceType: 'بالغ', category: 'روايات', categoryKey: 'novels', description: 'صوت أنثوي جزائري دافئ مناسب للقصص والروايات الصوتية الطويلة.' },
      { name: 'هاجر', gender: 'female', voiceType: 'بالغ', category: 'إعلان وتسويق', categoryKey: 'ads', description: 'نبرة أنثوية نشيطة باللهجة الجزائرية مناسبة للإعلانات والفيديوهات القصيرة.' },
      { name: 'ميمو جزائري', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني ذكوري', categoryKey: 'cartoon', description: 'صوت مضحك سريع باللهجة الجزائرية مناسب للشخصيات الفكاهية الكارتونية.' },
      { name: 'سليا', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتونية أنثى', categoryKey: 'cartoon', description: 'صوت أنثوي لطيف مناسب للقصص الكارتونية والأنيمي.' }
    ]
  },
  {
    id: 'moroccan',
    title: 'اللهجة المغربية',
    description: 'إيقاع مميز، غني بالتفاصيل، للوصول لجمهور المغرب العربي بذكاء.',
    profiles: [
      { name: 'بوشعيب (المسؤول بياع النفاخات)', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كاريكاتير سياسي ساخر', categoryKey: 'cartoon', description: 'صوت خطابي متضخم يمزج بين النبرة الحزبية الرسمية والتهكم الشعبي البارد (بياع نفاخات الوهم).' },
      { name: 'كبور الساخر (البهلوان وشاهد الكعكة)', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كوميديا سياسية لاذعة', categoryKey: 'cartoon', description: 'نبرة مغربية شعبية ساخرة حادة، سريعة البديهة في نقد المفارقات والتوازن المستحيل فوق الحبل.' },
      { name: 'حمو (الفلاح المصدوم من التراكتور)', gender: 'male', voiceType: 'بالغ', category: 'حكايات شعبية مغربية', categoryKey: 'novels', description: 'صوت قروي مغربي أصيل مشحون بالدهشة والعفوية والأسى الكوميدي إزاء هروب الجرار إلى السماء.' },
      { name: 'زهرة (المواطنة الصابرة)', gender: 'female', voiceType: 'بالغ', category: 'دراما اجتماعية شعبية', categoryKey: 'drama', description: 'صوت نسائي مغربي واقعي يعبر عن صبر المواطن إزاء اقتسام الكعكة والوعود الطائرة.' },
      { name: 'المهدي', gender: 'male', voiceType: 'بالغ', category: 'تقديم معلوماتي', categoryKey: 'edu', description: 'صوت ذكوري مغربي متوازن غني بالوضوح، مناسب للفيديوهات التثقيفية والشرح.' },
      { name: 'طارق', gender: 'male', voiceType: 'بالغ', category: 'روايات صوتية', categoryKey: 'novels', description: 'صوت مغربي دافئ مناسب للروايات والكتب الصوتية بنبرة قصصية جذابة.' },
      { name: 'أمين', gender: 'male', voiceType: 'بالغ', category: 'محتوى اجتماعي', categoryKey: 'podcast', description: 'صوت طبيعي خفيف باللهجة المغربية مناسب للمحتوى الاجتماعي والبودكاست اليومي.' },
      { name: 'سارة مغربية', gender: 'female', voiceType: 'بالغ', category: 'بودكاست مريح', categoryKey: 'podcast', description: 'صوت أنثوي مغربي هادىء وواضح، مناسب للبودكاست والمحتوى الهادئ.' },
      { name: 'ريم', gender: 'female', voiceType: 'بالغ', category: 'إعلان سريع', categoryKey: 'ads', description: 'صوت أنثوي تجاري باللهجة المغربية مناسب للإعلانات والمحتوى السريع المقنع.' },
      { name: 'ميمون', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني ذكوري', categoryKey: 'cartoon', description: 'صوت مضحك وخفيف باللهجة المغربية مناسب لشخصيات الرسوم المتحركة.' },
      { name: 'ليمة', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتونية أنثى', categoryKey: 'cartoon', description: 'صوت لطيف وخيالي باللهجة المغربية مناسب للقصص الصوتية الهادئة للأطفال.' }
    ]
  },
  {
    id: 'tunisian',
    title: 'اللهجة التونسية',
    description: 'لبق، منفتح، مثالي للمحتوى الثقافي والاجتماعي المعاصر.',
    profiles: [
      { name: 'كريم', gender: 'male', voiceType: 'بالغ', category: 'محتوى ثقافي', categoryKey: 'doc', description: 'صوت ذكوري تونسي متوازن مناسب للمحتوى التاريخي والثقافي والروايات الوثائقية.' },
      { name: 'نادر', gender: 'male', voiceType: 'بالغ', category: 'إعلان تجاري', categoryKey: 'ads', description: 'صوت تونسي شبابي سريع ونشط مناسب للإعلانات التجارية والحملات الترويجية.' },
      { name: 'حسام', gender: 'male', voiceType: 'بالغ', category: 'بودكاست اجتماعي', categoryKey: 'podcast', description: 'نبرة تونسية هادئة وطبيعية مناسبة للبودكاست والحوار الاجتماعي اليومي.' },
      { name: 'ليلى تونسية', gender: 'female', voiceType: 'بالغ', category: 'قصص درامية', categoryKey: 'novels', description: 'صوت أنثوي تونسي عميق مناسب للروايات الطويلة والمحتوى الأدبي.' },
      { name: 'يسرى', gender: 'female', voiceType: 'بالغ', category: 'إعلان وتسويق', categoryKey: 'ads', description: 'صوت أنثوي سريع وجذاب باللهجة التونسية مناسب للإعلانات والفيديوهات القصيرة.' },
      { name: 'ميمي', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتوني أنثى', categoryKey: 'cartoon', description: 'صوت تونسي خفيف مناسب للشخصيات الأنثوية الكارتونية والرسوم المتحركة.' },
      { name: 'بولينو', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني ذكوري', categoryKey: 'cartoon', description: 'صوت تونسي فكاهي مناسب للمحتوى المضحك والأنيمي العربي.' }
    ]
  },
  {
    id: 'khaleeji',
    title: 'خليجية',
    description: 'أداء هادئ وواثق، يعكس الفخامة والأصالة الخليجية في أبهى صورها.',
    profiles: [
      { name: 'جاسم', gender: 'male', voiceType: 'بالغ', category: 'إعلان تجاري', categoryKey: 'ads', description: 'صوت خليجي ذكوري سريع ومقنع مناسب للإعلانات والفيديوهات الدعائية.' },
      { name: 'راشد', gender: 'male', voiceType: 'بالغ', category: 'وثائقي عاطفي', categoryKey: 'doc', description: 'صوت خليجي عميق مناسب للروايات والقصص التاريخية والمحتوى الوثائقي.' },
      { name: 'فهد خليجي', gender: 'male', voiceType: 'بالغ', category: 'بودكاست اجتماعي', categoryKey: 'podcast', description: 'نبرة خليجية واقعية مناسبة للبودكاست والحوار الاجتماعي.' },
      { name: 'مي خليجية', gender: 'female', voiceType: 'بالغ', category: 'قصص صوتية', categoryKey: 'novels', description: 'صوت خليجي أنثوي ناعم مناسب للروايات القصيرة والقصص الحقيقية.' },
      { name: 'لمياء', gender: 'female', voiceType: 'بالغ', category: 'إعلان تجاري', categoryKey: 'ads', description: 'صوت خليجي سريع ولامع مناسب للإعلانات والمحتوى التسويقي السريع.' },
      { name: 'ميمي خليجية', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كارتوني أنثى', categoryKey: 'cartoon', description: 'صوت خفيف باللهجة الخليجية مناسب للشخصيات الكارتونية المرحة.' },
      { name: 'لولان', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كارتوني ذكوري', categoryKey: 'cartoon', description: 'صوت مضحك ومتحرك باللهجة الخليجية مناسب للأنمي والمحتوى الفكاهي.' }
    ]
  },
  {
    id: 'fusha',
    title: 'فصحى',
    description: 'لغة الضاد، معايير النطق السليم، للوثائقيات والتعليم والكتب الصوتية العالمية.',
    profiles: [
      // Standard Arabic Males (Adult)
      { name: 'يوسف (وثائقي استقصائي)', gender: 'male', voiceType: 'بالغ', category: 'وثائقي استقصائي وحرب نفسية', categoryKey: 'doc', description: 'نبرة عميقة، غامضة، متدرجة من التشخيص الهادئ إلى ذروة الأزمة ثم الحكمة الصادمة (نموذج بيزمانوف).' },
      { name: 'طارق (راوي كتب وروايات)', gender: 'male', voiceType: 'قراء الكتب', category: 'قراءة الروايات والكتب الصوتية', categoryKey: 'novels', description: 'صوت عربي فصيح رخيم متزن مخارج الحروف، متخصص في سرد الروايات الكبرى، السير الذاتية، والكتب الفلسفية بإيقاع مريح للأذن.' },
      { name: 'إبراهيم (كتب علمية وتاريخية)', gender: 'male', voiceType: 'قراء الكتب', category: 'كتب معرفية وفكرية', categoryKey: 'novels', description: 'نبرة صوتية رصينة وواضحة جداً، مثالية لقراءة كتب التاريخ، والعلوم، والتنمية الذاتية، والكتب المسموعة المعاصرة.' },
      { name: 'سامر', gender: 'male', voiceType: 'بالغ', category: 'وثائقي تاريخي', categoryKey: 'doc', description: 'صوت فصيح عميق مناسب للأفلام الوثائقية والمحتوى التاريخي والوطني.' },
      { name: 'نديم', gender: 'male', voiceType: 'بالغ', category: 'تقديم رسمي', categoryKey: 'corporate', description: 'صوت فصيح إعلامي مناسب لنشرات الأخبار والعروض الرسمية.' },
      { name: 'زياد', gender: 'male', voiceType: 'بالغ', category: 'إعلاني فصيح', categoryKey: 'ads', description: 'صوت عربي فصيح سريع ومقنع مناسب للإعلانات والعروض التجارية وإعلانات الخدمات والتنبيهات الصوتية.' },
      { name: 'حسام', gender: 'male', voiceType: 'بالغ', category: 'بودكاست هادئ', categoryKey: 'podcast', description: 'صوت فصيح بسيط وهادئ بأسلوب محادثة سلس، مناسب للبودكاست العربي والحوار التفسيري والنقاش الاجتماعي.' },

      // Standard Arabic Females (Adult)
      { name: 'جود (قارئة روايات وأدب عالمي)', gender: 'female', voiceType: 'قراء الكتب', category: 'روايات وأدب كلاسيكي', categoryKey: 'novels', description: 'صوت نسائي دافئ وعميق النبرة، إلقاء شعوري متزن مناسب للروايات الأدبية الطويلة، والشعر العربي، والقصص النفسية الوجدانية.' },
      { name: 'فاطمة (كتب مسموعة وتطوير ذات)', gender: 'female', voiceType: 'قراء الكتب', category: 'كتب صوتية وفكرية', categoryKey: 'novels', description: 'أداء صوتي شجي وهادئ، دقة متناهية في التشكيل والوقفات الفكرية، مخصصة لقراءة الكتب المترجمة وكتب الإلهام وتطوير الذات.' },
      { name: 'سلمى', gender: 'female', voiceType: 'بالغ', category: 'تعليم ودروس', categoryKey: 'edu', description: 'صوت أنثوي فصيح واضح مناسب للشرح والتدريس والسرد الأكاديمي.' },

      // Standard Arabic Cartoon & Children
      { name: 'لوجين (طفلة ممتنة وسعيدة)', gender: 'female', voiceType: 'شخصية كارتونية', category: 'طفلة ممتنة وسعيدة', categoryKey: 'cartoon', description: 'صوت طفلة صغيرة ممتنة وسعيدة، مليء بالبراءة وشكر نعم الله بعد انتهاء الطعام.' },
      { name: 'صوت أنيمي ذكوري فصيح', gender: 'male', voiceType: 'شخصية كارتونية', category: 'كرتوني', categoryKey: 'cartoon', description: 'صوت فكاهي مرتفع بالفصحى مناسب لعروض الكرتون والأنيمي.' },
      { name: 'صوت أنيمي أنثوي فصيح', gender: 'female', voiceType: 'شخصية كارتونية', category: 'كرتوني', categoryKey: 'cartoon', description: 'صوت مرح مناسب للشخصيات الكارتونية والخيالية بالفصحى.' },

      // Standard Arabic Elderly (Legacy/Full Identity)
      { name: 'عبد الرحمن', gender: 'male', voiceType: 'كبار السن', category: 'وثائقي تاريخي', categoryKey: 'doc', description: 'صوت ذكوري عربي هادئ وعميق بنبرة خبرة ووقار، مناسب للوثائقيات التاريخية.' },
      { name: 'حسان', gender: 'male', voiceType: 'كبار السن', category: 'حكيم سردي', categoryKey: 'podcast', description: 'صوت هادىء يشبه حكمة الشيوخ، يناسب القصص الفلسفية والنصائح.' },
      { name: 'فاروق', gender: 'male', voiceType: 'كبار السن', category: 'مذيع إذاعي مخضرم', categoryKey: 'corporate', description: 'نبرة إذاعية قديمة مع عمق صوتي واضح، مناسب للبرامج الإذاعية الكلاسيكية.' },
      { name: 'صلاح', gender: 'male', voiceType: 'كبار السن', category: 'راوي روايات أدبية', categoryKey: 'novels', description: 'صوت ثقيل ورنان، مناسب للكتب الصوتية بنبرة تأملية مريحة.' },
      { name: 'عدنان', gender: 'male', voiceType: 'كبار السن', category: 'صوت درامي تمثيلي', categoryKey: 'drama', description: 'صوت كبير السن مليء بالعاطفة، مناسب للمشاهد الدرامية والمحتوى المؤثر.' },
      { name: 'خديجة', gender: 'female', voiceType: 'كبار السن', category: 'صوت أم حنونة', categoryKey: 'drama', description: 'نبرة عربية دافئة تشبه صوت أم كبيرة السن، مناسبة للقصص العائلية.' },
      { name: 'عائشة', gender: 'female', voiceType: 'كبار السن', category: 'روايات أدبية', categoryKey: 'novels', description: 'صوت عربي رزين ذو شخصية قوية، مناسب للروايات النسائية.' },
      { name: 'شريفة', gender: 'female', voiceType: 'كبار السن', category: 'صوت تراثي ثقافي', categoryKey: 'doc', description: 'صوت أنثوي كبير السن بإحساس شعبي تراثي، مناسب للحكايات القديمة.' },
      { name: 'نجلاء', gender: 'female', voiceType: 'كبار السن', category: 'بودكاست الحكمة', categoryKey: 'podcast', description: 'صوت صريح وواضح مليء بالخبرة، مناسب للمحتوى الفكري والنصيحة.' },
      { name: 'رجاء', gender: 'female', voiceType: 'كبار السن', category: 'صوت درامي تمثيلي', categoryKey: 'drama', description: 'نبرة أنثوية قوية مع مساحات إحساس واضحة، مناسبة للدراما.' }
    ]
  },
  {
    id: 'french',
    title: 'اللغة الفرنسية (Français)',
    description: 'Voix française élégante, claire et expressive, idéale pour le doublage, les contes et le récit d\'Omar.',
    profiles: [
      { name: 'Julien (Lecteur Romans & Essais)', gender: 'male', voiceType: 'قراء الكتب', category: 'Lecture de Romans & Essais', categoryKey: 'novels', description: 'Voix française masculine chaleureuse, posée et très expressive, spécialement dédiée à la lecture intégrale de romans, biographies et essais littéraires.' },
      { name: 'Claire (Livres Audio & Développement)', gender: 'female', voiceType: 'قراء الكتب', category: 'Livres Audio & Bien-être', categoryKey: 'novels', description: 'Voix féminine apaisante, claire et raffinée, idéale pour les livres audio immersifs, guides de développement personnel et contes modernes.' },
      { name: 'Antoine (Ouvrages Historiques & Savoirs)', gender: 'male', voiceType: 'قراء الكتب', category: 'Histoire & Philosophie', categoryKey: 'novels', description: 'Timbre masculin captivant et solennel, parfait pour la vulgarisation scientifique, récits historiques et textes philosophiques.' },
      { name: 'Amélie', gender: 'female', voiceType: 'بالغ', category: 'Mère Bienveillante / Contes', categoryKey: 'drama', description: 'Voix maternelle douce et empathique, idéale pour les dialogues familiaux et éducatifs.' },
      { name: 'Lucas (Omar)', gender: 'male', voiceType: 'شخصية كارتونية', category: 'Voix Jeune Garçon / Omar', categoryKey: 'cartoon', description: 'Voix expressive et sincère pour un jeune enfant apprenant la valeur de la vérité.' },
      { name: 'Alexandre', gender: 'male', voiceType: 'كبار السن', category: 'Récitant Solennel / Hadith', categoryKey: 'novels', description: 'Voix noble et profonde, dédiée aux enseignements prophétiques et réflexions spirituelles.' },
      { name: 'Camille', gender: 'female', voiceType: 'بالغ', category: 'Podcast & Audio Livre', categoryKey: 'podcast', description: 'Diction fluide et dynamique pour un storytelling moderne et captivant.' }
    ]
  },
  {
    id: 'english',
    title: 'اللغة الإنجليزية (English)',
    description: 'Clear, articulate, and expressive international English voices for documentaries, audiobooks, and podcasts.',
    profiles: [
      { name: 'Oliver (Audiobook Reader)', gender: 'male', voiceType: 'قراء الكتب', category: 'Audiobook Narration', categoryKey: 'novels', description: 'Warm, captivating British/International English voice ideal for long audiobooks and literature.' },
      { name: 'Emma (Commercial & Promo)', gender: 'female', voiceType: 'بالغ', category: 'Commercial Ads', categoryKey: 'ads', description: 'Energetic, modern, and engaging female voice perfect for commercials and short promos.' },
      { name: 'David (Documentary Voice)', gender: 'male', voiceType: 'بالغ', category: 'Documentaries', categoryKey: 'doc', description: 'Deep, resonant, authoritative voice tailored for documentaries and educational masterclasses.' },
      { name: 'Sophie (Podcast & Storytelling)', gender: 'female', voiceType: 'بالغ', category: 'Podcast', categoryKey: 'podcast', description: 'Natural, friendly, and crystal-clear voice for interviews and storytelling.' }
    ]
  },
  {
    id: 'flemish',
    title: 'الفلمنكية البلجيكية (Vlaams / Flemish)',
    description: 'Belgisch-Nederlandse (Vlaamse) stemmen met authentieke klank voor documentaires, verhalen en podcasts.',
    profiles: [
      { name: 'Lukas (Vlaamse Verteller)', gender: 'male', voiceType: 'قراء الكتب', category: 'Documentaire & Verhalen', categoryKey: 'novels', description: 'Warme, rustige en heldere Vlaamse stem voor audioboeken, documentaires en verhalende content.' },
      { name: 'Anke (Vlaamse Podcast & Audio)', gender: 'female', voiceType: 'بالغ', category: 'Podcast & Reclame', categoryKey: 'podcast', description: 'Vriendelijke, natuurlijke en expressieve Vlaamse stem voor reclame, podcasts en educatie.' },
      { name: 'Wout (Vlaamse Reclame)', gender: 'male', voiceType: 'بالغ', category: 'Reclame & Promo', categoryKey: 'ads', description: 'Dynamische en overtuigende stem met een eigentijdse Vlaamse toets.' }
    ]
  }
];

export const VOICE_TYPES = [
  'قراء الكتب', 'بالغ', 'كبار السن', 'شخصية كارتونية'
];

export const VOICE_FIELDS: VoiceField[] = [
  { id: 'ads', title: 'مجال الإعلانات التجارية', description: 'صوت سريع ومباشر مليء بالطاقة، مخصّص للمحتوى الترويجي والإعلانات.', color: 'from-orange-500 to-red-500', glow: 'shadow-orange-500/20' },
  { id: 'doc', title: 'مجال الوثائقيات والأفلام', description: 'صوت عميق ورسمي مناسب للروايات الوثائقية والسرد التاريخي.', color: 'from-blue-700 to-indigo-900', glow: 'shadow-blue-500/20' },
  { id: 'cartoon_stories', title: 'مجال الرسوم والمغامرات', description: 'نبرة لطيفة وهادئة مليئة بالخيال لاستهداف القصص التعليمية والترفيهية.', color: 'from-green-400 to-yellow-500', glow: 'shadow-green-500/20' },
  { id: 'podcast', title: 'مجال البودكاست الصوتي', description: 'أسلوب طبيعي متوازن للمحتوى الحواري والحديث الودي.', color: 'from-purple-500 to-pink-600', glow: 'shadow-purple-500/20' },
  { id: 'novels', title: 'مجال الروايات والكتب الصوتية', description: 'أداء سلس طويل المدى، غني بالتعبير والعمق الأدبي.', color: 'from-amber-600 to-amber-900', glow: 'shadow-amber-500/20' },
  { id: 'youtube', title: 'مجال فيديوهات اليوتيوب', description: 'صوت شبابي متحمس مناسب للمحتوى العام والترفيهي.', color: 'from-red-600 to-red-800', glow: 'shadow-red-600/20' },
  { id: 'corporate', title: 'مجال محتوى الشركات والتعريف المؤسسي', description: 'صوت رسمي واضح مناسب للعروض والتقديمات المهنية.', color: 'from-slate-600 to-slate-800', glow: 'shadow-slate-500/20' },
  { id: 'edu', title: 'مجال التعليم والدروس', description: 'إلقاء واضح ومباشر ومفهوم مناسب للشروحات.', color: 'from-teal-500 to-cyan-600', glow: 'shadow-teal-500/20' },
  { id: 'drama', title: 'مجال الدراما والمشاهد التمثيلية', description: 'صوت مليء بالعاطفة، ينقل إحساس التوتر والفرح والحزن.', color: 'from-rose-700 to-fuchsia-900', glow: 'shadow-rose-500/20' }
];

export const STUDIO_CONTROLS = {
  temp: {
    title: 'درجة حرارة الصوت',
    options: [
      { label: 'دافئ', desc: 'صوت دافئ مُشبع بنبرة إنسانية وعمق إحساس.' },
      { label: 'متوازن', desc: 'صوت متوازن ومباشر وموضوعي.' },
      { label: 'محايد', desc: 'صوت إخباري ومحايد رصين.' },
      { label: 'حار', desc: 'صوت مشحون بالحماسة والطاقة العالية.' },
      { label: 'حاد', desc: 'صوت حاد استنكاري قليل العاطفة.' }
    ]
  },
  emotion: {
    title: 'مستوى الانفعال والنبرة',
    options: [
      { label: 'ساخر', desc: 'نبرة تهكمية لاذعة للمفارقات والكوميديا السياسية.' },
      { label: 'هادئ', desc: 'إلقاء سلس هادئ مناسب للمحتوى الهادئ والسرد.' },
      { label: 'حماسي', desc: 'طاقة حركية عالية للأطفال والإعلانات السريعة.' },
      { label: 'درامي', desc: 'مشحون بالتوتر والغموض والتشويق الوثائقي.' },
      { label: 'متوسط', desc: 'توازن عام ومريح لمعظم النصوص.' },
      { label: 'قوي', desc: 'نبرة رنانة مؤثرة مليئة بالحيوية والسلطة.' },
      { label: 'شديد', desc: 'أداء ذروة انفعالية للمواجهات الصاخبة.' }
    ]
  },
  speed: {
    title: 'سرعة الإلقاء',
    options: [
      { label: 'بطيئة', desc: 'لتقديم روايات وقصص طويلة وسكتات متأنية.' },
      { label: 'متوسطة', desc: 'إيقاع إذاعي متوازن ومريح للأذن.' },
      { label: 'سريعة', desc: 'للإعلانات والحوارات الساخرة السريعة والردود الفورية.' }
    ]
  },
  depth: {
    title: 'عمق النبرة (Basse)',
    options: [
      { label: 'خفيفة', desc: 'نبرة طفولية مرحة أو شبابية ناصعة.' },
      { label: 'متوسطة', desc: 'رنين متوازن طبيعي ومريح.' },
      { label: 'عميقة', desc: 'صوت جهوري وقور ووثائقي ثقيل الفخامة.' }
    ]
  },
  pitch: {
    title: 'طبقة الصوت (Tonalité)',
    options: [
      { label: 'عالية', desc: 'طبقة مرتفعة للشخصيات الكارتونية أو الاستنكار المندهش.' },
      { label: 'متوسطة', desc: 'طبقة طبيعية واقعية.' },
      { label: 'منخفضة', desc: 'طبقة رجولية عميقة للتحذيرات والألغاز.' }
    ]
  },
  drama: {
    title: 'شدة التأثير الدرامي',
    options: [
      { label: 'خفيف', desc: 'طبيعي ومباشر للمحتوى التعليمي واليومي.' },
      { label: 'متوسط', desc: 'متوازن للسرد والقصص.' },
      { label: 'مؤثر', desc: 'مشحون بوقفات وسكتات معبرة تلامس المشاعر.' },
      { label: 'قوي', desc: 'ملحمي حاسم للنشرات العاجلة والمواجهات الكبرى.' }
    ]
  }
};

export const DEFAULT_STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'bouchaib_satire',
    name: '🎭 بوشعيب الساخر (الحقيبة والنفاخات)',
    description: 'نبرة تهكمية حزبية باردة وواثقة؛ تبرير سريالي للفضائح مع سرعة بديهة واستعارات مستفزة.',
    category: 'satire',
    isDefault: true,
    dialectId: 'moroccan',
    voiceType: 'شخصية كارتونية',
    gender: 'ذكر',
    voiceName: 'بوشعيب (المسؤول بياع النفاخات)',
    fieldId: 'cartoon',
    controls: {
      temp: 'دافئ',
      emotion: 'ساخر',
      speed: 'سريعة',
      depth: 'متوسطة',
      pitch: 'عالية',
      drama: 'مؤثر'
    },
    icon: 'PartyPopper',
    tags: ['دارجة مغربية', 'سخرية لاذعة', 'كاريكاتير', 'إيقاع سريع']
  },
  {
    id: 'nabil_anchor',
    name: '🎙️ نبيل المذيع الجاد (أخبار عاجلة)',
    description: 'صحفي محترف، نبرة رصينة متوازنة ولكنها تحمل ذهولاً واستنكاراً هادئاً للمفارقات العجيبة.',
    category: 'news',
    isDefault: true,
    dialectId: 'fusha',
    voiceType: 'بالغ',
    gender: 'ذكر',
    voiceName: 'سامر',
    fieldId: 'corporate',
    controls: {
      temp: 'محايد',
      emotion: 'قوي',
      speed: 'متوسطة',
      depth: 'عميقة',
      pitch: 'متوسطة',
      drama: 'قوي'
    },
    icon: 'Radio',
    tags: ['فصحى رسمية', 'أخبار عاجلة', 'استقصائي', 'وقار']
  },
  {
    id: 'bezmenov_dossier',
    name: '🕵️ بيزمانوف (وثائقي استقصائي وحرب نفسية)',
    description: 'إخراج صوتي استقصائي بارد يتدرج من التحليل الهادئ إلى ذروة التخريب والأزمة ثم الصدمة الواقعية.',
    category: 'doc',
    isDefault: true,
    dialectId: 'fusha',
    voiceType: 'بالغ',
    gender: 'ذكر',
    voiceName: 'يوسف (وثائقي استقصائي)',
    fieldId: 'doc',
    controls: {
      temp: 'محايد',
      emotion: 'درامي',
      speed: 'متوسطة',
      depth: 'عميقة',
      pitch: 'منخفضة',
      drama: 'مؤثر'
    },
    icon: 'ShieldAlert',
    tags: ['وثائقي غامض', 'تشخيص استراتيجي', 'صدمة', 'عميق']
  },
  {
    id: 'kabbour_punchline',
    name: '🎪 كبور الساخر (شاهد الكعكة والبهلوان)',
    description: 'نبرة شعبية دارجة لاذعة تركز على القفشات الفكاهية والبهلوانية السياسية وقسمة الكعكة.',
    category: 'satire',
    isDefault: true,
    dialectId: 'moroccan',
    voiceType: 'شخصية كارتونية',
    gender: 'ذكر',
    voiceName: 'كبور الساخر (البهلوان وشاهد الكعكة)',
    fieldId: 'cartoon',
    controls: {
      temp: 'دافئ',
      emotion: 'حماسي',
      speed: 'سريعة',
      depth: 'متوسطة',
      pitch: 'متوسطة',
      drama: 'مؤثر'
    },
    icon: 'Sparkles',
    tags: ['دارجة مغربية', 'قفشات شعبية', 'كوميديا سوداء']
  },
  {
    id: 'commercial_rush',
    name: '📢 إعلان تجاري حماسي (تيك آواي وعروض)',
    description: 'إيقاع خاطف وطاقة صوتية جاذبة للانتباه من أول ثانية مع تحفيز مباشر وإثارة استهلاكية.',
    category: 'ads',
    isDefault: true,
    dialectId: 'moroccan',
    voiceType: 'بالغ',
    gender: 'أنثى',
    voiceName: 'ريم',
    fieldId: 'ads',
    controls: {
      temp: 'حار',
      emotion: 'قوي',
      speed: 'سريعة',
      depth: 'متوسطة',
      pitch: 'عالية',
      drama: 'قوي'
    },
    icon: 'Zap',
    tags: ['إعلانات', 'طاقة مرتفعة', 'سريع وجذاب']
  },
  {
    id: 'kids_gratitude',
    name: '🌸 لوجين وبراءة الأطفال (السنن ونعم الله)',
    description: 'نبرة طفولية بريئة دافئة وممتنة، مثالية للقصص التربوية والسنن النبوية وآداب الطعام.',
    category: 'kids',
    isDefault: true,
    dialectId: 'fusha',
    voiceType: 'شخصية كارتونية',
    gender: 'أنثى',
    voiceName: 'لوجين (طفلة ممتنة وسعيدة)',
    fieldId: 'cartoon',
    controls: {
      temp: 'دافئ',
      emotion: 'حماسي',
      speed: 'متوسطة',
      depth: 'خفيفة',
      pitch: 'عالية',
      drama: 'خفيف'
    },
    icon: 'Heart',
    tags: ['أطفال', 'سنن نبوية', 'براءة وامتنان']
  },
  {
    id: 'epic_narrator',
    name: '📖 طارق - راوي الروايات والكتب الصوتية (فصحى)',
    description: 'صوت عربي رخيم وقور ينساب بهدوء وتأمل، مثالي للكتب المسموعة، الملاحم والروايات الفكرية.',
    category: 'drama',
    isDefault: true,
    dialectId: 'fusha',
    voiceType: 'قراء الكتب',
    gender: 'ذكر',
    voiceName: 'طارق (راوي كتب وروايات)',
    fieldId: 'novels',
    controls: {
      temp: 'دافئ',
      emotion: 'هادئ',
      speed: 'بطيئة',
      depth: 'عميقة',
      pitch: 'منخفضة',
      drama: 'متوسط'
    },
    icon: 'BookOpen',
    tags: ['فصحى أدبية', 'سرد رزين', 'قراءة كتب', 'روايات']
  },
  {
    id: 'joud_audiobook_novels',
    name: '📚 جود - قارئة الأدب العالمي وتطوير الذات (فصحى)',
    description: 'نبرة نسائية عربية شجية ودافئة، إلقاء شعوري غامر للروايات الإنسانية والتنمية الفكرية.',
    category: 'drama',
    isDefault: true,
    dialectId: 'fusha',
    voiceType: 'قراء الكتب',
    gender: 'أنثى',
    voiceName: 'جود (قارئة روايات وأدب عالمي)',
    fieldId: 'novels',
    controls: {
      temp: 'دافئ',
      emotion: 'هادئ',
      speed: 'متوسطة',
      depth: 'متوسطة',
      pitch: 'متوسطة',
      drama: 'مؤثر'
    },
    icon: 'Heart',
    tags: ['كتب صوتية', 'أدب عالمي', 'نبرة وجدانية', 'روايات']
  },
  {
    id: 'ibrahim_history_science',
    name: '🏛️ إبراهيم - قارئ الكتب التاريخية والفكرية',
    description: 'نطق فصيح جهوري رصين ومخارج حروف واضحة جداً للمؤلفات العلمية والتوثيقية.',
    category: 'doc',
    isDefault: true,
    dialectId: 'fusha',
    voiceType: 'قراء الكتب',
    gender: 'ذكر',
    voiceName: 'إبراهيم (كتب علمية وتاريخية)',
    fieldId: 'doc',
    controls: {
      temp: 'متوازن',
      emotion: 'هادئ',
      speed: 'متوسطة',
      depth: 'عميقة',
      pitch: 'متوسطة',
      drama: 'متوسط'
    },
    icon: 'Radio',
    tags: ['كتب تاريخية', 'معارف', 'نطق متقن']
  },
  {
    id: 'french_audiobook_julien',
    name: '🇫🇷 Julien (Lecteur de Romans & Audiobooks)',
    description: 'Voix française masculine chaleureuse, articulée et posée pour immersion littéraire intégrale.',
    category: 'drama',
    isDefault: true,
    dialectId: 'french',
    voiceType: 'قراء الكتب',
    gender: 'ذكر',
    voiceName: 'Julien (Lecteur Romans & Essais)',
    fieldId: 'novels',
    controls: {
      temp: 'دافئ',
      emotion: 'هادئ',
      speed: 'متوسطة',
      depth: 'متوسطة',
      pitch: 'متوسطة',
      drama: 'متوسط'
    },
    icon: 'BookOpen',
    tags: ['Livre Audio', 'Romans & Essais', 'Français Élégant']
  },
  {
    id: 'french_audiobook_claire',
    name: '🇫🇷 Claire (Livres Audio & Développement Personnel)',
    description: 'Voix féminine apaisante et bienveillante, intonation fluide pour essais et récits contemporains.',
    category: 'drama',
    isDefault: true,
    dialectId: 'french',
    voiceType: 'قراء الكتب',
    gender: 'أنثى',
    voiceName: 'Claire (Livres Audio & Développement)',
    fieldId: 'novels',
    controls: {
      temp: 'دافئ',
      emotion: 'هادئ',
      speed: 'متوسطة',
      depth: 'متوسطة',
      pitch: 'متوسطة',
      drama: 'متوسط'
    },
    icon: 'Heart',
    tags: ['Audiobook Féminin', 'Bien-être', 'Roman']
  }
];

export const getBaseVoiceForType = (type: string, gender: string) => {
  if (gender === 'female' || gender === 'أنثى') return 'Kore';
  if (type === 'كبار السن') return 'Charon';
  if (type === 'شخصية كارتونية') return 'Kore';
  return 'Fenrir';
};

export const APP_VERSION = "1.0";


