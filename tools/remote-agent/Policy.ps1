# Pure queue policy. No network, credentials or inference.
Set-StrictMode -Version Latest
function Get-TaskDigest([string]$Text) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($Text)))).Replace('-', '').ToLowerInvariant() }
    finally { $sha.Dispose() }
}
function Get-AuthorizedCommand($Event, [long]$OwnerId, $Integrations = @(), [bool]$IntegrationsEnabled = $false) {
    if ($Event.user.type -notin @('User','Bot')) { return $null }
    if ([string]$Event.id -eq '7433264301') { return $null }
    $app = $Event.PSObject.Properties['performed_via_github_app']
    if ($app -and $null -ne $app.Value) {
        if (!$IntegrationsEnabled) { return $null }
        $allowed = @($Integrations | Where-Object { $_.UserId -eq [long]$Event.user.id -and $_.AppId -eq [long]$app.Value.id -and $_.AppSlug -ceq [string]$app.Value.slug })
        if ($allowed.Count -ne 1) { return $null }
    } elseif ([long]$Event.user.id -ne $OwnerId) { return $null }
    # Edited commands require a new comment; never reinterpret a queued payload.
    if ($Event.created_at -ne $Event.updated_at) { return $null }
    $body = [string]$Event.body
    if ($body.Length -gt 16000) { return $null }
    if ($body -notmatch '\A/astra (run|pause|cancel|resume|done)\r?\n([\s\S]+)\z') { return $null }
    $verb = $Matches[1]; $text = $Matches[2].Trim()
    if ($verb -ne 'run' -and $text -notmatch '^\d+$') { return $null }
    return [pscustomobject]@{ Id = [string]$Event.id; ActorId = [long]$Event.user.id; Verb = $verb; Text = $text; Digest = Get-TaskDigest $body }
}
function Save-WorkerJson([string]$Path, $Value) {
    $temporary = "$Path.new"
    [IO.File]::WriteAllText($temporary, ($Value | ConvertTo-Json -Depth 20), (New-Object Text.UTF8Encoding($false)))
    Move-Item -LiteralPath $temporary -Destination $Path -Force
}
function Read-WorkerJson([string]$Path) { return Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json }
function Assert-ExternalPath([string]$Path, [string]$Workspace) {
    $full = [IO.Path]::GetFullPath($Path).TrimEnd('\','/')
    $root = [IO.Path]::GetFullPath($Workspace).TrimEnd('\','/')
    if ($full -eq $root -or $full.StartsWith($root + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Worker private files must be outside the workspace.' }
}
function Assert-Runtime($Config) {
    $runtime = [IO.Path]::GetFullPath($Config.Runtime)
    $toml = Get-Content -LiteralPath (Join-Path $runtime 'config.toml') -Raw
    foreach ($pattern in @('(?m)^model\s*=\s*"gpt-6-astra"\s*$', '(?m)^model_provider\s*=\s*"classai"\s*$', '(?m)^wire_api\s*=\s*"responses"\s*$', '(?m)^requires_openai_auth\s*=\s*false\s*$', '(?m)^base_url\s*=\s*"https://router\.classai\.id/v1"\s*$')) {
        if ($toml -notmatch $pattern) { throw 'ClassAI runtime mismatch; execution denied.' }
    }
    $models = @((Read-WorkerJson (Join-Path $runtime 'catalog.json')).models)
    if ($models.Count -ne 1 -or $models[0].slug -cne 'gpt-6-astra' -or $models[0].tool_mode -cne 'direct' -or $models[0].use_responses_lite -ne $false) { throw 'Standard Responses catalog mismatch.' }
    return Get-TaskDigest ($toml + (Get-Content -LiteralPath (Join-Path $runtime 'catalog.json') -Raw))
}

function Assert-ExecutionIsolation {
    # This prototype inherits the owner's Windows identity. Environment exclusions
    # cannot establish credential isolation. No configuration flag may waive this.
    throw 'Execution blocked: isolated executor and credential boundary are not implemented.'
}
function Get-ExecutionBudgetState([double]$ElapsedSeconds, [double]$TimeoutSeconds, [long]$Attempts, [long]$MaxAttempts, [long]$Tokens, [long]$TokenBudget) {
    if ($ElapsedSeconds -ge $TimeoutSeconds) { return 'TIMEOUT' }
    if ($Attempts -gt $MaxAttempts) { return 'ATTEMPTS_EXCEEDED' }
    if ($Tokens -ge $TokenBudget) { return 'TOKEN_BUDGET_REACHED' }
    return 'WITHIN_OBSERVED_LIMITS'
}
