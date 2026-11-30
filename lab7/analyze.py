import csv
import statistics
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

RES = Path("results")
SITES = [
    "local",
    "google.com",
    "ya.ru",
    "github.com",
    "about.gitlab.com",
    "habr.com",
    "kubsu.ru",
    "student-performance.k-lab.su",
    "zhuk.k-lab.su",
]


def load(site):
    # только основные запросы: подзапросы редиректов JMeter пишет с суффиксом -0, -1
    rows = [
        r
        for r in csv.DictReader(open(RES / f"{site}.jtl", encoding="utf-8"))
        if r["label"] in ("GET /", "GET /users")
    ]
    rows.sort(key=lambda r: int(r["timeStamp"]) + int(r["elapsed"]))
    return rows


def graph_results(site, rows):
    t0 = int(rows[0]["timeStamp"])
    data, avg, med, dev, thr = [], [], [], [], []
    for i, r in enumerate(rows, 1):
        data.append(int(r["elapsed"]))
        avg.append(statistics.fmean(data))
        med.append(statistics.median(data))
        dev.append(statistics.pstdev(data))
        end = int(r["timeStamp"]) + int(r["elapsed"])
        thr.append(
            i / max(end - t0, 1) * 60000
        )  # запросов в минуту, как в Graph Results
    fig, ax = plt.subplots(figsize=(9, 4.2))
    ax.plot(
        range(1, len(data) + 1),
        data,
        ".",
        ms=2,
        color="black",
        label="Data (время ответа, мс)",
    )
    ax.plot(avg, color="tab:blue", label="Average")
    ax.plot(med, color="purple", label="Median")
    ax.plot(dev, color="red", lw=2, label="Deviation")
    ax.set_xlabel("номер запроса")
    ax.set_ylabel("мс")
    ax2 = ax.twinx()
    ax2.plot(thr, color="green", lw=2, label="Throughput")
    ax2.set_ylabel("запросов в минуту", color="green")
    lines = ax.get_legend_handles_labels()
    lines2 = ax2.get_legend_handles_labels()
    ax.legend(lines[0] + lines2[0], lines[1] + lines2[1], loc="upper right", fontsize=8)
    ax.set_title(f"{site}: Graph Results (100 потоков × 10 итераций)")
    ax.set_ylim(0, max(max(dev), statistics.quantiles(data, n=100)[98]) * 1.15 + 1)
    fig.tight_layout()
    fig.savefig(f"screens/graph_{site}.png", dpi=130)
    plt.close(fig)
    return thr[-1], dev[-1]


summary = []
for site in SITES:
    rows = load(site)
    el = [int(r["elapsed"]) for r in rows]
    err = sum(r["success"] != "true" for r in rows)
    thr_min, dev = graph_results(site, rows)
    summary.append(
        (
            site,
            len(rows),
            round(statistics.fmean(el)),
            round(statistics.median(el)),
            round(dev),
            min(el),
            max(el),
            round(thr_min),
            round(thr_min / 60, 1),
            round(err / len(rows) * 100, 1),
        )
    )

with open(RES / "summary.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(
        [
            "site",
            "samples",
            "avg_ms",
            "median_ms",
            "deviation_ms",
            "min_ms",
            "max_ms",
            "throughput_per_min",
            "throughput_per_s",
            "errors_pct",
        ]
    )
    w.writerows(summary)
for s in summary:
    print(s)

# сравнение сайтов (без недоступных k-lab — у них 100 % ошибок)
ok = [s for s in summary if s[0] != "local" and s[9] < 100]
fig, axes = plt.subplots(1, 2, figsize=(11, 4))
names = [s[0] for s in ok]
axes[0].barh(names, [s[8] for s in ok], color="green")
axes[0].set_title("Пропускная способность, запросов/с")
axes[1].barh(names, [s[2] for s in ok], color="tab:blue", label="среднее")
axes[1].barh(names, [s[4] for s in ok], color="red", alpha=0.6, label="отклонение")
axes[1].set_title("Время ответа, мс")
axes[1].legend()
for ax in axes:
    ax.invert_yaxis()
fig.tight_layout()
fig.savefig("screens/compare_sites.png", dpi=130)
