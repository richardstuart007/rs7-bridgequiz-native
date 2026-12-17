# PLAN_play-store-graphics — rs7-bridgequiz-native

## Title
Play store graphics: app icon (512×512) and feature graphic (1024×500)

## Plan
- [x] Make docs/store/graphics/play-icon-512.png — white ♠ on rs7 green #4d7c0f, small "rs7" below
- [x] Make docs/store/graphics/play-feature-1024x500.png — rs7 green, "rs7 Bridge Quiz" large, ♠ ♥ ♦ ♣ to one side
- [x] User checks both and uploads them in Play Console › Main store listing

## Changes
### docs/store/graphics/play-icon-512.png (new)
- 512×512 PNG, full square (Play applies its own rounded mask): white ♠ (Segoe UI Symbol) on
  #4d7c0f, "rs7" in bold Segoe UI underneath. Drawn with Windows' built-in System.Drawing via a
  scratchpad PowerShell script — nothing installed.

### docs/store/graphics/play-feature-1024x500.png (new)
- 1024×500 PNG on #4d7c0f: "rs7" / "Bridge Quiz" in bold white, subtitle "Bidding quizzes with
  instant answers", the four suits on the right (♠ ♣ white, ♥ ♦ light red #fecaca).

### .claude/CLAUDE.md
- Outstanding items: Play internal build installed and working on the phone; first GitHub
  release v1.0.0 done (fixed link answers 200); old Play app deletion noted.
- Decisions: Play listing name stays "RS7 Bridge Quiz".

## Testing
- [ ] Open both PNGs and check they look right
- [ ] Upload play-icon-512.png as the App icon and play-feature-1024x500.png as the Feature
      graphic in Play Console › Main store listing; Play accepts both without a size error
