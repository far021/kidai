"use client";
import { useState } from "react";
import type { QuizQuestion } from "@/lib/lessons";

interface Props { questions: QuizQuestion[] }

export default function QuizSection({ questions }: Props) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const score = submitted
    ? questions.filter((q, i) => answers[i] === q.correct).length
    : 0;

  return (
    <div className="space-y-6">
      {questions.map((q, qi) => (
        <div key={qi} className="rounded-xl bg-gray-50 p-5">
          <p className="mb-3 font-medium text-gray-800">{q.question}</p>
          <div className="space-y-2">
            {q.options.map((opt, oi) => {
              const selected = answers[qi] === oi;
              const correct = submitted && oi === q.correct;
              const wrong = submitted && selected && oi !== q.correct;
              return (
                <button
                  key={oi}
                  disabled={submitted}
                  onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                  className={`w-full rounded-lg px-4 py-3 text-left text-sm font-medium transition border ${
                    correct ? "bg-green-100 border-green-400 text-green-800" :
                    wrong ? "bg-red-100 border-red-400 text-red-700" :
                    selected ? "bg-spark-100 border-spark-400 text-spark-800" :
                    "bg-white border-gray-200 text-gray-700 hover:border-spark-300"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {!submitted ? (
        <button
          onClick={() => setSubmitted(true)}
          disabled={Object.keys(answers).length < questions.length}
          className="w-full rounded-xl bg-spark-500 py-3 font-semibold text-white hover:bg-spark-600 disabled:opacity-50"
        >
          Check my answers!
        </button>
      ) : (
        <div className={`rounded-xl p-5 text-center ${score === questions.length ? "bg-green-100" : "bg-spark-50"}`}>
          <p className="text-2xl font-bold">
            {score === questions.length ? "🎉 Perfect!" : `⭐ ${score} / ${questions.length}`}
          </p>
          <p className="mt-1 text-sm text-gray-600">
            {score === questions.length ? "You got everything right!" : "Great try! Review the lesson and ask Spark if you need help."}
          </p>
          <button
            onClick={() => { setAnswers({}); setSubmitted(false); }}
            className="mt-3 rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-white"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
