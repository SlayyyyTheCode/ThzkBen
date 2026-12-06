/*
 * Python question bank. Fields:
 *  id, title, difficulty, tags, prompt (HTML), hint, solution,
 *  fn + sig : function name and signature line -> tests are [argsSource, expectedSource]
 *  starter  : optional custom starter (for classes) -> tests are [expressionSource, expectedSource]
 *  unordered: compare list results ignoring order.
 * Tests may call _raises(lambda: ..., ValueError) to check exceptions.
 */
(function (root) {
  const Q = [];
  const S = String.raw;
  const add = (o) => Q.push(Object.assign({ unordered: false, tags: [] }, o));

  /* ============================ EASY (1-35) ============================ */
  add({ id: 1, title: 'Hello, Function', difficulty: 'Easy', tags: ['functions', 'f-strings'],
    prompt: 'Write <code>greet(name)</code> that returns <code>"Hello, &lt;name&gt;!"</code>.',
    fn: 'greet', sig: 'def greet(name):',
    tests: [['"Ben"', '"Hello, Ben!"'], ['"World"', '"Hello, World!"'], ['""', '"Hello, !"']],
    hint: 'f-strings: <code>f"Hello, {name}!"</code>. Remember to <b>return</b>, not print.',
    solution: S`def greet(name):
    return f"Hello, {name}!"` });

  add({ id: 2, title: 'Add It Up', difficulty: 'Easy', tags: ['loops', 'lists'],
    prompt: 'Return the sum of a list of numbers. An empty list sums to 0.',
    fn: 'total', sig: 'def total(nums):',
    tests: [['[1, 2, 3]', '6'], ['[]', '0'], ['[-5, 5, 10]', '10'], ['[2.5, 2.5]', '5.0']],
    hint: 'Loop with a running total, or use the built-in <code>sum()</code>.',
    solution: S`def total(nums):
    result = 0
    for n in nums:
        result += n
    return result` });

  add({ id: 3, title: 'Even Steven', difficulty: 'Easy', tags: ['operators', 'bool'],
    prompt: 'Return <code>True</code> if <code>n</code> is even, else <code>False</code>.',
    fn: 'is_even', sig: 'def is_even(n):',
    tests: [['4', 'True'], ['7', 'False'], ['0', 'True'], ['-2', 'True']],
    hint: 'The modulo operator <code>%</code> gives the remainder.',
    solution: S`def is_even(n):
    return n % 2 == 0` });

  add({ id: 4, title: 'Biggest of Three', difficulty: 'Easy', tags: ['if/else'],
    prompt: 'Return the largest of three numbers <b>without</b> using <code>max()</code>.',
    fn: 'max3', sig: 'def max3(a, b, c):',
    tests: [['1, 2, 3', '3'], ['9, 2, 3', '9'], ['4, 8, 1', '8'], ['5, 5, 5', '5'], ['-1, -7, -3', '-1']],
    hint: 'Start with <code>best = a</code>, then compare against b and c.',
    solution: S`def max3(a, b, c):
    best = a
    if b > best:
        best = b
    if c > best:
        best = c
    return best` });

  add({ id: 5, title: 'Celsius to Fahrenheit', difficulty: 'Easy', tags: ['arithmetic'],
    prompt: 'Convert Celsius to Fahrenheit: F = C × 9/5 + 32.',
    fn: 'c_to_f', sig: 'def c_to_f(c):',
    tests: [['0', '32.0'], ['100', '212.0'], ['-40', '-40.0'], ['37', '98.6']],
    hint: '<code>/</code> always returns a float in Python 3.',
    solution: S`def c_to_f(c):
    return c * 9 / 5 + 32` });

  add({ id: 6, title: 'Vowel Counter', difficulty: 'Easy', tags: ['strings', 'loops'],
    prompt: 'Count the vowels (a, e, i, o, u — upper or lower case) in a string.',
    fn: 'count_vowels', sig: 'def count_vowels(s):',
    tests: [['"hello"', '2'], ['"AEIOU"', '5'], ['"rhythm"', '0'], ['""', '0']],
    hint: '<code>s.lower()</code> then check <code>ch in "aeiou"</code>.',
    solution: S`def count_vowels(s):
    return sum(1 for ch in s.lower() if ch in "aeiou")` });

  add({ id: 7, title: 'Backwards', difficulty: 'Easy', tags: ['strings', 'slicing'],
    prompt: 'Return the string reversed.',
    fn: 'reverse', sig: 'def reverse(s):',
    tests: [['"abc"', '"cba"'], ['""', '""'], ['"racecar"', '"racecar"'], ['"Hello World"', '"dlroW olleH"']],
    hint: 'Slicing with a negative step: <code>s[::-1]</code>.',
    solution: S`def reverse(s):
    return s[::-1]` });

  add({ id: 8, title: 'Palindrome Check', difficulty: 'Easy', tags: ['strings'],
    prompt: 'Return <code>True</code> if the string reads the same forwards and backwards, ignoring case and any character that is not a letter or digit.',
    fn: 'is_palindrome', sig: 'def is_palindrome(s):',
    tests: [['"Racecar"', 'True'], ['"A man, a plan, a canal: Panama"', 'True'], ['"hello"', 'False'], ['""', 'True']],
    hint: 'Clean first: <code>"".join(ch.lower() for ch in s if ch.isalnum())</code>.',
    solution: S`def is_palindrome(s):
    clean = "".join(ch.lower() for ch in s if ch.isalnum())
    return clean == clean[::-1]` });

  add({ id: 9, title: 'FizzBuzz', difficulty: 'Easy', tags: ['loops', 'classic'],
    prompt: 'Return a list of strings for 1..n: <code>"Fizz"</code> for multiples of 3, <code>"Buzz"</code> for multiples of 5, <code>"FizzBuzz"</code> for both, otherwise the number as a string.',
    fn: 'fizzbuzz', sig: 'def fizzbuzz(n):',
    tests: [['5', '["1", "2", "Fizz", "4", "Buzz"]'], ['15', '["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"]'], ['0', '[]']],
    hint: 'Check the "both" case first.',
    solution: S`def fizzbuzz(n):
    out = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            out.append("FizzBuzz")
        elif i % 3 == 0:
            out.append("Fizz")
        elif i % 5 == 0:
            out.append("Buzz")
        else:
            out.append(str(i))
    return out` });

  add({ id: 10, title: 'Factorial', difficulty: 'Easy', tags: ['loops'],
    prompt: 'Return n! (n factorial). 0! is 1.',
    fn: 'factorial', sig: 'def factorial(n):',
    tests: [['0', '1'], ['1', '1'], ['5', '120'], ['10', '3628800']],
    hint: 'Multiply 1 × 2 × ... × n in a loop.',
    solution: S`def factorial(n):
    result = 1
    for i in range(2, n + 1):
        result *= i
    return result` });

  add({ id: 11, title: 'Average', difficulty: 'Easy', tags: ['lists', 'edge cases'],
    prompt: 'Return the average of a list as a float. Return <code>0.0</code> for an empty list.',
    fn: 'average', sig: 'def average(nums):',
    tests: [['[1, 2, 3, 4]', '2.5'], ['[]', '0.0'], ['[10]', '10.0']],
    hint: 'Guard against dividing by zero first.',
    solution: S`def average(nums):
    if not nums:
        return 0.0
    return sum(nums) / len(nums)` });

  add({ id: 12, title: 'Keep the Evens', difficulty: 'Easy', tags: ['list comprehension'],
    prompt: 'Return a new list with only the even numbers, in the original order.',
    fn: 'evens', sig: 'def evens(nums):',
    tests: [['[1, 2, 3, 4, 5, 6]', '[2, 4, 6]'], ['[1, 3]', '[]'], ['[0, -2]', '[0, -2]']],
    hint: '<code>[n for n in nums if ...]</code>',
    solution: S`def evens(nums):
    return [n for n in nums if n % 2 == 0]` });

  add({ id: 13, title: 'Square Everything', difficulty: 'Easy', tags: ['list comprehension'],
    prompt: 'Return a list with each number squared.',
    fn: 'squares', sig: 'def squares(nums):',
    tests: [['[1, 2, 3]', '[1, 4, 9]'], ['[]', '[]'], ['[-3]', '[9]']],
    hint: '<code>n ** 2</code>',
    solution: S`def squares(nums):
    return [n ** 2 for n in nums]` });

  add({ id: 14, title: 'Word Count', difficulty: 'Easy', tags: ['strings', 'split'],
    prompt: 'Count the words in a sentence. Words are separated by any amount of whitespace.',
    fn: 'word_count', sig: 'def word_count(s):',
    tests: [['"the quick brown fox"', '4'], ['"  lots   of   spaces  "', '3'], ['""', '0']],
    hint: '<code>s.split()</code> with no argument splits on any whitespace and drops empties.',
    solution: S`def word_count(s):
    return len(s.split())` });

  add({ id: 15, title: 'Title Case', difficulty: 'Easy', tags: ['strings'],
    prompt: 'Capitalise the first letter of every word and lowercase the rest. Words are separated by single spaces.',
    fn: 'title_case', sig: 'def title_case(s):',
    tests: [['"hello world"', '"Hello World"'], ['"pYTHON rocks"', '"Python Rocks"'], ['""', '""']],
    hint: 'Split, apply <code>w.capitalize()</code>, join with <code>" "</code>.',
    solution: S`def title_case(s):
    return " ".join(w.capitalize() for w in s.split(" "))` });

  add({ id: 16, title: 'Min and Max', difficulty: 'Easy', tags: ['tuples'],
    prompt: 'Return a tuple <code>(smallest, largest)</code> from a non-empty list.',
    fn: 'min_max', sig: 'def min_max(nums):',
    tests: [['[3, 1, 4, 1, 5]', '(1, 5)'], ['[7]', '(7, 7)'], ['[-2, -9]', '(-9, -2)']],
    hint: 'Return two values separated by a comma: <code>return a, b</code>.',
    solution: S`def min_max(nums):
    return min(nums), max(nums)` });

  add({ id: 17, title: 'Count a Character', difficulty: 'Easy', tags: ['strings'],
    prompt: 'Count how many times character <code>ch</code> appears in <code>s</code> (case-sensitive).',
    fn: 'count_char', sig: 'def count_char(s, ch):',
    tests: [['"banana", "a"', '3'], ['"Banana", "b"', '0'], ['"", "x"', '0']],
    hint: 'Strings have a <code>.count()</code> method.',
    solution: S`def count_char(s, ch):
    return s.count(ch)` });

  add({ id: 18, title: 'Remove Duplicates', difficulty: 'Easy', tags: ['sets', 'lists'],
    prompt: 'Remove duplicates while <b>keeping the first occurrence order</b>.',
    fn: 'dedupe', sig: 'def dedupe(items):',
    tests: [['[3, 1, 3, 2, 1]', '[3, 1, 2]'], ['["a", "b", "a"]', '["a", "b"]'], ['[]', '[]']],
    hint: 'Track what you have seen in a set; a set alone loses the order.',
    solution: S`def dedupe(items):
    seen = set()
    out = []
    for x in items:
        if x not in seen:
            seen.add(x)
            out.append(x)
    return out` });

  add({ id: 19, title: 'Letter Grade', difficulty: 'Easy', tags: ['if/elif'],
    prompt: 'Return <code>"A"</code> for score ≥ 90, <code>"B"</code> ≥ 80, <code>"C"</code> ≥ 70, <code>"D"</code> ≥ 60, else <code>"F"</code>.',
    fn: 'grade', sig: 'def grade(score):',
    tests: [['95', '"A"'], ['80', '"B"'], ['79.9', '"C"'], ['60', '"D"'], ['12', '"F"']],
    hint: 'An if / elif chain from the highest grade down.',
    solution: S`def grade(score):
    if score >= 90:
        return "A"
    elif score >= 80:
        return "B"
    elif score >= 70:
        return "C"
    elif score >= 60:
        return "D"
    return "F"` });

  add({ id: 20, title: 'Digit Sum', difficulty: 'Easy', tags: ['math', 'loops'],
    prompt: 'Return the sum of the digits of a non-negative integer.',
    fn: 'digit_sum', sig: 'def digit_sum(n):',
    tests: [['123', '6'], ['0', '0'], ['9999', '36']],
    hint: 'Either convert to a string and sum <code>int(d)</code>, or use <code>% 10</code> and <code>// 10</code>.',
    solution: S`def digit_sum(n):
    return sum(int(d) for d in str(n))` });

  add({ id: 21, title: 'Leap Year', difficulty: 'Easy', tags: ['boolean logic'],
    prompt: 'A year is a leap year if divisible by 4, except years divisible by 100, unless also divisible by 400.',
    fn: 'is_leap', sig: 'def is_leap(year):',
    tests: [['2024', 'True'], ['1900', 'False'], ['2000', 'True'], ['2023', 'False']],
    hint: 'Combine conditions with <code>and</code> / <code>or</code>.',
    solution: S`def is_leap(year):
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)` });

  add({ id: 22, title: 'Menu Lookup', difficulty: 'Easy', tags: ['dicts'],
    prompt: 'Given a dict <code>menu</code> of item → price, return the price of <code>item</code>, or 0 if it is not on the menu.',
    fn: 'price_of', sig: 'def price_of(menu, item):',
    tests: [['{"tea": 3, "cake": 5}, "cake"', '5'], ['{"tea": 3}, "coffee"', '0'], ['{}, "x"', '0']],
    hint: '<code>dict.get(key, default)</code>',
    solution: S`def price_of(menu, item):
    return menu.get(item, 0)` });

  add({ id: 23, title: 'Merge Two Dicts', difficulty: 'Easy', tags: ['dicts'],
    prompt: 'Return a new dict containing all keys from <code>a</code> and <code>b</code>. When a key is in both, <code>b</code> wins. Do not modify the inputs.',
    fn: 'merge', sig: 'def merge(a, b):',
    tests: [['{"x": 1}, {"y": 2}', '{"x": 1, "y": 2}'], ['{"x": 1}, {"x": 9}', '{"x": 9}'], ['{}, {}', '{}']],
    hint: '<code>{**a, **b}</code> or <code>a | b</code> (Python 3.9+).',
    solution: S`def merge(a, b):
    return {**a, **b}` });

  add({ id: 24, title: 'Flip the Dictionary', difficulty: 'Easy', tags: ['dict comprehension'],
    prompt: 'Swap keys and values. Values are unique.',
    fn: 'invert', sig: 'def invert(d):',
    tests: [['{"a": 1, "b": 2}', '{1: "a", 2: "b"}'], ['{}', '{}']],
    hint: '<code>{v: k for k, v in d.items()}</code>',
    solution: S`def invert(d):
    return {v: k for k, v in d.items()}` });

  add({ id: 25, title: 'Character Frequency', difficulty: 'Easy', tags: ['dicts', 'counting'],
    prompt: 'Return a dict of character → count, ignoring spaces.',
    fn: 'char_freq', sig: 'def char_freq(s):',
    tests: [['"hello"', '{"h": 1, "e": 1, "l": 2, "o": 1}'], ['"a a"', '{"a": 2}'], ['""', '{}']],
    hint: '<code>counts[ch] = counts.get(ch, 0) + 1</code>, or <code>collections.Counter</code>.',
    solution: S`def char_freq(s):
    counts = {}
    for ch in s:
        if ch != " ":
            counts[ch] = counts.get(ch, 0) + 1
    return counts` });

  add({ id: 26, title: 'Runner-Up', difficulty: 'Easy', tags: ['lists', 'sets'],
    prompt: 'Return the second largest <b>distinct</b> value, or <code>None</code> if there isn\'t one.',
    fn: 'second_largest', sig: 'def second_largest(nums):',
    tests: [['[3, 1, 4, 4]', '3'], ['[5, 5]', 'None'], ['[]', 'None'], ['[-1, -2]', '-2']],
    hint: 'Remove duplicates with <code>set()</code>, then sort.',
    solution: S`def second_largest(nums):
    distinct = sorted(set(nums))
    return distinct[-2] if len(distinct) >= 2 else None` });

  add({ id: 27, title: 'Find the Index', difficulty: 'Easy', tags: ['loops', 'enumerate'],
    prompt: 'Return the index of the first occurrence of <code>target</code>, or -1 if absent.',
    fn: 'find_index', sig: 'def find_index(items, target):',
    tests: [['[5, 3, 7, 3], 3', '1'], ['[1, 2], 9', '-1'], ['[], 1', '-1']],
    hint: '<code>for i, x in enumerate(items):</code>',
    solution: S`def find_index(items, target):
    for i, x in enumerate(items):
        if x == target:
            return i
    return -1` });

  add({ id: 28, title: 'Friendly List', difficulty: 'Easy', tags: ['strings', 'join'],
    prompt: 'Join words in plain English: <code>[]</code> → <code>""</code>, <code>["a"]</code> → <code>"a"</code>, <code>["a","b"]</code> → <code>"a and b"</code>, <code>["a","b","c"]</code> → <code>"a, b and c"</code>.',
    fn: 'join_words', sig: 'def join_words(words):',
    tests: [['[]', '""'], ['["tea"]', '"tea"'], ['["tea", "cake"]', '"tea and cake"'], ['["a", "b", "c", "d"]', '"a, b, c and d"']],
    hint: 'Handle 0 and 1 items, then <code>", ".join(words[:-1]) + " and " + words[-1]</code>.',
    solution: S`def join_words(words):
    if not words:
        return ""
    if len(words) == 1:
        return words[0]
    return ", ".join(words[:-1]) + " and " + words[-1]` });

  add({ id: 29, title: 'Sign Counts', difficulty: 'Easy', tags: ['dicts'],
    prompt: 'Return <code>{"pos": ..., "neg": ..., "zero": ...}</code> counting positive, negative and zero values.',
    fn: 'sign_counts', sig: 'def sign_counts(nums):',
    tests: [['[1, -2, 0, 5]', '{"pos": 2, "neg": 1, "zero": 1}'], ['[]', '{"pos": 0, "neg": 0, "zero": 0}']],
    hint: 'Start with all three keys at 0.',
    solution: S`def sign_counts(nums):
    out = {"pos": 0, "neg": 0, "zero": 0}
    for n in nums:
        if n > 0:
            out["pos"] += 1
        elif n < 0:
            out["neg"] += 1
        else:
            out["zero"] += 1
    return out` });

  add({ id: 30, title: 'Safe Integer', difficulty: 'Easy', tags: ['exceptions'],
    prompt: 'Convert <code>s</code> to an int. If it can\'t be converted, return <code>default</code> (which defaults to 0).',
    fn: 'safe_int', sig: 'def safe_int(s, default=0):',
    tests: [['"42"', '42'], ['"abc"', '0'], ['"x", -1', '-1'], ['" 7 "', '7']],
    hint: '<code>try: ... except ValueError: ...</code>',
    solution: S`def safe_int(s, default=0):
    try:
        return int(s)
    except ValueError:
        return default` });

  add({ id: 31, title: 'Range Sum', difficulty: 'Easy', tags: ['range'],
    prompt: 'Return the sum of all integers from <code>a</code> to <code>b</code> inclusive (a ≤ b).',
    fn: 'sum_range', sig: 'def sum_range(a, b):',
    tests: [['1, 10', '55'], ['5, 5', '5'], ['-3, 3', '0']],
    hint: '<code>range(a, b + 1)</code> — the end of range is exclusive.',
    solution: S`def sum_range(a, b):
    return sum(range(a, b + 1))` });

  add({ id: 32, title: 'Truncate', difficulty: 'Easy', tags: ['strings', 'slicing'],
    prompt: 'If <code>s</code> is longer than <code>n</code> characters, cut it so the result is exactly n characters ending in <code>"..."</code>. Otherwise return it unchanged. (n ≥ 3)',
    fn: 'truncate', sig: 'def truncate(s, n):',
    tests: [['"Hello World", 8', '"Hello..."'], ['"Hi", 5', '"Hi"'], ['"abcdef", 6', '"abcdef"']],
    hint: '<code>s[:n - 3] + "..."</code>',
    solution: S`def truncate(s, n):
    if len(s) <= n:
        return s
    return s[:n - 3] + "..."` });

  add({ id: 33, title: 'Flatten One Level', difficulty: 'Easy', tags: ['nested loops'],
    prompt: 'Flatten a list of lists by one level.',
    fn: 'flatten', sig: 'def flatten(lists):',
    tests: [['[[1, 2], [3], []]', '[1, 2, 3]'], ['[]', '[]'], ['[["a"], ["b", "c"]]', '["a", "b", "c"]']],
    hint: 'Nested comprehension: <code>[x for sub in lists for x in sub]</code>.',
    solution: S`def flatten(lists):
    return [x for sub in lists for x in sub]` });

  add({ id: 34, title: 'Zip to Dict', difficulty: 'Easy', tags: ['zip', 'dicts'],
    prompt: 'Build a dict from a list of keys and a list of values. Extra items in the longer list are ignored.',
    fn: 'to_dict', sig: 'def to_dict(keys, values):',
    tests: [['["a", "b"], [1, 2]', '{"a": 1, "b": 2}'], ['["a", "b", "c"], [1]', '{"a": 1}'], ['[], []', '{}']],
    hint: '<code>dict(zip(keys, values))</code>',
    solution: S`def to_dict(keys, values):
    return dict(zip(keys, values))` });

  add({ id: 35, title: 'Sort by Length', difficulty: 'Easy', tags: ['sorting', 'key='],
    prompt: 'Sort words from shortest to longest. Words of the same length keep their original order.',
    fn: 'sort_by_length', sig: 'def sort_by_length(words):',
    tests: [['["ccc", "a", "bb"]', '["a", "bb", "ccc"]'], ['["xy", "ab", "z"]', '["z", "xy", "ab"]'], ['[]', '[]']],
    hint: '<code>sorted(words, key=len)</code> — Python\'s sort is stable.',
    solution: S`def sort_by_length(words):
    return sorted(words, key=len)` });

  /* ============================ MEDIUM (36-70) ============================ */
  add({ id: 36, title: 'Two Sum', difficulty: 'Medium', tags: ['dicts', 'classic'],
    prompt: 'Return indices <code>[i, j]</code> (i &lt; j) of the two numbers that add up to <code>target</code>. Exactly one answer exists. Aim for one pass.',
    fn: 'two_sum', sig: 'def two_sum(nums, target):',
    tests: [['[2, 7, 11, 15], 9', '[0, 1]'], ['[3, 2, 4], 6', '[1, 2]'], ['[3, 3], 6', '[0, 1]'], ['[1, 5, 9, 2], 11', '[2, 3]']],
    hint: 'Store each value\'s index in a dict; for each number check if <code>target - n</code> was seen.',
    solution: S`def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i` });

  add({ id: 37, title: 'Valid Brackets', difficulty: 'Medium', tags: ['stack', 'classic'],
    prompt: 'Return True if every bracket <code>()[]{}</code> is closed by the same type in the correct order. Other characters are ignored.',
    fn: 'is_valid', sig: 'def is_valid(s):',
    tests: [['"()[]{}"', 'True'], ['"([)]"', 'False'], ['"{[a+b]*(c)}"', 'True'], ['"(("', 'False'], ['""', 'True'], ['")"', 'False']],
    hint: 'Push opening brackets on a list (stack); on a closing bracket, the top must match.',
    solution: S`def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack` });

  add({ id: 38, title: 'Anagram?', difficulty: 'Medium', tags: ['sorting', 'Counter'],
    prompt: 'Return True if two words are anagrams (same letters, same counts), case-insensitive.',
    fn: 'is_anagram', sig: 'def is_anagram(a, b):',
    tests: [['"Listen", "Silent"', 'True'], ['"rat", "car"', 'False'], ['"aab", "abb"', 'False']],
    hint: '<code>sorted(a.lower()) == sorted(b.lower())</code>',
    solution: S`def is_anagram(a, b):
    return sorted(a.lower()) == sorted(b.lower())` });

  add({ id: 39, title: 'Group Anagrams', difficulty: 'Medium', tags: ['dicts', 'grouping'],
    prompt: 'Group words that are anagrams of each other. Sort words inside each group alphabetically, and sort the groups by their first word.',
    fn: 'group_anagrams', sig: 'def group_anagrams(words):',
    tests: [['["eat", "tea", "tan", "ate", "nat", "bat"]', '[["ate", "eat", "tea"], ["bat"], ["nat", "tan"]]'], ['[]', '[]'], ['["a"]', '[["a"]]']],
    hint: 'Use <code>"".join(sorted(word))</code> as a dict key.',
    solution: S`def group_anagrams(words):
    groups = {}
    for w in words:
        groups.setdefault("".join(sorted(w)), []).append(w)
    return sorted(sorted(g) for g in groups.values())` });

  add({ id: 40, title: 'Fibonacci', difficulty: 'Medium', tags: ['sequences'],
    prompt: 'Return the first n Fibonacci numbers starting <code>0, 1, 1, 2, ...</code>.',
    fn: 'fib', sig: 'def fib(n):',
    tests: [['0', '[]'], ['1', '[0]'], ['7', '[0, 1, 1, 2, 3, 5, 8]']],
    hint: 'Keep two variables: <code>a, b = b, a + b</code>.',
    solution: S`def fib(n):
    out, a, b = [], 0, 1
    for _ in range(n):
        out.append(a)
        a, b = b, a + b
    return out` });

  add({ id: 41, title: 'Is It Prime?', difficulty: 'Medium', tags: ['math'],
    prompt: 'Return True if n is prime. Check divisors only up to √n.',
    fn: 'is_prime', sig: 'def is_prime(n):',
    tests: [['2', 'True'], ['1', 'False'], ['97', 'True'], ['91', 'False'], ['7919', 'True'], ['0', 'False']],
    hint: '<code>i * i &lt;= n</code> as the loop condition.',
    solution: S`def is_prime(n):
    if n < 2:
        return False
    i = 2
    while i * i <= n:
        if n % i == 0:
            return False
        i += 1
    return True` });

  add({ id: 42, title: 'Sieve of Eratosthenes', difficulty: 'Medium', tags: ['algorithms'],
    prompt: 'Return all primes ≤ n using a sieve.',
    fn: 'primes_up_to', sig: 'def primes_up_to(n):',
    tests: [['10', '[2, 3, 5, 7]'], ['1', '[]'], ['30', '[2, 3, 5, 7, 11, 13, 17, 19, 23, 29]']],
    hint: 'A list of booleans; for each prime p, mark p*p, p*p+p, ... as not prime.',
    solution: S`def primes_up_to(n):
    if n < 2:
        return []
    is_p = [True] * (n + 1)
    is_p[0] = is_p[1] = False
    p = 2
    while p * p <= n:
        if is_p[p]:
            for m in range(p * p, n + 1, p):
                is_p[m] = False
        p += 1
    return [i for i, ok in enumerate(is_p) if ok]` });

  add({ id: 43, title: 'Least Common Multiple', difficulty: 'Medium', tags: ['math', 'gcd'],
    prompt: 'Return the LCM of two positive integers. Implement GCD yourself (Euclid).',
    fn: 'lcm', sig: 'def lcm(a, b):',
    tests: [['4, 6', '12'], ['7, 3', '21'], ['10, 10', '10'], ['1, 9', '9']],
    hint: 'gcd: <code>while b: a, b = b, a % b</code>. lcm = a*b // gcd.',
    solution: S`def lcm(a, b):
    x, y = a, b
    while y:
        x, y = y, x % y
    return a * b // x` });

  add({ id: 44, title: 'Binary Search', difficulty: 'Medium', tags: ['search', 'classic'],
    prompt: 'Given a sorted list, return the index of <code>target</code> or -1. Must be O(log n).',
    fn: 'binary_search', sig: 'def binary_search(nums, target):',
    tests: [['[1, 3, 5, 7, 9], 7', '3'], ['[1, 3, 5], 4', '-1'], ['[], 1', '-1'], ['[2], 2', '0']],
    hint: 'Keep <code>lo, hi</code>; compare the middle element and discard half.',
    solution: S`def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1` });

  add({ id: 45, title: 'Rotate Right', difficulty: 'Medium', tags: ['slicing'],
    prompt: 'Rotate a list to the right by k steps (k may be larger than the length).',
    fn: 'rotate', sig: 'def rotate(nums, k):',
    tests: [['[1, 2, 3, 4, 5], 2', '[4, 5, 1, 2, 3]'], ['[1, 2], 5', '[2, 1]'], ['[], 3', '[]']],
    hint: '<code>k %= len(nums)</code> (careful with empty lists), then slice.',
    solution: S`def rotate(nums, k):
    if not nums:
        return []
    k %= len(nums)
    return nums[-k:] + nums[:-k] if k else nums[:]` });

  add({ id: 46, title: 'Zeros to the Back', difficulty: 'Medium', tags: ['lists'],
    prompt: 'Return a new list with all zeros moved to the end, keeping the order of the other elements.',
    fn: 'move_zeros', sig: 'def move_zeros(nums):',
    tests: [['[0, 1, 0, 3, 12]', '[1, 3, 12, 0, 0]'], ['[0]', '[0]'], ['[1, 2]', '[1, 2]']],
    hint: 'Non-zeros first, then pad with the right number of zeros.',
    solution: S`def move_zeros(nums):
    rest = [n for n in nums if n != 0]
    return rest + [0] * (len(nums) - len(rest))` });

  add({ id: 47, title: 'Longest Word', difficulty: 'Medium', tags: ['strings', 'max key='],
    prompt: 'Return the longest word in a sentence (split on spaces). If tied, return the first one.',
    fn: 'longest_word', sig: 'def longest_word(sentence):',
    tests: [['"the quick brown fox"', '"quick"'], ['"aa bb c"', '"aa"'], ['"one"', '"one"']],
    hint: '<code>max(words, key=len)</code> returns the first maximum.',
    solution: S`def longest_word(sentence):
    return max(sentence.split(), key=len)` });

  add({ id: 48, title: 'Run-Length Encode', difficulty: 'Medium', tags: ['strings', 'compression'],
    prompt: 'Encode runs of characters: <code>"aaabcc"</code> → <code>"a3b1c2"</code>.',
    fn: 'rle', sig: 'def rle(s):',
    tests: [['"aaabcc"', '"a3b1c2"'], ['""', '""'], ['"abc"', '"a1b1c1"'], ['"zzzzzzzzzzzz"', '"z12"']],
    hint: 'Walk the string tracking the current char and its run length — or use <code>itertools.groupby</code>.',
    solution: S`from itertools import groupby

def rle(s):
    return "".join(f"{ch}{len(list(g))}" for ch, g in groupby(s))` });

  add({ id: 49, title: 'Run-Length Decode', difficulty: 'Medium', tags: ['strings', 'parsing'],
    prompt: 'Decode the format from the previous question. Counts may have several digits: <code>"z12a1"</code> → 12 z\'s then a.',
    fn: 'rld', sig: 'def rld(s):',
    tests: [['"a3b1c2"', '"aaabcc"'], ['""', '""'], ['"z12a1"', '"zzzzzzzzzzzza"']],
    hint: 'Read one letter, then keep reading while characters are digits.',
    solution: S`import re

def rld(s):
    return "".join(ch * int(n) for ch, n in re.findall(r"(\D)(\d+)", s))` });

  add({ id: 50, title: 'Caesar Cipher', difficulty: 'Medium', tags: ['strings', 'ord/chr'],
    prompt: 'Shift each letter by k positions, wrapping around and preserving case. Non-letters stay unchanged. k may be negative.',
    fn: 'caesar', sig: 'def caesar(s, k):',
    tests: [['"abc", 1', '"bcd"'], ['"xyz", 3', '"abc"'], ['"Hello, World!", 13', '"Uryyb, Jbeyq!"'], ['"bcd", -1', '"abc"']],
    hint: '<code>chr((ord(ch) - base + k) % 26 + base)</code> with base = ord("a") or ord("A").',
    solution: S`def caesar(s, k):
    out = []
    for ch in s:
        if ch.isalpha():
            base = ord("a") if ch.islower() else ord("A")
            out.append(chr((ord(ch) - base + k) % 26 + base))
        else:
            out.append(ch)
    return "".join(out)` });

  add({ id: 51, title: 'Most Common Word', difficulty: 'Medium', tags: ['Counter', 'regex'],
    prompt: 'Return the most frequent word (lowercased, letters only — punctuation removed). Break ties alphabetically.',
    fn: 'most_common_word', sig: 'def most_common_word(text):',
    tests: [['"Bob hit a ball, the hit BALL flew far."', '"ball"'], ['"b a b a"', '"a"'], ['"one"', '"one"']],
    hint: '<code>re.findall(r"[a-z]+", text.lower())</code>, then count and pick with a sort key of <code>(-count, word)</code>.',
    solution: S`import re
from collections import Counter

def most_common_word(text):
    counts = Counter(re.findall(r"[a-z]+", text.lower()))
    return min(counts, key=lambda w: (-counts[w], w))` });

  add({ id: 52, title: 'Transpose', difficulty: 'Medium', tags: ['matrices', 'zip'],
    prompt: 'Transpose a rectangular matrix (list of lists).',
    fn: 'transpose', sig: 'def transpose(m):',
    tests: [['[[1, 2, 3], [4, 5, 6]]', '[[1, 4], [2, 5], [3, 6]]'], ['[[1]]', '[[1]]'], ['[]', '[]']],
    hint: '<code>[list(row) for row in zip(*m)]</code>',
    solution: S`def transpose(m):
    return [list(row) for row in zip(*m)]` });

  add({ id: 53, title: 'Diagonal Sum', difficulty: 'Medium', tags: ['matrices'],
    prompt: 'Sum both diagonals of a square matrix. Count the centre cell only once.',
    fn: 'diagonal_sum', sig: 'def diagonal_sum(m):',
    tests: [['[[1, 2, 3], [4, 5, 6], [7, 8, 9]]', '25'], ['[[1, 2], [3, 4]]', '10'], ['[[5]]', '5']],
    hint: 'Primary <code>m[i][i]</code>, secondary <code>m[i][n-1-i]</code>; subtract the centre when n is odd.',
    solution: S`def diagonal_sum(m):
    n = len(m)
    total = sum(m[i][i] + m[i][n - 1 - i] for i in range(n))
    if n % 2:
        total -= m[n // 2][n // 2]
    return total` });

  add({ id: 54, title: 'Chunk It', difficulty: 'Medium', tags: ['slicing', 'range step'],
    prompt: 'Split a list into chunks of <code>size</code>. The last chunk may be shorter.',
    fn: 'chunks', sig: 'def chunks(items, size):',
    tests: [['[1, 2, 3, 4, 5], 2', '[[1, 2], [3, 4], [5]]'], ['[], 3', '[]'], ['[1, 2, 3], 3', '[[1, 2, 3]]']],
    hint: '<code>range(0, len(items), size)</code>',
    solution: S`def chunks(items, size):
    return [items[i:i + size] for i in range(0, len(items), size)]` });

  add({ id: 55, title: 'Pascal\'s Triangle', difficulty: 'Medium', tags: ['nested lists'],
    prompt: 'Return the first n rows of Pascal\'s triangle.',
    fn: 'pascal', sig: 'def pascal(n):',
    tests: [['1', '[[1]]'], ['5', '[[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]'], ['0', '[]']],
    hint: 'Each inner value is the sum of the two values above it.',
    solution: S`def pascal(n):
    rows = []
    for i in range(n):
        if i == 0:
            rows.append([1])
        else:
            prev = rows[-1]
            rows.append([1] + [prev[j] + prev[j + 1] for j in range(len(prev) - 1)] + [1])
    return rows` });

  add({ id: 56, title: 'Roman to Integer', difficulty: 'Medium', tags: ['dicts', 'classic'],
    prompt: 'Convert a Roman numeral (I, V, X, L, C, D, M with subtractive forms like IV, XC) to an integer.',
    fn: 'roman_to_int', sig: 'def roman_to_int(s):',
    tests: [['"III"', '3'], ['"IV"', '4'], ['"LVIII"', '58'], ['"MCMXCIV"', '1994']],
    hint: 'If a symbol is smaller than the one after it, subtract it; otherwise add it.',
    solution: S`def roman_to_int(s):
    val = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
    total = 0
    for i, ch in enumerate(s):
        if i + 1 < len(s) and val[ch] < val[s[i + 1]]:
            total -= val[ch]
        else:
            total += val[ch]
    return total` });

  add({ id: 57, title: 'Integer to Roman', difficulty: 'Medium', tags: ['greedy'],
    prompt: 'Convert 1–3999 to a Roman numeral.',
    fn: 'int_to_roman', sig: 'def int_to_roman(n):',
    tests: [['3', '"III"'], ['4', '"IV"'], ['1994', '"MCMXCIV"'], ['3999', '"MMMCMXCIX"']],
    hint: 'Greedy over pairs like (1000, "M"), (900, "CM"), (500, "D"), (400, "CD") ...',
    solution: S`def int_to_roman(n):
    table = [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"),
             (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]
    out = ""
    for value, sym in table:
        while n >= value:
            out += sym
            n -= value
    return out` });

  add({ id: 58, title: 'Missing Number', difficulty: 'Medium', tags: ['math'],
    prompt: 'A list contains n distinct numbers from 0..n with exactly one missing. Find it.',
    fn: 'missing_number', sig: 'def missing_number(nums):',
    tests: [['[3, 0, 1]', '2'], ['[0, 1]', '2'], ['[1]', '0'], ['[9, 6, 4, 2, 3, 5, 7, 0, 1]', '8']],
    hint: 'Expected sum of 0..n is n*(n+1)//2.',
    solution: S`def missing_number(nums):
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)` });

  add({ id: 59, title: 'Majority Element', difficulty: 'Medium', tags: ['Counter', 'Boyer-Moore'],
    prompt: 'Return the element that appears more than n/2 times (it always exists).',
    fn: 'majority', sig: 'def majority(nums):',
    tests: [['[3, 2, 3]', '3'], ['[2, 2, 1, 1, 1, 2, 2]', '2'], ['[7]', '7']],
    hint: 'Counter works; Boyer-Moore voting does it in O(1) space.',
    solution: S`def majority(nums):
    candidate, count = None, 0
    for n in nums:
        if count == 0:
            candidate = n
        count += 1 if n == candidate else -1
    return candidate` });

  add({ id: 60, title: 'Merge Sorted Lists', difficulty: 'Medium', tags: ['two pointers'],
    prompt: 'Merge two sorted lists into one sorted list without calling <code>sorted()</code>.',
    fn: 'merge_sorted', sig: 'def merge_sorted(a, b):',
    tests: [['[1, 3, 5], [2, 4, 6]', '[1, 2, 3, 4, 5, 6]'], ['[], [1]', '[1]'], ['[1, 1], [1]', '[1, 1, 1]']],
    hint: 'Two indexes; take the smaller head each step, then append leftovers.',
    solution: S`def merge_sorted(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    return out + a[i:] + b[j:]` });

  add({ id: 61, title: 'Common Elements', difficulty: 'Medium', tags: ['sets'],
    prompt: 'Return the sorted list of unique values present in both lists.',
    fn: 'intersection', sig: 'def intersection(a, b):',
    tests: [['[1, 2, 2, 3], [2, 3, 4]', '[2, 3]'], ['[1], [2]', '[]'], ['[5, 1, 5], [5, 1]', '[1, 5]']],
    hint: '<code>set(a) &amp; set(b)</code>',
    solution: S`def intersection(a, b):
    return sorted(set(a) & set(b))` });

  add({ id: 62, title: 'Top K Words', difficulty: 'Medium', tags: ['Counter', 'sorting'],
    prompt: 'Return the k most frequent words as <code>(word, count)</code> tuples, by count descending then word ascending. Words are lowercase and space-separated.',
    fn: 'top_k_words', sig: 'def top_k_words(text, k):',
    tests: [['"a b a c b a", 2', '[("a", 3), ("b", 2)]'], ['"x y z", 2', '[("x", 1), ("y", 1)]'], ['"", 3', '[]']],
    hint: '<code>sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:k]</code>',
    solution: S`from collections import Counter

def top_k_words(text, k):
    counts = Counter(text.split())
    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:k]` });

  add({ id: 63, title: 'Email Validator', difficulty: 'Medium', tags: ['regex'],
    prompt: 'Validate a simple email: <code>local@domain.tld</code> where local is letters, digits, <code>. _ -</code> (non-empty); domain is letters, digits, <code>-</code> and dots; tld is 2+ letters.',
    fn: 'is_valid_email', sig: 'def is_valid_email(s):',
    tests: [['"ben@example.com"', 'True'], ['"a.b-c_d@sub.domain.io"', 'True'], ['"no-at-sign.com"', 'False'], ['"x@y.c"', 'False'], ['"@x.com"', 'False'], ['"a@b@c.com"', 'False']],
    hint: '<code>re.fullmatch(r"[\\w.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}", s)</code>',
    solution: S`import re

def is_valid_email(s):
    return re.fullmatch(r"[A-Za-z0-9._-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", s) is not None` });

  add({ id: 64, title: 'Parse key=value', difficulty: 'Medium', tags: ['parsing', 'strings'],
    prompt: 'Parse <code>"a=1; b = 2;;c=3"</code> into <code>{"a": "1", "b": "2", "c": "3"}</code>. Pairs are separated by <code>;</code>; strip spaces; skip empty pieces.',
    fn: 'parse_kv', sig: 'def parse_kv(s):',
    tests: [['"a=1; b = 2;;c=3"', '{"a": "1", "b": "2", "c": "3"}'], ['""', '{}'], ['"url=http://x?y=1"', '{"url": "http://x?y=1"}']],
    hint: '<code>key, value = piece.split("=", 1)</code> — the 1 keeps later "=" inside the value.',
    solution: S`def parse_kv(s):
    out = {}
    for piece in s.split(";"):
        if piece.strip():
            k, v = piece.split("=", 1)
            out[k.strip()] = v.strip()
    return out` });

  add({ id: 65, title: 'Student Averages', difficulty: 'Medium', tags: ['dicts', 'grouping'],
    prompt: 'Given <code>[(name, score), ...]</code>, return <code>{name: average}</code> rounded to 2 decimals.',
    fn: 'averages', sig: 'def averages(records):',
    tests: [['[("ann", 90), ("bob", 70), ("ann", 81)]', '{"ann": 85.5, "bob": 70.0}'], ['[]', '{}'], ['[("x", 1), ("x", 2), ("x", 2)]', '{"x": 1.67}']],
    hint: 'Collect scores per name with <code>setdefault</code> or <code>defaultdict(list)</code>.',
    solution: S`from collections import defaultdict

def averages(records):
    scores = defaultdict(list)
    for name, score in records:
        scores[name].append(score)
    return {name: round(sum(s) / len(s), 2) for name, s in scores.items()}` });

  add({ id: 66, title: 'Deep Flatten', difficulty: 'Medium', tags: ['recursion'],
    prompt: 'Flatten arbitrarily nested lists into one flat list.',
    fn: 'deep_flatten', sig: 'def deep_flatten(x):',
    tests: [['[1, [2, [3, [4]], 5]]', '[1, 2, 3, 4, 5]'], ['[]', '[]'], ['[[[]], ["a"]]', '["a"]']],
    hint: 'If an item is a list, recurse; otherwise append it.',
    solution: S`def deep_flatten(x):
    out = []
    for item in x:
        if isinstance(item, list):
            out.extend(deep_flatten(item))
        else:
            out.append(item)
    return out` });

  add({ id: 67, title: 'Summarise Ranges', difficulty: 'Medium', tags: ['lists', 'strings'],
    prompt: 'Given sorted unique integers, compress consecutive runs: <code>[1,2,3,5,7,8]</code> → <code>"1-3,5,7-8"</code>.',
    fn: 'ranges', sig: 'def ranges(nums):',
    tests: [['[1, 2, 3, 5, 7, 8]', '"1-3,5,7-8"'], ['[]', '""'], ['[4]', '"4"'], ['[-2, -1, 0, 2]', '"-2-0,2"']],
    hint: 'Track the start of each run; close it when the next number is not previous + 1.',
    solution: S`def ranges(nums):
    parts, i = [], 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
            j += 1
        parts.append(str(nums[i]) if i == j else f"{nums[i]}-{nums[j]}")
        i = j + 1
    return ",".join(parts)` });

  add({ id: 68, title: 'Best Time to Sell', difficulty: 'Medium', tags: ['greedy', 'classic'],
    prompt: 'Given daily prices, return the maximum profit from one buy then one later sell (0 if no profit).',
    fn: 'max_profit', sig: 'def max_profit(prices):',
    tests: [['[7, 1, 5, 3, 6, 4]', '5'], ['[7, 6, 4, 3, 1]', '0'], ['[]', '0'], ['[2, 4, 1, 9]', '8']],
    hint: 'Track the lowest price so far; best profit = max(price - lowest).',
    solution: S`def max_profit(prices):
    lowest, best = float("inf"), 0
    for p in prices:
        lowest = min(lowest, p)
        best = max(best, p - lowest)
    return best` });

  add({ id: 69, title: 'Bank Account Class', difficulty: 'Medium', tags: ['classes', 'exceptions'],
    prompt: 'Write a class <code>BankAccount(owner, balance=0)</code> with <code>deposit(amount)</code>, <code>withdraw(amount)</code> and a <code>balance</code> attribute. Both methods return the new balance. Non-positive amounts and withdrawing more than the balance raise <code>ValueError</code>.',
    starter: 'class BankAccount:\n    def __init__(self, owner, balance=0):\n        pass\n\n    def deposit(self, amount):\n        pass\n\n    def withdraw(self, amount):\n        pass\n',
    tests: [['BankAccount("ben").deposit(100)', '100'], ['BankAccount("ben", 50).withdraw(20)', '30'],
      ['_raises(lambda: BankAccount("ben", 10).withdraw(11), ValueError)', 'True'], ['_raises(lambda: BankAccount("ben").deposit(-5), ValueError)', 'True'],
      ['(lambda a: (a.deposit(10), a.withdraw(3), a.balance))(BankAccount("x"))', '(10, 7, 7)']],
    hint: 'Store state on <code>self</code>. <code>raise ValueError("insufficient funds")</code>.',
    solution: S`class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        self.balance += amount
        return self.balance

    def withdraw(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        if amount > self.balance:
            raise ValueError("insufficient funds")
        self.balance -= amount
        return self.balance` });

  add({ id: 70, title: 'Stack Class', difficulty: 'Medium', tags: ['classes', 'data structures'],
    prompt: 'Implement <code>Stack</code> with <code>push(x)</code>, <code>pop()</code>, <code>peek()</code>, <code>is_empty()</code> and <code>len(stack)</code>. <code>pop</code>/<code>peek</code> on an empty stack raise <code>IndexError</code>.',
    starter: 'class Stack:\n    def __init__(self):\n        pass\n',
    tests: [['(lambda s: (s.push(1), s.push(2), s.pop(), s.peek(), len(s)))(Stack())', '(None, None, 2, 1, 1)'],
      ['Stack().is_empty()', 'True'], ['_raises(lambda: Stack().pop(), IndexError)', 'True'], ['_raises(lambda: Stack().peek(), IndexError)', 'True']],
    hint: 'Wrap a list. <code>__len__</code> makes <code>len()</code> work.',
    solution: S`class Stack:
    def __init__(self):
        self._items = []

    def push(self, x):
        self._items.append(x)

    def pop(self):
        if not self._items:
            raise IndexError("pop from empty stack")
        return self._items.pop()

    def peek(self):
        if not self._items:
            raise IndexError("peek from empty stack")
        return self._items[-1]

    def is_empty(self):
        return not self._items

    def __len__(self):
        return len(self._items)` });

  /* ============================ HARD (71-90) ============================ */
  add({ id: 71, title: 'Longest Unique Substring', difficulty: 'Hard', tags: ['sliding window'],
    prompt: 'Return the length of the longest substring without repeating characters.',
    fn: 'longest_unique', sig: 'def longest_unique(s):',
    tests: [['"abcabcbb"', '3'], ['"bbbbb"', '1'], ['"pwwkew"', '3'], ['""', '0'], ['"abba"', '2']],
    hint: 'Sliding window: remember the last index of each char and move the left edge past a repeat.',
    solution: S`def longest_unique(s):
    last, left, best = {}, 0, 0
    for i, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = i
        best = max(best, i - left + 1)
    return best` });

  add({ id: 72, title: 'Merge Intervals', difficulty: 'Hard', tags: ['sorting', 'intervals'],
    prompt: 'Merge overlapping intervals <code>[start, end]</code>. Touching intervals (end == next start) merge too. Return them sorted.',
    fn: 'merge_intervals', sig: 'def merge_intervals(intervals):',
    tests: [['[[1, 3], [2, 6], [8, 10], [15, 18]]', '[[1, 6], [8, 10], [15, 18]]'], ['[[1, 4], [4, 5]]', '[[1, 5]]'], ['[]', '[]'], ['[[5, 7], [1, 2]]', '[[1, 2], [5, 7]]']],
    hint: 'Sort by start; extend the last merged interval while they overlap.',
    solution: S`def merge_intervals(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out` });

  add({ id: 73, title: 'Top K Frequent', difficulty: 'Hard', tags: ['heap', 'Counter'],
    prompt: 'Return the k most frequent numbers, most frequent first; ties broken by the smaller number.',
    fn: 'top_k_frequent', sig: 'def top_k_frequent(nums, k):',
    tests: [['[1, 1, 1, 2, 2, 3], 2', '[1, 2]'], ['[4, 4, 5, 5, 6], 2', '[4, 5]'], ['[9], 1', '[9]']],
    hint: '<code>heapq.nsmallest(k, counts, key=lambda n: (-counts[n], n))</code>',
    solution: S`import heapq
from collections import Counter

def top_k_frequent(nums, k):
    counts = Counter(nums)
    return heapq.nsmallest(k, counts, key=lambda n: (-counts[n], n))` });

  add({ id: 74, title: 'LRU Cache', difficulty: 'Hard', tags: ['OrderedDict', 'design'],
    prompt: 'Implement <code>LRUCache(capacity)</code> with <code>get(key)</code> (returns -1 if missing) and <code>put(key, value)</code>. When full, evict the least recently used key. Both O(1).',
    starter: 'class LRUCache:\n    def __init__(self, capacity):\n        pass\n\n    def get(self, key):\n        pass\n\n    def put(self, key, value):\n        pass\n',
    tests: [['(lambda c: (c.put(1, 1), c.put(2, 2), c.get(1), c.put(3, 3), c.get(2), c.put(4, 4), c.get(1), c.get(3), c.get(4)))(LRUCache(2))', '(None, None, 1, None, -1, None, -1, 3, 4)'],
      ['(lambda c: (c.put(1, 1), c.put(1, 10), c.get(1)))(LRUCache(1))', '(None, None, 10)']],
    hint: '<code>collections.OrderedDict</code> with <code>move_to_end</code> and <code>popitem(last=False)</code>.',
    solution: S`from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key, value):
        self.data[key] = value
        self.data.move_to_end(key)
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)` });

  add({ id: 75, title: 'Product Except Self', difficulty: 'Hard', tags: ['prefix products'],
    prompt: 'Return a list where element i is the product of all other elements. No division allowed.',
    fn: 'product_except_self', sig: 'def product_except_self(nums):',
    tests: [['[1, 2, 3, 4]', '[24, 12, 8, 6]'], ['[0, 1, 2]', '[2, 0, 0]'], ['[5, 5]', '[5, 5]']],
    hint: 'Multiply a prefix-product pass by a suffix-product pass.',
    solution: S`def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):
        out[i] *= right
        right *= nums[i]
    return out` });

  add({ id: 76, title: 'Count Islands', difficulty: 'Hard', tags: ['DFS', 'grids'],
    prompt: 'Grid of <code>"1"</code> (land) and <code>"0"</code> (water). Count islands connected horizontally/vertically.',
    fn: 'num_islands', sig: 'def num_islands(grid):',
    tests: [['[["1","1","0"],["1","0","0"],["0","0","1"]]', '2'], ['[["0"]]', '0'], ['[["1","0","1","0","1"]]', '3'], ['[]', '0']],
    hint: 'For each unvisited land cell, flood-fill (DFS/BFS) and count +1.',
    solution: S`def num_islands(grid):
    if not grid:
        return 0
    rows, cols = len(grid), len(grid[0])
    seen = set()
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1" and (r, c) not in seen:
                count += 1
                stack = [(r, c)]
                seen.add((r, c))
                while stack:
                    y, x = stack.pop()
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == "1" and (ny, nx) not in seen:
                            seen.add((ny, nx))
                            stack.append((ny, nx))
    return count` });

  add({ id: 77, title: 'Shortest Path in a Grid', difficulty: 'Hard', tags: ['BFS', 'robotics'],
    prompt: 'A robot moves up/down/left/right on a grid of 0 (free) and 1 (wall), from top-left to bottom-right. Return the minimum number of moves, or -1 if impossible.',
    fn: 'shortest_path', sig: 'def shortest_path(grid):',
    tests: [['[[0, 0, 0], [1, 1, 0], [0, 0, 0]]', '4'], ['[[0, 1], [1, 0]]', '-1'], ['[[0]]', '0'], ['[[1, 0], [0, 0]]', '-1']],
    hint: 'BFS from the start with <code>collections.deque</code>; the first time you reach the goal is the shortest.',
    solution: S`from collections import deque

def shortest_path(grid):
    rows, cols = len(grid), len(grid[0])
    if grid[0][0] or grid[rows - 1][cols - 1]:
        return -1
    q = deque([(0, 0, 0)])
    seen = {(0, 0)}
    while q:
        r, c, d = q.popleft()
        if (r, c) == (rows - 1, cols - 1):
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and not grid[nr][nc] and (nr, nc) not in seen:
                seen.add((nr, nc))
                q.append((nr, nc, d + 1))
    return -1` });

  add({ id: 78, title: 'Maximum Subarray', difficulty: 'Hard', tags: ['Kadane', 'dynamic programming'],
    prompt: 'Return the largest sum of any non-empty contiguous subarray.',
    fn: 'max_subarray', sig: 'def max_subarray(nums):',
    tests: [['[-2, 1, -3, 4, -1, 2, 1, -5, 4]', '6'], ['[1]', '1'], ['[-3, -1, -2]', '-1'], ['[5, 4, -1, 7, 8]', '23']],
    hint: 'Kadane: <code>cur = max(n, cur + n)</code>; track the best.',
    solution: S`def max_subarray(nums):
    best = cur = nums[0]
    for n in nums[1:]:
        cur = max(n, cur + n)
        best = max(best, cur)
    return best` });

  add({ id: 79, title: 'Memoize Decorator', difficulty: 'Hard', tags: ['decorators', 'closures'],
    prompt: 'Write a decorator <code>memoize(fn)</code> that caches results by positional arguments, so the wrapped function runs at most once per distinct argument tuple. Keep the original <code>__name__</code>.',
    starter: 'def memoize(fn):\n    pass\n',
    tests: [['(lambda calls: (lambda f: (f(2), f(2), f(3), len(calls)))(memoize(lambda n: calls.append(n) or n * n)))([])', '(4, 4, 9, 2)'],
      ['(lambda calls: (lambda f: (f(1, 2), f(1, 2), f(2, 1), len(calls)))(memoize(lambda a, b: calls.append(1) or a - b)))([])', '(-1, -1, 1, 2)'],
      ['memoize(abs).__name__', '"abs"']],
    hint: 'Inner function with a dict closure; use <code>functools.wraps(fn)</code>.',
    solution: S`import functools

def memoize(fn):
    cache = {}

    @functools.wraps(fn)
    def wrapper(*args):
        if args not in cache:
            cache[args] = fn(*args)
        return cache[args]
    return wrapper` });

  add({ id: 80, title: 'Sliding Windows Generator', difficulty: 'Hard', tags: ['generators', 'itertools'],
    prompt: 'Write a <b>generator</b> <code>windows(iterable, k)</code> that yields tuples of k consecutive items. It must work on any iterable (not just lists) and yield nothing if there are fewer than k items.',
    fn: 'windows', sig: 'def windows(iterable, k):',
    tests: [['[1, 2, 3, 4], 2', '[(1, 2), (2, 3), (3, 4)]'], ['"abc", 3', '[("a", "b", "c")]'], ['[1], 2', '[]']].map(([a, e]) => [a, e]),
    exprTests: [['list(windows([1, 2, 3, 4], 2))', '[(1, 2), (2, 3), (3, 4)]'], ['list(windows("abc", 3))', '[("a", "b", "c")]'], ['list(windows([1], 2))', '[]'],
      ['hasattr(windows([1, 2], 1), "__next__")', 'True'], ['list(windows(iter(range(4)), 3))', '[(0, 1, 2), (1, 2, 3)]']],
    hint: 'Use <code>collections.deque(maxlen=k)</code> and <code>yield tuple(window)</code> once it is full.',
    solution: S`from collections import deque

def windows(iterable, k):
    window = deque(maxlen=k)
    for item in iterable:
        window.append(item)
        if len(window) == k:
            yield tuple(window)` });

  add({ id: 81, title: 'Coin Change', difficulty: 'Hard', tags: ['dynamic programming'],
    prompt: 'Return the fewest coins needed to make <code>amount</code>, or -1 if impossible. Unlimited coins of each denomination.',
    fn: 'coin_change', sig: 'def coin_change(coins, amount):',
    tests: [['[1, 2, 5], 11', '3'], ['[2], 3', '-1'], ['[1], 0', '0'], ['[186, 419, 83, 408], 6249', '20']],
    hint: 'dp[a] = min(dp[a - c] + 1) over coins c.',
    solution: S`def coin_change(coins, amount):
    INF = float("inf")
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return dp[amount] if dp[amount] != INF else -1` });

  add({ id: 82, title: 'Longest Common Subsequence', difficulty: 'Hard', tags: ['dynamic programming'],
    prompt: 'Return the length of the longest common subsequence of two strings.',
    fn: 'lcs', sig: 'def lcs(a, b):',
    tests: [['"abcde", "ace"', '3'], ['"abc", "def"', '0'], ['"AGGTAB", "GXTXAYB"', '4']],
    hint: '2-D table: match → diag + 1, else max(left, up).',
    solution: S`def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[-1][-1]` });

  add({ id: 83, title: 'Edit Distance', difficulty: 'Hard', tags: ['dynamic programming'],
    prompt: 'Return the minimum number of inserts, deletes or replacements to turn <code>a</code> into <code>b</code> (Levenshtein distance).',
    fn: 'edit_distance', sig: 'def edit_distance(a, b):',
    tests: [['"horse", "ros"', '3'], ['"intention", "execution"', '5'], ['"", "abc"', '3'], ['"same", "same"', '0']],
    hint: 'dp[i][j] = dp[i-1][j-1] if equal else 1 + min(insert, delete, replace).',
    solution: S`def edit_distance(a, b):
    prev = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        cur = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j], cur[j - 1], prev[j - 1])
        prev = cur
    return prev[-1]` });

  add({ id: 84, title: 'Course Order', difficulty: 'Hard', tags: ['graphs', 'topological sort'],
    prompt: 'Courses <code>0..n-1</code> and prerequisite pairs <code>[course, prereq]</code>. Return an order to take all courses, choosing the <b>smallest available</b> course number whenever there is a choice. Return <code>[]</code> if there is a cycle.',
    fn: 'course_order', sig: 'def course_order(n, prereqs):',
    tests: [['4, [[1, 0], [2, 0], [3, 1], [3, 2]]', '[0, 1, 2, 3]'], ['2, [[0, 1], [1, 0]]', '[]'], ['3, []', '[0, 1, 2]'], ['3, [[0, 2]]', '[1, 2, 0]']],
    hint: 'Kahn\'s algorithm with a min-heap of courses whose in-degree is 0.',
    solution: S`import heapq

def course_order(n, prereqs):
    indeg = [0] * n
    nxt = [[] for _ in range(n)]
    for course, pre in prereqs:
        nxt[pre].append(course)
        indeg[course] += 1
    heap = [c for c in range(n) if indeg[c] == 0]
    heapq.heapify(heap)
    order = []
    while heap:
        c = heapq.heappop(heap)
        order.append(c)
        for d in nxt[c]:
            indeg[d] -= 1
            if indeg[d] == 0:
                heapq.heappush(heap, d)
    return order if len(order) == n else []` });

  add({ id: 85, title: 'Dijkstra', difficulty: 'Hard', tags: ['graphs', 'heap', 'logistics'],
    prompt: 'Graph: <code>{node: [(neighbour, weight), ...]}</code>. Return <code>{node: shortest distance}</code> from <code>source</code> for every reachable node.',
    fn: 'dijkstra', sig: 'def dijkstra(graph, source):',
    tests: [['{"A": [("B", 1), ("C", 4)], "B": [("C", 2), ("D", 5)], "C": [("D", 1)], "D": []}, "A"', '{"A": 0, "B": 1, "C": 3, "D": 4}'],
      ['{"X": [("Y", 2)], "Y": [], "Z": [("X", 1)]}, "X"', '{"X": 0, "Y": 2}']],
    hint: 'Min-heap of (distance, node); skip stale entries.',
    solution: S`import heapq

def dijkstra(graph, source):
    dist = {source: 0}
    heap = [(0, source)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist.get(u, float("inf")):
            continue
        for v, w in graph.get(u, []):
            nd = d + w
            if nd < dist.get(v, float("inf")):
                dist[v] = nd
                heapq.heappush(heap, (nd, v))
    return dist` });

  add({ id: 86, title: 'Calculator', difficulty: 'Hard', tags: ['parsing', 'recursion'],
    prompt: 'Evaluate an integer expression with <code>+ - *</code>, parentheses and spaces, respecting precedence. No <code>eval()</code>!',
    fn: 'calculate', sig: 'def calculate(expr):',
    tests: [['"2+3*4"', '14'], ['"(2+3)*4"', '20'], ['" 10 - 2 - 3 "', '5'], ['"2*(3+(4-1))*2"', '24'], ['"7"', '7']],
    hint: 'Recursive descent: <code>expr = term (("+"|"-") term)*</code>, <code>term = factor ("*" factor)*</code>, <code>factor = number | "(" expr ")"</code>.',
    solution: S`import re

def calculate(expr):
    tokens = re.findall(r"\d+|[()+\-*]", expr)
    pos = 0

    def peek():
        return tokens[pos] if pos < len(tokens) else None

    def take():
        nonlocal pos
        pos += 1
        return tokens[pos - 1]

    def factor():
        tok = take()
        if tok == "(":
            val = parse_expr()
            take()
            return val
        return int(tok)

    def term():
        val = factor()
        while peek() == "*":
            take()
            val *= factor()
        return val

    def parse_expr():
        val = term()
        while peek() in ("+", "-"):
            op = take()
            val = val + term() if op == "+" else val - term()
        return val

    return parse_expr()` });

  add({ id: 87, title: 'Decode String', difficulty: 'Hard', tags: ['stack', 'parsing'],
    prompt: 'Decode <code>k[encoded]</code> patterns (nested allowed): <code>"3[a2[c]]"</code> → <code>"accaccacc"</code>.',
    fn: 'decode_string', sig: 'def decode_string(s):',
    tests: [['"3[a]2[bc]"', '"aaabcbc"'], ['"3[a2[c]]"', '"accaccacc"'], ['"2[abc]3[cd]ef"', '"abcabccdcdcdef"'], ['"10[x]"', '"xxxxxxxxxx"']],
    hint: 'Stack of (previous_string, repeat_count); on "]" pop and expand.',
    solution: S`def decode_string(s):
    stack, cur, num = [], "", 0
    for ch in s:
        if ch.isdigit():
            num = num * 10 + int(ch)
        elif ch == "[":
            stack.append((cur, num))
            cur, num = "", 0
        elif ch == "]":
            prev, k = stack.pop()
            cur = prev + cur * k
        else:
            cur += ch
    return cur` });

  add({ id: 88, title: 'Trie', difficulty: 'Hard', tags: ['classes', 'trees'],
    prompt: 'Implement <code>Trie</code> with <code>insert(word)</code>, <code>search(word)</code> (exact match) and <code>starts_with(prefix)</code>.',
    starter: 'class Trie:\n    def __init__(self):\n        pass\n\n    def insert(self, word):\n        pass\n\n    def search(self, word):\n        pass\n\n    def starts_with(self, prefix):\n        pass\n',
    tests: [['(lambda t: (t.insert("apple"), t.search("apple"), t.search("app"), t.starts_with("app"), t.insert("app"), t.search("app")))(Trie())', '(None, True, False, True, None, True)'],
      ['(lambda t: (t.insert("hi"), t.starts_with("hx"), t.search("")))(Trie())', '(None, False, False)']],
    hint: 'Nested dicts; mark word ends with a special key like <code>"$"</code>.',
    solution: S`class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True

    def _walk(self, s):
        node = self.root
        for ch in s:
            if ch not in node:
                return None
            node = node[ch]
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and "$" in node

    def starts_with(self, prefix):
        return self._walk(prefix) is not None` });

  add({ id: 89, title: 'Spiral Order', difficulty: 'Hard', tags: ['matrices', 'simulation'],
    prompt: 'Return all elements of a matrix in clockwise spiral order.',
    fn: 'spiral', sig: 'def spiral(m):',
    tests: [['[[1, 2, 3], [4, 5, 6], [7, 8, 9]]', '[1, 2, 3, 6, 9, 8, 7, 4, 5]'], ['[[1, 2, 3, 4], [5, 6, 7, 8]]', '[1, 2, 3, 4, 8, 7, 6, 5]'], ['[[1], [2], [3]]', '[1, 2, 3]'], ['[]', '[]']],
    hint: 'Peel the first row, then rotate the rest counter-clockwise: <code>list(zip(*m))[::-1]</code>.',
    solution: S`def spiral(m):
    out = []
    m = [list(r) for r in m]
    while m:
        out.extend(m.pop(0))
        m = [list(r) for r in zip(*m)][::-1]
    return out` });

  add({ id: 90, title: 'Valid IPv4', difficulty: 'Hard', tags: ['strings', 'validation', 'networking'],
    prompt: 'Return True for a valid dotted IPv4 address: four decimal parts 0–255, no leading zeros (except "0" itself), digits only.',
    fn: 'valid_ipv4', sig: 'def valid_ipv4(s):',
    tests: [['"192.168.1.1"', 'True'], ['"255.255.255.255"', 'True'], ['"256.1.1.1"', 'False'], ['"01.2.3.4"', 'False'], ['"1.2.3"', 'False'], ['"1.2.3.a"', 'False'], ['"0.0.0.0"', 'True'], ['"1.2.3.-4"', 'False']],
    hint: 'Split on dots; each part must be <code>isdigit()</code>, ≤ 255, and not start with "0" unless it is "0".',
    solution: S`def valid_ipv4(s):
    parts = s.split(".")
    if len(parts) != 4:
        return False
    for p in parts:
        if not p.isdigit() or (len(p) > 1 and p[0] == "0") or int(p) > 255:
            return False
    return True` });

  /* ============================ EXTREME (91-100) ============================ */
  add({ id: 91, title: 'N-Queens', difficulty: 'Extreme', tags: ['backtracking'],
    prompt: 'Return the number of ways to place n queens on an n×n board so none attack each other.',
    fn: 'n_queens', sig: 'def n_queens(n):',
    tests: [['1', '1'], ['4', '2'], ['6', '4'], ['8', '92']],
    hint: 'Place row by row, tracking used columns and both diagonals (r-c and r+c) in sets.',
    solution: S`def n_queens(n):
    cols, d1, d2 = set(), set(), set()

    def place(r):
        if r == n:
            return 1
        count = 0
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c)
            count += place(r + 1)
            cols.discard(c); d1.discard(r - c); d2.discard(r + c)
        return count
    return place(0)` });

  add({ id: 92, title: 'Streaming Median', difficulty: 'Extreme', tags: ['heaps', 'design', 'IoT'],
    prompt: 'Implement <code>MedianFinder</code> with <code>add(num)</code> and <code>median()</code> (float). Each add should be O(log n).',
    starter: 'class MedianFinder:\n    def __init__(self):\n        pass\n\n    def add(self, num):\n        pass\n\n    def median(self):\n        pass\n',
    tests: [['(lambda m: (m.add(1), m.add(2), m.median(), m.add(3), m.median()))(MedianFinder())', '(None, None, 1.5, None, 2.0)'],
      ['(lambda m: [m.add(x) for x in [5, 15, 1, 3]] and m.median())(MedianFinder())', '4.0'],
      ['(lambda m: [m.add(x) for x in [-1, -2, -3, -4, -5]] and m.median())(MedianFinder())', '-3.0']],
    hint: 'Two heaps: a max-heap (store negatives) for the lower half and a min-heap for the upper half; keep sizes balanced.',
    solution: S`import heapq

class MedianFinder:
    def __init__(self):
        self.low = []   # max-heap via negatives
        self.high = []  # min-heap

    def add(self, num):
        heapq.heappush(self.low, -num)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        if len(self.low) > len(self.high):
            return float(-self.low[0])
        return (-self.low[0] + self.high[0]) / 2` });

  add({ id: 93, title: 'Word Break', difficulty: 'Extreme', tags: ['dynamic programming'],
    prompt: 'Return True if <code>s</code> can be split into a sequence of words from <code>words</code> (words may be reused).',
    fn: 'word_break', sig: 'def word_break(s, words):',
    tests: [['"leetcode", ["leet", "code"]', 'True'], ['"applepenapple", ["apple", "pen"]', 'True'], ['"catsandog", ["cats", "dog", "sand", "and", "cat"]', 'False'], ['"", ["a"]', 'True'], ['"aaaaaaaaaaaaaaaaaaaaaaaaaaaaab", ["a", "aa", "aaa"]', 'False']],
    hint: 'dp[i] = True if some word ends at i and dp[i - len(word)] is True.',
    solution: S`def word_break(s, words):
    wordset = set(words)
    dp = [True] + [False] * len(s)
    for i in range(1, len(s) + 1):
        for j in range(i):
            if dp[j] and s[j:i] in wordset:
                dp[i] = True
                break
    return dp[-1]` });

  add({ id: 94, title: 'Regex Matcher', difficulty: 'Extreme', tags: ['dynamic programming', 'recursion'],
    prompt: 'Implement matching with <code>.</code> (any single char) and <code>*</code> (zero or more of the preceding element). The match must cover the whole string. Don\'t use the <code>re</code> module.',
    fn: 'is_match', sig: 'def is_match(s, p):',
    tests: [['"aa", "a"', 'False'], ['"aa", "a*"', 'True'], ['"ab", ".*"', 'True'], ['"aab", "c*a*b"', 'True'], ['"mississippi", "mis*is*p*."', 'False'], ['"", "a*b*"', 'True']],
    hint: 'Memoised recursion on (i, j). If p[j+1] is "*": skip "x*" OR consume one char if it matches.',
    solution: S`from functools import lru_cache

def is_match(s, p):
    @lru_cache(maxsize=None)
    def dp(i, j):
        if j == len(p):
            return i == len(s)
        first = i < len(s) and p[j] in (s[i], ".")
        if j + 1 < len(p) and p[j + 1] == "*":
            return dp(i, j + 2) or (first and dp(i + 1, j))
        return first and dp(i + 1, j + 1)
    return dp(0, 0)` });

  add({ id: 95, title: 'Trapping Rain Water', difficulty: 'Extreme', tags: ['two pointers'],
    prompt: 'Given bar heights, return how much rain water is trapped between them.',
    fn: 'trap', sig: 'def trap(heights):',
    tests: [['[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]', '6'], ['[4, 2, 0, 3, 2, 5]', '9'], ['[]', '0'], ['[3, 3]', '0']],
    hint: 'Two pointers moving inward, tracking left_max and right_max.',
    solution: S`def trap(heights):
    l, r = 0, len(heights) - 1
    lmax = rmax = water = 0
    while l < r:
        if heights[l] < heights[r]:
            lmax = max(lmax, heights[l])
            water += lmax - heights[l]
            l += 1
        else:
            rmax = max(rmax, heights[r])
            water += rmax - heights[r]
            r -= 1
    return water` });

  add({ id: 96, title: 'Sliding Window Maximum', difficulty: 'Extreme', tags: ['deque', 'monotonic queue'],
    prompt: 'Return the max of every window of size k, in O(n).',
    fn: 'window_max', sig: 'def window_max(nums, k):',
    tests: [['[1, 3, -1, -3, 5, 3, 6, 7], 3', '[3, 3, 5, 5, 6, 7]'], ['[9], 1', '[9]'], ['[4, 2, 12, 3], 4', '[12]'], ['[1, 2, 3], 1', '[1, 2, 3]']],
    hint: 'Keep a deque of indexes with decreasing values; drop indexes that leave the window.',
    solution: S`from collections import deque

def window_max(nums, k):
    dq, out = deque(), []
    for i, n in enumerate(nums):
        while dq and nums[dq[-1]] <= n:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out` });

  add({ id: 97, title: 'Token Bucket Rate Limiter', difficulty: 'Extreme', tags: ['design', 'systems'],
    prompt: 'Implement <code>RateLimiter(capacity, rate)</code>: a bucket starts full with <code>capacity</code> tokens and refills at <code>rate</code> tokens per second (continuously, capped at capacity). <code>allow(t)</code> is called with a timestamp in seconds (non-decreasing); return True and spend one token if available, else False.',
    starter: 'class RateLimiter:\n    def __init__(self, capacity, rate):\n        pass\n\n    def allow(self, t):\n        pass\n',
    tests: [['(lambda r: [r.allow(t) for t in [0, 0, 0, 0.5, 1.0, 1.0]])(RateLimiter(2, 1))', '[True, True, False, False, True, False]'],
      ['(lambda r: [r.allow(t) for t in [0, 10, 10, 10, 10]])(RateLimiter(3, 0.5))', '[True, True, True, True, False]'],
      ['(lambda r: [r.allow(t) for t in [0, 0.25, 0.5, 0.75]])(RateLimiter(1, 4))', '[True, True, True, True]']],
    hint: 'On each call: tokens = min(capacity, tokens + (t - last) * rate); last = t; then spend if tokens ≥ 1.',
    solution: S`class RateLimiter:
    def __init__(self, capacity, rate):
        self.capacity = capacity
        self.rate = rate
        self.tokens = float(capacity)
        self.last = None

    def allow(self, t):
        if self.last is not None:
            self.tokens = min(self.capacity, self.tokens + (t - self.last) * self.rate)
        self.last = t
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False` });

  add({ id: 98, title: 'Meeting Rooms', difficulty: 'Extreme', tags: ['heap', 'intervals', 'scheduling'],
    prompt: 'Given meetings <code>[start, end)</code>, return the minimum number of rooms needed. A meeting ending at t frees its room for one starting at t.',
    fn: 'min_rooms', sig: 'def min_rooms(meetings):',
    tests: [['[[0, 30], [5, 10], [15, 20]]', '2'], ['[[7, 10], [2, 4]]', '1'], ['[]', '0'], ['[[1, 5], [5, 10], [1, 10], [2, 3]]', '3']],
    hint: 'Sort by start; a min-heap of end times. Pop when the earliest end ≤ current start.',
    solution: S`import heapq

def min_rooms(meetings):
    ends = []
    for s, e in sorted(meetings):
        if ends and ends[0] <= s:
            heapq.heapreplace(ends, e)
        else:
            heapq.heappush(ends, e)
    return len(ends)` });

  add({ id: 99, title: 'Flatten JSON', difficulty: 'Extreme', tags: ['recursion', 'data engineering'],
    prompt: 'Flatten nested dicts/lists into dotted keys. List items use their index: <code>{"a": {"b": 1}, "c": [1, {"d": 2}]}</code> → <code>{"a.b": 1, "c.0": 1, "c.1.d": 2}</code>. Empty dicts/lists disappear.',
    fn: 'flatten_json', sig: 'def flatten_json(obj):',
    tests: [['{"a": {"b": 1}, "c": [1, {"d": 2}]}', '{"a.b": 1, "c.0": 1, "c.1.d": 2}'], ['{}', '{}'], ['{"x": {"y": {"z": None}}, "e": []}', '{"x.y.z": None}'], ['{"k": "v"}', '{"k": "v"}']],
    hint: 'A recursive helper that carries the current key prefix.',
    solution: S`def flatten_json(obj):
    out = {}

    def walk(value, prefix):
        if isinstance(value, dict):
            for k, v in value.items():
                walk(v, f"{prefix}.{k}" if prefix else str(k))
        elif isinstance(value, list):
            for i, v in enumerate(value):
                walk(v, f"{prefix}.{i}" if prefix else str(i))
        else:
            out[prefix] = value
    walk(obj, "")
    return out` });

  add({ id: 100, title: 'Final Boss: Spreadsheet', difficulty: 'Extreme', tags: ['graphs', 'recursion', 'parsing'],
    prompt: 'Cells map names to either an integer string (<code>"5"</code>) or a formula starting with <code>=</code> using cell names, integers, <code>+</code> and <code>*</code> (normal precedence, no parentheses), e.g. <code>"=A1*2+B1"</code>. Return <code>{cell: int value}</code>. Raise <code>ValueError</code> on a circular reference.',
    fn: 'evaluate_sheet', sig: 'def evaluate_sheet(cells):',
    tests: [['{"A1": "5", "A2": "=A1*2", "A3": "=A1+A2*3"}', '{"A1": 5, "A2": 10, "A3": 35}'], ['{"B1": "=2+3*4"}', '{"B1": 14}'], ['{}', '{}']],
    exprTests: [['evaluate_sheet({"A1": "5", "A2": "=A1*2", "A3": "=A1+A2*3"})', '{"A1": 5, "A2": 10, "A3": 35}'], ['evaluate_sheet({"B1": "=2+3*4"})', '{"B1": 14}'],
      ['evaluate_sheet({"X": "=Y+1", "Y": "=Z*2", "Z": "3"})', '{"X": 7, "Y": 6, "Z": 3}'],
      ['_raises(lambda: evaluate_sheet({"A": "=B", "B": "=A"}), ValueError)', 'True'], ['_raises(lambda: evaluate_sheet({"A": "=A+1"}), ValueError)', 'True']],
    hint: 'Memoised DFS with a "visiting" set to detect cycles. Split a formula on "+" first, then each part on "*".',
    solution: S`def evaluate_sheet(cells):
    values, visiting = {}, set()

    def term(tok):
        tok = tok.strip()
        return int(tok) if tok.lstrip("-").isdigit() else value(tok)

    def value(name):
        if name in values:
            return values[name]
        if name in visiting:
            raise ValueError(f"cycle at {name}")
        visiting.add(name)
        raw = cells[name]
        if raw.startswith("="):
            total = 0
            for part in raw[1:].split("+"):
                prod = 1
                for f in part.split("*"):
                    prod *= term(f)
                total += prod
            result = total
        else:
            result = int(raw)
        visiting.discard(name)
        values[name] = result
        return result

    for name in cells:
        value(name)
    return values` });

  /* Normalise: exprTests override the auto-built fn(args) tests. */
  for (const q of Q) {
    if (q.exprTests) { q.tests = q.exprTests; q.fn = null; q.sig = q.sig || null; delete q.exprTests; q.starter = q.starter || (q.sig ? q.sig + '\n    pass\n' : ''); }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = Q;
  else root.PY_QUESTIONS = Q;
})(this);
