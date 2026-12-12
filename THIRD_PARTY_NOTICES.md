# Third-party notices

Everything below is redistributed under a permissive licence. Licence texts are kept next to the files (`UPSTREAM-LICENSE`) or in `LICENSES/`.
Per-file SHA-256 of each vendored skill is recorded in `.claude/skills/SKILLS.lock.json`.

| Material | Location | Upstream | Licence | Copyright holder | Licence file |
| --- | --- | --- | --- | --- | --- |
| Skills `grill-me`, `tdd`, `diagnosing-bugs` | `.claude/skills/<name>/` | https://github.com/mattpocock/skills @ de544d8daf3a6da0c6e55fee8b0c136bef0b1b8e | MIT | Matt Pocock | `.claude/skills/<name>/UPSTREAM-LICENSE` |
| Skills `create-verification-skill`, `maintain-verification-skill` (pstack Claude Code adapter) | `.claude/skills/<name>/` | https://github.com/cursor/plugins @ 8b41f6814e682e6c9614ab8537724a0dc72bdc3a, `harness/pstack/claude-code/skills/` | MIT | Lauren Tan | `.claude/skills/<name>/UPSTREAM-LICENSE` |
| pstack Claude Code harness doc | `.claude/docs/harness/claude-code.md` | same repo/commit, `harness/pstack/claude-code/` | MIT | Lauren Tan | `.claude/docs/harness/UPSTREAM-LICENSE` |
| Gradle wrapper (`gradle-wrapper.jar`, `gradlew`, `gradlew.bat`, wrapper properties) | `android/gradle/wrapper/`, `android/gradlew*` | https://gradle.org | Apache-2.0 | Gradle, Inc. | `LICENSES/Apache-2.0-gradle.txt` |
| Capacitor Android project template (manifest, resources, icons, splash images, example tests, Gradle files) | `android/` | https://github.com/ionic-team/capacitor | MIT | Drifty Co. | `LICENSES/MIT-capacitor.txt` |

Not vendored (installed from the npm registry at build time, pinned by `package-lock.json`): preact (MIT), esbuild (MIT),
typescript (Apache-2.0), @capacitor/* (MIT), @types/node (MIT).
