import { prisma } from "@/lib/db";

export const adminContentRepository = {
  listSections() {
    return prisma.section.findMany({
      orderBy: { ordre: "asc" },
      select: {
        id: true,
        ordre: true,
        hizb: true,
        kicker: true,
        publie: true,
        lessons: { select: { id: true }, orderBy: { ordre: "asc" } },
        sourateLinks: {
          orderBy: { ordre: "asc" },
          take: 1,
          select: { sourate: { select: { nom: true, nomArabe: true } } },
        },
      },
    });
  },
  progressCounts(lessonIds: string[], completedOnly: boolean) {
    return prisma.lessonProgress.groupBy({
      by: ["lessonId"],
      where: { lessonId: { in: lessonIds }, ...(completedOnly ? { etat: "completed" as const } : {}) },
      _count: { userId: true },
    });
  },
  distinctLearners(lessonIds: string[]) {
    return prisma.lessonProgress.findMany({
      where: { lessonId: { in: lessonIds } },
      distinct: ["userId"],
      select: { userId: true },
    });
  },
  counts() {
    return Promise.all([
      prisma.sourate.count(),
      prisma.lesson.count(),
      prisma.section.count({ where: { publie: false } }),
    ]);
  },
  setPublished(id: string, publie: boolean) {
    return prisma.section.update({ where: { id }, data: { publie } });
  },
};
