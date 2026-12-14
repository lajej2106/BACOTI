# Lance une session Claude Code dans un profil BACOTI, depuis la racine du projet.
# Usage : .\.claude\profils\lancer.ps1 <po|dev|lead-tech|maquettiste> [arguments claude...]
# Equivaut a : claude --agent <profil>   (+ --settings .claude/profils/settings/<profil>.json s'il existe)
# Le profil fixe le modele, les outils et les sous-agents permis (.claude/agents/<profil>.md).
# Le mode de permission reste celui de l'utilisateur : ce script n'ajoute pas --dangerously-skip-permissions.
# Pas de bloc param() : PowerShell capterait les options de claude (-p, -c...) comme les siennes.
$profil = if ($args.Count -gt 0) { [string]$args[0] } else { '' }
$reste = if ($args.Count -gt 1) { $args[1..($args.Count - 1)] } else { @() }
$racine = Resolve-Path "$PSScriptRoot\..\.."
$connus = 'po', 'dev', 'lead-tech', 'maquettiste'

if ($connus -notcontains $profil) {
    Write-Host "Profil inconnu : '$profil'. Choix : $($connus -join ', ')"
    exit 1
}

Set-Location $racine
$argsClaude = @('--agent', $profil)
$reglages = ".claude/profils/settings/$profil.json"
if (Test-Path $reglages) { $argsClaude += @('--settings', $reglages) }
claude @argsClaude @reste
