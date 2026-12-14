# Hook PreToolUse (Bash et PowerShell) : garde-fou git de Claude sur BACOTI.
# Interdit technique unique : git push (Jeremy pousse lui-meme).
# Les autres commandes git qui ecrivent (add, commit, checkout, stash, reset...) sont possibles,
# mais uniquement quand Jeremy les demande : jamais a l'initiative de Claude (regle de CLAUDE.md).
# Sortie 2 = commande bloquee, le message d'erreur est rendu a Claude. Messages en ASCII (console OEM).
# Ce hook ne concerne que les appels d'outils de Claude : le terminal et l'IDE de Jeremy ne sont pas touches.
try { $evenement = [Console]::In.ReadToEnd() | ConvertFrom-Json } catch { exit 0 }
$commande = [string]$evenement.tool_input.command
if (-not $commande) { exit 0 }

# git push (avec options globales eventuelles : -C chemin, -c cle=valeur, --no-pager, --git-dir=...)
$valeur = '(?:"[^"]*"|''[^'']*''|\S+)'
$motifPush = "(?<![\w.-])git(?:\.exe)?[`"']?\s+(?:(?:-[cC]\s+$valeur|--?[\w-]+(?:=$valeur)?)\s+)*(push)(?![\w-])"
if ($commande -match $motifPush) {
    [Console]::Error.WriteLine("Bloque : 'git push' est interdit a Claude sur BACOTI ; Jeremy pousse lui-meme. Laisse les fichiers (ou les commits demandes) en local et indique ce qui est a pousser.")
    exit 2
}
exit 0
