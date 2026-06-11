import { getAllLessons } from "@/lib/lessons";

export default async function LearnPage() {
  const lessons = await getAllLessons();

  return (
    <div className="min-h-screen bg-gradient-to-b from-spark-50 to-white">
      <header className="flex items-center justify-between border-b bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">📚</span>
          <h1 className="text-lg font-bold text-spark-700">Spark Lessons</h1>
        </div>
        <a href="/chat" className="rounded-lg bg-spark-100 px-3 py-1.5 text-sm font-medium text-spark-700 hover:bg-spark-200">
          Back to Chat
        </a>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <p className="mb-6 text-gray-500">Pick a lesson to start learning about technology!</p>
        <div className="grid gap-4">
          {lessons.map((lesson) => (
            <a
              key={lesson.slug}
              href={`/learn/${lesson.slug}`}
              className="group flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100 transition hover:ring-spark-300 hover:shadow-md"
            >
              <span className="text-4xl">{lesson.emoji}</span>
              <div>
                <p className="font-semibold text-gray-800 group-hover:text-spark-600">{lesson.title}</p>
                <p className="text-sm text-gray-400">{lesson.description}</p>
              </div>
              <span className="ml-auto text-gray-300 group-hover:text-spark-400">→</span>
            </a>
          ))}
          {lessons.length === 0 && (
            <p className="text-center text-gray-400">No lessons yet — check back soon!</p>
          )}
        </div>
      </main>
    </div>
  );
}
