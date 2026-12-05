export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      ["core", "infra", "web", "api", "ui", "docs", "ci", "repo", "claude", "deps", "security", "pitch"],
    ],
  },
};
