# Skema Data — SKD CPNS 2026 v5.0

## Berkas Soal Tryout (`content/tryout/tryout-XX.json`)
```json
{
  "packageId": "TO-01",
  "title": "Tryout SKD CPNS 2026 — Paket 01",
  "durationMinutes": 100,
  "composition": { "TWK": 30, "TIU": 35, "TKP": 45 },
  "passingGrade": { "umum": { "TWK": 65, "TIU": 80, "TKP": 166 } },
  "questions": [
    { "id": "TO01-TWK-001", "number": 1, "subtest": "TWK", "materi": "...", "topic": "...", "difficulty": "Menengah", "question": "...", "options": ["...","...","...","...","..."] }
  ]
}
```

## Berkas Jawaban TWK / TIU (`content/answers/...`)
```json
{
  "id": "TO01-TWK-001",
  "answerIndex": 2,
  "answerLetter": "C",
  "explanation": "...",
  "optionExplanations": ["...", "...", "...", "...", "..."],
  "tip": "..."
}
```

## Berkas Jawaban TKP
```json
{
  "id": "TO01-TKP-001",
  "scores": [3, 5, 2, 4, 1],
  "bestIndex": 1,
  "bestLetter": "B",
  "explanation": "...",
  "optionExplanations": ["...", "...", "...", "...", "..."],
  "tip": "..."
}
```
Seluruh `scores` pada TKP wajib merupakan permutasi `[1, 2, 3, 4, 5]` dengan `scores[bestIndex] === 5`.
