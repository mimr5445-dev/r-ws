/**
 * طبقة التخزين عبر Supabase (قاعدة بيانات سحابية PostgreSQL)
 * -----------------------------------------------------------
 * تطبّق نفس واجهة التخزين المحلي (studioDb) تمامًا، لذا يمكن التبديل
 * بينهما دون أي تغيير في بقية التطبيق.
 *
 * تُفعَّل تلقائيًا عند ضبط المتغيرات التالية في ملف .env:
 *   VITE_SUPABASE_URL       مثل https://xxxxxxxx.supabase.co
 *   VITE_SUPABASE_ANON_KEY  المفتاح العام (publishable/anon) من لوحة Supabase
 *
 * الجداول المستخدمة (أنشئت بالترحيل create_studio_tables):
 *   maps(id, title, kind, data jsonb, updated_at)
 *   actors(id, label, data jsonb, updated_at)
 *   scenarios(id, title, map_id, source, yaml, updated_at bigint, data jsonb, modified_at)
 *   settings(key, value jsonb, updated_at)
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ActorPack, MapPack, SavedScenarioRecord } from '../core/types';
import { rehydrateMapPack } from './studioDb';

// قراءة آمنة للمتغيرات (تعمل داخل Vite، ولا تنهار لو استُورد الملف خارج المتصفح)
const ENV = ((import.meta as ImportMeta).env ?? {}) as Record<string, string | undefined>;
const SUPABASE_URL = (ENV.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (ENV.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** هل تم ضبط Supabase؟ عند عدم الضبط يعود التطبيق للتخزين المحلي (IndexedDB). */
export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function fail(context: string, error: { message: string } | null): void {
  if (error) throw new Error(`Supabase — فشل ${context}: ${error.message}`);
}

class SupabaseStudioDatabase {
  private client: SupabaseClient | null = null;

  private db(): SupabaseClient {
    if (!this.client) {
      if (!isSupabaseConfigured()) {
        throw new Error(
          'Supabase غير مُهيّأ: أضف VITE_SUPABASE_URL وVITE_SUPABASE_ANON_KEY إلى ملف .env'
        );
      }
      this.client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false }
      });
    }
    return this.client;
  }

  // ── الخرائط ────────────────────────────────────────────────
  async loadAllMaps(): Promise<MapPack[]> {
    const { data, error } = await this.db().from('maps').select('data').order('updated_at', { ascending: true });
    fail('تحميل الخرائط', error);
    return (data ?? []).map((row) => rehydrateMapPack((row.data ?? {}) as MapPack));
  }

  async saveMap(map: MapPack): Promise<void> {
    // إزالة الدالة hitTest قبل الرفع — الدوال لا تُخزَّن في قاعدة البيانات
    const { hitTest: _ignore, ...serializable } = map;
    const { error } = await this.db().from('maps').upsert(
      {
        id: map.id,
        title: map.title ?? '',
        kind: map.kind ?? 'tactical',
        data: serializable,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    fail('حفظ الخريطة', error);
  }

  // ── الكيانات ───────────────────────────────────────────────
  async loadAllActors(): Promise<ActorPack[]> {
    const { data, error } = await this.db().from('actors').select('data').order('label', { ascending: true });
    fail('تحميل الكيانات', error);
    return (data ?? []).map((row) => (row.data ?? {}) as ActorPack);
  }

  async saveActor(actor: ActorPack): Promise<void> {
    const { error } = await this.db().from('actors').upsert(
      {
        id: actor.id,
        label: actor.label ?? '',
        data: actor,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    fail('حفظ الكيان', error);
  }

  // ── السيناريوهات ───────────────────────────────────────────
  async loadAllScenarios(): Promise<SavedScenarioRecord[]> {
    const { data, error } = await this.db().from('scenarios').select('data');
    fail('تحميل السيناريوهات', error);
    return (data ?? [])
      .map((row) => (row.data ?? {}) as SavedScenarioRecord)
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  }

  async saveScenario(rec: SavedScenarioRecord): Promise<void> {
    const { error } = await this.db().from('scenarios').upsert(
      {
        id: rec.id,
        title: rec.title ?? '',
        map_id: rec.mapId ?? null,
        source: rec.source ?? null,
        yaml: rec.yaml ?? '',
        updated_at: rec.updatedAt ?? Date.now(),
        data: rec,
        modified_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    fail('حفظ السيناريو', error);
  }

  async deleteScenario(id: string): Promise<void> {
    const { error } = await this.db().from('scenarios').delete().eq('id', id);
    fail('حذف السيناريو', error);
  }

  // ── الإعدادات ──────────────────────────────────────────────
  async getSetting<T>(key: string): Promise<T | undefined> {
    const { data, error } = await this.db().from('settings').select('value').eq('key', key).maybeSingle();
    fail('قراءة الإعداد', error);
    return (data?.value ?? undefined) as T | undefined;
  }

  async setSetting(key: string, value: unknown): Promise<void> {
    const { error } = await this.db()
      .from('settings')
      .upsert({ key, value: value ?? null, updated_at: new Date().toISOString() });
    fail('حفظ الإعداد', error);
  }
}

export const supabaseDb = new SupabaseStudioDatabase();