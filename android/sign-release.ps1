param(
    [Parameter(Mandatory)]
    [string] $Sdk,
    [Parameter(Mandatory)]
    [string] $SigningDirectory,
    [Parameter(Mandatory)]
    [string] $OutputDirectory
)

$ErrorActionPreference = 'Stop'
$tools = Join-Path $Sdk 'build-tools/36.0.0'
$unsigned = Join-Path $PSScriptRoot 'app/build/outputs/apk/release/app-release-unsigned.apk'
if (!(Test-Path -LiteralPath $unsigned -PathType Leaf)) { throw 'Build :app:assembleRelease before signing.' }

$signingPath = (New-Item -Path $SigningDirectory -ItemType Directory -Force).FullName
$outputPath = (New-Item -Path $OutputDirectory -ItemType Directory -Force).FullName
$keystore = Join-Path $signingPath 'ascreports-release.p12'
$passwordFile = Join-Path $signingPath 'release-password.dpapi'
$alias = 'ascreports-release'
$metadata = Get-Content -Raw -LiteralPath (Join-Path (Split-Path $unsigned) 'output-metadata.json') | ConvertFrom-Json
$apk = Join-Path $outputPath ('Ascreports-' + $metadata.elements[0].versionName + '.apk')
if (Test-Path -LiteralPath $apk) { throw "Output already exists: $apk" }

function Assert-NativeSuccess([string] $Operation) {
    if ($LASTEXITCODE -ne 0) { throw "$Operation failed with exit code $LASTEXITCODE." }
}

$id = [Guid]::NewGuid().ToString('N')
$aligned = Join-Path $outputPath "$id-aligned.apk"
$signed = Join-Path $outputPath "$id-signed.apk"
$hasKeystore = Test-Path -LiteralPath $keystore -PathType Leaf
$hasPassword = Test-Path -LiteralPath $passwordFile -PathType Leaf
if ($hasKeystore -ne $hasPassword) { throw 'Signing files are incomplete. Restore the existing release key before continuing.' }

try {
    if (!$hasKeystore) {
        $password = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        $env:ASCREPORTS_RELEASE_SIGNING_PASSWORD = $password
        & keytool.exe -genkeypair -keystore $keystore -storetype PKCS12 -alias $alias -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Ascreports Android Release' -storepass:env ASCREPORTS_RELEASE_SIGNING_PASSWORD
        Assert-NativeSuccess 'Release key generation'
        ConvertTo-SecureString $password -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $passwordFile
    } else {
        $securePassword = (Get-Content -Raw -LiteralPath $passwordFile).Trim() | ConvertTo-SecureString
        $env:ASCREPORTS_RELEASE_SIGNING_PASSWORD = [Net.NetworkCredential]::new('', $securePassword).Password
    }

    & (Join-Path $tools 'zipalign.exe') -P 16 -f 4 $unsigned $aligned
    Assert-NativeSuccess 'APK alignment'
    & (Join-Path $tools 'apksigner.bat') sign --ks $keystore --ks-key-alias $alias --ks-pass env:ASCREPORTS_RELEASE_SIGNING_PASSWORD --out $signed $aligned
    Assert-NativeSuccess 'APK signing'
    $certificate = & (Join-Path $tools 'apksigner.bat') verify --print-certs $signed
    Assert-NativeSuccess 'APK signature verification'
    $digest = [regex]::Match(($certificate -join "`n"), '(?im)^Signer #1 certificate SHA-256 digest:\s*([0-9a-f]{64})\s*$')
    if (!$digest.Success) { throw 'The signed APK did not report a SHA-256 certificate digest.' }
    $fingerprint = ([regex]::Matches($digest.Groups[1].Value.ToUpperInvariant(), '..').Value -join ':')

    Move-Item -LiteralPath $signed -Destination $apk
    $hash = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToLowerInvariant()
    Set-Content -LiteralPath "$apk.sha256" -Value "$hash  $([IO.Path]::GetFileName($apk))" -Encoding ascii
    [PSCustomObject]@{ Apk = $apk; SHA256 = $hash; SigningCertificate = $fingerprint }
} finally {
    Remove-Item Env:ASCREPORTS_RELEASE_SIGNING_PASSWORD -ErrorAction SilentlyContinue
    Remove-Variable password,securePassword -ErrorAction SilentlyContinue
    foreach ($temporary in @($aligned,$signed,"$signed.idsig")) {
        if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary }
    }
}
