# Run the team's bundled catalog dumps, independently of the fixture-only embedded profile.
param(
    [Parameter(Mandatory)][ValidateSet('postgres','cinestar','cgv','lotte')][string]$Brand,
    [int]$PgPort = 54342
)
$cinemaRoot = (Resolve-Path "$PSScriptRoot/../..").Path
if ($Brand -eq 'postgres') {
    Push-Location "$cinemaRoot/CINESTAR/backend"
    try {
        & mvn -q dependency:build-classpath '-Dmdep.outputFile=target/local-postgres-classpath.txt'
        if ($LASTEXITCODE -ne 0) { throw 'Could not build PostgreSQL classpath' }
        $cinemaClasspath = (Get-Content -LiteralPath 'target/local-postgres-classpath.txt' -Raw).Trim()
        & java --class-path $cinemaClasspath "$PSScriptRoot/LocalPostgres.java" "$cinemaRoot/.public-pgdata-local" $PgPort
    } finally { Pop-Location }
} else {
    $cinemaDb = @{ cinestar = 'cinema'; cgv = 'lumio'; lotte = 'lotte' }[$Brand]
    $cinemaPort = @{ cinestar = 8088; cgv = 8089; lotte = 8091 }[$Brand]
    Push-Location "$cinemaRoot/$($Brand.ToUpper())/backend"
    try {
        & mvn -q spring-boot:run "-Dspring-boot.run.arguments=--server.port=$cinemaPort --spring.datasource.url=jdbc:postgresql://127.0.0.1:$PgPort/$cinemaDb --app.seed-demo=false"
    } finally { Pop-Location }
}
