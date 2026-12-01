# Starts one backend on its demo database: .\seed-data\scripts\run-demo.ps1 cgv | cinestar | lotte
param([Parameter(Mandatory)][ValidateSet('cgv','cinestar','lotte')][string]$Brand)
$root = Resolve-Path "$PSScriptRoot\..\.."
$P = $Brand.ToUpper(); $port = @{ cgv = 8089; cinestar = 8088; lotte = 8091 }[$Brand]; $fe = @{ cgv = 5181; cinestar = 5180; lotte = 5183 }[$Brand]
$cfg = @{ SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:5432/${Brand}_demo"; 
          BACKEND_PORT = "$port"; CORS_ORIGINS = "http://localhost:$fe"; SEED_DEMO = 'false'; DEMO_PAYMENTS = 'true' }
foreach ($k in $cfg.Keys) { Set-Item "env:${P}_$k" $cfg[$k] }
Push-Location "$root\$P\backend"; try { mvn spring-boot:run } finally { Pop-Location }
