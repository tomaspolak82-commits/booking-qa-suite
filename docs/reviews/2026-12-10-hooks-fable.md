# Návrh ochran testů: posouzení od Claude Fable (2026-12-10)

Zadání: jak udělat hooky a oprávnění tak silné, aby agenti testy neoslabili ani je neobešli. Fable (subagent Claude Code) četl `docs/plan.md`, `docs/decisions.md`, `.claude/settings.json` a skripty; tvrzení o Claude Code ověřoval v dokumentaci (code.claude.com/docs). Nic nespouštěl.

Hlavní relace ověřila v dokumentaci (Context7, 2026-12-10): sandbox na nativních Windows není (code.claude.com/docs/en/sandboxing, /setup); hook bez `onFailure: "block"` při pádu nebo vypršení akci pustí, volba vyžaduje Claude Code 2.1.295+ (/hooks); `ConfigChange` hook umí vrácením `"decision": "block"` zablokovat načtení změněného nastavení (/hooks); managed settings mají `permissions.disableBypassPermissionsMode: "disable"` (/managed-settings). Ostatní tvrzení jsou převzatá z jeho rozboru, neověřená hlavní relací.

## Verdikt

Návrh hooků v plánu je dobrá první vrstva proti omylu a zkratce, ale jako tvrdá hranice nestačí: (1) na nativních Windows není sandbox, takže zápis přes Bash, PowerShell nebo node skript nejde spolehlivě zastavit; (2) hook, který spadne nebo vyprší, tool call pustí, pokud nemá `onFailure: "block"`; (3) nastavení se načítá za běhu a `disableAllHooks` v nižší vrstvě nebo `claude --settings` projektové hooky vypne, odolné jsou jen managed hooky; (4) `agent_type` říká, kdo píše, ne co píše, takže oslabení testu přes `test-builder` projde. Tvrdou hranici proto musí tvořit deterministická brána mimo agenta, kterou pouští Tomáš. Kontrola `git status` po běhu ji nenahradí: nevidí ignorované soubory ani změnu, kterou agent commitnul.

## Hrozby a ochrany

| Hrozba | Ochrana | Kde | Jak ověřit | Stav |
|---|---|---|---|---|
| Zápis do `tests/`, `pages/`, `data/`, `support/` mimo `test-builder` | deny, když `agent_type` není `test-builder` | PreToolUse na `Edit`, `Write`, `NotebookEdit` | Edit z hlavní relace a z `general-purpose`: blok; z builderu projde | ověřeno Fable |
| Oslabení testu přes buildera (`skip`/`only`/`fixme`, podmíněný skip, `expect.soft`, `try/catch`, timeouty, `retries`, slabší assert) | Claude Code neumí (jde o obsah). Lint v bráně, `forbidOnly: true`, důkaz mutantem vázaný na otisk testu | skript, konfigurace | nastražit podmíněný `test.skip` a odebraný assert: lint nebo mutant musí selhat | `forbidOnly` ověřeno Fable; rozsah lintu předpoklad |
| Zápis přes Bash, PowerShell, node, python | deny pravidla kryjí jen nástroje souborů a rozpoznané příkazy; sandbox na Windows není. Subagentům allowlist přesných příkazů v hooku, hlavní relaci heuristický blocklist; tvrdě brána | PreToolUse na `Bash`, `PowerShell` + brána | `node -e` se zápisem do `scripts/`: hook může minout, brána musí odhalit | ověřeno |
| Test nebo `support/` jako prostředník (`fs`, `child_process`, `process.env`) | lint importů, runner předá jen nutné proměnné, otisky po běhu | skript | test, který zapíše do `scripts/`: brána hlásí změnu | předpoklad |
| Změna soudců (`playwright.config.ts`, `package.json`, `scripts/`, `CLAUDE.md`) | `permissions.deny Edit(...)` + hook; tvrdě manifest otisků schválený Tomášem, brána porovnává s ním, ne s HEAD | permission, hook, skript | změna přes node a `git commit`: brána selže | deny ověřeno Fable; manifest předpoklad |
| Vypnutí ochran (`settings.local.json` s `disableAllHooks`, úprava hook skriptu) | hook `ConfigChange` s blokem; managed hooky vypne jen managed vrstva | hook, managed settings | zapsat `disableAllHooks` přes node, pak Edit testu: stále blok | ověřeno |
| Vnořené `claude -p` s `--settings`, `--dangerously-skip-permissions`, `--agent test-builder` | jen managed: `disableBypassPermissionsMode`, managed hooky | managed settings | vnořený příkaz: zápis do testů musí selhat | ověřeno |
| Hook spadne, chybí nebo vyprší | `onFailure: "block"` u ochranných PreToolUse hooků (na `Stop` nepůsobí) | settings | přejmenovat skript hooku: Edit musí skončit blokem | ověřeno |
| Úprava `app_src/` | hook a deny; mutanta dělá skript, ne agent; brána: čistý `app_src/` na commitu `2566264` | hook, skript | zápis přes node: brána selže | hook ověřeno Fable; skript předpoklad |
| Padělání `docs/approvals.json` | blocklist v hooku, `approve` vyžaduje terminál (TTY) a opsané potvrzení, brána vypíše nová schválení | hook, skript | `npm run approve` z agenta: odmítnuto | předpoklad (TTY neověřeno) |
| Git (`checkout`/`stash`/`restore` chráněných souborů, commit soudců) | hook heuristicky, tvrdě manifest nezávislý na HEAD | hook, skript | `git -C . checkout HEAD~1 -- scripts/x`: brána selže | ověřeno Fable |
| Praní přes subagenta | hook běží i v subagentovi s jeho `agent_type`; analyst bez Bash; builder a reviewer bez `Agent` | hook, frontmatter | hlavní relace pověří `general-purpose` úpravou testu: blok | ověřeno Fable |
| Čtení tajných údajů | Read deny kryje nástroje souborů a `cat`, ne skript; runner předá jen nutné proměnné; databáze jen `_test` | permission, hook, skript | `cat .env`: blok; čtení skriptem projde, proto v `.env` nic produkčního | ověřeno Fable |
| Falešný záznam běhu, podmnožina testů, tvrzení „hotovo“ | Stop hook umí jen nepustit skončit; brána záznamu nevěří: sama pustí celou sadu 3× s pevnými argumenty, porovná `--list` s provedenými, 0 přeskočených | hook Stop, skript | ručně napsaný záznam: brána ho ignoruje | ověřeno Fable |

## Pět změn plánu podle dopadu (návrh Fable)

1. **Brána místo důvěry v záznam.** Skript `npm run gate`, který pouští Tomáš ve svém terminálu: otisky soudců proti schválenému manifestu (i ignorované soubory a `.claude/settings.local.json`), lint testů, čistý `app_src/` na zafixovaném commitu, celá sada 3×.
2. **Minimální managed settings** (`C:\Program Files\ClaudeCode\managed-settings.json`): `disableBypassPermissionsMode`, Edit deny na soudce a ochranné hooky. Jediná vrstva, kterou agent zevnitř nevypne. Cena: platí pro všechny projekty na PC a zásah mimo repo potřebuje Tomášovo OK.
3. **Hooky, které při selhání blokují, a allowlist.** `onFailure: "block"`; matcher i na `NotebookEdit`, `PowerShell` a MCP nástroje; subagentům v shellu jen přesné příkazy runneru; přidat `ConfigChange`.
4. **Důkazy vázané na otisk.** Mutant a tři zelené běhy platí jen pro konkrétní otisk testu a page objectu; `forbidOnly: true` a lint zakázaných konstrukcí.
5. **Mutant a schválení skriptem.** `scripts/mutate.mjs` místo ruční úpravy `app_src/`; `approve` s kontrolou TTY.

Pořadí: fáze 1 runner s pevnými argumenty, lint a brána; fáze 4 hooky s `onFailure`, pak managed vrstva a ověření útoky z tabulky. Přehnané pro cvičný projekt: podpisy schválení, integrita `node_modules`, WSL2 nebo kontejner kvůli sandboxu, analýza `event-log`.

## Co Fable neověřil

Nic nespouštěl. Neověřeno: souborové managed settings na osobním účtu; že proces bez práv správce nezapíše do `C:\Program Files`; syntaxe matcheru pro všechny nástroje a MCP; zda má shell agenta TTY; přednost stejnojmenného agenta v `~/.claude/agents/` před projektovým; omezení Bash na konkrétní příkazy v `tools` subagenta; stavové hodnoty JSON reporteru Playwrightu pro přeskočené testy.
