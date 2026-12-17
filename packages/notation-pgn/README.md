# `@chess-kernel/notation-pgn`

Отдельный пакет для Portable Game Notation (PGN) и Standard Algebraic Notation
(SAN). Пакет не содержит шахматных правил и не зависит от Vue, playground или
сетевого кода.

## Ответственность

Пакет будет отвечать за:

- разбор PGN-заголовков и movetext;
- экспорт партии в PGN;
- преобразование между ходами `FideGame` и SAN;
- комментарии, NAG и variations на расширенном этапе;
- round-trip тесты PGN.

## Границы

`rules-fide` определяет, какие ходы легальны. `notation-pgn` только переводит
текстовую запись в действия фасада и обратно. Нельзя принимать ход только на
основании текста SAN: он должен быть сопоставлен со списком legal moves.

```text
PGN text
  ↓
notation-pgn parser
  ↓
FideGame / game facade
  ↓
rules plugin
```

## Этапы

1. Базовые типы документа и заголовков — текущий этап.
2. SAN для основной линии: обычные ходы, взятия, шах, мат, рокировка,
   превращение и неоднозначность.
3. PGN parser/exporter для одной основной линии и результата.
4. Интеграция с `FideGame` и round-trip тесты.
5. Комментарии, NAG и variations.

PGN не добавляется в `@chess-kernel/core` и не встраивается в `rules-fide`.
