import { err } from "@/lib/errors";
import { adminContentRepository } from "./content.repository";

function pctOr(n: number, d: number) {
  return d === 0 ? 0 : Math.round((n / d) * 100);
}

export async function listContent() {
  const sections = await adminContentRepository.listSections();
  const allLessonIds = sections.flatMap((s) => s.lessons.map((l) => l.id));
  const [completed, touched] = await Promise.all([
    adminContentRepository.progressCounts(allLessonIds, true),
    adminContentRepository.progressCounts(allLessonIds, false),
  ]);
  const completedByLesson = new Map(completed.map((r) => [r.lessonId, r._count.userId]));
  const touchedByLesson = new Map(touched.map((r) => [r.lessonId, r._count.userId]));

  const rows = await Promise.all(
    sections.map(async (section) => {
      const lessonIds = section.lessons.map((l) => l.id);
      const completedSum = lessonIds.reduce((s, id) => s + (completedByLesson.get(id) ?? 0), 0);
      const touchedSum = lessonIds.reduce((s, id) => s + (touchedByLesson.get(id) ?? 0), 0);
      const learners = lessonIds.length === 0 ? 0 : (await adminContentRepository.distinctLearners(lessonIds)).length;
      const firstSourate = section.sourateLinks[0]?.sourate ?? null;
      return {
        id: section.id,
        ordre: section.ordre,
        hizb: section.hizb,
        name: firstSourate?.nom ?? section.kicker,
        nameArabic: firstSourate?.nomArabe ?? null,
        lessonCount: section.lessons.length,
        activeLearners: learners,
        completionPct: pctOr(completedSum, touchedSum),
        published: section.publie,
      };
    }),
  );
  return { sections: rows };
}

export async function contentSummary() {
  const [{ sections }, [sourateCount, lessonCount, draftSections]] = await Promise.all([
    listContent(),
    adminContentRepository.counts(),
  ]);
  const active = sections.filter((s) => s.activeLearners > 0);
  const avgCompletionPct = active.length === 0 ? 0 : Math.round(active.reduce((sum, s) => sum + s.completionPct, 0) / active.length);
  return { sourateCount, lessonCount, avgCompletionPct, draftSections };
}

export async function setPublished(id: string, published: boolean) {
  try {
    return await adminContentRepository.setPublished(id, published);
  } catch (e) {
    if ((e as { code?: string }).code === "P2025") throw err(404, "NOT_FOUND", "Section not found");
    throw e;
  }
}
