/**
 * مدخل التخزين الموحّد للاستوديو
 * -------------------------------
 * يستخدم Supabase (السحابة) إذا كان مُهيّأً في .env، وإلا يعود تلقائيًا
 * إلى التخزين المحلي IndexedDB — بنفس الواجهة تمامًا، لذا لا يتغير أي شيء
 * في بقية التطبيق.
 *
 * لربط Supabase: انسخ القيم من لوحة المشروع إلى ملف .env:
 *   VITE_SUPABASE_URL="https://xxxxxxxx.supabase.co"
 *   VITE_SUPABASE_ANON_KEY="sb_publishable_..."
 */
import { MapPack, ActorPack, SavedScenarioRecord } from '../core/types';
import { isSupabaseConfigured, supabaseDb } from './supabaseDb';
import { studioDb } from './studioDb';

/** الواجهة المشتركة بين مخزني Supabase وIndexedDB */
export interface StudioStorage {
  loadAllMaps(): Promise<MapPack[]>;
  saveMap(map: MapPack): Promise<void>;
  loadAllActors(): Promise<ActorPack[]>;
  saveActor(actor: ActorPack): Promise<void>;
  loadAllScenarios(): Promise<SavedScenarioRecord[]>;
  saveScenario(rec: SavedScenarioRecord): Promise<void>;
  deleteScenario(id: string): Promise<void>;
  getSetting<T>(key: string): Promise<T | undefined>;
  setSetting(key: string, value: unknown): Promise<void>;
}

/** المخزن النشط: Supabase عند تهيئته، وإلا IndexedDB المحلي */
export const studioStorage: StudioStorage = isSupabaseConfigured() ? supabaseDb : studioDb;

/** هل التطبيق متصل بقاعدة بيانات Supabase السحابية؟ */
export const isCloudStorage: boolean = isSupabaseConfigured();

export { isSupabaseConfigured } from './supabaseDb';