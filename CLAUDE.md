# devtools-performance-insights — Claude Code Guide

## Git: sempre `fetch` + `pull` antes de avaliar código (regra absoluta)

Antes de avaliar, revisar, auditar, diagnosticar ou alterar código, rode em
**cada** repositório envolvido na tarefa (este e qualquer repo irmão consultado):

```bash
git fetch --all --prune
git pull --ff-only
```

- Avalie sempre o estado mais recente do remoto, nunca uma cópia local desatualizada.
- Se houver alterações locais não commitadas, o pull não for fast-forward ou a
  branch não tiver upstream: **não force, não descarte e não sobrescreva nada**.
  Avise o usuário e avalie a partir de `origin/<branch>` (`git diff origin/<branch>`
  ou `git worktree add /tmp/<repo> origin/<branch>`).
- Informe no relatório a branch e o commit avaliados (`git rev-parse --short HEAD`).
