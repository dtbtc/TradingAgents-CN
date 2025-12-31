import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, analysisHistory, InsertAnalysisHistory, AnalysisHistory } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ==================== 分析历史记录操作 ====================

// 保存分析历史记录
export async function saveAnalysisHistory(data: InsertAnalysisHistory): Promise<number | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot save analysis history: database not available");
    return null;
  }

  try {
    const result = await db.insert(analysisHistory).values(data);
    return result[0].insertId;
  } catch (error) {
    console.error("[Database] Failed to save analysis history:", error);
    throw error;
  }
}

// 获取用户的分析历史记录列表
export async function getAnalysisHistoryList(
  userId: number,
  limit: number = 20,
  offset: number = 0
): Promise<AnalysisHistory[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get analysis history: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(analysisHistory)
      .where(eq(analysisHistory.userId, userId))
      .orderBy(desc(analysisHistory.createdAt))
      .limit(limit)
      .offset(offset);
    return result;
  } catch (error) {
    console.error("[Database] Failed to get analysis history list:", error);
    return [];
  }
}

// 获取单个分析历史记录详情
export async function getAnalysisHistoryById(
  id: number,
  userId: number
): Promise<AnalysisHistory | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get analysis history: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(analysisHistory)
      .where(eq(analysisHistory.id, id))
      .limit(1);
    
    if (result.length === 0) return null;
    
    // 验证用户权限
    if (result[0].userId !== userId) {
      console.warn("[Database] User does not have permission to access this analysis");
      return null;
    }
    
    return result[0];
  } catch (error) {
    console.error("[Database] Failed to get analysis history:", error);
    return null;
  }
}

// 删除分析历史记录
export async function deleteAnalysisHistory(
  id: number,
  userId: number
): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot delete analysis history: database not available");
    return false;
  }

  try {
    // 先验证用户权限
    const existing = await getAnalysisHistoryById(id, userId);
    if (!existing) {
      return false;
    }
    
    await db.delete(analysisHistory).where(eq(analysisHistory.id, id));
    return true;
  } catch (error) {
    console.error("[Database] Failed to delete analysis history:", error);
    return false;
  }
}

// 获取用户分析历史记录总数
export async function getAnalysisHistoryCount(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot count analysis history: database not available");
    return 0;
  }

  try {
    const result = await db
      .select()
      .from(analysisHistory)
      .where(eq(analysisHistory.userId, userId));
    return result.length;
  } catch (error) {
    console.error("[Database] Failed to count analysis history:", error);
    return 0;
  }
}

// ==================== 用户操作 ====================

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}
