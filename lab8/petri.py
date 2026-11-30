"""ЛР 8. Сети Петри: матричное представление, дерево достижимости, живость и безопасность.

Сеть задаём списком позиций, начальной разметкой и переходами (откуда берём фишки -> куда кладём).
Дерево достижимости строим алгоритмом Карпа — Миллера: если новая разметка покрывает разметку
одного из предков и где-то строго больше, в этих позициях ставим ω (фишек может стать сколько угодно).
"""
import json
import math
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyArrowPatch, Rectangle

OMEGA = math.inf          # ω — неограниченное число фишек
OUT = Path(__file__).parent / "out"
OUT.mkdir(exist_ok=True)


def fmt(m):
    """Разметка в виде (1, 0, ω)."""
    return "(" + ", ".join("ω" if x == OMEGA else str(x) for x in m) + ")"


class PetriNet:
    def __init__(self, name, places, m0, transitions):
        self.name = name
        self.places = places                      # ["P1", "P2", ...]
        self.m0 = tuple(m0)                       # начальная разметка
        self.trans = transitions                  # {"t1": ({"P1": 1}, {"P2": 1}), ...}
        self.tnames = list(transitions)

    # --- матричное представление ---
    def matrices(self):
        """D⁻ (входы: сколько фишек переход забирает), D⁺ (выходы), D = D⁺ − D⁻.
        Строки — переходы, столбцы — позиции."""
        dm = [[self.trans[t][0].get(p, 0) for p in self.places] for t in self.tnames]
        dp = [[self.trans[t][1].get(p, 0) for p in self.places] for t in self.tnames]
        d = [[b - a for a, b in zip(r1, r2)] for r1, r2 in zip(dm, dp)]
        return dm, dp, d

    # --- срабатывание переходов ---
    def enabled(self, m, t):
        pre = self.trans[t][0]
        return all(m[self.places.index(p)] >= k for p, k in pre.items())

    def fire(self, m, t):
        pre, post = self.trans[t]
        m = list(m)
        for p, k in pre.items():
            i = self.places.index(p)
            if m[i] != OMEGA:
                m[i] -= k
        for p, k in post.items():
            i = self.places.index(p)
            if m[i] != OMEGA:
                m[i] += k
        return tuple(m)

    # --- дерево достижимости (Карп — Миллер) ---
    def reachability_tree(self, max_depth=None):
        """Узел: {id, m, parent, t (по какому переходу пришли), depth, kind}.
        kind: 'терминальная' — нет разрешённых переходов (тупик),
              'дублирующая' — такая разметка уже встречалась в дереве,
              'граничная'   — достигнута максимальная глубина,
              'внутренняя'  — раскрыта дальше."""
        nodes = [{"id": 0, "m": self.m0, "parent": None, "t": None, "depth": 0, "kind": None}]
        seen = {self.m0: 0}
        queue = [0]
        while queue:
            nid = queue.pop(0)
            node = nodes[nid]
            m = node["m"]
            fireable = [t for t in self.tnames if self.enabled(m, t)]
            if not fireable:
                node["kind"] = "терминальная"
                continue
            if max_depth is not None and node["depth"] >= max_depth:
                node["kind"] = "граничная"
                continue
            node["kind"] = "внутренняя"
            for t in fireable:
                new = list(self.fire(m, t))
                # ω-правило: ищем предка, которого новая разметка покрывает
                anc = nid
                while anc is not None:
                    am = nodes[anc]["m"]
                    if all(a <= b for a, b in zip(am, new)) and any(a < b for a, b in zip(am, new)):
                        new = [OMEGA if a < b else b for a, b in zip(am, new)]
                    anc = nodes[anc]["parent"]
                new = tuple(new)
                child = {"id": len(nodes), "m": new, "parent": nid, "t": t, "depth": node["depth"] + 1, "kind": None}
                nodes.append(child)
                if new in seen:
                    child["kind"] = "дублирующая"
                    child["dup_of"] = seen[new]
                else:
                    seen[new] = child["id"]
                    queue.append(child["id"])
        return nodes

    # --- свойства ---
    def analyse(self, nodes):
        markings = {n["m"] for n in nodes}
        bounds = [max(m[i] for m in markings) for i in range(len(self.places))]
        result = {
            "bounds": bounds,
            "bounded": all(b != OMEGA for b in bounds),
            "safe": all(b <= 1 for b in bounds),
            "dead_markings": sorted({n["m"] for n in nodes if n["kind"] == "терминальная"}),
            "never_fired": [t for t in self.tnames if not any(n["t"] == t for n in nodes)],
        }
        # Живость проверяем на графе достижимости, только если он конечен (нет ω):
        # сеть живая, если из ЛЮБОЙ достижимой разметки можно дойти до срабатывания ЛЮБОГО перехода.
        if result["bounded"]:
            graph = {}
            stack, reach = [self.m0], {self.m0}
            while stack:
                m = stack.pop()
                graph[m] = [(t, self.fire(m, t)) for t in self.tnames if self.enabled(m, t)]
                for _, m2 in graph[m]:
                    if m2 not in reach:
                        reach.add(m2)
                        stack.append(m2)
            not_live = set()
            for m in reach:
                fired, seen, st = set(), {m}, [m]
                while st:
                    x = st.pop()
                    for t, y in graph[x]:
                        fired.add(t)
                        if y not in seen:
                            seen.add(y)
                            st.append(y)
                not_live |= set(self.tnames) - fired
            result["reachable"] = len(reach)
            result["live"] = not not_live
            result["not_live"] = sorted(not_live, key=self.tnames.index)
        else:
            result["live"] = None
        return result

    # --- PNML для программы PIPE (открыть: File → Open) ---
    def to_pnml(self, path, pos):
        lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<pnml>', f'<net id="{self.name}" type="P/T net">']
        for p, k in zip(self.places, self.m0):
            x, y = pos[p]
            lines += [f'<place id="{p}">', f'<graphics><position x="{x * 60 + 60}" y="{y * 60 + 60}"/></graphics>',
                      f'<name><value>{p}</value><graphics><offset x="0" y="0"/></graphics></name>',
                      f'<initialMarking><value>Default,{k}</value><graphics><offset x="0" y="0"/></graphics></initialMarking>',
                      '<capacity><value>0</value></capacity>', '</place>']
        for t in self.tnames:
            x, y = pos[t]
            lines += [f'<transition id="{t}">', f'<graphics><position x="{x * 60 + 60}" y="{y * 60 + 60}"/></graphics>',
                      f'<name><value>{t}</value><graphics><offset x="0" y="0"/></graphics></name>',
                      '<orientation><value>0</value></orientation><rate><value>1.0</value></rate>',
                      '<timed><value>false</value></timed><infiniteServer><value>false</value></infiniteServer>',
                      '<priority><value>1</value></priority>', '</transition>']
        for t in self.tnames:
            pre, post = self.trans[t]
            for p, k in pre.items():
                lines += [f'<arc id="{p} to {t}" source="{p}" target="{t}">',
                          f'<inscription><value>Default,{k}</value></inscription><tagged><value>false</value></tagged>',
                          '<type value="normal"/></arc>']
            for p, k in post.items():
                lines += [f'<arc id="{t} to {p}" source="{t}" target="{p}">',
                          f'<inscription><value>Default,{k}</value></inscription><tagged><value>false</value></tagged>',
                          '<type value="normal"/></arc>']
        lines += ['</net>', '</pnml>']
        Path(path).write_text("\n".join(lines), encoding="utf-8")


# ---------------------------------------------------------------- вывод
def print_matrix(title, net, mat):
    print(f"  {title}:")
    print("        " + " ".join(f"{p:>4}" for p in net.places))
    for t, row in zip(net.tnames, mat):
        print(f"    {t:>3} " + " ".join(f"{x:>4}" for x in row))


def print_tree(nodes):
    children = {}
    for n in nodes[1:]:
        children.setdefault(n["parent"], []).append(n)

    def walk(n, prefix):
        label = fmt(n["m"])
        note = {"терминальная": "  — тупик", "граничная": "  — граница глубины"}.get(n["kind"], "")
        if n["kind"] == "дублирующая":
            note = f"  — дубль узла {n['dup_of']}"
        head = f"{n['t']} → " if n["t"] else ""
        print(f"{prefix}[{n['id']}] {head}{label}{note}")
        for c in children.get(n["id"], []):
            walk(c, prefix + "    ")
    walk(nodes[0], "  ")


def draw_tree(nodes, places, title, path):
    """Дерево сверху вниз: x — порядок листьев, родитель над серединой детей."""
    children = {}
    for n in nodes[1:]:
        children.setdefault(n["parent"], []).append(n["id"])
    x, counter = {}, [0]

    def place(i):
        if i not in children:
            x[i] = counter[0]
            counter[0] += 1
        else:
            for c in children[i]:
                place(c)
            x[i] = sum(x[c] for c in children[i]) / len(children[i])
    place(0)
    depth = max(n["depth"] for n in nodes)
    width = max(counter[0], 2)
    # шаг между листьями зависит от длины подписи разметки
    step = 0.27 * len(places) + 0.55
    fig, ax = plt.subplots(figsize=(max(6.5, width * step), max(3.2, (depth + 1) * 1.15)))
    colors = {"внутренняя": "#ffffff", "терминальная": "#f4c7c3", "дублирующая": "#d9e2f3", "граничная": "#fff2cc"}
    for n in nodes:
        if n["parent"] is not None:
            p = nodes[n["parent"]]
            ax.annotate("", xy=(x[n["id"]], -n["depth"] + 0.22), xytext=(x[p["id"]], -p["depth"] - 0.22),
                        arrowprops=dict(arrowstyle="->", color="#444", lw=0.9))
            ax.text((x[n["id"]] + x[p["id"]]) / 2 + 0.06, -(n["depth"] + p["depth"]) / 2, n["t"],
                    fontsize=9, color="#1f4e79", ha="left", va="center", style="italic")
    for n in nodes:
        ax.text(x[n["id"]], -n["depth"], fmt(n["m"]), ha="center", va="center", fontsize=9,
                bbox=dict(boxstyle="round,pad=0.25", fc=colors[n["kind"]], ec="#333", lw=0.8))
    ax.set_xlim(-0.8, width - 0.2)
    ax.set_ylim(-depth - 0.6, 0.6)
    ax.axis("off")
    ax.set_title(f"{title}, разметка ({', '.join(places)})\nбелые — внутренние, красные — тупиковые,\n"
                 f"синие — дублирующие, жёлтые — граничные", fontsize=9)
    fig.tight_layout()
    fig.savefig(path, dpi=160)
    plt.close(fig)


def draw_net(net, pos, path, title, bends=None):
    """Позиции — кружки с фишками, переходы — прямоугольники, дуги — стрелки (вес > 1 подписан).
    bends: {(откуда, куда): кривизна} для дуг, которые иначе наложатся."""
    bends = bends or {}
    fig, ax = plt.subplots(figsize=(7, 5))
    r, tw, th = 0.28, 0.14, 0.5
    for p, k in zip(net.places, net.m0):
        x, y = pos[p]
        ax.add_patch(Circle((x, y), r, fc="white", ec="black", lw=1.4, zorder=3))
        ax.text(x - r - 0.08, y + r * 0.6, p, ha="right", va="bottom", fontsize=10)
        if k == 1:
            ax.add_patch(Circle((x, y), 0.07, fc="black", zorder=4))
        elif k > 1:
            ax.text(x, y, str(k), ha="center", va="center", fontsize=11, zorder=4)
    for t in net.tnames:
        x, y = pos[t]
        ax.add_patch(Rectangle((x - tw / 2, y - th / 2), tw, th, fc="#333", ec="black", zorder=3))
        ax.text(x + 0.12, y, t, ha="left", va="center", fontsize=10, color="#1f4e79")
    for t in net.tnames:
        pre, post = net.trans[t]
        arcs = [(p, t, k) for p, k in pre.items()] + [(t, p, k) for p, k in post.items()]
        for a, b, k in arcs:
            rad = bends.get((a, b), 0.0)
            arrow = FancyArrowPatch(pos[a], pos[b], connectionstyle=f"arc3,rad={rad}", arrowstyle="-|>",
                                    mutation_scale=12, lw=1.1, color="black", shrinkA=17, shrinkB=17, zorder=2)
            ax.add_patch(arrow)
            if k > 1:
                (x1, y1), (x2, y2) = pos[a], pos[b]
                ax.text((x1 + x2) / 2 + rad * (y2 - y1) / 2 + 0.08, (y1 + y2) / 2 - rad * (x2 - x1) / 2 + 0.08,
                        str(k), fontsize=11, color="#c00000", fontweight="bold")
    xs = [v[0] for v in pos.values()]
    ys = [v[1] for v in pos.values()]
    ax.set_xlim(min(xs) - 0.8, max(xs) + 0.8)
    ax.set_ylim(min(ys) - 0.8, max(ys) + 0.8)
    ax.set_aspect("equal")
    ax.axis("off")
    ax.set_title(title, fontsize=10)
    fig.tight_layout()
    fig.savefig(path, dpi=160)
    plt.close(fig)


def report(net, title, max_depth=None, pos=None, bends=None, file_stem=None):
    print("=" * 78)
    print(title)
    print(f"  Позиции: {', '.join(net.places)};  M0 = {fmt(net.m0)}")
    dm, dp, d = net.matrices()
    print_matrix("D⁻ (входная матрица)", net, dm)
    print_matrix("D⁺ (выходная матрица)", net, dp)
    print_matrix("D = D⁺ − D⁻ (матрица изменений)", net, d)
    nodes = net.reachability_tree(max_depth)
    print(f"  Дерево достижимости ({len(nodes)} узлов" + (f", глубина ≤ {max_depth}" if max_depth else "") + "):")
    print_tree(nodes)
    res = net.analyse(nodes)
    print("  Границы позиций:", ", ".join(f"{p}≤{'ω' if b == OMEGA else b}" for p, b in zip(net.places, res["bounds"])))
    print("  Ограниченная:", "да" if res["bounded"] else "нет", "| Безопасная:", "да" if res["safe"] else "нет")
    print("  Тупиковые разметки:", ", ".join(fmt(m) for m in res["dead_markings"]) or "нет")
    print("  Ни разу не сработали:", ", ".join(res["never_fired"]) or "нет")
    if res["live"] is None:
        print("  Живость: граф достижимости бесконечен (есть ω); тупики выше показывают, живая ли сеть")
    else:
        print(f"  Достижимых разметок: {res['reachable']}; живая:", "да" if res["live"] else
              "нет (не во всех разметках достижимы: " + ", ".join(res["not_live"]) + ")")
    if file_stem:
        # данные для отчёта: матрицы и свойства, ω записываем строкой
        om = lambda v: "ω" if v == OMEGA else v
        data = {"places": net.places, "transitions": net.tnames, "m0": list(net.m0), "dm": dm, "dp": dp, "d": d,
                "nodes": len(nodes), "bounds": [om(b) for b in res["bounds"]], "bounded": res["bounded"],
                "safe": res["safe"], "dead": [fmt(m) for m in res["dead_markings"]], "live": res["live"],
                "reachable": res.get("reachable")}
        (OUT / f"{file_stem}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        draw_tree(nodes, net.places, title, OUT / f"{file_stem}_tree.png")
        if pos:
            draw_net(net, pos, OUT / f"{file_stem}_net.png", title, bends)
            net.to_pnml(OUT / f"{file_stem}.xml", pos)
    return nodes, res


# ================================================================ сети
# Задание 1, вариант 1. Безымянный переход внизу рисунка назван t4.
task1 = PetriNet("task1_v1", ["P1", "P2", "P3"], [1, 0, 0], {
    "t1": ({"P1": 1}, {"P1": 1, "P3": 2}),
    "t2": ({"P2": 1, "P3": 1}, {"P1": 1}),
    "t3": ({"P2": 1, "P3": 2}, {"P2": 1}),
    "t4": ({"P1": 1, "P3": 1}, {"P2": 1, "P3": 1}),
})
pos1 = {"P1": (0, 0), "P2": (4, 0), "P3": (2, 2), "t1": (0, 2.2), "t2": (2, 4), "t3": (4, 2.2), "t4": (2, 0)}
bends1 = {("t1", "P1"): -0.6, ("P1", "t1"): 0.0, ("P3", "t4"): 0.3, ("t4", "P3"): 0.3, ("P2", "t3"): 0.4, ("t3", "P2"): 0.0,
          ("P2", "t2"): 0.35, ("t2", "P1"): 0.45}

# Задание 2, вариант 1. Позиции пронумерованы сверху вниз, слева направо: P1 — верхняя (с фишкой),
# P2, P3 — левый блок, P4, P5 и P6, P7 — правый блок. Переходы: t1, t2 — из P1 в левый блок, t3 — под P2,
# t4 — под P3 (синхронизация P2 и P3), t5 — под t4, t6 — из P1 в правый блок, t7, t8 — середина, t9 — слияние.
# Дуга t4 → t5 на рисунке соединяет два перехода — так нельзя, поэтому между ними ставим позицию P8.
task2 = PetriNet("task2_v1", ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"], [1, 0, 0, 0, 0, 0, 0, 0], {
    "t1": ({"P1": 1}, {"P2": 1}),
    "t2": ({"P1": 1}, {"P3": 1}),
    "t3": ({"P2": 1}, {"P2": 1, "P1": 1}),
    "t4": ({"P2": 1, "P3": 1}, {"P8": 1}),
    "t5": ({"P8": 1}, {"P1": 1}),
    "t6": ({"P1": 1}, {"P4": 1, "P5": 1}),
    "t7": ({"P4": 1}, {"P6": 1}),
    "t8": ({"P5": 1}, {"P7": 1}),
    "t9": ({"P6": 1, "P7": 1}, {"P1": 1}),
})
pos2 = {"P1": (3, 6), "t1": (1, 5), "t2": (3, 5), "P2": (1, 4), "P3": (3, 4), "t3": (1, 3), "t4": (3, 3),
        "P8": (3, 2), "t5": (3, 1), "t6": (6, 5), "P4": (5, 4), "P5": (7, 4), "t7": (5, 3), "t8": (7, 3),
        "P6": (5, 2), "P7": (7, 2), "t9": (6, 1)}
bends2 = {("t3", "P2"): -0.6, ("t3", "P1"): -0.45, ("t5", "P1"): 0.5, ("t9", "P1"): 0.5, ("P2", "t4"): 0.0}

# Исправленная сеть задания 2:
#  1) P8 между t4 и t5 (дуга «переход → переход» недопустима);
#  2) t3 больше не кладёт фишку в P1 — иначе каждое срабатывание t3 «рождает» лишнюю фишку (сеть не ограничена);
#  3) t1 стал развилкой P1 → P2 и P3, переход t2 удалён: раньше t1 и t2 конкурировали за одну фишку,
#     а t4 ждёт фишки в P2 И P3 одновременно — после t2 сеть сразу попадала в тупик.
task2_fixed = PetriNet("task2_v1_fixed", ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"], [1, 0, 0, 0, 0, 0, 0, 0], {
    "t1": ({"P1": 1}, {"P2": 1, "P3": 1}),
    "t3": ({"P2": 1}, {"P2": 1}),
    "t4": ({"P2": 1, "P3": 1}, {"P8": 1}),
    "t5": ({"P8": 1}, {"P1": 1}),
    "t6": ({"P1": 1}, {"P4": 1, "P5": 1}),
    "t7": ({"P4": 1}, {"P6": 1}),
    "t8": ({"P5": 1}, {"P7": 1}),
    "t9": ({"P6": 1, "P7": 1}, {"P1": 1}),
})
pos2f = {k: v for k, v in pos2.items() if k != "t2"}
pos2f["t1"] = (2, 5)
bends2f = {("t3", "P2"): -0.6, ("P2", "t3"): -0.6, ("t5", "P1"): 0.5, ("t9", "P1"): 0.5}

# Задание 3, вариант 1: безопасная сеть, P = 5, T = 7, глубина дерева ≤ T = 7.
# Процесс: P1 — «ожидание»; t1 запускает две параллельные ветки (P2 → P4 и P3 → P5), t4 их объединяет;
# t5 — быстрый запуск сразу на второй этап; t6, t7 — возврат ветки на доработку.
# Инварианты P1 + P2 + P4 = 1 и P1 + P3 + P5 = 1 гарантируют, что в каждой позиции не больше одной фишки.
task3 = PetriNet("task3_v1", ["P1", "P2", "P3", "P4", "P5"], [1, 0, 0, 0, 0], {
    "t1": ({"P1": 1}, {"P2": 1, "P3": 1}),
    "t2": ({"P2": 1}, {"P4": 1}),
    "t3": ({"P3": 1}, {"P5": 1}),
    "t4": ({"P4": 1, "P5": 1}, {"P1": 1}),
    "t5": ({"P1": 1}, {"P4": 1, "P5": 1}),
    "t6": ({"P4": 1}, {"P2": 1}),
    "t7": ({"P5": 1}, {"P3": 1}),
})
pos3 = {"P1": (1.2, 4.4), "t1": (1.2, 3.4), "P2": (0, 2.4), "P3": (2.4, 2.4), "t2": (0, 1.2), "t3": (2.4, 1.2),
        "t6": (-1, 1.2), "t7": (3.4, 1.2), "P4": (0, 0), "P5": (2.4, 0), "t4": (1.2, -1.1), "t5": (1.2, 1.2)}
bends3 = {("t6", "P2"): -0.3, ("P4", "t6"): -0.3, ("t7", "P3"): 0.3, ("P5", "t7"): 0.3, ("t4", "P1"): -0.75,
          ("P1", "t5"): -0.3, ("t5", "P5"): 0.0, ("t5", "P4"): 0.0}

if __name__ == "__main__":
    report(task1, "Задание 1 (вариант 1)", pos=pos1, bends=bends1, file_stem="task1")
    report(task2, "Задание 2 (вариант 1), исходная сеть", max_depth=3, pos=pos2, bends=bends2, file_stem="task2")
    report(task2_fixed, "Задание 2 (вариант 1), исправленная сеть", pos=pos2f, bends=bends2f, file_stem="task2_fixed")
    report(task3, "Задание 3 (вариант 1): P = 5, T = 7", max_depth=7, pos=pos3, bends=bends3, file_stem="task3")
