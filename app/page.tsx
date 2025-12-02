"use client";

import { useState, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";

const DEFAULT_CODE = `import random
import math

class EloRatingSystem:
    """Implementation of the Elo rating system for synthetic player data."""

    def __init__(self, k_factor=32, initial_rating=1500):
        """
        Initialize the Elo rating system.

        Args:
            k_factor: Maximum change in rating (default: 32)
            initial_rating: Starting rating for new players (default: 1500)
        """
        self.k_factor = k_factor
        self.initial_rating = initial_rating
        self.ratings = {}

    def get_rating(self, player):
        """Get current rating for a player."""
        if player not in self.ratings:
            self.ratings[player] = self.initial_rating
        return self.ratings[player]

    def expected_score(self, rating_a, rating_b):
        """
        Calculate expected score for player A against player B.

        Returns a value between 0 and 1.
        """
        return 1 / (1 + math.pow(10, (rating_b - rating_a) / 400))

    def update_rating(self, player, expected, actual):
        """Update a player's rating based on match result."""
        current_rating = self.get_rating(player)
        new_rating = current_rating + self.k_factor * (actual - expected)
        self.ratings[player] = new_rating
        return new_rating

    def record_match(self, player_a, player_b, result):
        """
        Record a match result and update ratings.

        Args:
            player_a: First player identifier
            player_b: Second player identifier
            result: 1 if player_a won, 0 if player_b won, 0.5 for draw
        """
        rating_a = self.get_rating(player_a)
        rating_b = self.get_rating(player_b)

        expected_a = self.expected_score(rating_a, rating_b)
        expected_b = self.expected_score(rating_b, rating_a)

        new_rating_a = self.update_rating(player_a, expected_a, result)
        new_rating_b = self.update_rating(player_b, expected_b, 1 - result)

        return new_rating_a, new_rating_b


def generate_synthetic_matches(num_players=10, num_matches=100):
    """Generate synthetic match data with skill-based outcomes."""
    # Assign true skill levels to players
    true_skills = {f"Player_{i}": random.uniform(1200, 1800) for i in range(num_players)}

    matches = []
    for _ in range(num_matches):
        # Randomly select two different players
        players = random.sample(list(true_skills.keys()), 2)
        player_a, player_b = players[0], players[1]

        # Determine winner based on skill with some randomness
        skill_diff = true_skills[player_a] - true_skills[player_b]
        win_probability = 1 / (1 + math.pow(10, -skill_diff / 400))

        # Player A wins if random value < win probability
        result = 1.0 if random.random() < win_probability else 0.0

        matches.append((player_a, player_b, result))

    return matches, true_skills


def main():
    """Run Elo rating simulation on synthetic data."""
    print("=" * 60)
    print("ELO RATING SYSTEM - Synthetic Data Simulation")
    print("=" * 60)
    print()

    # Create Elo system
    elo = EloRatingSystem(k_factor=32, initial_rating=1500)

    # Generate synthetic matches
    num_players = 10
    num_matches = 200
    matches, true_skills = generate_synthetic_matches(num_players, num_matches)

    print(f"Generated {num_matches} matches for {num_players} players")
    print()
    print("True Skill Levels:")
    for player, skill in sorted(true_skills.items(), key=lambda x: x[1], reverse=True):
        print(f"  {player}: {skill:.1f}")
    print()

    # Process matches
    print("Processing matches...")
    for player_a, player_b, result in matches:
        elo.record_match(player_a, player_b, result)

    # Display final ratings
    print()
    print("Final Elo Ratings (after {} matches):".format(num_matches))
    print("-" * 60)
    sorted_ratings = sorted(elo.ratings.items(), key=lambda x: x[1], reverse=True)
    for rank, (player, rating) in enumerate(sorted_ratings, 1):
        true_skill = true_skills[player]
        diff = rating - true_skill
        print(f"  {rank}. {player:12} Rating: {rating:7.1f}  (True Skill: {true_skill:7.1f}, Diff: {diff:+6.1f})")

    # Calculate correlation
    print()
    print("Correlation Analysis:")
    ratings_list = [elo.get_rating(p) for p in true_skills.keys()]
    skills_list = [true_skills[p] for p in true_skills.keys()]

    # Simple correlation coefficient
    mean_rating = sum(ratings_list) / len(ratings_list)
    mean_skill = sum(skills_list) / len(skills_list)

    numerator = sum((r - mean_rating) * (s - mean_skill) for r, s in zip(ratings_list, skills_list))
    denominator = math.sqrt(
        sum((r - mean_rating) ** 2 for r in ratings_list) *
        sum((s - mean_skill) ** 2 for s in skills_list)
    )

    correlation = numerator / denominator if denominator != 0 else 0
    print(f"  Pearson Correlation: {correlation:.3f}")
    print()
    print("=" * 60)


if __name__ == "__main__":
    main()
`;

export default function Home() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [pyodideReady, setPyodideReady] = useState(false);
  const pyodideRef = useRef<any>(null);

  useEffect(() => {
    async function loadPyodide() {
      try {
        const pyodide = await (window as any).loadPyodide({
          indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
        });
        pyodideRef.current = pyodide;
        setPyodideReady(true);
        setOutput("Python environment ready! Click 'Run Code' to execute.\n");
      } catch (error) {
        setOutput(`Error loading Python environment: ${error}\n`);
      }
    }

    // Load Pyodide script
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
    script.async = true;
    script.onload = () => loadPyodide();
    script.onerror = () => setOutput("Error loading Pyodide script\n");
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const runCode = async () => {
    if (!pyodideReady || !pyodideRef.current) {
      setOutput("Python environment is not ready yet. Please wait...\n");
      return;
    }

    setIsRunning(true);
    setOutput("Running code...\n");

    try {
      const pyodide = pyodideRef.current;

      // Capture stdout
      pyodide.runPython(`
import sys
from io import StringIO
sys.stdout = StringIO()
`);

      // Run the user's code
      await pyodide.runPythonAsync(code);

      // Get the output
      const stdout = pyodide.runPython("sys.stdout.getvalue()");
      setOutput(stdout || "Code executed successfully (no output).\n");
    } catch (error: any) {
      setOutput(`Error:\n${error.message || error}\n`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">
          Python Code Editor
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Editor Panel */}
          <div className="bg-gray-800 rounded-lg overflow-hidden shadow-xl">
            <div className="bg-gray-700 px-4 py-2 flex items-center justify-between">
              <span className="text-white font-semibold">Code Editor</span>
              <button
                onClick={runCode}
                disabled={isRunning || !pyodideReady}
                className={`px-4 py-2 rounded font-semibold transition-colors ${
                  isRunning || !pyodideReady
                    ? "bg-gray-500 cursor-not-allowed text-gray-300"
                    : "bg-green-600 hover:bg-green-700 text-white"
                }`}
              >
                {isRunning ? "Running..." : pyodideReady ? "Run Code" : "Loading..."}
              </button>
            </div>
            <Editor
              height="70vh"
              defaultLanguage="python"
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value || "")}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                lineNumbers: "on",
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>

          {/* Output Panel */}
          <div className="bg-gray-800 rounded-lg overflow-hidden shadow-xl">
            <div className="bg-gray-700 px-4 py-2">
              <span className="text-white font-semibold">Output</span>
            </div>
            <pre className="p-4 h-[70vh] overflow-auto text-sm text-gray-100 font-mono whitespace-pre-wrap">
              {output}
            </pre>
          </div>
        </div>

        <div className="mt-6 text-gray-400 text-sm">
          <p>
            This editor runs Python code directly in your browser using Pyodide.
            The default code implements the Elo rating system with synthetic match data.
          </p>
        </div>
      </div>
    </main>
  );
}
