import { prisma } from "@/lib/prisma";

export async function ensureUserProfile(userId: string, email: string) {
    await prisma.user.upsert({
        where: { id: userId },
        update: {},
        create: { id: userId, email },
    });
}
