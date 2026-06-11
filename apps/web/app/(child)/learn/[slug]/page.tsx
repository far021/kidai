import { notFound } from "next/navigation";
import { getLessonSource } from "@/lib/lessons";
import { MDXRemote } from "next-mdx-remote/rsc";
import QuizSection from "./QuizSection";

interface Props { params: { slug: string } }

export default async function LessonPage({ params }: Props) {
  const result = await getLessonSource(params.slug);
  if (!result) notFound();

  const { source, meta } = result;

  return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between border-b px-4 py-3 shadow-sm">
        <a href="/learn" className="text-sm text-spark-600 hover:underline">← All Lessons</a>
        <a href="/chat" className="rounded-lg bg-spark-100 px-3 py-1.5 text-sm font-medium text-spark-700 hover:bg-spark-200">
          Ask Spark
        </a>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="mb-8 text-center">
          <div className="text-6xl">{meta.emoji}</div>
          <h1 className="mt-4 text-3xl font-bold text-gray-800">{meta.title}</h1>
          <p className="mt-2 text-gray-500">{meta.description}</p>
        </div>

        <article className="prose prose-lg prose-spark max-w-none">
          <MDXRemote source={source} />
        </article>

        {meta.quiz.length > 0 && (
          <div className="mt-12">
            <h2 className="mb-4 text-xl font-bold text-gray-800">Quick Quiz!</h2>
            <QuizSection questions={meta.quiz} />
          </div>
        )}
      </main>
    </div>
  );
}
