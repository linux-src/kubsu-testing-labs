#!/usr/bin/env bash
# ЛР 7, задания 2–3: тот же план (100 потоков × 10 итераций) на внешних сайтах, главная страница по HTTPS.
# Ramp-Up 100 с — пользователи стартуют по одному в секунду, как в примере из задания.
cd "$(dirname "$0")"
J=~/Applications/apache-jmeter-5.6.3/bin/jmeter
for site in google.com ya.ru github.com about.gitlab.com habr.com kubsu.ru student-performance.k-lab.su zhuk.k-lab.su; do
  echo "=== $site"
  rm -f "results/$site.jtl"
  $J -n -t load_test.jmx -l "results/$site.jtl" -j "results/$site.log" \
     -Jprotocol=https -Jhost="$site" -Jport=443 -Jusers_api=0 -Jrampup=100 | grep 'summary ='
done
