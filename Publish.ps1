# Run from an extracted, reviewed project. This publishes publicly on GitHub Pages.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$repo = 'mehrabaly/VehicleRent-Prototype'
$url = "https://github.com/$repo.git"
function Invoke-CheckedCommand([string] $exe, [string[]] $parameters) {
  & $exe @parameters
  if ($LASTEXITCODE -ne 0) { throw "$exe failed. See the output above." }
}
if ($env:GH_TOKEN -or $env:GITHUB_TOKEN -or $env:GH_HOST) { throw 'Use a clean terminal without GitHub environment overrides.' }
$env:GH_CONFIG_DIR = Join-Path $env:LOCALAPPDATA 'VehicleRent-mehrabaly'
gh auth status --hostname github.com
if ($LASTEXITCODE -ne 0) {
  Invoke-CheckedCommand gh @('auth','login','--hostname','github.com','--git-protocol','https','--web','--scopes','workflow')
}
$login = Invoke-CheckedCommand gh @('api','user','--jq','.login')
if ($login -ne 'mehrabaly') { throw 'Wrong account. Please sign in as mehrabaly in the VehicleRent CLI profile.' }
if (!(Test-Path .git)) { Invoke-CheckedCommand git @('init','-b','main') }
$branch = Invoke-CheckedCommand git @('branch','--show-current')
if ($branch -ne 'main') { throw 'Expected the main branch.' }
$remotes = Invoke-CheckedCommand git @('remote')
if ($remotes -contains 'origin') {
  if ((git remote get-url origin) -ne $url -or (git remote get-url --push origin) -ne $url) { throw 'Unexpected remote. Stopping.' }
} else { Invoke-CheckedCommand git @('remote','add','origin',$url) }
Invoke-CheckedCommand git @('add','--all')
git diff --cached --quiet
if ($LASTEXITCODE -eq 1) {
  $uid = Invoke-CheckedCommand gh @('api','user','--jq','.id')
  Invoke-CheckedCommand git @('-c',"user.name=$login",'-c',"user.email=$uid+$login@users.noreply.github.com",'commit','-m','Publish VehicleRent-Prototype')
}
gh repo view $repo --json visibility
if ($LASTEXITCODE -ne 0) { Invoke-CheckedCommand gh @('repo','create',$repo,'--public') }
Invoke-CheckedCommand git @('-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push','-u','origin','main')
$pages = "repos/$repo/pages"
gh api $pages --silent
if ($LASTEXITCODE -ne 0) { Invoke-CheckedCommand gh @('api','--method','POST',$pages,'-f','build_type=workflow') }
Invoke-CheckedCommand gh @('workflow','run','deploy.yml','--repo',$repo,'--ref','main')
Write-Host "Check deployment at https://github.com/$repo/actions"
