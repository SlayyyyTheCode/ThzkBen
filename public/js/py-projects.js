/* Python mini-projects: scenario-based, several graded functions each. Tests run fresh per task. */
(function (root) {
  const P = [];
  const S = String.raw;
  const add = (o) => P.push(Object.assign({ difficulty: 'Project', tags: [] }, o));
  // function task: tests are [argsSource, expectedSource]
  const t = (title, prompt, fn, sig, tests, hint, solution, extra = {}) => Object.assign({ title, prompt, fn, sig, tests, hint, solution }, extra);
  // class / expression task: tests are [expressionSource, expectedSource]
  const tc = (title, prompt, starter, tests, hint, solution) => ({ title, prompt, fn: null, starter, tests, hint, solution });

  add({ id: 101, title: 'Grade Book', level: 'Beginner', minutes: 45, tags: ['lists', 'dicts', 'functions'],
    brief: 'A teacher keeps scores as <code>{"student": [scores...]}</code>. Build the functions behind their end-of-term report.',
    tasks: [
      t('Average per student', 'Return <code>{student: average}</code> rounded to 1 decimal. Students with no scores get 0.0.', 'student_averages', 'def student_averages(book):',
        [['{"ann": [90, 80], "bob": [70]}', '{"ann": 85.0, "bob": 70.0}'], ['{"cy": []}', '{"cy": 0.0}'], ['{}', '{}']],
        'Dict comprehension with a conditional expression.',
        S`def student_averages(book):
    return {s: round(sum(v) / len(v), 1) if v else 0.0 for s, v in book.items()}`),
      t('Letter grades', 'Return <code>{student: letter}</code> using average ≥ 90 A, ≥ 80 B, ≥ 70 C, ≥ 60 D, else F.', 'letter_grades', 'def letter_grades(book):',
        [['{"ann": [90, 95], "bob": [79, 81], "cy": [10]}', '{"ann": "A", "bob": "B", "cy": "F"}'], ['{}', '{}']],
        'Compute the average, then an if/elif ladder.',
        S`def letter_grades(book):
    def letter(avg):
        for cut, g in ((90, "A"), (80, "B"), (70, "C"), (60, "D")):
            if avg >= cut:
                return g
        return "F"
    return {s: letter(sum(v) / len(v) if v else 0) for s, v in book.items()}`),
      t('Top student', 'Return the name of the student with the highest average. Break ties alphabetically. Return None for an empty book.', 'top_student', 'def top_student(book):',
        [['{"ann": [90], "bob": [95], "cy": [95]}', '"bob"'], ['{}', 'None'], ['{"z": [1]}', '"z"']],
        '<code>min(book, key=lambda s: (-avg(s), s))</code>',
        S`def top_student(book):
    if not book:
        return None
    avg = lambda s: sum(book[s]) / len(book[s]) if book[s] else 0
    return min(book, key=lambda s: (-avg(s), s))`),
      t('Class summary', 'Return <code>{"students": n, "class_average": x, "passing": k}</code> where class_average is the mean of all individual scores (1 dp, 0.0 if none) and passing counts students whose average ≥ 60.', 'class_summary', 'def class_summary(book):',
        [['{"ann": [90, 80], "bob": [50]}', '{"students": 2, "class_average": 73.3, "passing": 1}'], ['{}', '{"students": 0, "class_average": 0.0, "passing": 0}']],
        'Flatten all scores with a nested comprehension.',
        S`def class_summary(book):
    scores = [x for v in book.values() for x in v]
    passing = sum(1 for v in book.values() if v and sum(v) / len(v) >= 60)
    return {"students": len(book), "class_average": round(sum(scores) / len(scores), 1) if scores else 0.0, "passing": passing}`),
    ] });

  add({ id: 102, title: 'Shopping Cart', level: 'Beginner', minutes: 45, tags: ['dicts', 'arithmetic', 'formatting'],
    brief: 'Build the checkout logic for a small online shop. A cart is a list of <code>(name, unit_price, qty)</code> tuples.',
    tasks: [
      t('Subtotal', 'Return the cart subtotal rounded to 2 decimals.', 'subtotal', 'def subtotal(cart):',
        [['[("pen", 1.5, 4), ("book", 12.99, 1)]', '18.99'], ['[]', '0.0']], 'sum(price * qty ...)',
        S`def subtotal(cart):
    return round(sum(p * q for _, p, q in cart), 2)`),
      t('Discount codes', 'Apply a code to an amount: <code>"SAVE10"</code> = 10% off, <code>"FLAT5"</code> = 5 off (never below 0), anything else = no change. Round to 2 dp.', 'apply_code', 'def apply_code(amount, code):',
        [['100, "SAVE10"', '90.0'], ['3, "FLAT5"', '0.0'], ['50, "BOGUS"', '50.0'], ['19.99, "SAVE10"', '17.99']], 'A dict of code → function also works nicely.',
        S`def apply_code(amount, code):
    if code == "SAVE10":
        amount *= 0.9
    elif code == "FLAT5":
        amount = max(0, amount - 5)
    return round(amount, 2)`),
      t('Total with tax', 'Total = (subtotal after code) × (1 + tax_rate), rounded to 2 dp.', 'checkout_total', 'def checkout_total(cart, code, tax_rate):',
        [['[("pen", 1.5, 4), ("book", 12.99, 1)], "SAVE10", 0.08', '18.46'], ['[], "FLAT5", 0.2', '0.0']], 'Reuse the logic from tasks 1 and 2 (copy them into this task).',
        S`def checkout_total(cart, code, tax_rate):
    amount = sum(p * q for _, p, q in cart)
    if code == "SAVE10":
        amount *= 0.9
    elif code == "FLAT5":
        amount = max(0, amount - 5)
    return round(round(amount, 2) * (1 + tax_rate), 2)`),
      t('Receipt lines', 'Return one line per item: name left-aligned in 10 chars, then qty × price right-aligned to 10 chars with 2 dp. E.g. <code>"pen             6.00"</code>.', 'receipt_lines', 'def receipt_lines(cart):',
        [['[("pen", 1.5, 4)]', '["pen             6.00"]'], ['[("notebook", 2.25, 2), ("ink", 10, 1)]', '["notebook        4.50", "ink            10.00"]'], ['[]', '[]']],
        'f-string format specs: <code>f"{name:&lt;10}{total:&gt;10.2f}"</code>.',
        S`def receipt_lines(cart):
    return [f"{name:<10}{price * qty:>10.2f}" for name, price, qty in cart]`),
    ] });

  add({ id: 103, title: 'Text Analyzer', level: 'Beginner', minutes: 50, tags: ['strings', 'Counter', 'regex'],
    brief: 'An editor wants quick stats about articles. Words are sequences of letters/apostrophes; compare them lowercase.',
    tasks: [
      t('Word list', 'Return all words lowercased, in order.', 'words', 'def words(text):',
        [['"It\'s a Test. A test!"', '["it\'s", "a", "test", "a", "test"]'], ['""', '[]']], '<code>re.findall(r"[a-z\']+", text.lower())</code>',
        S`import re

def words(text):
    return re.findall(r"[a-z']+", text.lower())`),
      t('Unique words', 'Return the number of distinct words.', 'unique_words', 'def unique_words(text):',
        [['"It\'s a Test. A test!"', '3'], ['""', '0']], 'A set of the word list.',
        S`import re

def unique_words(text):
    return len(set(re.findall(r"[a-z']+", text.lower())))`),
      t('Top words', 'Return the n most common words as a list of words, by count descending then alphabetically.', 'top_words', 'def top_words(text, n):',
        [['"b a b c a b", 2', '["b", "a"]'], ['"x y", 5', '["x", "y"]']], 'Counter + sorted with key <code>(-count, word)</code>.',
        S`import re
from collections import Counter

def top_words(text, n):
    c = Counter(re.findall(r"[a-z']+", text.lower()))
    return [w for w, _ in sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))[:n]]`),
      t('Sentence stats', 'Sentences end with <code>.</code>, <code>!</code> or <code>?</code>. Return <code>(sentences, average words per sentence rounded to 1)</code>; (0, 0.0) if no sentences.', 'sentence_stats', 'def sentence_stats(text):',
        [['"Hi there. How are you? Great!"', '(3, 2.0)'], ['""', '(0, 0.0)']], 'Split with <code>re.split(r"[.!?]", text)</code> and drop blank pieces.',
        S`import re

def sentence_stats(text):
    parts = [p for p in re.split(r"[.!?]", text) if p.strip()]
    if not parts:
        return (0, 0.0)
    total = sum(len(re.findall(r"[a-z']+", p.lower())) for p in parts)
    return (len(parts), round(total / len(parts), 1))`),
    ] });

  add({ id: 104, title: 'Temperature Logger', level: 'Beginner', minutes: 50, tags: ['parsing', 'IoT', 'grouping'],
    brief: 'IoT sensors send CSV lines <code>"2024-03-01T10:00,HX-01,22.5"</code> (timestamp, device, °C). Turn the raw feed into something useful.',
    tasks: [
      t('Parse a line', 'Return <code>(timestamp, device, temperature_float)</code>. Return None if the line is malformed (wrong number of fields or bad number).', 'parse_line', 'def parse_line(line):',
        [['"2024-03-01T10:00,HX-01,22.5"', '("2024-03-01T10:00", "HX-01", 22.5)'], ['"bad line"', 'None'], ['"t,d,abc"', 'None']], 'split(",") then try float().',
        S`def parse_line(line):
    parts = line.strip().split(",")
    if len(parts) != 3:
        return None
    try:
        return (parts[0], parts[1], float(parts[2]))
    except ValueError:
        return None`),
      t('Daily averages', 'Given many lines, return <code>{(device, "YYYY-MM-DD"): avg}</code> rounded to 2 dp, skipping malformed lines.', 'daily_averages', 'def daily_averages(lines):',
        [['["2024-03-01T10:00,A,20", "2024-03-01T11:00,A,21", "2024-03-02T10:00,A,30", "junk"]', '{("A", "2024-03-01"): 20.5, ("A", "2024-03-02"): 30.0}'], ['[]', '{}']],
        'Group with a dict of lists keyed by a tuple; the date is <code>ts[:10]</code>.',
        S`def daily_averages(lines):
    groups = {}
    for line in lines:
        parts = line.split(",")
        if len(parts) != 3:
            continue
        try:
            temp = float(parts[2])
        except ValueError:
            continue
        groups.setdefault((parts[1], parts[0][:10]), []).append(temp)
    return {k: round(sum(v) / len(v), 2) for k, v in groups.items()}`),
      t('Threshold alerts', 'Return a list of <code>(timestamp, device)</code> for readings strictly above <code>limit</code>, in input order.', 'alerts', 'def alerts(lines, limit):',
        [['["t1,A,5", "t2,B,9.5", "t3,A,8.0"], 8', '[("t2", "B")]'], ['[], 1', '[]']], 'Parse and filter.',
        S`def alerts(lines, limit):
    out = []
    for line in lines:
        parts = line.split(",")
        try:
            if len(parts) == 3 and float(parts[2]) > limit:
                out.append((parts[0], parts[1]))
        except ValueError:
            pass
    return out`),
      t('Silent devices', 'Given expected device names and lines, return the sorted list of devices that sent no valid reading.', 'silent_devices', 'def silent_devices(expected, lines):',
        [['["A", "B", "C"], ["t,A,1", "t,C,x"]', '["B", "C"]'], ['[], ["t,A,1"]', '[]']], 'Set difference.',
        S`def silent_devices(expected, lines):
    seen = set()
    for line in lines:
        parts = line.split(",")
        try:
            if len(parts) == 3:
                float(parts[2])
                seen.add(parts[1])
        except ValueError:
            pass
    return sorted(set(expected) - seen)`),
    ] });

  add({ id: 105, title: 'Inventory Manager', level: 'Beginner', minutes: 55, tags: ['dicts', 'immutability'],
    brief: 'Inventory is a dict <code>{sku: {"qty": int, "price": float, "min": int}}</code>. Functions must <b>not</b> modify their input.',
    tasks: [
      t('Receive stock', 'Return a new inventory with <code>qty</code> added to sku (create it with price 0.0 and min 0 if new).', 'receive', 'def receive(inv, sku, qty):',
        [['{"A": {"qty": 1, "price": 2.0, "min": 0}}, "A", 4', '{"A": {"qty": 5, "price": 2.0, "min": 0}}'], ['{}, "N", 2', '{"N": {"qty": 2, "price": 0.0, "min": 0}}'],
         ], 'Copy nested dicts: <code>{k: dict(v) for k, v in inv.items()}</code>.',
        S`def receive(inv, sku, qty):
    out = {k: dict(v) for k, v in inv.items()}
    item = out.setdefault(sku, {"qty": 0, "price": 0.0, "min": 0})
    item["qty"] += qty
    return out`),
      tc('Ship stock', '<code>ship(inv, sku, qty)</code> returns a new inventory with qty removed. Raise <code>ValueError</code> if the sku is unknown or stock is insufficient. The original must be unchanged.',
        'def ship(inv, sku, qty):\n    pass\n',
        [['ship({"A": {"qty": 5, "price": 1.0, "min": 0}}, "A", 2)["A"]["qty"]', '3'], ['_raises(lambda: ship({"A": {"qty": 1, "price": 1.0, "min": 0}}, "A", 2), ValueError)', 'True'],
         ['_raises(lambda: ship({}, "Z", 1), ValueError)', 'True'], ['(lambda inv: (ship(inv, "A", 1), inv["A"]["qty"])[1])({"A": {"qty": 5, "price": 1.0, "min": 0}})', '5']],
        'Validate first, then copy and subtract.',
        S`def ship(inv, sku, qty):
    if sku not in inv or inv[sku]["qty"] < qty:
        raise ValueError("cannot ship")
    out = {k: dict(v) for k, v in inv.items()}
    out[sku]["qty"] -= qty
    return out`),
      t('Low stock report', 'Return a sorted list of skus whose qty is below their min.', 'low_stock', 'def low_stock(inv):',
        [['{"A": {"qty": 1, "price": 1.0, "min": 5}, "B": {"qty": 9, "price": 1.0, "min": 5}, "C": {"qty": 0, "price": 1.0, "min": 1}}', '["A", "C"]'], ['{}', '[]']],
        'Comprehension + sorted.',
        S`def low_stock(inv):
    return sorted(k for k, v in inv.items() if v["qty"] < v["min"])`),
      t('Restock cost', 'Cost to bring every low item up to <b>twice</b> its min: Σ (2×min − qty) × price, rounded to 2 dp.', 'restock_cost', 'def restock_cost(inv):',
        [['{"A": {"qty": 1, "price": 2.5, "min": 5}, "B": {"qty": 9, "price": 1.0, "min": 5}}', '22.5'], ['{}', '0.0']], 'Only items with qty &lt; min.',
        S`def restock_cost(inv):
    return round(sum((2 * v["min"] - v["qty"]) * v["price"] for v in inv.values() if v["qty"] < v["min"]), 2) + 0.0`),
    ] });

  add({ id: 106, title: 'Flight Delay Analyzer', level: 'Intermediate', minutes: 60, tags: ['aviation', 'grouping', 'sorting'],
    brief: 'Flight records are dicts like <code>{"flight": "SQ22", "origin": "SIN", "dest": "JFK", "delay": 40}</code>; delay is minutes (None if cancelled).',
    tasks: [
      t('Average delay by route', 'Return <code>{"SIN-JFK": avg}</code> (1 dp) using only flights with a known delay.', 'route_delays', 'def route_delays(flights):',
        [['[{"flight": "a", "origin": "SIN", "dest": "JFK", "delay": 40}, {"flight": "b", "origin": "SIN", "dest": "JFK", "delay": 5}, {"flight": "c", "origin": "SIN", "dest": "LHR", "delay": None}]', '{"SIN-JFK": 22.5}'], ['[]', '{}']],
        'Skip None delays.',
        S`def route_delays(flights):
    groups = {}
    for f in flights:
        if f["delay"] is not None:
            groups.setdefault(f"{f['origin']}-{f['dest']}", []).append(f["delay"])
    return {k: round(sum(v) / len(v), 1) for k, v in groups.items()}`),
      t('On-time rate', 'Percentage (1 dp) of flights with known delay that are ≤ 15 minutes late. 0.0 if none.', 'on_time_rate', 'def on_time_rate(flights):',
        [['[{"delay": 0}, {"delay": 20}, {"delay": 15}, {"delay": None}]', '66.7'], ['[]', '0.0']], 'Filter known delays first.',
        S`def on_time_rate(flights):
    known = [f["delay"] for f in flights if f["delay"] is not None]
    if not known:
        return 0.0
    return round(100 * sum(1 for d in known if d <= 15) / len(known), 1)`),
      t('Worst offenders', 'Return the n flight numbers with the largest delays, worst first; ties by flight number ascending. Ignore cancelled.', 'worst_flights', 'def worst_flights(flights, n):',
        [['[{"flight": "B", "delay": 50}, {"flight": "A", "delay": 50}, {"flight": "C", "delay": 5}, {"flight": "D", "delay": None}], 2', '["A", "B"]'], ['[{"flight": "Z", "delay": 1}], 5', '["Z"]']],
        'sorted with key <code>(-delay, flight)</code>.',
        S`def worst_flights(flights, n):
    known = [f for f in flights if f["delay"] is not None]
    return [f["flight"] for f in sorted(known, key=lambda f: (-f["delay"], f["flight"]))[:n]]`),
      t('Delay buckets', 'Count flights into buckets: <code>"on_time"</code> (≤15), <code>"minor"</code> (16–60), <code>"major"</code> (&gt;60), <code>"cancelled"</code> (None). Always return all four keys.', 'delay_buckets', 'def delay_buckets(flights):',
        [['[{"delay": 0}, {"delay": 30}, {"delay": 61}, {"delay": None}, {"delay": 16}]', '{"on_time": 1, "minor": 2, "major": 1, "cancelled": 1}'], ['[]', '{"on_time": 0, "minor": 0, "major": 0, "cancelled": 0}']],
        'Initialise all keys to 0.',
        S`def delay_buckets(flights):
    out = {"on_time": 0, "minor": 0, "major": 0, "cancelled": 0}
    for f in flights:
        d = f["delay"]
        if d is None:
            out["cancelled"] += 1
        elif d <= 15:
            out["on_time"] += 1
        elif d <= 60:
            out["minor"] += 1
        else:
            out["major"] += 1
    return out`),
    ] });

  add({ id: 107, title: 'Robot on a Grid', level: 'Intermediate', minutes: 60, tags: ['robotics', 'simulation', 'sets'],
    brief: 'A robot starts at (0, 0) facing North. Commands: <code>F</code> = forward 1, <code>L</code>/<code>R</code> = turn 90°. North is +y, East is +x.',
    tasks: [
      t('Final pose', 'Return <code>(x, y, heading)</code> with heading one of <code>"N","E","S","W"</code>.', 'final_pose', 'def final_pose(commands):',
        [['"FFRFF"', '(2, 2, "E")'], ['""', '(0, 0, "N")'], ['"LLFF"', '(0, -2, "S")'], ['"RRRR"', '(0, 0, "N")']], 'Keep headings in a list and an index; dx, dy per heading.',
        S`def final_pose(commands):
    heads = "NESW"
    moves = {"N": (0, 1), "E": (1, 0), "S": (0, -1), "W": (-1, 0)}
    x = y = h = 0
    for c in commands:
        if c == "L":
            h = (h - 1) % 4
        elif c == "R":
            h = (h + 1) % 4
        elif c == "F":
            dx, dy = moves[heads[h]]
            x, y = x + dx, y + dy
    return (x, y, heads[h])`),
      t('Obstacles', 'Same robot, but <code>obstacles</code> is a list of (x, y). A blocked F is skipped. Return final (x, y).', 'with_obstacles', 'def with_obstacles(commands, obstacles):',
        [['"FFF", [(0, 2)]', '(0, 1)'], ['"FRFF", [(1, 1)]', '(0, 1)'], ['"F", []', '(0, 1)']], 'Put obstacles in a set for O(1) checks.',
        S`def with_obstacles(commands, obstacles):
    blocked = set(map(tuple, obstacles))
    dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
    x = y = h = 0
    for c in commands:
        if c == "L":
            h = (h - 1) % 4
        elif c == "R":
            h = (h + 1) % 4
        elif c == "F":
            nx, ny = x + dirs[h][0], y + dirs[h][1]
            if (nx, ny) not in blocked:
                x, y = nx, ny
    return (x, y)`),
      t('Visited cells', 'Return how many distinct cells the robot visits (including the start), no obstacles.', 'visited_count', 'def visited_count(commands):',
        [['"FFRFFRFFRFF"', '8'], ['""', '1'], ['"FLLF"', '2']], 'Add every position to a set.',
        S`def visited_count(commands):
    dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
    x = y = h = 0
    seen = {(0, 0)}
    for c in commands:
        if c == "L":
            h = (h - 1) % 4
        elif c == "R":
            h = (h + 1) % 4
        elif c == "F":
            x, y = x + dirs[h][0], y + dirs[h][1]
            seen.add((x, y))
    return len(seen)`),
      t('Bounded loop?', 'If the command string is repeated forever, does the robot stay within a bounded area? (True if after one pass it is back at the origin or not facing North.)', 'is_bounded', 'def is_bounded(commands):',
        [['"GGLLGG".replace("G", "F")', 'True'], ['"FF"', 'False'], ['"FL"', 'True'], ['"FRFL"', 'False']], 'Classic insight: after 4 repetitions a robot not facing North returns home.',
        S`def is_bounded(commands):
    dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
    x = y = h = 0
    for c in commands:
        if c == "L":
            h = (h - 1) % 4
        elif c == "R":
            h = (h + 1) % 4
        elif c == "F":
            x, y = x + dirs[h][0], y + dirs[h][1]
    return (x, y) == (0, 0) or h != 0`),
    ] });

  add({ id: 108, title: 'Parcel Router', level: 'Intermediate', minutes: 70, tags: ['logistics', 'bin packing', 'permutations'],
    brief: 'A courier needs pricing, truck loading and route planning for parcels.',
    tasks: [
      t('Shipping price', 'Price by weight (kg): ≤1 → 5.0, ≤5 → 9.5, ≤20 → 18.0, else 18.0 + 1.2 per kg above 20. Express doubles the price. Round to 2 dp.', 'price', 'def price(weight, express=False):',
        [['0.5', '5.0'], ['5', '9.5'], ['25', '24.0'], ['3, True', '19.0']], 'Tiered if/elif then multiply.',
        S`def price(weight, express=False):
    if weight <= 1:
        p = 5.0
    elif weight <= 5:
        p = 9.5
    elif weight <= 20:
        p = 18.0
    else:
        p = 18.0 + 1.2 * (weight - 20)
    return round(p * (2 if express else 1), 2)`),
      t('First-fit loading', 'Load parcel weights in the given order into trucks of <code>capacity</code> using first-fit (put each parcel in the first truck with room, else open a new truck). Return a list of truck loads (list of weights). Raise ValueError if a parcel exceeds capacity.', 'first_fit', 'def first_fit(weights, capacity):',
        [['[4, 8, 1, 4, 2, 1], 10', '[[4, 1, 4, 1], [8, 2]]'], ['[], 5', '[]']], 'Track remaining space per truck.',
        S`def first_fit(weights, capacity):
    trucks = []
    for w in weights:
        if w > capacity:
            raise ValueError("parcel too heavy")
        for t in trucks:
            if sum(t) + w <= capacity:
                t.append(w)
                break
        else:
            trucks.append([w])
    return trucks`),
      t('Route length', 'Given a distance matrix <code>d</code> and a route list of stop indexes, return total distance travelled (start at route[0], visit in order).', 'route_length', 'def route_length(d, route):',
        [['[[0, 2, 9], [2, 0, 6], [9, 6, 0]], [0, 1, 2]', '8'], ['[[0]], [0]', '0'], ['[[0, 2, 9], [2, 0, 6], [9, 6, 0]], [0, 2, 1, 0]', '17']], 'Sum d[a][b] over consecutive pairs (zip(route, route[1:])).',
        S`def route_length(d, route):
    return sum(d[a][b] for a, b in zip(route, route[1:]))`),
      t('Best round trip', 'Start and end at stop 0 and visit every other stop exactly once. Return the minimum total distance (brute force is fine for ≤ 8 stops).', 'best_round_trip', 'def best_round_trip(d):',
        [['[[0, 2, 9, 10], [1, 0, 6, 4], [15, 7, 0, 8], [6, 3, 12, 0]]', '21'], ['[[0]]', '0'], ['[[0, 5], [5, 0]]', '10']], '<code>itertools.permutations(range(1, n))</code>.',
        S`from itertools import permutations

def best_round_trip(d):
    n = len(d)
    best = float("inf")
    for perm in permutations(range(1, n)):
        route = (0,) + perm + (0,)
        best = min(best, sum(d[a][b] for a, b in zip(route, route[1:])))
    return best if n > 1 else 0`),
    ] });

  add({ id: 109, title: 'Log Parser', level: 'Intermediate', minutes: 65, tags: ['regex', 'Counter', 'ops'],
    brief: 'Web server logs look like <code>10.0.0.1 - - [01/Mar/2024:10:15:32] "GET /api HTTP/1.1" 200 512</code>. Build an incident-triage toolkit.',
    tasks: [
      t('Parse', 'Return <code>{"ip", "hour", "method", "path", "status", "bytes"}</code> (hour as int, status/bytes as int) or None if the line doesn\'t match.', 'parse_log', 'def parse_log(line):',
        [['\'10.0.0.1 - - [01/Mar/2024:10:15:32] "GET /api HTTP/1.1" 200 512\'', '{"ip": "10.0.0.1", "hour": 10, "method": "GET", "path": "/api", "status": 200, "bytes": 512}'], ['"garbage"', 'None']],
        S`A regex with groups: <code>r'(\S+) - - \[[^:]+:(\d{2}):[^\]]*\] "(\w+) (\S+) [^"]*" (\d{3}) (\d+)'</code>`,
        S`import re

PAT = re.compile(r'(\S+) - - \[[^:]+:(\d{2}):[^\]]*\] "(\w+) (\S+) [^"]*" (\d{3}) (\d+)')

def parse_log(line):
    m = PAT.match(line)
    if not m:
        return None
    ip, hour, method, path, status, size = m.groups()
    return {"ip": ip, "hour": int(hour), "method": method, "path": path, "status": int(status), "bytes": int(size)}`),
      t('Status classes', 'Count status classes <code>{"2xx": n, "3xx": n, "4xx": n, "5xx": n}</code> from a list of status codes (always all four keys).', 'status_classes', 'def status_classes(statuses):',
        [['[200, 201, 404, 500, 503, 301]', '{"2xx": 2, "3xx": 1, "4xx": 1, "5xx": 2}'], ['[]', '{"2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0}']], 'Key is f"{status // 100}xx".',
        S`def status_classes(statuses):
    out = {"2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0}
    for s in statuses:
        key = f"{s // 100}xx"
        if key in out:
            out[key] += 1
    return out`),
      t('Noisy IPs', 'From a list of IPs, return those that appear at least <code>threshold</code> times, sorted by count desc then IP asc.', 'noisy_ips', 'def noisy_ips(ips, threshold):',
        [['["a", "b", "a", "c", "b", "a"], 2', '["a", "b"]'], ['["x"], 2', '[]']], 'Counter.',
        S`from collections import Counter

def noisy_ips(ips, threshold):
    c = Counter(ips)
    return [ip for ip, n in sorted(c.items(), key=lambda kv: (-kv[1], kv[0])) if n >= threshold]`),
      t('Error rate by hour', 'Given records <code>(hour, status)</code>, return <code>{hour: pct of 5xx}</code> (1 dp) for every hour present.', 'error_rate_by_hour', 'def error_rate_by_hour(records):',
        [['[(10, 200), (10, 500), (11, 200), (10, 503)]', '{10: 66.7, 11: 0.0}'], ['[]', '{}']], 'Count totals and errors per hour.',
        S`def error_rate_by_hour(records):
    total, err = {}, {}
    for hour, status in records:
        total[hour] = total.get(hour, 0) + 1
        if 500 <= status < 600:
            err[hour] = err.get(hour, 0) + 1
    return {h: round(100 * err.get(h, 0) / n, 1) for h, n in total.items()}`),
    ] });

  add({ id: 110, title: 'Bank Ledger', level: 'Intermediate', minutes: 70, tags: ['classes', 'finance', 'validation'],
    brief: 'Transactions are <code>(date "YYYY-MM-DD", amount)</code>; positive = credit, negative = debit.',
    tasks: [
      t('Running balance', 'Return the list of balances after each transaction, starting from <code>opening</code>.', 'running_balance', 'def running_balance(opening, txns):',
        [['100, [("2024-01-01", -30), ("2024-01-02", 50)]', '[70, 120]'], ['0, []', '[]']], '<code>itertools.accumulate</code> or a loop.',
        S`def running_balance(opening, txns):
    out, bal = [], opening
    for _, amt in txns:
        bal += amt
        out.append(bal)
    return out`),
      t('Overdraft days', 'Return the sorted unique dates on which the balance went below zero.', 'overdraft_days', 'def overdraft_days(opening, txns):',
        [['10, [("d1", -20), ("d2", 30), ("d3", -50), ("d3", 5)]', '["d1", "d3"]'], ['5, [("d1", 1)]', '[]']], 'Check balance after each transaction.',
        S`def overdraft_days(opening, txns):
    bal, days = opening, set()
    for date, amt in txns:
        bal += amt
        if bal < 0:
            days.add(date)
    return sorted(days)`),
      t('Monthly statement', 'Return <code>{"YYYY-MM": {"credits": x, "debits": y}}</code> with debits as a positive number, both rounded to 2 dp.', 'monthly_statement', 'def monthly_statement(txns):',
        [['[("2024-01-03", 100), ("2024-01-09", -20.5), ("2024-02-01", -5)]', '{"2024-01": {"credits": 100, "debits": 20.5}, "2024-02": {"credits": 0, "debits": 5}}'], ['[]', '{}']], 'Month = date[:7].',
        S`def monthly_statement(txns):
    out = {}
    for date, amt in txns:
        m = out.setdefault(date[:7], {"credits": 0, "debits": 0})
        if amt >= 0:
            m["credits"] = round(m["credits"] + amt, 2)
        else:
            m["debits"] = round(m["debits"] - amt, 2)
    return out`),
      t('Compound interest', 'Return the balance after <code>months</code> of monthly compounding at <code>annual_rate</code> (e.g. 0.06), rounding to 2 dp only at the end.', 'compound', 'def compound(principal, annual_rate, months):',
        [['1000, 0.12, 12', '1126.83'], ['500, 0, 10', '500.0'], ['1000, 0.06, 0', '1000.0']], 'principal × (1 + r/12) ** months',
        S`def compound(principal, annual_rate, months):
    return round(principal * (1 + annual_rate / 12) ** months, 2)`),
    ] });

  add({ id: 111, title: 'CSV Report Builder', level: 'Intermediate', minutes: 70, tags: ['csv module', 'pivot', 'formatting'],
    brief: 'Sales data arrives as CSV text with a header row: <code>region,product,units,price</code>. Use the <code>csv</code> module (fields may be quoted).',
    tasks: [
      t('Parse CSV', 'Return a list of dicts with units as int and price as float.', 'parse_csv', 'def parse_csv(text):',
        [['"region,product,units,price\\nEU,\\"Pen, blue\\",3,1.5\\nUS,Ink,1,10"', '[{"region": "EU", "product": "Pen, blue", "units": 3, "price": 1.5}, {"region": "US", "product": "Ink", "units": 1, "price": 10.0}]'], ['"region,product,units,price"', '[]']],
        '<code>csv.DictReader(io.StringIO(text))</code>',
        S`import csv, io

def parse_csv(text):
    rows = []
    for r in csv.DictReader(io.StringIO(text)):
        r["units"] = int(r["units"])
        r["price"] = float(r["price"])
        rows.append(r)
    return rows`),
      t('Revenue by region', 'From parsed rows, return <code>{region: revenue}</code> (units × price, 2 dp).', 'revenue_by_region', 'def revenue_by_region(rows):',
        [['[{"region": "EU", "units": 3, "price": 1.5}, {"region": "EU", "units": 1, "price": 2}, {"region": "US", "units": 2, "price": 5}]', '{"EU": 6.5, "US": 10.0}'], ['[]', '{}']], 'Accumulate in a dict.',
        S`def revenue_by_region(rows):
    out = {}
    for r in rows:
        out[r["region"]] = round(out.get(r["region"], 0) + r["units"] * r["price"], 2)
    return out`),
      t('Pivot table', 'Return <code>{product: {region: units}}</code> summing units; include every region seen anywhere with 0 where missing.', 'pivot_units', 'def pivot_units(rows):',
        [['[{"region": "EU", "product": "Pen", "units": 3}, {"region": "US", "product": "Ink", "units": 1}, {"region": "EU", "product": "Pen", "units": 2}]', '{"Pen": {"EU": 5, "US": 0}, "Ink": {"EU": 0, "US": 1}}'], ['[]', '{}']],
        'First collect all regions, then fill.',
        S`def pivot_units(rows):
    regions = sorted({r["region"] for r in rows})
    out = {}
    for r in rows:
        row = out.setdefault(r["product"], {g: 0 for g in regions})
        row[r["region"]] += r["units"]
    return out`),
      t('Text table', 'Format <code>{name: number}</code> as lines: name left-aligned to the longest name width, a space, then the number right-aligned to 8 chars with 2 dp, sorted by name.', 'text_table', 'def text_table(data):',
        [['{"US": 10, "EU": 6.5}', '["EU     6.50", "US    10.00"]'], ['{"Asia": 1}', '["Asia     1.00"]'], ['{}', '[]']], 'width = max(map(len, data)).',
        S`def text_table(data):
    if not data:
        return []
    w = max(len(k) for k in data)
    return [f"{k:<{w}} {data[k]:>8.2f}" for k in sorted(data)]`),
    ] });

  add({ id: 112, title: 'Sensor Signal Processing', level: 'Intermediate', minutes: 75, tags: ['IoT', 'statistics', 'time series'],
    brief: 'Clean and analyse a noisy sensor signal (a list of floats; <code>None</code> = missing sample).',
    tasks: [
      t('Moving average', 'Trailing moving average of window k (use fewer points at the start), rounded to 2 dp. No None values in this task.', 'moving_average', 'def moving_average(xs, k):',
        [['[1, 2, 3, 4, 5], 3', '[1.0, 1.5, 2.0, 3.0, 4.0]'], ['[], 2', '[]']], 'Slice <code>xs[max(0, i-k+1):i+1]</code>.',
        S`def moving_average(xs, k):
    out = []
    for i in range(len(xs)):
        w = xs[max(0, i - k + 1):i + 1]
        out.append(round(sum(w) / len(w), 2))
    return out`),
      t('Fill gaps', 'Replace None by linear interpolation between the nearest known neighbours (2 dp). Leading/trailing None copy the nearest known value. All None → unchanged.', 'fill_gaps', 'def fill_gaps(xs):',
        [['[1, None, None, 4]', '[1, 2.0, 3.0, 4]'], ['[None, 5, None]', '[5, 5, 5]'], ['[None, None]', '[None, None]']], 'Find indexes of known values first.',
        S`def fill_gaps(xs):
    known = [i for i, v in enumerate(xs) if v is not None]
    if not known:
        return list(xs)
    out = list(xs)
    for i, v in enumerate(xs):
        if v is not None:
            continue
        left = max((k for k in known if k < i), default=None)
        right = min((k for k in known if k > i), default=None)
        if left is None:
            out[i] = xs[right]
        elif right is None:
            out[i] = xs[left]
        else:
            frac = (i - left) / (right - left)
            out[i] = round(xs[left] + frac * (xs[right] - xs[left]), 2)
    return out`),
      t('Spike detection', 'Return indexes whose z-score (|x − mean| / population std) exceeds <code>z</code>. Return [] if std is 0.', 'spikes', 'def spikes(xs, z):',
        [['[10, 10, 10, 10, 50, 10, 10], 2', '[4]'], ['[1, 1, 1], 1', '[]']], 'statistics.pstdev or compute manually.',
        S`import statistics

def spikes(xs, z):
    mean = statistics.fmean(xs)
    sd = statistics.pstdev(xs)
    if sd == 0:
        return []
    return [i for i, x in enumerate(xs) if abs(x - mean) / sd > z]`),
      t('Downsample', 'Average every block of n samples (last block may be shorter), 2 dp.', 'downsample', 'def downsample(xs, n):',
        [['[1, 2, 3, 4, 5], 2', '[1.5, 3.5, 5.0]'], ['[], 3', '[]']], 'range(0, len(xs), n).',
        S`def downsample(xs, n):
    return [round(sum(xs[i:i + n]) / len(xs[i:i + n]), 2) for i in range(0, len(xs), n)]`),
    ] });

  add({ id: 113, title: 'Warehouse Picking', level: 'Advanced', minutes: 80, tags: ['logistics', 'BFS', 'sorting'],
    brief: 'A warehouse floor is a grid of strings: <code>"."</code> floor, <code>"#"</code> shelf. Pickers move up/down/left/right on floor cells.',
    tasks: [
      t('Walk distance', 'Return the shortest walking distance between two floor cells (row, col), or -1.', 'walk', 'def walk(grid, start, goal):',
        [['["...", ".#.", "..."], (0, 0), (2, 2)', '4'], ['[".#", "#."], (0, 0), (1, 1)', '-1'], ['["."], (0, 0), (0, 0)', '0']], 'BFS.',
        S`from collections import deque

def walk(grid, start, goal):
    start, goal = tuple(start), tuple(goal)
    q, seen = deque([(start, 0)]), {start}
    while q:
        (r, c), d = q.popleft()
        if (r, c) == goal:
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]) and grid[nr][nc] == "." and (nr, nc) not in seen:
                seen.add((nr, nc))
                q.append(((nr, nc), d + 1))
    return -1`),
      t('Pick list order', 'Items are <code>(sku, aisle, shelf)</code>. Sort by aisle ascending; within odd aisles shelf ascending, within even aisles shelf descending (serpentine). Return skus.', 'pick_order', 'def pick_order(items):',
        [['[("a", 2, 1), ("b", 1, 5), ("c", 1, 2), ("d", 2, 9)]', '["c", "b", "d", "a"]'], ['[]', '[]']], 'Sort key: <code>(aisle, shelf if aisle % 2 else -shelf)</code>.',
        S`def pick_order(items):
    return [s for s, a, sh in sorted(items, key=lambda it: (it[1], it[2] if it[1] % 2 else -it[2]))]`),
      t('Batch orders', 'Group orders (each a list of skus) into batches whose total item count ≤ <code>max_items</code>, preserving order, starting a new batch when the next order wouldn\'t fit. Return list of batches of order indexes.', 'batch_orders', 'def batch_orders(orders, max_items):',
        [['[["a", "b"], ["c"], ["d", "e", "f"], ["g"]], 3', '[[0, 1], [2], [3]]'], ['[], 5', '[]']], 'Running count of items in current batch.',
        S`def batch_orders(orders, max_items):
    batches, cur, size = [], [], 0
    for i, o in enumerate(orders):
        if cur and size + len(o) > max_items:
            batches.append(cur)
            cur, size = [], 0
        cur.append(i)
        size += len(o)
    if cur:
        batches.append(cur)
    return batches`),
      t('Tour length', 'Starting at <code>start</code>, visit the given floor cells in order and return to start. Sum the BFS distances; -1 if any leg is unreachable.', 'tour_length', 'def tour_length(grid, start, stops):',
        [['["....", ".##.", "...."], (0, 0), [(2, 3), (0, 3)]', '10'], ['["..", ".."], (0, 0), []', '0']], 'Reuse your BFS from task 1.',
        S`from collections import deque

def _walk(grid, a, b):
    q, seen = deque([(a, 0)]), {a}
    while q:
        (r, c), d = q.popleft()
        if (r, c) == b:
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]) and grid[nr][nc] == "." and (nr, nc) not in seen:
                seen.add((nr, nc))
                q.append(((nr, nc), d + 1))
    return -1

def tour_length(grid, start, stops):
    path = [tuple(start)] + [tuple(s) for s in stops] + [tuple(start)]
    total = 0
    for a, b in zip(path, path[1:]):
        d = _walk(grid, a, b)
        if d < 0:
            return -1
        total += d
    return total`),
    ] });

  add({ id: 114, title: 'Aircraft Weight & Balance', level: 'Advanced', minutes: 80, tags: ['aviation', 'physics', 'validation'],
    brief: 'Loading items are <code>(name, weight_kg, arm_m)</code> where arm is distance from the datum. Moment = weight × arm; CG = Σmoment / Σweight.',
    tasks: [
      t('Totals', 'Return <code>(total_weight, total_moment)</code> rounded to 2 dp.', 'totals', 'def totals(items):',
        [['[("empty", 1000, 2.0), ("pilot", 80, 1.5)]', '(1080, 2120.0)'], ['[]', '(0, 0)']], 'Two sums.',
        S`def totals(items):
    return (round(sum(w for _, w, _ in items), 2), round(sum(w * a for _, w, a in items), 2))`),
      t('Centre of gravity', 'Return CG in metres rounded to 3 dp (None if total weight is 0).', 'cg', 'def cg(items):',
        [['[("empty", 1000, 2.0), ("pilot", 80, 1.5)]', '1.963'], ['[]', 'None']], 'moment / weight',
        S`def cg(items):
    w = sum(x for _, x, _ in items)
    if w == 0:
        return None
    return round(sum(x * a for _, x, a in items) / w, 3)`),
      t('Within limits', 'Return True if total weight ≤ <code>max_weight</code> and <code>cg_min ≤ CG ≤ cg_max</code>.', 'within_limits', 'def within_limits(items, max_weight, cg_min, cg_max):',
        [['[("e", 1000, 2.0), ("p", 80, 1.5)], 1100, 1.9, 2.1', 'True'], ['[("e", 1000, 2.0), ("p", 80, 1.5)], 1050, 1.9, 2.1', 'False'], ['[("e", 1000, 2.0), ("cargo", 300, 3.0)], 2000, 1.9, 2.1', 'False']], 'Combine both checks.',
        S`def within_limits(items, max_weight, cg_min, cg_max):
    w = sum(x for _, x, _ in items)
    if w == 0 or w > max_weight:
        return False
    c = sum(x * a for _, x, a in items) / w
    return cg_min <= c <= cg_max`),
      t('After fuel burn', 'Fuel is the item named <code>"fuel"</code>. Return the CG (3 dp) after burning <code>burn_kg</code> (fuel can\'t go below 0).', 'cg_after_burn', 'def cg_after_burn(items, burn_kg):',
        [['[("e", 1000, 2.0), ("fuel", 200, 2.5)], 100', '2.045'], ['[("e", 1000, 2.0), ("fuel", 50, 2.5)], 999', '2.0']], 'Rebuild the item list with reduced fuel weight.',
        S`def cg_after_burn(items, burn_kg):
    new = [(n, max(0, w - burn_kg) if n == "fuel" else w, a) for n, w, a in items]
    w = sum(x for _, x, _ in new)
    return round(sum(x * a for _, x, a in new) / w, 3)`),
    ] });

  add({ id: 115, title: 'Event Scheduler', level: 'Advanced', minutes: 85, tags: ['datetime', 'intervals', 'scheduling'],
    brief: 'Events are <code>(name, "HH:MM", "HH:MM")</code> start/end on one day. End is exclusive.',
    tasks: [
      t('To minutes', 'Convert <code>"HH:MM"</code> to minutes after midnight.', 'to_minutes', 'def to_minutes(hhmm):',
        [['"00:00"', '0'], ['"09:30"', '570'], ['"23:59"', '1439']], 'split(":")',
        S`def to_minutes(hhmm):
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)`),
      t('Conflicts', 'Return sorted list of name pairs <code>(a, b)</code> with a &lt; b alphabetically for events that overlap.', 'conflicts', 'def conflicts(events):',
        [['[("standup", "09:00", "09:15"), ("review", "09:10", "10:00"), ("lunch", "12:00", "13:00")]', '[("review", "standup")]'], ['[("a", "09:00", "10:00"), ("b", "10:00", "11:00")]', '[]']], 'Overlap if start1 &lt; end2 and start2 &lt; end1.',
        S`def conflicts(events):
    m = lambda s: int(s[:2]) * 60 + int(s[3:])
    out = []
    for i in range(len(events)):
        for j in range(i + 1, len(events)):
            a, b = events[i], events[j]
            if m(a[1]) < m(b[2]) and m(b[1]) < m(a[2]):
                out.append(tuple(sorted((a[0], b[0]))))
    return sorted(out)`),
      t('Free slots', 'Given events and a working day <code>day_start</code>–<code>day_end</code>, return free gaps of at least <code>min_len</code> minutes as <code>("HH:MM", "HH:MM")</code>.', 'free_slots', 'def free_slots(events, day_start, day_end, min_len):',
        [['[("a", "09:30", "10:00"), ("b", "11:00", "12:30"), ("c", "11:30", "12:00")], "09:00", "13:00", 30', '[("09:00", "09:30"), ("10:00", "11:00"), ("12:30", "13:00")]'], ['[], "09:00", "10:00", 90', '[]']],
        'Sort and merge busy intervals, then walk the gaps.',
        S`def free_slots(events, day_start, day_end, min_len):
    m = lambda s: int(s[:2]) * 60 + int(s[3:])
    f = lambda x: f"{x // 60:02d}:{x % 60:02d}"
    busy = sorted((m(s), m(e)) for _, s, e in events)
    out, cur = [], m(day_start)
    for s, e in busy:
        if s - cur >= min_len:
            out.append((f(cur), f(s)))
        cur = max(cur, e)
    if m(day_end) - cur >= min_len:
        out.append((f(cur), day_end))
    return out`),
      t('Rooms needed', 'Minimum rooms to host all events.', 'rooms_needed', 'def rooms_needed(events):',
        [['[("a", "09:00", "10:00"), ("b", "09:30", "10:30"), ("c", "10:00", "11:00")]', '2'], ['[]', '0']], 'Sweep line over +1 / -1 events (ends before starts at the same time).',
        S`def rooms_needed(events):
    m = lambda s: int(s[:2]) * 60 + int(s[3:])
    points = []
    for _, s, e in events:
        points.append((m(s), 1))
        points.append((m(e), -1))
    cur = best = 0
    for _, delta in sorted(points):
        cur += delta
        best = max(best, cur)
    return best`),
    ] });

  add({ id: 116, title: 'Mini Key-Value Store', level: 'Advanced', minutes: 90, tags: ['classes', 'transactions', 'design'],
    brief: 'Build an in-memory key-value store like a tiny Redis, step by step. Each task is a complete class.',
    tasks: [
      tc('Basic store', '<code>KV()</code> with <code>set(k, v)</code>, <code>get(k)</code> (None if missing), <code>delete(k)</code> (returns True if it existed) and <code>count(v)</code> (number of keys holding value v).',
        'class KV:\n    def __init__(self):\n        pass\n',
        [['(lambda s: (s.set("a", 1), s.set("b", 1), s.count(1), s.get("a"), s.delete("a"), s.delete("a"), s.get("a"), s.count(1)))(KV())', '(None, None, 2, 1, True, False, None, 1)'], ['KV().get("missing")', 'None']],
        'A dict; count with a comprehension (or keep a reverse counter).',
        S`class KV:
    def __init__(self):
        self.data = {}

    def set(self, k, v):
        self.data[k] = v

    def get(self, k):
        return self.data.get(k)

    def delete(self, k):
        return self.data.pop(k, None) is not None

    def count(self, v):
        return sum(1 for x in self.data.values() if x == v)`),
      tc('Transactions', 'Add <code>begin()</code>, <code>rollback()</code> and <code>commit()</code>. Transactions can be nested; rollback undoes only the innermost open one; commit applies all open ones. rollback/commit with no transaction return <code>"NO TRANSACTION"</code>, otherwise None.',
        'class KV:\n    def __init__(self):\n        pass\n',
        [['(lambda s: (s.set("a", 10), s.begin(), s.set("a", 20), s.begin(), s.set("a", 30), s.rollback(), s.get("a"), s.rollback(), s.get("a"), s.rollback()))(KV())', '(None, None, None, None, None, None, 20, None, 10, "NO TRANSACTION")'],
         ['(lambda s: (s.begin(), s.set("x", 1), s.begin(), s.delete("x"), s.commit(), s.get("x"), s.rollback()))(KV())', '(None, None, None, True, None, None, "NO TRANSACTION")']],
        'Keep a stack of snapshots (copies of the dict) taken at each begin().',
        S`class KV:
    def __init__(self):
        self.data = {}
        self.snapshots = []

    def set(self, k, v):
        self.data[k] = v

    def get(self, k):
        return self.data.get(k)

    def delete(self, k):
        return self.data.pop(k, None) is not None

    def begin(self):
        self.snapshots.append(dict(self.data))

    def rollback(self):
        if not self.snapshots:
            return "NO TRANSACTION"
        self.data = self.snapshots.pop()

    def commit(self):
        if not self.snapshots:
            return "NO TRANSACTION"
        self.snapshots.clear()`),
      tc('Expiring keys', '<code>TTLStore()</code> with <code>set(k, v, now, ttl=None)</code> and <code>get(k, now)</code>. A key with ttl expires when <code>now ≥ set_time + ttl</code> (get returns None). <code>size(now)</code> returns the number of live keys.',
        'class TTLStore:\n    def __init__(self):\n        pass\n',
        [['(lambda s: (s.set("a", 1, 0, ttl=5), s.set("b", 2, 0), s.get("a", 4), s.get("a", 5), s.size(5), s.get("b", 999)))(TTLStore())', '(None, None, 1, None, 1, 2)'], ['(lambda s: (s.set("k", 1, 10, ttl=0), s.get("k", 10), s.size(10)))(TTLStore())', '(None, None, 0)']],
        'Store (value, expires_at or None).',
        S`class TTLStore:
    def __init__(self):
        self.data = {}

    def set(self, k, v, now, ttl=None):
        self.data[k] = (v, None if ttl is None else now + ttl)

    def _alive(self, k, now):
        v, exp = self.data[k]
        return exp is None or now < exp

    def get(self, k, now):
        if k in self.data and self._alive(k, now):
            return self.data[k][0]
        return None

    def size(self, now):
        return sum(1 for k in self.data if self._alive(k, now))`),
    ] });

  add({ id: 117, title: 'Graph Route Planner', level: 'Advanced', minutes: 90, tags: ['graphs', 'Dijkstra', 'logistics'],
    brief: 'Road segments are <code>(a, b, km)</code> and are two-way. Build a route planner.',
    tasks: [
      t('Adjacency list', 'Return <code>{node: sorted list of (neighbour, km)}</code>.', 'build_graph', 'def build_graph(roads):',
        [['[("A", "B", 5), ("B", "C", 2)]', '{"A": [("B", 5)], "B": [("A", 5), ("C", 2)], "C": [("B", 2)]}'], ['[]', '{}']], 'Add both directions, then sort each list.',
        S`def build_graph(roads):
    g = {}
    for a, b, km in roads:
        g.setdefault(a, []).append((b, km))
        g.setdefault(b, []).append((a, km))
    return {k: sorted(v) for k, v in g.items()}`),
      t('Fewest hops', 'Return the minimum number of road segments from start to goal (ignore km), or -1.', 'fewest_hops', 'def fewest_hops(roads, start, goal):',
        [['[("A", "B", 5), ("B", "C", 2), ("A", "C", 50)], "A", "C"', '1'], ['[("A", "B", 1)], "A", "Z"', '-1'], ['[], "A", "A"', '0']], 'BFS.',
        S`from collections import deque

def fewest_hops(roads, start, goal):
    g = {}
    for a, b, _ in roads:
        g.setdefault(a, []).append(b)
        g.setdefault(b, []).append(a)
    q, seen = deque([(start, 0)]), {start}
    while q:
        u, d = q.popleft()
        if u == goal:
            return d
        for v in g.get(u, []):
            if v not in seen:
                seen.add(v)
                q.append((v, d + 1))
    return -1`),
      t('Shortest path', 'Return <code>(km, [path of nodes])</code> for the shortest route, or <code>(None, [])</code> if unreachable.', 'shortest_route', 'def shortest_route(roads, start, goal):',
        [['[("A", "B", 5), ("B", "C", 2), ("A", "C", 50)], "A", "C"', '(7, ["A", "B", "C"])'], ['[("A", "B", 1)], "A", "Z"', '(None, [])']], 'Dijkstra while recording each node\'s predecessor; rebuild the path backwards.',
        S`import heapq

def shortest_route(roads, start, goal):
    g = {}
    for a, b, km in roads:
        g.setdefault(a, []).append((b, km))
        g.setdefault(b, []).append((a, km))
    dist, prev = {start: 0}, {}
    heap = [(0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if u == goal:
            break
        if d > dist[u]:
            continue
        for v, w in g.get(u, []):
            if d + w < dist.get(v, float("inf")):
                dist[v], prev[v] = d + w, u
                heapq.heappush(heap, (d + w, v))
    if goal not in dist:
        return (None, [])
    path = [goal]
    while path[-1] != start:
        path.append(prev[path[-1]])
    return (dist[goal], path[::-1])`),
    ] });

  add({ id: 118, title: 'Resilient API Client', level: 'Expert', minutes: 100, tags: ['retries', 'rate limiting', 'systems'],
    brief: 'You are hardening a client that calls a flaky service. All functions are pure (time is passed in) so they are testable.',
    tasks: [
      t('Backoff schedule', 'Return the wait (seconds) before each retry: <code>base × 2^attempt</code> capped at <code>cap</code>, for attempts 0..retries-1.', 'backoff', 'def backoff(base, cap, retries):',
        [['0.5, 5, 5', '[0.5, 1.0, 2.0, 4.0, 5]'], ['1, 100, 0', '[]']], 'min(cap, base * 2 ** i)',
        S`def backoff(base, cap, retries):
    return [min(cap, base * 2 ** i) for i in range(retries)]`),
      t('Retry runner', '<code>call_with_retry(responses, max_attempts)</code>: responses is a list of status codes the server will return in order. Retry on 429 and 5xx, stop on anything else. Return <code>(final_status, attempts_used)</code>.', 'call_with_retry', 'def call_with_retry(responses, max_attempts):',
        [['[503, 500, 200], 5', '(200, 3)'], ['[503, 503, 503], 2', '(503, 2)'], ['[404, 200], 3', '(404, 1)'], ['[429, 201], 3', '(201, 2)']], 'Loop over min(len, max_attempts) responses.',
        S`def call_with_retry(responses, max_attempts):
    status, attempts = None, 0
    for status in responses[:max_attempts]:
        attempts += 1
        if not (status == 429 or 500 <= status < 600):
            break
    return (status, attempts)`),
      tc('Sliding window limiter', '<code>WindowLimiter(limit, window)</code>: <code>allow(t)</code> returns True if fewer than <code>limit</code> calls were allowed in the half-open window <code>(t − window, t]</code>, and records the call.',
        'class WindowLimiter:\n    def __init__(self, limit, window):\n        pass\n\n    def allow(self, t):\n        pass\n',
        [['(lambda r: [r.allow(t) for t in [1, 2, 3, 3.5, 11, 12]])(WindowLimiter(3, 10))', '[True, True, True, False, True, True]'], ['(lambda r: [r.allow(t) for t in [0, 0, 1]])(WindowLimiter(1, 1))', '[True, False, True]']],
        'A deque of accepted timestamps; drop those ≤ t − window.',
        S`from collections import deque

class WindowLimiter:
    def __init__(self, limit, window):
        self.limit, self.window = limit, window
        self.calls = deque()

    def allow(self, t):
        while self.calls and self.calls[0] <= t - self.window:
            self.calls.popleft()
        if len(self.calls) < self.limit:
            self.calls.append(t)
            return True
        return False`),
      tc('Circuit breaker', '<code>Breaker(threshold, cooldown)</code>. <code>record(ok, t)</code> reports a call result; <code>state(t)</code> returns <code>"closed"</code>, <code>"open"</code> or <code>"half-open"</code>. It opens after <code>threshold</code> consecutive failures; after <code>cooldown</code> seconds it is half-open; a success then closes it (resetting failures), a failure re-opens it from that time.',
        'class Breaker:\n    def __init__(self, threshold, cooldown):\n        pass\n\n    def record(self, ok, t):\n        pass\n\n    def state(self, t):\n        pass\n',
        [['(lambda b: (b.record(False, 0), b.state(0), b.record(False, 1), b.state(1), b.state(5), b.state(11), b.record(True, 11), b.state(11)))(Breaker(2, 10))', '(None, "closed", None, "open", "open", "half-open", None, "closed")'],
         ['(lambda b: (b.record(False, 0), b.state(3), b.record(False, 3), b.state(3), b.state(4)))(Breaker(1, 3))', '(None, "half-open", None, "open", "open")']],
        'Track consecutive failures and the time it opened.',
        S`class Breaker:
    def __init__(self, threshold, cooldown):
        self.threshold, self.cooldown = threshold, cooldown
        self.failures = 0
        self.opened_at = None

    def state(self, t):
        if self.opened_at is None:
            return "closed"
        return "half-open" if t - self.opened_at >= self.cooldown else "open"

    def record(self, ok, t):
        if ok:
            self.failures = 0
            self.opened_at = None
            return
        if self.state(t) == "half-open":
            self.opened_at = t
            return
        self.failures += 1
        if self.failures >= self.threshold:
            self.opened_at = t`),
    ] });

  add({ id: 119, title: 'Expression Engine', level: 'Expert', minutes: 110, tags: ['parsing', 'compilers', 'stack'],
    brief: 'Build a small calculator the way compilers do: tokenize → convert to Reverse Polish Notation (shunting-yard) → evaluate.',
    tasks: [
      t('Tokenizer', 'Split an expression into tokens: numbers (int or decimal, as strings), operators <code>+ - * / ^</code>, and parentheses. Ignore spaces.', 'tokenize', 'def tokenize(expr):',
        [['"3 + 4.5*(2 - 1)"', '["3", "+", "4.5", "*", "(", "2", "-", "1", ")"]'], ['"2^3"', '["2", "^", "3"]'], ['""', '[]']], S`<code>re.findall(r"\d+(?:\.\d+)?|[-+*/^()]", expr)</code>`,
        S`import re

def tokenize(expr):
    return re.findall(r"\d+(?:\.\d+)?|[-+*/^()]", expr)`),
      t('To RPN', 'Convert a token list to RPN with shunting-yard. Precedence: <code>^</code> 3 (right-assoc), <code>* /</code> 2, <code>+ -</code> 1 (left-assoc).', 'to_rpn', 'def to_rpn(tokens):',
        [['["3", "+", "4", "*", "2"]', '["3", "4", "2", "*", "+"]'], ['["(", "1", "+", "2", ")", "*", "3"]', '["1", "2", "+", "3", "*"]'], ['["2", "^", "3", "^", "2"]', '["2", "3", "2", "^", "^"]'], ['["8", "-", "3", "-", "2"]', '["8", "3", "-", "2", "-"]']],
        'Pop operators while the top has higher precedence, or equal precedence and the current op is left-associative.',
        S`def to_rpn(tokens):
    prec = {"+": 1, "-": 1, "*": 2, "/": 2, "^": 3}
    out, ops = [], []
    for t in tokens:
        if t in prec:
            while ops and ops[-1] in prec and (prec[ops[-1]] > prec[t] or (prec[ops[-1]] == prec[t] and t != "^")):
                out.append(ops.pop())
            ops.append(t)
        elif t == "(":
            ops.append(t)
        elif t == ")":
            while ops[-1] != "(":
                out.append(ops.pop())
            ops.pop()
        else:
            out.append(t)
    while ops:
        out.append(ops.pop())
    return out`),
      t('Evaluate RPN', 'Evaluate RPN tokens to a float. Division by zero raises ZeroDivisionError.', 'eval_rpn', 'def eval_rpn(rpn):',
        [['["3", "4", "2", "*", "+"]', '11.0'], ['["2", "3", "2", "^", "^"]', '512.0'], ['["1", "4", "/"]', '0.25']], 'Stack; pop b then a; push a op b.',
        S`def eval_rpn(rpn):
    st = []
    for t in rpn:
        if t in "+-*/^":
            b, a = st.pop(), st.pop()
            if t == "+":
                st.append(a + b)
            elif t == "-":
                st.append(a - b)
            elif t == "*":
                st.append(a * b)
            elif t == "/":
                st.append(a / b)
            else:
                st.append(a ** b)
        else:
            st.append(float(t))
    return st[0]`),
      t('Calculator', 'Put it together: <code>calc(expr)</code> returns the float result (rounded to 6 dp).', 'calc', 'def calc(expr):',
        [['"3 + 4 * 2 / (1 - 5) ^ 2 ^ 3"', '3.000122'], ['"10/4"', '2.5'], ['"(2+3)*(4-1)"', '15.0']], 'Copy the three functions into this task and chain them.',
        S`import re

def calc(expr):
    tokens = re.findall(r"\d+(?:\.\d+)?|[-+*/^()]", expr)
    prec = {"+": 1, "-": 1, "*": 2, "/": 2, "^": 3}
    out, ops = [], []
    for t in tokens:
        if t in prec:
            while ops and ops[-1] in prec and (prec[ops[-1]] > prec[t] or (prec[ops[-1]] == prec[t] and t != "^")):
                out.append(ops.pop())
            ops.append(t)
        elif t == "(":
            ops.append(t)
        elif t == ")":
            while ops[-1] != "(":
                out.append(ops.pop())
            ops.pop()
        else:
            out.append(t)
    out += ops[::-1]
    st = []
    for t in out:
        if t in prec:
            b, a = st.pop(), st.pop()
            st.append(a + b if t == "+" else a - b if t == "-" else a * b if t == "*" else a / b if t == "/" else a ** b)
        else:
            st.append(float(t))
    return round(st[0], 6)`),
    ] });

  add({ id: 120, title: 'Capstone: Fleet Telemetry Pipeline', level: 'Expert', minutes: 120, tags: ['json', 'validation', 'anomaly detection'],
    brief: 'Delivery vehicles stream JSON lines like <code>{"vid": "T1", "ts": 1000, "speed": 54.2, "fuel": 63.0}</code> (ts in seconds). Build the ingestion pipeline.',
    tasks: [
      t('Validate records', 'Parse JSON lines and keep only valid records: all four keys present, vid a non-empty str, ts an int ≥ 0, 0 ≤ speed ≤ 200, 0 ≤ fuel ≤ 100 (numbers). Return <code>(valid_records, rejected_count)</code>.', 'validate', 'def validate(lines):',
        [['[\'{"vid": "T1", "ts": 0, "speed": 50, "fuel": 90}\', \'{"vid": "T1", "ts": 10, "speed": 250, "fuel": 90}\', \'not json\', \'{"vid": "", "ts": 1, "speed": 1, "fuel": 1}\']', '([{"vid": "T1", "ts": 0, "speed": 50, "fuel": 90}], 3)'], ['[]', '([], 0)'], ['[\'{"vid": "A", "ts": true, "speed": 1, "fuel": 1}\']', '([], 1)']],
        '<code>json.loads</code> in try/except, then check each field. Note: bool is a subclass of int.',
        S`import json

def validate(lines):
    good, bad = [], 0
    for line in lines:
        try:
            r = json.loads(line)
            num = lambda x: isinstance(x, (int, float)) and not isinstance(x, bool)
            ok = (isinstance(r, dict) and set(r) >= {"vid", "ts", "speed", "fuel"}
                  and isinstance(r["vid"], str) and r["vid"]
                  and isinstance(r["ts"], int) and not isinstance(r["ts"], bool) and r["ts"] >= 0
                  and num(r["speed"]) and 0 <= r["speed"] <= 200
                  and num(r["fuel"]) and 0 <= r["fuel"] <= 100)
        except (ValueError, TypeError):
            ok = False
        if ok:
            good.append(r)
        else:
            bad += 1
    return good, bad`),
      t('Per-vehicle summary', 'From valid records return <code>{vid: {"points": n, "avg_speed": x, "fuel_used": y}}</code> where fuel_used = first fuel − last fuel by ts (2 dp both).', 'summarize', 'def summarize(records):',
        [['[{"vid": "T1", "ts": 10, "speed": 60, "fuel": 80}, {"vid": "T1", "ts": 0, "speed": 40, "fuel": 90}, {"vid": "T2", "ts": 5, "speed": 30, "fuel": 50}]', '{"T1": {"points": 2, "avg_speed": 50.0, "fuel_used": 10.0}, "T2": {"points": 1, "avg_speed": 30.0, "fuel_used": 0.0}}'], ['[]', '{}']],
        'Group, then sort each group by ts.',
        S`def summarize(records):
    groups = {}
    for r in records:
        groups.setdefault(r["vid"], []).append(r)
    out = {}
    for vid, rs in groups.items():
        rs.sort(key=lambda r: r["ts"])
        out[vid] = {"points": len(rs),
                    "avg_speed": round(sum(r["speed"] for r in rs) / len(rs), 2),
                    "fuel_used": round(rs[0]["fuel"] - rs[-1]["fuel"], 2)}
    return out`),
      t('Distance travelled', 'Estimate km per vehicle with the trapezoid rule: for consecutive points, (speed₁ + speed₂)/2 km/h × Δt hours. Round 3 dp.', 'distance_km', 'def distance_km(records):',
        [['[{"vid": "T1", "ts": 0, "speed": 60, "fuel": 1}, {"vid": "T1", "ts": 3600, "speed": 60, "fuel": 1}, {"vid": "T1", "ts": 5400, "speed": 0, "fuel": 1}]', '{"T1": 75.0}'], ['[{"vid": "X", "ts": 0, "speed": 9, "fuel": 1}]', '{"X": 0.0}']],
        'Δt in hours = (ts₂ − ts₁) / 3600.',
        S`def distance_km(records):
    groups = {}
    for r in records:
        groups.setdefault(r["vid"], []).append(r)
    out = {}
    for vid, rs in groups.items():
        rs.sort(key=lambda r: r["ts"])
        km = sum((a["speed"] + b["speed"]) / 2 * (b["ts"] - a["ts"]) / 3600 for a, b in zip(rs, rs[1:]))
        out[vid] = round(km, 3)
    return out`),
      t('Anomalies', 'Flag fuel anomalies: a drop of more than <code>max_drop</code> percentage points between consecutive points of the same vehicle (possible theft/leak), or any fuel increase of more than 5 points that is <b>not</b> at speed 0 (refuelling only happens while parked). Return sorted list of <code>(vid, ts)</code> of the later point.', 'fuel_anomalies', 'def fuel_anomalies(records, max_drop):',
        [['[{"vid": "T1", "ts": 0, "speed": 50, "fuel": 80}, {"vid": "T1", "ts": 60, "speed": 50, "fuel": 60}, {"vid": "T1", "ts": 120, "speed": 0, "fuel": 95}, {"vid": "T1", "ts": 180, "speed": 40, "fuel": 94}, {"vid": "T1", "ts": 240, "speed": 40, "fuel": 100}], 10', '[("T1", 60), ("T1", 240)]'], ['[], 10', '[]']],
        'Pairwise compare after sorting by ts per vehicle.',
        S`def fuel_anomalies(records, max_drop):
    groups = {}
    for r in records:
        groups.setdefault(r["vid"], []).append(r)
    out = []
    for vid, rs in groups.items():
        rs.sort(key=lambda r: r["ts"])
        for a, b in zip(rs, rs[1:]):
            change = b["fuel"] - a["fuel"]
            if -change > max_drop or (change > 5 and b["speed"] != 0):
                out.append((vid, b["ts"]))
    return sorted(out)`),
    ] });

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PY_PROJECTS = P;
})(this);
