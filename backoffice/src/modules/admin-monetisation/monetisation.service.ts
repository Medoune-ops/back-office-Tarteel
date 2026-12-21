import { env } from "@/lib/env";
import { getBackofficeConfig } from "@/modules/admin-config/config.service";
import { adminMonetisationRepository } from "./monetisation.repository";

export async function monetisationSummary() {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const cfg = await getBackofficeConfig();
  const [totalUsers, activePremiumUsers, activePersonalPremiumUsers, activeHouseholds, householdSeats, expiringSoonCount, revenue, successfulTx, gemTx] =
    await adminMonetisationRepository.summaryCounts(now, thirtyDaysAgo, sevenDaysLater);

  const p = cfg.pricing;
  const monthly = p.premiumMonthlyPriceEur as number;
  const familyMonthly = p.premiumFamilyMonthlyPriceEur as number;
  const mrrEstimate = Math.round((activePersonalPremiumUsers * monthly + activeHouseholds * familyMonthly) * 100) / 100;
  const arpu = activePremiumUsers > 0 ? Math.round((mrrEstimate / activePremiumUsers) * 100) / 100 : 0;
  const revenue30d = Number(revenue._sum.montant ?? 0);

  return {
    totalUsers,
    activePremiumUsers,
    activePersonalPremiumUsers,
    activeHouseholds,
    householdSeats,
    premiumConversionPct: totalUsers === 0 ? 0 : Math.round((activePremiumUsers / totalUsers) * 1000) / 10,
    mrrEstimate,
    arpu,
    expiringSoonCount,
    expiringSoonDays: 7,
    revenue30d,
    successfulTransactions30d: successfulTx,
    gemTransactions30d: gemTx,
    pricing: {
      monthly: p.premiumMonthlyPriceEur,
      yearly: p.premiumYearlyPriceEur,
      familyMonthly: p.premiumFamilyMonthlyPriceEur,
      familyYearly: p.premiumFamilyYearlyPriceEur,
      currency: env().BILLING_CURRENCY,
    },
  };
}

export async function listTransactions(query: { type?: string; page: number; pageSize: number }) {
  const where: any = {};
  if (query.type && query.type !== "all") where.type = query.type;
  const [rows, total] = await adminMonetisationRepository.listTransactions(where, query.page, query.pageSize);
  return {
    transactions: rows.map((t: any) => ({
      id: t.id,
      userId: t.userId,
      userEmail: t.user.email,
      userDisplayName: t.user.displayName,
      type: t.type,
      montant: Number(t.montant),
      devise: t.devise,
      statut: t.statut,
      providerRef: t.providerRef,
      createdAt: t.createdAt.toISOString(),
    })),
    pagination: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) },
  };
}
