/**
 * فحص اتصال Supabase — أمر التشغيل: npm run supabase:check
 * ----------------------------------------------------------
 * يتحقق من ضبط المتغيرات، ثم يقرأ ويكتب ويحذف سجلًا تجريبيًا
 * في جدول settings للتأكد من عمل الجداول وسياسات RLS والمفتاح.
 */
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const url = (process.env.VITE_SUPABASE_URL ?? '').trim();
const key = (process.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

async function main() {
  if (!url || !key) {
    console.error('[supabase] غير مُهيّأ: أضف VITE_SUPABASE_URL وVITE_SUPABASE_ANON_KEY إلى ملف .env');
    process.exit(1);
  }

  const client = createClient(url, key, { auth: { persistSession: false } });

  // 1) قراءة الجداول
  for (const table of ['maps', 'actors', 'scenarios', 'settings'] as const) {
    const { count, error } = await client.from(table).select('*', { count: 'exact', head: true });
    if (error) {
      console.error(`[supabase] جدول "${table}" غير متاح: ${error.message}`);
      process.exit(1);
    }
    console.log(`[supabase] ✓ جدول ${table} — عدد السجلات: ${count ?? 0}`);
  }

  // 2) اختبار كتابة/قراءة/حذف في settings
  const testKey = '__supabase_check__';
  const { error: writeErr } = await client
    .from('settings')
    .upsert({ key: testKey, value: { ok: true }, updated_at: new Date().toISOString() });
  if (writeErr) {
    console.error(`[supabase] فشل الكتابة: ${writeErr.message}`);
    process.exit(1);
  }
  const { data: row, error: readErr } = await client.from('settings').select('value').eq('key', testKey).maybeSingle();
  if (readErr || !row) {
    console.error(`[supabase] فشل القراءة: ${readErr?.message ?? 'لا يوجد سجل'}`);
    process.exit(1);
  }
  const { error: delErr } = await client.from('settings').delete().eq('key', testKey);
  if (delErr) {
    console.error(`[supabase] فشل الحذف: ${delErr.message}`);
    process.exit(1);
  }

  console.log('[supabase] ✓ الاتصال يعمل: قراءة وكتابة وحذف بنجاح');
}

main().catch((err) => {
  console.error('[supabase] فشل الفحص:', err);
  process.exit(1);
});