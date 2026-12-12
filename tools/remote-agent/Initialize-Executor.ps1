[CmdletBinding(SupportsShouldProcess=$true)]
param()
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$name='YFL-Astra-Executor';$root='C:\YFL-Astra-Executor'
$principal=New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if(!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Windows UAC elevation required; no mutations performed.'}
if(Get-LocalUser -Name $name -ErrorAction SilentlyContinue){throw 'Existing account preserved.'}
if(Test-Path -LiteralPath $root){throw 'Existing root preserved.'}
if(!$PSCmdlet.ShouldProcess("$name; $root",'Create disabled executor and dedicated ACLs')){return}
$account=$null
try {
 $bytes=New-Object byte[] 48;$rng=[Security.Cryptography.RandomNumberGenerator]::Create()
 try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
 $password=ConvertTo-SecureString ([Convert]::ToBase64String($bytes)+'aA1!') -AsPlainText -Force
 [Array]::Clear($bytes,0,$bytes.Length)
 $account=New-LocalUser -Name $name -Password $password -Disabled -Description 'YFL executor staging; security review pending' -AccountNeverExpires
 $password.Dispose();$password=$null
 $executor=$account.SID
 $system=New-Object Security.Principal.SecurityIdentifier('S-1-5-18')
 $admins=New-Object Security.Principal.SecurityIdentifier('S-1-5-32-544')
 function New-PrivateDirectory([string]$Path,[string]$Rights){
  $acl=New-Object Security.AccessControl.DirectorySecurity
  $acl.SetAccessRuleProtection($true,$false);$acl.SetOwner($admins)
  foreach($sid in @($system,$admins)){$acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow')))}
  if($Rights){$inheritance=if($Path -eq $root){'None'}else{'ContainerInherit,ObjectInherit'};$acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($executor,$Rights,$inheritance,'None','Allow')))}
  [IO.Directory]::CreateDirectory($Path,$acl)|Out-Null
 }
 New-PrivateDirectory $root 'ReadAndExecute'
 New-PrivateDirectory (Join-Path $root 'workspace') 'Modify'
 New-PrivateDirectory (Join-Path $root 'runtime') 'Modify'
 New-PrivateDirectory (Join-Path $root 'tools') 'ReadAndExecute'
 New-PrivateDirectory (Join-Path $root 'controller') ''
 foreach($group in Get-LocalGroup){if(@(Get-LocalGroupMember -Group $group.Name -ErrorAction Stop | Where-Object {$_.SID -eq $executor}).Count){throw 'Unexpected group membership.'}}
 if((Get-LocalUser -Name $name).Enabled){throw 'Account unexpectedly enabled.'}
 $record=@{Account=$name;Sid=$executor.Value;Root=$root;Enabled=$false;CredentialsProvisioned=$false;Security='NOT_RUN';CreatedUtc=[DateTime]::UtcNow.ToString('o')}
 [IO.File]::WriteAllText((Join-Path $root 'controller/provisioning.json'),($record|ConvertTo-Json),(New-Object Text.UTF8Encoding($false)))
 Write-Output 'STAGING_CREATED_DISABLED'
}catch{if($account){Disable-LocalUser -SID $account.SID -ErrorAction SilentlyContinue};throw 'Provisioning incomplete; created account remains disabled. Inspect dedicated root; no automatic deletion.'}
