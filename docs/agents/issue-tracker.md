# Трекер задач: GitHub

Задачи и спецификации ведутся в GitHub Issues репозитория `aau8/rewrite-site`. Используй `gh` и проверяй репозиторий назначения через `gh repo view --json nameWithOwner` перед первой публикацией.

## Операции

- Опубликовать задачу или спецификацию: `gh issue create --title "..." --body-file <file>`.
- Прочитать задачу: `gh issue view <number> --json number,title,body,labels,comments`.
- Найти задачи: `gh issue list` с нужными фильтрами `--state` и `--label`.
- Обновить метки: `gh issue edit <number> --add-label <label>` или `--remove-label <label>`.
- Добавить комментарий: `gh issue comment <number> --body "..."`.
- Закрыть задачу: объясни причину в комментарии и запусти `gh issue close <number>`.
- Для дочерних задач и блокировок используй штатные связи GitHub: sub-issues и issue dependencies. Если они недоступны, указывай связи в начале описания: `Part of #<parent>` или `Blocked by: #<number>`.

## Триаж pull requests

**PRs as a request surface: no.** Внешние PR не входят в очередь триажа.
