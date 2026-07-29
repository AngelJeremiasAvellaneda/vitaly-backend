/**
 * ⏰ Job Nightly — Cálculo automático de scores de bienestar
 * Corre cada noche a las 23:59. Calcula el score del día para
 * todos los usuarios que tuvieron registros de wellness_data.
 */

import cron from "node-cron";
import { createClient } from "@supabase/supabase-js";

let jobStarted = false;

export function startDailyScoreJob() {
  if (jobStarted) return;

  const schedule = process.env.DAILY_SCORE_JOB_SCHEDULE || "59 23 * * *";

  cron.schedule(schedule, async () => {
    console.log(`\n📊 [DailyScoreJob] Iniciando — ${new Date().toISOString()}`);
    try {
      await runScoreCalculation();
      console.log("✅ [DailyScoreJob] Completado\n");
    } catch (err: any) {
      console.error(`❌ [DailyScoreJob] Error: ${err.message}\n`);
    }
  });

  jobStarted = true;
  console.log(`✅ Daily score job programado (${schedule})`);
}

async function runScoreCalculation() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Supabase no configurado — abortando job");
  }

  const client = createClient(url, key);

  // Ayer en UTC
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const fecha = yesterday.toISOString().split("T")[0];

  console.log(`📅 [DailyScoreJob] Procesando: ${fecha}`);

  // Obtener usuarios con registros de wellness ayer
  const { data: rows, error } = await client
    .from("wellness_data")
    .select("user_id, sleep_hours, water_liters, exercise_minutes, mood_rating, steps")
    .eq("date", fecha);

  if (error) throw new Error(`Query error: ${error.message}`);
  if (!rows || rows.length === 0) {
    console.log("ℹ️  Sin datos de wellness para calcular");
    return;
  }

  // Deduplicar por user_id (tomar el último registro)
  const byUser = new Map<string, typeof rows[0]>();
  for (const row of rows) byUser.set(row.user_id, row);

  console.log(`👥 [DailyScoreJob] ${byUser.size} usuarios a procesar`);

  let ok = 0;
  let fail = 0;

  for (const [userId, data] of byUser) {
    try {
      const score = calcularScore(data);

      await client
        .from("wellness_data")
        .update({ score })
        .eq("user_id", userId)
        .eq("date", fecha);

      ok++;
    } catch (err: any) {
      console.error(`  ❌ Error usuario ${userId}: ${err.message}`);
      fail++;
    }
  }

  console.log(`📋 [DailyScoreJob] OK: ${ok} | Errores: ${fail}`);
}

function calcularScore(data: {
  sleep_hours?: number | null;
  water_liters?: number | null;
  exercise_minutes?: number | null;
  mood_rating?: number | null;
  steps?: number | null;
}): number {
  const sleep = Math.min(((data.sleep_hours ?? 0) / 8) * 25, 25);
  const water = Math.min(((data.water_liters ?? 0) / 2) * 25, 25);
  const exercise = Math.min(((data.exercise_minutes ?? 0) / 30) * 25, 25);
  const mood = Math.min(((data.mood_rating ?? 3) / 5) * 25, 25);
  return Math.round(sleep + water + exercise + mood);
}

export async function runDailyScoreJobNow() {
  console.log("🚀 Ejecutando job de scores manualmente...");
  await runScoreCalculation();
}
