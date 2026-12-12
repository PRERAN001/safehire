import type { CodingQuestion } from "@/types/question";

export const BUILTIN_QUESTIONS: CodingQuestion[] = [
  {
    id: "builtin-two-sum",
    title: "Two Sum",
    difficulty: "easy",
    isBuiltIn: true,
    language: "python",
    prompt: `Given an array of integers nums and an integer target, print the 0-based indices of the two numbers such that they add up to target (space-separated).

Input format:
Line 1: space-separated integers (nums)
Line 2: integer target

Example:
Input:
2 7 11 15
9
Output:
0 1`,
    starterCode: `import sys

def solve():
    lines = [line.strip() for line in sys.stdin.read().splitlines() if line.strip()]
    if len(lines) < 2:
        return
    nums = list(map(int, lines[0].split()))
    target = int(lines[1])
    seen = {}
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            print(f"{seen[need]} {i}")
            return
        seen[num] = i

if __name__ == "__main__":
    solve()
`,
    testCases: [
      { id: "tc-1", label: "Example 1", stdin: "2 7 11 15\n9\n", expectedOutput: "0 1" },
      { id: "tc-2", label: "Middle pair", stdin: "3 2 4\n6\n", expectedOutput: "1 2" },
      { id: "tc-3", label: "Duplicate values", stdin: "3 3\n6\n", expectedOutput: "0 1", hidden: true },
    ],
  },
  {
    id: "builtin-valid-parens",
    title: "Valid Parentheses",
    difficulty: "easy",
    isBuiltIn: true,
    language: "python",
    prompt: `Given a string containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.
Print "true" if valid, otherwise "false".

Rules:
- Open brackets must be closed by the same type of brackets.
- Open brackets must be closed in the correct order.`,
    starterCode: `import sys

def is_valid(s: str) -> bool:
    stack = []
    pairs = {')': '(', '}': '{', ']': '['}
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack

if __name__ == "__main__":
    s = sys.stdin.read().strip()
    print("true" if is_valid(s) else "false")
`,
    testCases: [
      { id: "tc-1", label: "Nested valid", stdin: "{[()]}\n", expectedOutput: "true" },
      { id: "tc-2", label: "Mismatched", stdin: "([)]\n", expectedOutput: "false" },
      { id: "tc-3", label: "Unclosed", stdin: "(((\n", expectedOutput: "false", hidden: true },
    ],
  },
  {
    id: "builtin-merge-intervals",
    title: "Merge Intervals",
    difficulty: "medium",
    isBuiltIn: true,
    language: "python",
    prompt: `Given a list of intervals [start, end], merge all overlapping intervals and print each merged interval on its own line as "start end".

Input format:
Line 1: n (number of intervals)
Next n lines: start end`,
    starterCode: `import sys

def solve():
    lines = [line.strip() for line in sys.stdin.read().splitlines() if line.strip()]
    if not lines:
        return
    n = int(lines[0])
    intervals = [list(map(int, lines[i + 1].split())) for i in range(n)]
    intervals.sort()
    merged = []
    for start, end in intervals:
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
        else:
            merged[-1][1] = max(merged[-1][1], end)
    for start, end in merged:
        print(f"{start} {end}")

if __name__ == "__main__":
    solve()
`,
    testCases: [
      {
        id: "tc-1",
        label: "Overlapping set",
        stdin: "4\n1 3\n2 6\n8 10\n15 18\n",
        expectedOutput: "1 6\n8 10\n15 18",
      },
      {
        id: "tc-2",
        label: "Touching boundaries",
        stdin: "2\n1 4\n4 5\n",
        expectedOutput: "1 5",
      },
    ],
  },
];
