import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const LESSONS_DIR = path.join(process.cwd(), "content/lessons");

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
}

export interface LessonMeta {
  title: string;
  slug: string;
  order: number;
  emoji: string;
  description: string;
  quiz: QuizQuestion[];
}

export async function getAllLessons(): Promise<LessonMeta[]> {
  const files = await fs.readdir(LESSONS_DIR);
  const lessons = await Promise.all(
    files
      .filter((f) => f.endsWith(".mdx"))
      .map(async (filename) => {
        const raw = await fs.readFile(path.join(LESSONS_DIR, filename), "utf-8");
        const { data } = matter(raw);
        return data as LessonMeta;
      })
  );
  return lessons.sort((a, b) => a.order - b.order);
}

export async function getLessonSource(slug: string): Promise<{ source: string; meta: LessonMeta } | null> {
  try {
    const files = await fs.readdir(LESSONS_DIR);
    const filename = files.find((f) => f.endsWith(".mdx") && f.includes(slug));
    if (!filename) return null;
    const raw = await fs.readFile(path.join(LESSONS_DIR, filename), "utf-8");
    const { data, content } = matter(raw);
    return { source: content, meta: data as LessonMeta };
  } catch {
    return null;
  }
}
