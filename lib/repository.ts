import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { createDefaultPresets } from "@/constants/categories";
import { getTodayYMD } from "@/lib/date";
import { generateSampleDataset, type DemoDataset } from "@/lib/sampleData";
import type {
  DailyReflection,
  DayOfWeek,
  ExpensePin,
  MonthlyBudget,
  QuickPreset,
  RoutineBlock,
  UserProfile,
  WeeklyRoutineTemplate,
} from "@/types";

export interface DataRepository {
  readonly isDemo: boolean;
  // Routines
  getRoutinesByDate(date: string): Promise<RoutineBlock[]>;
  getRoutinesByMonth(month: string): Promise<RoutineBlock[]>;
  getAllRoutines(): Promise<RoutineBlock[]>;
  upsertRoutines(items: RoutineBlock[]): Promise<void>;
  deleteRoutines(ids: string[]): Promise<void>;

  // Expenses
  getExpensesByDate(date: string): Promise<ExpensePin[]>;
  getExpensesByMonth(month: string): Promise<ExpensePin[]>;
  getAllExpenses(): Promise<ExpensePin[]>;
  upsertExpenses(items: ExpensePin[]): Promise<void>;
  deleteExpenses(ids: string[]): Promise<void>;

  // Presets
  getPresets(): Promise<QuickPreset[]>;
  savePreset(preset: QuickPreset): Promise<void>;
  deletePreset(id: string): Promise<void>;
  reorderPresets(presets: QuickPreset[]): Promise<void>;

  // Budgets
  getBudgets(): Promise<MonthlyBudget[]>;
  saveBudget(budget: MonthlyBudget): Promise<void>;

  // Reflections
  getReflectionByDate(date: string): Promise<DailyReflection | null>;
  getReflectionsByMonth(month: string): Promise<DailyReflection[]>;
  getAllReflections(): Promise<DailyReflection[]>;
  saveReflection(reflection: DailyReflection): Promise<void>;
  deleteReflection(date: string): Promise<void>;

  // Weekly Routine Templates (Login-only in PRD FR-05)
  getWeeklyTemplates(): Promise<WeeklyRoutineTemplate[]>;
  saveWeeklyTemplate(template: WeeklyRoutineTemplate): Promise<void>;

  // User Profile (users/{userId} document)
  getUserProfile(): Promise<UserProfile | null>;
  ensureUserProfile(seed: {
    uid: string;
    email: string | null;
    username: string;
    photoURL: string | null;
  }): Promise<UserProfile>;
  updateUserProfile(updates: {
    username: string;
    photoURL: string | null;
    email?: string | null;
  }): Promise<UserProfile>;

  // Demo helper
  resetSampleData?(): Promise<void>;
}

const DEMO_STORAGE_KEY = "time-and-pay-demo-dataset-v1";

function stripUndefined<T extends object>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result;
}

/**
 * LocalStorage 기반 1개월 샘플 체험 저장소 (PRD FR-02 & 5.3)
 */
export class LocalDemoRepository implements DataRepository {
  readonly isDemo = true;

  private readStore(): DemoDataset {
    if (typeof window === "undefined") {
      return generateSampleDataset("2026-12-10");
    }
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoDataset;
        if (parsed && Array.isArray(parsed.routines) && Array.isArray(parsed.expenses)) {
          return parsed;
        }
      }
    } catch {
      // Fall through to regenerate fresh sample data
    }
    const fresh = generateSampleDataset(getTodayYMD());
    this.writeStore(fresh);
    return fresh;
  }

  private writeStore(data: DemoDataset): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors silently
    }
  }

  async resetSampleData(): Promise<void> {
    const fresh = generateSampleDataset(getTodayYMD());
    this.writeStore(fresh);
  }

  async getRoutinesByDate(date: string): Promise<RoutineBlock[]> {
    return this.readStore()
      .routines.filter((r) => r.date === date)
      .sort((a, b) => a.startMinute - b.startMinute);
  }

  async getRoutinesByMonth(month: string): Promise<RoutineBlock[]> {
    return this.readStore()
      .routines.filter((r) => r.date.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute);
  }

  async getAllRoutines(): Promise<RoutineBlock[]> {
    return [...this.readStore().routines].sort(
      (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute,
    );
  }

  async upsertRoutines(items: RoutineBlock[]): Promise<void> {
    if (items.length === 0) return;
    const store = this.readStore();
    const map = new Map(store.routines.map((r) => [r.id, r]));
    for (const item of items) {
      map.set(item.id, item);
    }
    store.routines = Array.from(map.values());
    this.writeStore(store);
  }

  async deleteRoutines(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const store = this.readStore();
    store.routines = store.routines.filter((r) => !idSet.has(r.id));
    this.writeStore(store);
  }

  async getExpensesByDate(date: string): Promise<ExpensePin[]> {
    return this.readStore()
      .expenses.filter((e) => e.date === date)
      .sort((a, b) => a.minute - b.minute);
  }

  async getExpensesByMonth(month: string): Promise<ExpensePin[]> {
    return this.readStore()
      .expenses.filter((e) => e.date.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
  }

  async getAllExpenses(): Promise<ExpensePin[]> {
    return [...this.readStore().expenses].sort(
      (a, b) => a.date.localeCompare(b.date) || a.minute - b.minute,
    );
  }

  async upsertExpenses(items: ExpensePin[]): Promise<void> {
    if (items.length === 0) return;
    const store = this.readStore();
    const map = new Map(store.expenses.map((e) => [e.id, e]));
    for (const item of items) {
      map.set(item.id, item);
    }
    store.expenses = Array.from(map.values());
    this.writeStore(store);
  }

  async deleteExpenses(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const store = this.readStore();
    store.expenses = store.expenses.filter((e) => !idSet.has(e.id));
    this.writeStore(store);
  }

  async getPresets(): Promise<QuickPreset[]> {
    const store = this.readStore();
    return [...store.presets].sort((a, b) => a.order - b.order);
  }

  async savePreset(preset: QuickPreset): Promise<void> {
    const store = this.readStore();
    const idx = store.presets.findIndex((p) => p.id === preset.id);
    if (idx >= 0) {
      store.presets[idx] = preset;
    } else {
      store.presets.push(preset);
    }
    this.writeStore(store);
  }

  async deletePreset(id: string): Promise<void> {
    const store = this.readStore();
    store.presets = store.presets
      .filter((p) => p.id !== id)
      .map((p, idx) => ({ ...p, order: idx }));
    this.writeStore(store);
  }

  async reorderPresets(presets: QuickPreset[]): Promise<void> {
    const store = this.readStore();
    store.presets = presets.map((p, idx) => ({ ...p, order: idx }));
    this.writeStore(store);
  }

  async getBudgets(): Promise<MonthlyBudget[]> {
    return [...this.readStore().budgets].sort((a, b) => a.month.localeCompare(b.month));
  }

  async saveBudget(budget: MonthlyBudget): Promise<void> {
    const store = this.readStore();
    const idx = store.budgets.findIndex((b) => b.month === budget.month);
    if (idx >= 0) {
      store.budgets[idx] = budget;
    } else {
      store.budgets.push(budget);
    }
    this.writeStore(store);
  }

  async getReflectionByDate(date: string): Promise<DailyReflection | null> {
    return this.readStore().reflections.find((r) => r.date === date) ?? null;
  }

  async getReflectionsByMonth(month: string): Promise<DailyReflection[]> {
    return this.readStore().reflections.filter((r) => r.date.startsWith(month));
  }

  async getAllReflections(): Promise<DailyReflection[]> {
    return [...this.readStore().reflections].sort((a, b) => a.date.localeCompare(b.date));
  }

  async saveReflection(reflection: DailyReflection): Promise<void> {
    const store = this.readStore();
    const idx = store.reflections.findIndex((r) => r.date === reflection.date);
    if (idx >= 0) {
      store.reflections[idx] = reflection;
    } else {
      store.reflections.push(reflection);
    }
    this.writeStore(store);
  }

  async deleteReflection(date: string): Promise<void> {
    const store = this.readStore();
    store.reflections = store.reflections.filter((r) => r.date !== date);
    this.writeStore(store);
  }

  async getWeeklyTemplates(): Promise<WeeklyRoutineTemplate[]> {
    // PRD FR-05: 로그인 사용자 전용 기능
    return [];
  }

  async saveWeeklyTemplate(): Promise<void> {
    throw new Error("주간 기본 타임라인은 로그인 사용자 전용 기능입니다.");
  }

  async getUserProfile(): Promise<UserProfile | null> {
    return {
      uid: "demo-user",
      email: "demo@timeandpay.local",
      username: "샘플 체험 사용자",
      photoURL: null,
    };
  }

  async ensureUserProfile(seed: {
    uid: string;
    email: string | null;
    username: string;
    photoURL: string | null;
  }): Promise<UserProfile> {
    return {
      uid: seed.uid,
      email: seed.email,
      username: seed.username,
      photoURL: seed.photoURL,
    };
  }

  async updateUserProfile(): Promise<UserProfile> {
    throw new Error("프로필 수정은 로그인 사용자 전용 기능입니다.");
  }
}

/**
 * Cloud Firestore 저장소 (PRD 5.2 users/{uid}/... 구조 준수)
 */
export class FirestoreRepository implements DataRepository {
  readonly isDemo = false;
  private readonly db: Firestore;
  private readonly uid: string;

  constructor(db: Firestore, uid: string) {
    this.db = db;
    this.uid = uid;
  }

  private userDocRef() {
    return doc(this.db, "users", this.uid);
  }

  private col(name: string) {
    return collection(this.db, "users", this.uid, name);
  }

  private docRef(name: string, id: string) {
    return doc(this.db, "users", this.uid, name, id);
  }

  async getUserProfile(): Promise<UserProfile | null> {
    const snap = await getDoc(this.userDocRef());
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      uid: typeof data.uid === "string" && data.uid ? data.uid : this.uid,
      email: typeof data.email === "string" ? data.email : null,
      username:
        typeof data.username === "string" && data.username.trim().length > 0
          ? data.username.trim()
          : "사용자",
      photoURL: typeof data.photoURL === "string" ? data.photoURL : null,
      createdAt: typeof data.createdAt === "number" ? data.createdAt : undefined,
      updatedAt: typeof data.updatedAt === "number" ? data.updatedAt : undefined,
    };
  }

  async ensureUserProfile(seed: {
    uid: string;
    email: string | null;
    username: string;
    photoURL: string | null;
  }): Promise<UserProfile> {
    const ref = this.userDocRef();
    const snap = await getDoc(ref);
    const now = Date.now();
    const fallbackUsername = seed.username.trim() || "사용자";

    if (!snap.exists()) {
      const profile: UserProfile = {
        uid: seed.uid,
        email: seed.email ?? null,
        username: fallbackUsername,
        photoURL: seed.photoURL ?? null,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, profile);
      return profile;
    }

    const existing = snap.data() as Record<string, unknown>;
    const patch: Record<string, unknown> = {};

    const uid = typeof existing.uid === "string" && existing.uid ? existing.uid : seed.uid;
    if (existing.uid !== uid) {
      patch.uid = uid;
    }

    const email =
      typeof existing.email === "string" && existing.email.length > 0
        ? existing.email
        : (seed.email ?? null);
    if (existing.email === undefined || (existing.email === null && seed.email !== null)) {
      patch.email = email;
    }

    const username =
      typeof existing.username === "string" && existing.username.trim().length > 0
        ? existing.username.trim()
        : fallbackUsername;
    if (typeof existing.username !== "string" || existing.username.trim().length === 0) {
      patch.username = username;
    }

    // photoURL이 명시적으로 null(사용자가 사진 제거)인 경우 Google 원본 사진으로 덮어쓰지 않음
    const photoURL =
      existing.photoURL !== undefined
        ? typeof existing.photoURL === "string"
          ? existing.photoURL
          : null
        : (seed.photoURL ?? null);
    if (existing.photoURL === undefined) {
      patch.photoURL = photoURL;
    }

    if (Object.keys(patch).length > 0) {
      patch.updatedAt = now;
      await setDoc(ref, patch, { merge: true });
    }

    return {
      uid,
      email,
      username,
      photoURL,
      createdAt: typeof existing.createdAt === "number" ? existing.createdAt : undefined,
      updatedAt: typeof existing.updatedAt === "number" ? existing.updatedAt : now,
    };
  }

  async updateUserProfile(updates: {
    username: string;
    photoURL: string | null;
    email?: string | null;
  }): Promise<UserProfile> {
    const trimmedUsername = updates.username.trim();
    if (!trimmedUsername) {
      throw new Error("사용자 이름을 입력해 주세요.");
    }
    if (trimmedUsername.length > 30) {
      throw new Error("사용자 이름은 30자 이하로 입력해 주세요.");
    }

    const ref = this.userDocRef();
    const snap = await getDoc(ref);
    const existing = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
    const now = Date.now();

    const resolvedEmail =
      updates.email !== undefined
        ? updates.email
        : typeof existing.email === "string"
          ? existing.email
          : null;

    const nextProfile: UserProfile = {
      uid: this.uid,
      email: resolvedEmail,
      username: trimmedUsername,
      photoURL: updates.photoURL,
      createdAt: typeof existing.createdAt === "number" ? existing.createdAt : now,
      updatedAt: now,
    };

    await setDoc(ref, nextProfile, { merge: true });
    return nextProfile;
  }

  async getRoutinesByDate(date: string): Promise<RoutineBlock[]> {
    const q = query(this.col("routines"), where("date", "==", date));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as RoutineBlock)
      .sort((a, b) => a.startMinute - b.startMinute);
  }

  async getRoutinesByMonth(month: string): Promise<RoutineBlock[]> {
    const q = query(
      this.col("routines"),
      where("date", ">=", `${month}-01`),
      where("date", "<=", `${month}-31`),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as RoutineBlock)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute);
  }

  async getAllRoutines(): Promise<RoutineBlock[]> {
    const snap = await getDocs(this.col("routines"));
    return snap.docs
      .map((d) => d.data() as RoutineBlock)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute);
  }

  async upsertRoutines(items: RoutineBlock[]): Promise<void> {
    if (items.length === 0) return;
    const batch = writeBatch(this.db);
    for (const item of items) {
      batch.set(this.docRef("routines", item.id), stripUndefined(item));
    }
    await batch.commit();
  }

  async deleteRoutines(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const batch = writeBatch(this.db);
    for (const id of ids) {
      batch.delete(this.docRef("routines", id));
    }
    await batch.commit();
  }

  async getExpensesByDate(date: string): Promise<ExpensePin[]> {
    const q = query(this.col("expenses"), where("date", "==", date));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ExpensePin)
      .sort((a, b) => a.minute - b.minute);
  }

  async getExpensesByMonth(month: string): Promise<ExpensePin[]> {
    const q = query(
      this.col("expenses"),
      where("date", ">=", `${month}-01`),
      where("date", "<=", `${month}-31`),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ExpensePin)
      .sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
  }

  async getAllExpenses(): Promise<ExpensePin[]> {
    const snap = await getDocs(this.col("expenses"));
    return snap.docs
      .map((d) => d.data() as ExpensePin)
      .sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
  }

  async upsertExpenses(items: ExpensePin[]): Promise<void> {
    if (items.length === 0) return;
    const batch = writeBatch(this.db);
    for (const item of items) {
      batch.set(this.docRef("expenses", item.id), stripUndefined(item));
    }
    await batch.commit();
  }

  async deleteExpenses(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const batch = writeBatch(this.db);
    for (const id of ids) {
      batch.delete(this.docRef("expenses", id));
    }
    await batch.commit();
  }

  async getPresets(): Promise<QuickPreset[]> {
    const snap = await getDocs(this.col("presets"));
    if (snap.empty) {
      const defaults = createDefaultPresets(Date.now());
      const batch = writeBatch(this.db);
      for (const p of defaults) {
        batch.set(this.docRef("presets", p.id), stripUndefined(p));
      }
      await batch.commit();
      return defaults;
    }
    return snap.docs
      .map((d) => d.data() as QuickPreset)
      .sort((a, b) => a.order - b.order);
  }

  async savePreset(preset: QuickPreset): Promise<void> {
    await setDoc(this.docRef("presets", preset.id), stripUndefined(preset));
  }

  async deletePreset(id: string): Promise<void> {
    await deleteDoc(this.docRef("presets", id));
  }

  async reorderPresets(presets: QuickPreset[]): Promise<void> {
    const batch = writeBatch(this.db);
    presets.forEach((p, idx) => {
      batch.set(this.docRef("presets", p.id), stripUndefined({ ...p, order: idx }));
    });
    await batch.commit();
  }

  async getBudgets(): Promise<MonthlyBudget[]> {
    const snap = await getDocs(this.col("budgets"));
    return snap.docs
      .map((d) => d.data() as MonthlyBudget)
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  async saveBudget(budget: MonthlyBudget): Promise<void> {
    await setDoc(this.docRef("budgets", budget.month), stripUndefined(budget));
  }

  async getReflectionByDate(date: string): Promise<DailyReflection | null> {
    const q = query(this.col("reflections"), where("date", "==", date));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as DailyReflection;
  }

  async getReflectionsByMonth(month: string): Promise<DailyReflection[]> {
    const q = query(
      this.col("reflections"),
      where("date", ">=", `${month}-01`),
      where("date", "<=", `${month}-31`),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DailyReflection);
  }

  async getAllReflections(): Promise<DailyReflection[]> {
    const snap = await getDocs(this.col("reflections"));
    return snap.docs
      .map((d) => d.data() as DailyReflection)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async saveReflection(reflection: DailyReflection): Promise<void> {
    await setDoc(this.docRef("reflections", reflection.date), stripUndefined(reflection));
  }

  async deleteReflection(date: string): Promise<void> {
    await deleteDoc(this.docRef("reflections", date));
  }

  async getWeeklyTemplates(): Promise<WeeklyRoutineTemplate[]> {
    const snap = await getDocs(this.col("weeklyTemplates"));
    return snap.docs.map((d) => d.data() as WeeklyRoutineTemplate);
  }

  async saveWeeklyTemplate(template: WeeklyRoutineTemplate): Promise<void> {
    await setDoc(
      this.docRef("weeklyTemplates", template.dayOfWeek as DayOfWeek),
      stripUndefined(template),
    );
  }
}
