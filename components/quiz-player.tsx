'use client';

import React, { useState } from 'react';
import { HelpCircle, CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react';

interface Question {
  id: string;
  question: string;
  points: number;
  choices: { id: string; text: string }[];
}

interface QuizPlayerProps {
  quizId: string;
  title: string;
  description?: string;
  questions: Question[];
  passingScore?: number;
  onComplete?: (score: number, passed: boolean) => void;
}

export default function QuizPlayer({
  quizId,
  title,
  description,
  questions,
  passingScore = 70,
  onComplete,
}: QuizPlayerProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);

  const selectChoice = (questionId: string, choiceId: string) => {
    if (result) return;
    setAnswers((prev) => ({ ...prev, [questionId]: choiceId }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      alert('Please answer all questions before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/quiz/${quizId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setResult({ score: data.score, passed: data.passed });
      if (onComplete) onComplete(data.score, data.passed);
    } catch {
      alert('Failed to submit quiz. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetQuiz = () => {
    setAnswers({});
    setResult(null);
  };

  return (
    <div className="rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] p-6 space-y-6 font-sans shadow-xl">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-[#A8D8FF] mb-1">
          <HelpCircle size={14} /> Knowledge Check
        </div>
        <h3 className="text-xl font-black text-white">{title}</h3>
        {description && <p className="text-sm text-white/70 mt-1">{description}</p>}
      </div>

      {result && (
        <div className={`p-6 rounded-2xl border flex flex-col items-center text-center space-y-3 ${
          result.passed
            ? 'bg-[#A8D8FF]/15 border-[#A8D8FF]/35 text-[#A8D8FF]'
            : 'bg-[#FF4D5A]/15 border-[#FF4D5A]/35 text-[#FF4D5A]'
        }`}>
          {result.passed ? <Award size={36} className="text-[#A8D8FF]" /> : <XCircle size={36} className="text-[#FF4D5A]" />}
          <div>
            <h4 className="text-lg font-black text-white">{result.passed ? 'Quiz Passed!' : 'Needs Improvement'}</h4>
            <p className="text-sm mt-1 text-white/85">
              Your score: <span className="font-extrabold">{result.score}%</span> (Passing score: {passingScore}%)
            </p>
          </div>
          <button
            onClick={resetQuiz}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#050914] hover:bg-[#101B36] border border-[#A8D8FF]/25 text-white font-bold text-xs transition-all mt-2"
          >
            <RotateCcw size={14} /> Try Again
          </button>
        </div>
      )}

      <div className="space-y-6">
        {questions.map((q, qIdx) => (
          <div key={q.id} className="space-y-3">
            <p className="text-sm font-extrabold text-white">
              {qIdx + 1}. {q.question}
            </p>
            <div className="space-y-2">
              {q.choices.map((choice) => {
                const isSelected = answers[q.id] === choice.id;
                return (
                  <button
                    key={choice.id}
                    disabled={!!result}
                    onClick={() => selectChoice(q.id, choice.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs font-medium transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#A8D8FF]/15 border-[#A8D8FF]/50 text-white shadow-md'
                        : 'bg-[#050914] border-[#A8D8FF]/15 text-white/80 hover:border-[#A8D8FF]/35'
                    }`}
                  >
                    <span>{choice.text}</span>
                    {isSelected && <CheckCircle2 size={15} className="text-[#A8D8FF] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {!result && (
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold text-sm shadow-lg shadow-[#FF4D5A]/25 transition-all disabled:opacity-50"
        >
          {submitting ? 'Grading...' : 'Submit Answers'}
        </button>
      )}
    </div>
  );
}
