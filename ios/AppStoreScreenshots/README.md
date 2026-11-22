# App Store media (6.7" iPhone)

## Screenshots (10) — 1284 × 2778 px

| # | File | Screen |
|---|------|--------|
| 1 | `01-login.png` | Login |
| 2 | `02-dashboard.png` | Admin dashboard |
| 3 | `03-agenda.png` | Schedule |
| 4 | `04-alunos.png` | Students list |
| 5 | `05-professores.png` | Professors list |
| 6 | `06-registrar-pagamento.png` | Register payment |
| 7 | `07-pagamentos-mes.png` | Monthly payments |
| 8 | `08-visualizacao.png` | Revenue chart |
| 9 | `09-pessoas.png` | People hub |
| 10 | `10-planos.png` | Plans |

Upload all 10 to App Store Connect → **iPhone 6.7" Display** → Screenshots.

## App Previews (3) — `.mov` videos at **886 × 1920 px**

| File | Content (auto-cycles every 4s) |
|------|--------------------------------|
| `previews/preview-01-gestao.mov` | Login → Dashboard → Students → Professors |
| `previews/preview-02-pagamentos.mov` | Register payment → Monthly → Chart → Schedule |
| `previews/preview-03-agenda-pessoas.mov` | People hub → Plans → Schedule → Dashboard |

Recorded from simulator, then encoded to **886×1920**, **H.264**, **30 fps**, **no audio** (simulator audio is invalid for App Store).

If Apple rejects previews, run: `./scripts/fix-app-store-previews.sh`

Upload to App Store Connect → **iPhone 6.7" Display** → App Previews (drag `.mov` files).

## Regenerate

```bash
cd ios
./scripts/capture-app-store-screenshots.sh   # 10 PNGs
./scripts/capture-app-store-previews.sh      # 3 MOVs (run after screenshots)
./scripts/fix-app-store-previews.sh          # re-encode if Apple rejects audio/fps
open AppStoreScreenshots
```

Uses DEBUG-only mock UI; Release/TestFlight builds are unchanged.
