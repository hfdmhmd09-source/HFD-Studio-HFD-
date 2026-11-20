// HFD Studio - تنظيف توجيهات المخرج: مصدر واحد للصوت والترجمة والتصدير وتقدير التوقيت
// يحذف [..] و{..} و<..> بالكامل، و(..) التي بلا حروف/أرقام (سكتة فقط)؛ أما (كلام) فيبقى لأنه يُقرأ بالصوت.
// علامات ( ) و« » نفسها لا تُمسّ هنا (الصوت يحذفها وحده، والترجمة تعرضها).
import { stripSpeakerLabels } from './speakers';

export function stripCues(raw: string): string {
  return stripSpeakerLabels(raw || '') // عناوين المتكلمين (فقط عند تفعيل حوار المتكلمين)
    .replace(/\[[\s\S]*?\]/g, ' ')
    .replace(/\([^\p{L}\p{N}()]*\)/gu, ' ')
    .replace(/\{[\s\S]*?\}/g, ' ')
    .replace(/\<[\s\S]*?\>/g, ' ')
    .replace(/[^\S\n]{2,}/g, ' ');
}
