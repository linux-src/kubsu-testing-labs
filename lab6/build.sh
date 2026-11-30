#!/usr/bin/env bash
# Сборка обоих WinForms-приложений компилятором Mono (аналог .NET Framework 4.8 для Linux) в контейнере.
set -e
cd "$(dirname "$0")"
docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD":/w -w /w mono:6.12 bash -c '
set -e
# Npgsql — драйвер PostgreSQL для .NET (тот же, что в исходном проекте Visual Studio)
[ -d build/packages/Npgsql.4.1.13 ] || nuget install Npgsql -Version 4.1.13 -OutputDirectory build/packages -Framework net48 >/dev/null
for d in build/packages/*/lib; do
  f=$(ls -d $d/net461 $d/net46 $d/net45 $d/netstandard2.0 2>/dev/null | head -1)
  [ -n "$f" ] && cp $f/*.dll build/
done
REFS=$(for f in build/*.dll; do printf -- "-r:%s " "$f"; done)
csc -nologo -target:winexe -out:build/PGConnect.exe -r:System.Windows.Forms.dll -r:System.Drawing.dll -r:System.Data.dll \
    -r:Facades/netstandard.dll -r:System.Transactions.dll $REFS src/PG-connect/lab9/*.cs
csc -nologo -target:winexe -out:build/Graph.exe -r:System.Windows.Forms.dll -r:System.Drawing.dll src/Graph/*.cs
'
ls -la build/*.exe
