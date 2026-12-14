# Hook PreToolUse (Edit et Write), charge seulement par le profil lead-tech (.claude/profils/settings/lead-tech.json).
# Le lead-tech organise et ne code pas : ses Edit/Write sont bloques partout dans le projet, sauf sous docs/
# (plan, analyse, ADR, passation). Les sous-agents qu'il lance (dev, dev-senior, testeur) ne sont pas
# concernes : leurs appels portent un agent_id. Sortie 2 = bloque, message rendu a Claude. Messages en ASCII.
try { $evenement = [Console]::In.ReadToEnd() | ConvertFrom-Json } catch { exit 0 }
if ($evenement.agent_id) { exit 0 }
$chemin = [string]$evenement.tool_input.file_path
if (-not $chemin) { exit 0 }
$projet = [string]$env:CLAUDE_PROJECT_DIR
if (-not $projet) { $projet = [string]$evenement.cwd }
try {
    $complet = [System.IO.Path]::GetFullPath($(if ([System.IO.Path]::IsPathRooted($chemin)) { $chemin } else { Join-Path $evenement.cwd $chemin }))
    $racine = [System.IO.Path]::GetFullPath($projet).TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
} catch { exit 0 }
$docs = $racine + 'docs' + [System.IO.Path]::DirectorySeparatorChar
if ($complet.StartsWith($racine, [System.StringComparison]::OrdinalIgnoreCase) -and
    -not $complet.StartsWith($docs, [System.StringComparison]::OrdinalIgnoreCase)) {
    [Console]::Error.WriteLine("Bloque : le lead-tech n'ecrit que dans docs/ ($complet). Confie la modification a dev, dev-senior (code) ou testeur (tests).")
    exit 2
}
exit 0
